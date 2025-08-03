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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemoteSSHResolver = exports.REMOTE_SSH_AUTHORITY = void 0;
exports.getRemoteAuthority = getRemoteAuthority;
const net = __importStar(require("net"));
const socks_1 = require("socks");
const vscode = __importStar(require("vscode"));
const sshDestination_1 = __importDefault(require("./ssh/sshDestination"));
const sshConnection_1 = require("./ssh-ng/sshConnection");
const ports_1 = require("./common/ports");
const disposable_1 = require("./common/disposable");
const serverSetup_1 = require("./serverSetup");
const serverConfig_1 = require("./serverConfig");
const logger_1 = require("./common/logger");
const error_1 = require("./common/error");
const utils_1 = require("./common/utils");
const context_1 = require("./common/context");
const sshTypes_1 = require("./ssh-ng/sshTypes");
const user_1 = require("./common/user");
const region_1 = require("./common/region");
const diagnostics_1 = require("./common/diagnostics");
exports.REMOTE_SSH_AUTHORITY = 'ssh-remote';
function getRemoteAuthority(host) {
    return `${exports.REMOTE_SSH_AUTHORITY}+${host}`;
}
class TunnelInfo {
    constructor(host, localPort, remotePortOrSocketPath, disposables) {
        this.host = host;
        this.localPort = localPort;
        this.remotePortOrSocketPath = remotePortOrSocketPath;
        this.disposables = disposables;
    }
    dispose() {
        (0, disposable_1.disposeAll)(this.disposables);
    }
}
class RemoteSSHResolver {
    constructor(context, bannerService) {
        this.context = context;
        this.bannerService = bannerService;
        this.proxyConnections = [];
        this.tunnels = [];
        this.sshAuthFailMessage = "";
        this.extensionPath = context.extensionPath;
    }
    // 添加获取连接信息的方法
    getCurrentConnection() {
        return this.currentConnection;
    }
    getCurrentRemoteSystemInfo() {
        return this.remoteSystemInfo;
    }
    getInternalHostInfo() {
        return this.internalHostInfo;
    }
    resolve(authority, context) {
        const [type, _dest] = authority.split('+');
        if (type !== exports.REMOTE_SSH_AUTHORITY) {
            throw new Error(`Invalid authority type for SSH resolver: ${type}`);
        }
        // reset logger prefix
        const resolveSessionId = `${Date.now()}_${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
        const logger = (0, logger_1.createReportLogger)(`[${resolveSessionId}]`);
        const ctx = context_1.ResolveContext.background()
            .withLogger(logger)
            .withAuthority(authority)
            .withResolveSessionId(resolveSessionId);
        this.ctx = ctx;
        logger.info(`Resolving ssh remote authority '${authority}' (attemp #${context.resolveAttempt})`);
        const sshDest = sshDestination_1.default.parseEncoded(_dest);
        // It looks like default values are not loaded yet when resolving a remote,
        // so let's hardcode the default values here
        const remoteSSHconfig = (0, serverConfig_1.getRemoteSSHConfig)();
        // const connectTimeout = remoteSSHconfig.get<number>('connectTimeout', 60)!;
        this.sshAuthFailMessage = '';
        return vscode.window.withProgress({
            title: vscode.l10n.t('Configuring SSH host {0}', sshDest.toString()),
            location: vscode.ProgressLocation.Notification,
            cancellable: false
        }, async (progress) => {
            // 检查是否有用户信息
            const userInfo = await (0, user_1.getUserInfo)();
            const isBytedance = userInfo?.scope === 'bytedance';
            const vscodeServerConfig = await (0, serverConfig_1.getVSCodeServerConfig)();
            const ctxWithProgress = ctx.withProgress(progress);
            try {
                const socksPort = await (0, ports_1.findRandomPort)();
                this.socksPort = socksPort;
                await ctxWithProgress.step('Establish_SSH_Connection', async () => {
                    try {
                        // 使用新的 SSHConnection 类创建连接
                        const connection = new sshConnection_1.SSHConnection({
                            dest: sshDest.toString(),
                            readyTimeout: 120 * 1000,
                            extensionPath: this.extensionPath,
                            socksPort: socksPort,
                            onClose: (disconnectInfo) => this.handleSSHDisconnect(disconnectInfo, 'main')
                        }, ctx);
                        // 添加 AskPass 事件处理
                        connection.on(sshTypes_1.AuthEventType.ASK_PASS, async (askpassData) => {
                            const { request, isPassword, isPassphrase, callback } = askpassData;
                            let prompt = request;
                            // 美化提示信息
                            if (isPassword) {
                                prompt = vscode.l10n.t('Enter password for {0}', sshDest.hostname);
                            }
                            else if (isPassphrase) {
                                prompt = vscode.l10n.t('Enter passphrase for key');
                            }
                            // 显示输入框
                            const response = await vscode.window.showInputBox({
                                prompt,
                                password: true,
                                ignoreFocusOut: true
                            });
                            // 回调结果
                            callback(response);
                        });
                        // 添加鉴权失败事件处理
                        connection.on(sshTypes_1.AuthEventType.AUTH_FAILURE, (errorInfo) => {
                            this.sshAuthFailMessage = errorInfo.message;
                            logger.error(`[SSH:Resolver] auth-failure: ${errorInfo.message}`);
                            // throw new Error(`[SSH:Resolver] auth-failure: ${errorInfo.message}`);
                        });
                        // 增加对 SSHEventType.EXIT 事件的处理
                        connection.on(sshTypes_1.SSHEventType.EXIT, (code, signal) => {
                            logger.info(`[SSH:Resolver] Connection exited with code ${code} and signal ${signal}`);
                            // 如果连接过程中SSH进程退出，则中断resolve过程
                            const errorMessage = `SSH Connection exited with code ${code}${signal ? `, and signal ${signal}` : ''}`;
                            ctxWithProgress.reportStepError('Establish_SSH_Connection', new Error(errorMessage));
                        });
                        // 增加对ERROR事件的处理
                        connection.on(sshTypes_1.SSHEventType.ERROR, (error) => {
                            logger.error(`[SSH:Resolver] Connection error: ${error.message}`);
                            // 如果连接过程中发生错误，则中断resolve过程
                            ctxWithProgress.reportStepError('Establish_SSH_Connection', error);
                        });
                        connection.on(sshTypes_1.SSHEventType.CONNECT, () => {
                            logger.info(`[SSH:Resolver] Connection established successfully`);
                            // 连接成功时清理认证失败信息
                            this.sshAuthFailMessage = '';
                        });
                        await connection.connect();
                        this.sshConnection = connection;
                        this.proxyConnections = [];
                    }
                    catch (e) {
                        logger.error('Failed to connect to SSH server:', e);
                        if (this.sshAuthFailMessage.length > 0) {
                            throw new error_1.SshPermissionDeniedError(this.sshAuthFailMessage, e.message);
                        }
                        else {
                            throw e;
                        }
                    }
                });
                const envVariables = {};
                // if (agentForward) {
                //     envVariables['SSH_AUTH_SOCK'] = null;
                // }
                // 预检查系统基本信息
                // updateProgress('Checking system requirements...');
                const systemInfo = await ctxWithProgress.step('Check_System_Requirements', async () => {
                    try {
                        // 创建一个超时 Promise
                        const timeoutPromise = new Promise((_, reject) => {
                            setTimeout(() => {
                                reject(new error_1.RemoteSystemCheckTimeoutError());
                            }, 60 * 1000); // 60 秒超时
                        });
                        // 使用 Promise.race 来竞争超时和系统检查
                        const systemInfo = await Promise.race([
                            (0, serverSetup_1.preCheckSystem)({
                                enhancedCompatibilityMode: remoteSSHconfig.enhancedCompatibilityMode || false,
                                conn: this.sshConnection,
                                logger: this.ctx?.logger || logger_1.reportLogger
                            }),
                            timeoutPromise
                        ]);
                        logger.info('System info:', JSON.stringify(systemInfo, null, 2));
                        if (!systemInfo.downloadTool) {
                            throw new error_1.RemoteSystemNoDownloadToolError();
                        }
                        else if (!systemInfo.decompressTool) {
                            throw new error_1.RemoteSystemNoExtractionToolError();
                        }
                        // 检查系统兼容性
                        const compatibilityResult = await this.checkSystemCompatibility(systemInfo, vscodeServerConfig, remoteSSHconfig);
                        systemInfo.osIncompatible = !compatibilityResult.isCompatible;
                        systemInfo.debian10CompatibleServer = compatibilityResult.needDebian10Compatibal;
                        // 如果有兼容性问题，显示警告
                        if (!compatibilityResult.isCompatible && compatibilityResult.issue) {
                            // await this.showCompatibilityWarning(compatibilityResult.issue, {
                            //   vscodeServerConfig,
                            //   bannerService: this.bannerService,
                            //   persistent: true
                            // });
                            if (!compatibilityResult.issue.allowContinue) {
                                throw new error_1.RemoteSystemNotSupportedError(compatibilityResult.issue.detail, compatibilityResult.issue.message);
                            }
                            else {
                                // throw new RemoteSystemNotCompatibleError(compatibilityResult.issue.detail, compatibilityResult.issue.message);
                                await this.showCompatibilityWarning(compatibilityResult.issue, {
                                    vscodeServerConfig,
                                    bannerService: this.bannerService,
                                    persistent: true
                                });
                            }
                        }
                        return systemInfo;
                    }
                    catch (error) {
                        if (error instanceof error_1.RemoteSystemNotSupportedError || error instanceof error_1.RemoteSystemNotCompatibleError || error instanceof error_1.RemoteSystemNoDownloadToolError || error instanceof error_1.RemoteSystemNoExtractionToolError || error instanceof error_1.RemoteSystemCheckTimeoutError) {
                            await (0, diagnostics_1.showErrorDiagnostics)(error, {
                                vscodeServerConfig,
                            });
                        }
                        throw error; // 重新抛出错误，让上层错误处理逻辑处理
                    }
                });
                this.remoteSystemInfo = systemInfo;
                ctxWithProgress.withSystemInfo(systemInfo);
                const remoteRegion = (0, region_1.getRemoteRegion)({
                    systemInfo: systemInfo,
                    vscodeServerConfig: vscodeServerConfig,
                    isBytedance: isBytedance,
                });
                const remoteExtensionRegion = (0, region_1.getExtensionRegion)({
                    systemInfo: systemInfo,
                    vscodeServerConfig: vscodeServerConfig,
                    isBytedance: isBytedance,
                });
                // updateProgress('Installing and configuring remote server...');
                const installResult = await ctxWithProgress.step('Install_Remote_Server', async () => {
                    progress.report({ message: vscode.l10n.t('Downloading and installing remote server...') });
                    const installResult = vscodeServerConfig.debugServerPort !== undefined && vscodeServerConfig.debugServerPort > 0 ?
                        await (0, serverSetup_1.debugServer)(vscodeServerConfig.debugServerPort, '123') :
                        await (0, serverSetup_1.installCodeServer)(this.sshConnection, remoteRegion, remoteExtensionRegion, systemInfo, remoteSSHconfig, Object.keys(envVariables), remoteSSHconfig.remotePlatformMap[sshDest.hostname] || systemInfo.platform, this.ctx);
                    return installResult;
                });
                if (installResult.exitCode != 0) {
                }
                // 解析 regionDetectJson 并设置 internalHostInfo
                try {
                    if (installResult.regionDetectJson) {
                        const regionInfo = JSON.parse(installResult.regionDetectJson);
                        if (regionInfo && regionInfo.internal) {
                            this.internalHostInfo = {
                                bytedHostIP: systemInfo.bytedHostIP,
                                bytedHostIPV6: systemInfo.bytedHostIPV6,
                                runtimeIDCName: regionInfo.idc,
                                consulDataCenter: regionInfo.consulDataCenter,
                                hostRegion: regionInfo.region,
                                extensionRegion: (0, region_1.extensionRegionTypeToRegionType)(remoteExtensionRegion),
                            };
                        }
                        logger.info('Internal host info:', JSON.stringify(this.internalHostInfo, null, 2));
                    }
                }
                catch (error) {
                    logger.error('Failed to parse regionDetectJson:', error);
                }
                // const installResult = await installICubeServer(this.sshConnection, serverDownloadUrlTemplate, defaultExtensions, Object.keys(envVariables), remotePlatformMap[sshDest.hostname], remoteServerListenOnSocket, this.logger);
                for (const key of Object.keys(envVariables)) {
                    if (installResult[key] !== undefined) {
                        envVariables[key] = installResult[key];
                    }
                }
                // Update terminal env variables
                this.context.environmentVariableCollection.persistent = false;
                for (const [key, value] of Object.entries(envVariables)) {
                    if (value) {
                        this.context.environmentVariableCollection.replace(key, value);
                    }
                }
                // updateProgress('Setting up port forwarding...');
                await ctxWithProgress.step('Configure_Remote_Server', async () => {
                    progress.report({ message: vscode.l10n.t('Configuring remote server...') });
                    // if (enableDynamicForwarding) {
                    //     this.socksTunnel = await this.sshConnection!.addTunnel({
                    //         name: `ssh_tunnel_socks_${socksPort}`,
                    //         localPort: socksPort,
                    //         socks: true
                    //     });
                    // }
                    const tunnelConfig = await this.openTunnel(0, installResult.listeningOn);
                    this.tunnels.push(tunnelConfig);
                    const tunnelConfigForRustManager = await this.openTunnel(0, installResult.rustManagerListeningOn);
                    this.tunnels.push(tunnelConfigForRustManager);
                    // 保存连接信息
                    this.currentConnection = {
                        authority: exports.REMOTE_SSH_AUTHORITY, // 这里要注意下，其实返回的是 authority 里头的 type
                        hostname: sshDest.hostname,
                        mainTunnel: tunnelConfig,
                        rustManagerTunnel: tunnelConfigForRustManager
                    };
                    // Enable ports view
                    vscode.commands.executeCommand('setContext', 'forwardedPortsViewEnabled', true);
                    this.labelFormatterDisposable?.dispose();
                    this.labelFormatterDisposable = vscode.workspace.registerResourceLabelFormatter({
                        scheme: 'vscode-remote',
                        authority: `${exports.REMOTE_SSH_AUTHORITY}+${sshDest.toEncodedString()}`,
                        formatting: {
                            label: '${path}',
                            separator: '/',
                            tildify: true,
                            workspaceSuffix: `SSH: ${sshDest.hostname}` + (sshDest.port && sshDest.port !== 22 ? `:${sshDest.port}` : '')
                        }
                    });
                });
                if (!this.currentConnection?.mainTunnel?.localPort) {
                    throw new Error('No local port found');
                }
                progress.report({ message: vscode.l10n.t('Remote environment setup completed.') });
                const resolvedResult = new vscode.ResolvedAuthority('127.0.0.1', this.currentConnection?.mainTunnel?.localPort, installResult.connectionToken);
                resolvedResult.extensionHostEnv = envVariables;
                // updateProgress('Remote environment setup completed.');
                ctxWithProgress.reportSuccess();
                // sshEvents.emit(CONNECTION_SUCCESS_EVENT, {
                //     hostName: sshDest.hostname
                // });
                return resolvedResult;
            }
            catch (e) {
                logger.error(`Error resolving authority`, e);
                ctxWithProgress.reportError(e);
                if (e instanceof error_1.AppVersionTooOldError) {
                    await (0, diagnostics_1.showErrorDiagnostics)(e, {
                        vscodeServerConfig: vscodeServerConfig,
                        destination: sshDest.toString(),
                        isBytedance: isBytedance,
                    });
                }
                // Initial connection
                if (context.resolveAttempt === 1) {
                    if (logger.show) {
                        logger.show();
                    }
                    const errorMessage = e instanceof error_1.ServerInstallError ? e.getLocalizedMessage() : ``;
                    this.teaCollectErrorEvent("showErrorMessage", "sshAuthFail", this.sshAuthFailMessage || errorMessage);
                    if (this.sshAuthFailMessage.length > 0) {
                        // const closeRemote = vscode.l10n.t('Close Remote');
                        // const result = await vscode.window.showErrorMessage(
                        //   vscode.l10n.t('Failed to connect to \"{0}\". {1}', sshDest.hostname, e.description || errorMessage),
                        //   { modal: true },
                        //   closeRemote
                        // );
                        // if (result === closeRemote) {
                        //   this.teaCollectErrorEvent("workbench.action.remote.close", "sshAuthFail", e.description || errorMessage);
                        //   await vscode.commands.executeCommand('workbench.action.remote.close');
                        // }
                        const permissionError = new error_1.SshPermissionDeniedError(this.sshAuthFailMessage, e.message);
                        await (0, diagnostics_1.showErrorDiagnostics)(permissionError, {
                            vscodeServerConfig: vscodeServerConfig,
                            destination: sshDest.toString(),
                            isBytedance: isBytedance,
                        });
                        throw vscode.RemoteAuthorityResolverError.NotAvailable();
                    }
                    else {
                        const closeRemote = vscode.l10n.t('Close Remote');
                        const retry = vscode.l10n.t('Retry');
                        const visitSupportDocs = vscode.l10n.t('Help Docs');
                        const joinSupportGroup = vscode.l10n.t('Join Cloud IDE Support Group'); // 加入 CloudIDE 支持群
                        let btns = [closeRemote, retry, visitSupportDocs];
                        if (isBytedance && (this.remoteSystemInfo?.cloudideWorkspaceId || sshDest.toString().includes('cloudide-ws'))) {
                            btns.push(joinSupportGroup);
                        }
                        const result = await vscode.window.showErrorMessage(vscode.l10n.t('Failed to connect to \"{0}\". {1}', sshDest.hostname, errorMessage), { modal: true }, ...btns);
                        if (result === closeRemote) {
                            this.teaCollectErrorEvent("workbench.action.remote.close", "sshAuthFail", this.sshAuthFailMessage || errorMessage);
                            await vscode.commands.executeCommand('workbench.action.remote.close');
                        }
                        else if (result === retry) {
                            this.teaCollectErrorEvent("workbench.action.reloadWindow", "sshAuthFail", this.sshAuthFailMessage || errorMessage);
                            await vscode.commands.executeCommand('workbench.action.reloadWindow');
                        }
                        else if (result === visitSupportDocs) {
                            const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
                            await vscode.env.openExternal(supportDocsUrl);
                        }
                        else if (result === joinSupportGroup) {
                            const joinUrl = vscode.Uri.parse(vscodeServerConfig.cloudideUserOncallUrl);
                            await vscode.env.openExternal(joinUrl);
                        }
                    }
                }
                if (e instanceof error_1.ServerInstallError) {
                    this.teaCollectErrorEvent("RemoteAuthorityResolverError", e.name, e.message);
                    throw vscode.RemoteAuthorityResolverError.NotAvailable(e.getLocalizedMessage());
                }
                else {
                    const errmsg = e instanceof Error ? e.message : String(e);
                    this.teaCollectErrorEvent("RemoteAuthorityResolverError", "TemporarilyNotAvailable", errmsg);
                    throw vscode.RemoteAuthorityResolverError.TemporarilyNotAvailable(errmsg);
                }
            }
        });
    }
    async openTunnel(localPort, remotePortOrSocketPath) {
        localPort = localPort > 0 ? localPort : await (0, ports_1.findRandomPort)();
        const localHost = '127.0.0.1';
        const disposables = [];
        const remotePort = typeof remotePortOrSocketPath === 'number' ? remotePortOrSocketPath : undefined;
        const remoteSocketPath = typeof remotePortOrSocketPath === 'string' ? remotePortOrSocketPath : undefined;
        if (this.socksPort && remotePort) {
            const forwardingServer = await new Promise((resolve, reject) => {
                this.ctx?.logger?.info(`Creating forwarding server ${localPort}(local) => ${this.socksPort}(socks) => ${remotePort}(remote)`);
                const socksOptions = {
                    proxy: {
                        host: localHost,
                        port: this.socksPort,
                        type: 5
                    },
                    command: 'connect',
                    destination: {
                        host: localHost,
                        port: remotePort
                    }
                };
                const server = net.createServer()
                    .on('error', reject)
                    .on('connection', async (socket) => {
                    try {
                        const socksConn = await socks_1.SocksClient.createConnection(socksOptions);
                        socket.pipe(socksConn.socket);
                        socksConn.socket.pipe(socket);
                    }
                    catch (error) {
                        this.ctx?.logger?.error(`Error while creating SOCKS connection`, error);
                    }
                })
                    .on('listening', () => resolve(server))
                    .listen(localPort);
            });
            disposables.push({
                dispose: () => forwardingServer.close(() => {
                    this.ctx?.logger?.trace(`SOCKS forwading server closed`);
                }),
            });
        }
        else {
            this.ctx?.logger?.trace(`Opening tunnel ${localPort}(local) => ${remotePortOrSocketPath}(remote)`);
            const tunnelConfig = await this.sshConnection.addTunnel({
                name: `ssh_tunnel_${localPort}_${remotePortOrSocketPath}`,
                remoteAddr: localHost,
                remotePort,
                remoteSocketPath,
                localPort
            });
            disposables.push({
                dispose: () => {
                    this.sshConnection?.closeTunnel(tunnelConfig.name);
                    this.ctx?.logger?.trace(`Tunnel ${tunnelConfig.name} closed`);
                }
            });
        }
        return new TunnelInfo(localHost, localPort, remotePortOrSocketPath, disposables);
    }
    dispose() {
        // 清理连接信息
        this.currentConnection = undefined;
        (0, disposable_1.disposeAll)(this.tunnels);
        // If there's proxy connections then just close the parent connection
        if (this.proxyConnections.length) {
            this.proxyConnections[0].close();
        }
        else {
            this.sshConnection?.close();
        }
        this.proxyCommandProcess?.kill();
        this.labelFormatterDisposable?.dispose();
    }
    teaCollectErrorEvent(action, error_type, errorMessage) {
        utils_1.tea.collect("icube_remote_error_event", {
            "action": action,
            "error_type": error_type,
            "error_info": errorMessage,
        });
    }
    handleSSHDisconnect(disconnectInfo, connectionType) {
        // sshEvents.emit(CONNECTION_DISCONNECT_EVENT);
        // 进行 tea 上报
        utils_1.tea.collect("icube_remote_ssh_disconnect", {
            connectionType,
            willRetry: disconnectInfo.willRetry,
            finalDisconnect: disconnectInfo.finalDisconnect,
            retryCount: disconnectInfo.retryCount,
            maxRetries: disconnectInfo.maxRetries,
            errorLevel: disconnectInfo.err?.level,
            errorCode: disconnectInfo.err?.code,
            errorMessage: disconnectInfo.err?.message
        });
        // if (disconnectInfo.finalDisconnect) {
        //     vscode.window.showErrorMessage(`SSH ${connectionType} 连接已断开，无法重新连接。错误: ${disconnectInfo.err?.message}`);
        // } else if (disconnectInfo.willRetry) {
        //     vscode.window.showInformationMessage(`SSH ${connectionType} 连接已断开，正在尝试重新连接。重试次数: ${disconnectInfo.retryCount}`);
        // }
    }
    /**
     * 检查系统兼容性
     * @param systemInfo 系统信息
     * @param vscodeServerConfig 服务器配置
     * @returns 兼容性检测结果，如果不兼容则返回问题信息
     */
    async checkSystemCompatibility(systemInfo, vscodeServerConfig, _remoteSSHConfig) {
        if (systemInfo.platform !== 'linux') {
            this.ctx?.logger?.error("Operating system is not supported.");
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
            this.ctx?.logger?.error("Operating system is not supported.");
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
                this.ctx?.logger?.error("Glibc version is below the minimum required version.");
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
                this.ctx?.logger?.error("Glibc version is 2.28, need debian 10 compatible.");
                needDebian10Compatibal = true;
            }
        }
        else {
            // 如果 glibc 检测不到，默认不兼容
            this.ctx?.logger?.error("Glibc version unknown.");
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
        const allow = vscode.l10n.t('Continue Anyway');
        let message = vscode.l10n.t('Remote System Not Compatible: {0}', issue.detail || ''); // 远程系统不兼容: {0}
        let hint = vscode.l10n.t('This remote host is running an operating system version that is too old and not supported. We support Debian 10+ and Ubuntu 20.04+.'); // 该远程主机运行的操作系统版本过旧，不在我们的支持范围内。我们支持 Debian 10+ 和 Ubuntu 20.04+。
        // 创建一个可重用的消息对话框
        const showErrorMessageAndHandleResponse = async () => {
            // 准备按钮选项
            const buttons = [closeRemote, viewDocs];
            if (allowContinue) {
                buttons.push(allow);
            }
            const result = await vscode.window.showErrorMessage(message, { modal: true, detail: hint }, ...buttons);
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
}
exports.RemoteSSHResolver = RemoteSSHResolver;
//# sourceMappingURL=authResolver.js.map