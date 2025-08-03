"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemoteWSLResolver = exports.REMOTE_WSL_AUTHORITY = void 0;
exports.getRemoteAuthority = getRemoteAuthority;
const vscode = __importStar(require("vscode"));
const logger_1 = require("../common/logger");
const error_1 = require("../common/error");
const serverSetup_1 = require("../serverSetup");
const disposable_1 = require("../common/disposable");
const context_1 = require("../common/context");
const serverConfig_1 = require("../serverConfig");
exports.REMOTE_WSL_AUTHORITY = 'wsl';
function getRemoteAuthority(distro) {
    return `${exports.REMOTE_WSL_AUTHORITY}+${distro}`;
}
class Tunnel {
    constructor(remoteAddress, localAddress) {
        this.remoteAddress = remoteAddress;
        this.localAddress = localAddress;
        this._onDidDisposeEmitter = new vscode.EventEmitter();
        this.onDidDispose = this._onDidDisposeEmitter.event;
        // If ipv6 localhost 0:0:0:0:0:0:0:1 or [::1] replace with localhost
        if (localAddress.host !== 'localhost' && localAddress.host !== '127.0.0.1') {
            localAddress.host = 'localhost';
        }
    }
    dispose() {
        this._onDidDisposeEmitter.fire();
    }
}
class TunnelInfo {
    constructor(localPort, remotePortOrSocketPath, disposables) {
        this.localPort = localPort;
        this.remotePortOrSocketPath = remotePortOrSocketPath;
        this.disposables = disposables;
    }
    dispose() {
        (0, disposable_1.disposeAll)(this.disposables);
    }
}
class RemoteWSLResolver {
    getRemoteSystemInfo() {
        return this.remoteSystemInfo;
    }
    // 添加获取连接信息的方法
    getCurrentConnection() {
        return this.currentConnection;
    }
    constructor(wslManager, bannerService) {
        this.wslManager = wslManager;
        this.bannerService = bannerService;
        this.logger = (0, logger_1.createReportLogger)('');
        this.tunnels = []; // 添加隧道列表
    }
    resolve(authority, context) {
        const [type, distroName] = authority.split('+');
        if (type !== exports.REMOTE_WSL_AUTHORITY) {
            throw new Error(`Invalid authority type for WSL resolver: ${type}`);
        }
        // reset logger prefix
        const resolveSessionId = `${Date.now()}_${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
        this.logger = (0, logger_1.createReportLogger)(`[${resolveSessionId}]`);
        const ctx = context_1.ResolveContext.background()
            .withLogger(this.logger)
            .withAuthority(authority)
            .withResolveSessionId(resolveSessionId);
        this.logger.info(`Resolving wsl remote authority '${authority}' (attemp #${context.resolveAttempt})`);
        // It looks like default values are not loaded yet when resolving a remote,
        // so let's hardcode the default values here
        const remoteSSHconfig = (0, serverConfig_1.getRemoteSSHConfig)();
        return vscode.window.withProgress({
            title: `Setting up WSL Distro: ${distroName}`,
            location: vscode.ProgressLocation.Notification,
            cancellable: false
        }, async (progress) => {
            const vscodeServerConfig = await (0, serverConfig_1.getVSCodeServerConfig)();
            const ctxWithProgress = ctx.withProgress(progress);
            try {
                // 预检查系统基本信息
                // updateProgress('Checking system requirements...');
                progress.report({ message: vscode.l10n.t('Verifying system requirements...') });
                const systemInfo = await ctxWithProgress.step('Check_System_Requirements', async () => {
                    try {
                        // 创建一个超时 Promise
                        const timeoutPromise = new Promise((_, reject) => {
                            setTimeout(() => {
                                reject(new Error('System check timeout'));
                            }, 60 * 1000); // 60 秒超时
                        });
                        // 使用 Promise.race 来竞争超时和系统检查
                        const systemInfo = await Promise.race([
                            (0, serverSetup_1.preCheckSystem)({
                                enhancedCompatibilityMode: false,
                                wslManager: this.wslManager,
                                distroName: distroName,
                                logger: this.logger
                            }),
                            timeoutPromise
                        ]);
                        this.logger.info('System info:', JSON.stringify(systemInfo, null, 2));
                        // 检查系统兼容性
                        const compatibilityResult = await this.checkSystemCompatibility(systemInfo, vscodeServerConfig, remoteSSHconfig);
                        systemInfo.osIncompatible = !compatibilityResult.isCompatible;
                        systemInfo.debian10CompatibleServer = systemInfo.debian10CompatibleServer;
                        // 如果有兼容性问题，显示警告
                        if (!compatibilityResult.isCompatible && compatibilityResult.issue) {
                            await this.showCompatibilityWarning(compatibilityResult.issue, {
                                vscodeServerConfig,
                                bannerService: this.bannerService,
                                persistent: true
                            });
                        }
                        return systemInfo;
                    }
                    catch (error) {
                        this.logger.error(`Error checking system requirements`, error);
                        // 似乎有些 wsl stderr 会有奇怪的东西，这里先放过。
                        return {
                            platform: "linux",
                            arch: "x86_64",
                            serverArch: "x64",
                            osVersionId: "wsl-unknown",
                            osReleaseId: "wsl-unknown",
                            glibcVersion: "2.31",
                        };
                    }
                });
                this.remoteSystemInfo = systemInfo;
                // 使用 step 方法跟踪安装过程
                progress.report({ message: vscode.l10n.t('Downloading and installing remote server...') });
                const installResult = await ctxWithProgress.step('Install_WSL_Server', async () => {
                    return await (0, serverSetup_1.installCodeServerForWSL)(this.wslManager, distroName, this.remoteSystemInfo, remoteSSHconfig, [], ctx);
                });
                console.log(this.wslManager, distroName, [], this.logger);
                console.log(installResult);
                progress.report({ message: vscode.l10n.t('Configuring remote server...') });
                await ctxWithProgress.step('Configure_WSL_Environment', async () => {
                    this.labelFormatterDisposable?.dispose();
                    this.labelFormatterDisposable = vscode.workspace.registerResourceLabelFormatter({
                        scheme: 'vscode-remote',
                        authority: `${exports.REMOTE_WSL_AUTHORITY}+${distroName}`,
                        formatting: {
                            label: '${path}',
                            separator: '/',
                            tildify: true,
                            workspaceSuffix: `WSL: ${distroName}`,
                            workspaceTooltip: `Running in ${distroName}`
                        }
                    });
                    // 保存连接信息
                    this.currentConnection = {
                        authority: 'wsl', // 这里要注意下，其实返回的是 authority 里头的 type
                        hostname: '127.0.0.1',
                        distroName,
                        listeningOn: installResult.listeningOn,
                        rustManagerHost: '127.0.0.1',
                        rustManagerListeningOn: installResult.rustManagerListeningOn,
                    };
                });
                // 报告成功结果
                ctxWithProgress.reportSuccess();
                return new vscode.ResolvedAuthority('127.0.0.1', installResult.listeningOn, installResult.connectionToken);
            }
            catch (e) {
                this.logger.error(`Error resolving authority`, e);
                ctxWithProgress.reportError(e);
                if (e instanceof error_1.ServerInstallError) {
                    throw vscode.RemoteAuthorityResolverError.NotAvailable(e.getLocalizedMessage());
                }
                else {
                    const errmsg = e instanceof Error ? e.message : String(e);
                    throw vscode.RemoteAuthorityResolverError.TemporarilyNotAvailable(errmsg);
                }
            }
        });
    }
    /**
     * 检查系统兼容性
     * @param systemInfo 系统信息
     * @param vscodeServerConfig 服务器配置
     * @returns 兼容性检测结果，如果不兼容则返回问题信息
     */
    async checkSystemCompatibility(systemInfo, vscodeServerConfig, _remoteSSHConfig) {
        if (systemInfo.platform !== 'linux') {
            this.logger?.error("Operating system is not supported.");
            return {
                isCompatible: false,
                issue: {
                    message: vscode.l10n.t('Unsupported Operating System'),
                    detail: vscode.l10n.t('{0} requires a Linux-based operating system. Detected platform: {1}', vscodeServerConfig.serverApplicationName, systemInfo.platform || 'unknown'),
                    allowContinue: false,
                }
            };
        }
        if (systemInfo.serverArch !== 'x64') {
            this.logger?.error("Operating system is not supported.");
            return {
                isCompatible: false,
                issue: {
                    message: vscode.l10n.t('Unsupported CPU Architecture'),
                    detail: vscode.l10n.t('{0} requires x64 architecture. Detected architecture: {1}', vscodeServerConfig.serverApplicationName, systemInfo.serverArch || 'unknown'),
                    allowContinue: false,
                }
            };
        }
        let needDebian10Compatibal = false;
        const compatibaleGlibcVersion = 2.28;
        if (systemInfo.glibcVersion) {
            const glibcVersion = parseFloat(systemInfo.glibcVersion);
            if (!isNaN(glibcVersion) && glibcVersion < compatibaleGlibcVersion) {
                this.logger?.error("Glibc version is below the minimum required version.");
                return {
                    isCompatible: false,
                    issue: {
                        message: vscode.l10n.t('Unsupported Glibc Version'),
                        detail: vscode.l10n.t('{0} requires glibc version {1} or higher. Detected version: {2}', vscodeServerConfig.serverApplicationName, compatibaleGlibcVersion, systemInfo.glibcVersion || 'unknown'),
                        allowContinue: true,
                    }
                };
            }
            else if (!isNaN(glibcVersion) && glibcVersion >= compatibaleGlibcVersion && glibcVersion < 2.31) {
                this.logger?.error("Glibc version is 2.28, need debian 10 compatible.");
                needDebian10Compatibal = true;
            }
        }
        else {
            // 如果 glibc 检测不到，默认不兼容
            this.logger?.error("Glibc version unknown.");
            const osInfo = [
                systemInfo.osReleaseId ? systemInfo.osReleaseId : 'unknown',
                systemInfo.osVersionId ? systemInfo.osVersionId : ''
            ].filter(Boolean).join(' ');
            return {
                isCompatible: false,
                issue: {
                    message: vscode.l10n.t('Unsupported Glibc Version'),
                    detail: vscode.l10n.t('{0} requires glibc version {1} or higher. Unable to detect glibc on your system ({2}).', vscodeServerConfig.serverApplicationName, compatibaleGlibcVersion, osInfo || 'unknown OS'),
                    allowContinue: true,
                }
            };
        }
        // 如果所有检查都通过，则返回兼容
        return { isCompatible: true, needDebian10Compatibal: needDebian10Compatibal };
    }
    /**
  * 显示兼容性警告通知
  * @param issue 兼容性问题
  * @param options 通知选项
  * @returns 用户选择的结果
  */
    async showCompatibilityWarning(issue, options) {
        const { vscodeServerConfig, bannerService, persistent = true } = options;
        const allowContinue = issue.allowContinue;
        // 定义按钮文本
        const closeRemote = vscode.l10n.t('Close Remote');
        const viewDocs = vscode.l10n.t('View Documentation');
        const allow = vscode.l10n.t('Allow');
        // 创建一个可重用的消息对话框
        const showErrorMessageAndHandleResponse = async () => {
            // 准备按钮选项
            const buttons = [viewDocs];
            if (allowContinue) {
                buttons.unshift(allow);
            }
            buttons.push(closeRemote);
            const result = await vscode.window.showErrorMessage(issue.message, { modal: true, detail: issue.detail }, ...buttons);
            if (result === undefined || result === closeRemote) {
                // 关闭远程连接
                vscode.commands.executeCommand('workbench.action.remote.close');
                return 'close';
            }
            else if (result === viewDocs) {
                // 打开文档
                vscode.env.openExternal(vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl));
                // 重新显示对话框，让用户可以在查看文档后再做决定
                return await showErrorMessageAndHandleResponse();
            }
            else if (result === allow) {
                return 'allow';
            }
            return undefined;
        };
        // 显示对话框并处理响应
        const userChoice = await showErrorMessageAndHandleResponse();
        // 如果用户选择继续，显示警告横幅
        if (userChoice === 'allow' && bannerService) {
            bannerService.show({
                id: 'system-compatibility-warning',
                message: vscode.l10n.t('Your operating system version is not supported by {0}', vscodeServerConfig.serverApplicationName),
                icon: 'warning',
                documentationUrl: vscodeServerConfig.sshHelpDocsUrl,
                closeRemoteCallback: () => {
                    // 关闭远程连接的代码
                    vscode.commands.executeCommand('workbench.action.remote.close');
                },
                persistent // 是否可关闭
            });
        }
        return userChoice;
    }
    async tunnelFactory(tunnelOptions) {
        return new Tunnel(tunnelOptions.remoteAddress, {
            host: tunnelOptions.remoteAddress.host,
            port: tunnelOptions.localAddressPort ?? tunnelOptions.remoteAddress.port
        });
    }
    dispose() {
        // 清理所有端口转发
        (0, disposable_1.disposeAll)(this.tunnels);
        this.tunnels = [];
        // 清理连接信息
        this.currentConnection = undefined;
        this.labelFormatterDisposable?.dispose();
    }
}
exports.RemoteWSLResolver = RemoteWSLResolver;
//# sourceMappingURL=authResolver.js.map