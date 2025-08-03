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
exports.showErrorDiagnostics = showErrorDiagnostics;
exports.collectErrorEvent = collectErrorEvent;
const vscode = __importStar(require("vscode"));
const error_1 = require("./error");
const serverConfig_1 = require("../serverConfig");
/**
 * 处理错误并显示诊断信息
 * @param error 错误对象
 * @param context 诊断上下文
 * @returns 诊断结果的Promise
 */
async function showErrorDiagnostics(error, context = {}) {
    // 创建延迟Promise
    const result = new Promise(async (resolve) => {
        try {
            // 获取服务器配置
            const vscodeServerConfig = context.vscodeServerConfig || await (0, serverConfig_1.getVSCodeServerConfig)();
            // 根据错误类型处理不同的情况
            if (error instanceof error_1.ServerInstallError) {
                await handleServerInstallError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.SshConnectionFailedError) {
                await handleSshConnectionFailedError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.SshOperationTimeoutError) {
                await handleSshOperationTimeoutError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.SshPermissionDeniedError) {
                await handlePermissionDeniedError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.RemoteSystemNotSupportedError) {
                await handleSystemNotSupportedError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.RemoteSystemNotCompatibleError) {
                await handleSystemNotCompatibleError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.RemoteSystemNoDownloadToolError) {
                await handleNoDownloadToolError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.RemoteSystemNoExtractionToolError) {
                await handleNoExtractionToolError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.RemoteSystemNetworkError) {
                await handleNetworkError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.RemoteSystemCheckTimeoutError) {
                await handleRemoteSystemCheckTimeoutError(error, context, vscodeServerConfig, resolve);
            }
            else if (error instanceof error_1.AppVersionTooOldError) {
                await handleAppVersionTooOldError(error, context, vscodeServerConfig, resolve);
            }
            else {
                // 处理通用错误
                await handleGenericError(error, context, vscodeServerConfig, resolve);
            }
        }
        catch (e) {
            // 如果处理过程中出现错误，返回未处理状态
            console.error('Error in diagnostics handler:', e);
            resolve({ handled: false });
        }
    });
    return result;
}
/**
 * 处理服务器安装错误
 */
async function handleServerInstallError(error, _context, vscodeServerConfig, resolve) {
    const errorMessage = error.getLocalizedMessage();
    const closeRemote = vscode.l10n.t('关闭远程连接');
    const retry = vscode.l10n.t('重试');
    const visitSupportDocs = vscode.l10n.t('帮助文档');
    // 根据错误类型提供不同的按钮选项
    const buttons = [closeRemote, retry];
    // 对于网络相关错误，添加帮助文档按钮
    if (error.name === 'cdn_access_error' ||
        error.name === 'server_download_error' ||
        error.name === 'check_region_error') {
        buttons.push(visitSupportDocs);
    }
    const result = await vscode.window.showErrorMessage(vscode.l10n.t('安装远程服务器失败: {0}', errorMessage), { modal: true }, ...buttons);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === retry) {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
        resolve({ handled: true, action: 'retry' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 处理SSH操作超时错误
 */
async function handleSshOperationTimeoutError(error, context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('Close Remote'); // 关闭连接
    const retry = vscode.l10n.t('Retry'); // 重试
    const visitSupportDocs = vscode.l10n.t('View Documentation'); // 查看文档
    const joinSupportGroup = vscode.l10n.t('Join Cloud IDE Support Group'); // 加入 CloudIDE 支持群
    const host = context.destination || '';
    const hint = vscode.l10n.t(`Please try 'ssh {0}' in your local terminal to verify the connection works before retrying.`, host); // 请先在本地终端尝试 'ssh {0}' 验证连接是否正常，再重试。
    let btns = [closeRemote, retry, visitSupportDocs];
    if (context.isBytedance && context.systemInfo?.cloudideWorkspaceId) {
        btns.push(joinSupportGroup);
    }
    const result = await vscode.window.showErrorMessage(vscode.l10n.t('SSH Connection Failed: {0}', error.message || vscode.l10n.t('Unable to connect to remote host')), // SSH连接失败: {0} / 无法连接到远程主机
    { modal: true, detail: hint }, ...btns);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === retry) {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
        resolve({ handled: true, action: 'retry' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else if (result === joinSupportGroup) {
        const joinUrl = vscode.Uri.parse(vscodeServerConfig.cloudideUserOncallUrl);
        await vscode.env.openExternal(joinUrl);
        resolve({ handled: true, action: 'joinSupportGroup' });
    }
    else {
        resolve({ handled: false });
    }
}
async function handleSshConnectionFailedError(error, context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('Close Remote'); // 关闭连接
    const retry = vscode.l10n.t('Retry'); // 重试
    const visitSupportDocs = vscode.l10n.t('View Documentation'); // 查看文档
    const joinSupportGroup = vscode.l10n.t('Join Cloud IDE Support Group'); // 加入 CloudIDE 支持群
    const host = context.destination || '';
    const hint = vscode.l10n.t(`Please try 'ssh {0}' in your local terminal to verify the connection works before retrying.`, host); // 请先在本地终端尝试 'ssh {0}' 验证连接是否正常，再重试。
    let btns = [closeRemote, retry, visitSupportDocs];
    if (context.isBytedance && context.destination?.includes('cloudide-ws')) {
        btns.push(joinSupportGroup);
    }
    const result = await vscode.window.showErrorMessage(vscode.l10n.t('SSH Connection Failed: {0}', error.description || error.message || vscode.l10n.t('Unable to connect to remote host')), // SSH连接失败: {0} / 无法连接到远程主机
    { modal: true, detail: hint }, ...btns);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === retry) {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
        resolve({ handled: true, action: 'retry' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else if (result === joinSupportGroup) {
        const joinUrl = vscode.Uri.parse(vscodeServerConfig.cloudideUserOncallUrl);
        await vscode.env.openExternal(joinUrl);
        resolve({ handled: true, action: 'joinSupportGroup' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 处理SSH权限拒绝错误
 */
async function handlePermissionDeniedError(error, context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('Close Remote'); // 关闭连接
    const retry = vscode.l10n.t('Retry'); // 重试
    const visitSupportDocs = vscode.l10n.t('View Documentation'); // 查看文档
    let hint = '';
    const errorDesc = (error.description || error.message || '').toLowerCase();
    const host = context.destination || '';
    if (errorDesc.includes('kerberos') || errorDesc.includes('gssapi')) {
        // 针对 Kerberos 认证问题的提示
        hint = vscode.l10n.t(`Please run 'kinit' in your local terminal to obtain Kerberos credentials first, then try 'ssh {0}' to verify the connection works before retrying.`, host); // 请先在本地终端运行 'kinit' 获取 Kerberos 凭证，然后尝试 'ssh {0}' 验证连接是否正常，再重试。
    }
    else {
        // 针对其他 SSH 认证问题的提示
        hint = vscode.l10n.t(`Please try 'ssh {0}' in your local terminal to verify the connection works before retrying.`, host); // 请先在本地终端尝试 'ssh {0}' 验证连接是否正常，再重试。
    }
    const result = await vscode.window.showErrorMessage(vscode.l10n.t('SSH Permission Denied: {0}', error.description || error.message || vscode.l10n.t('Unable to connect to remote host')), // SSH权限被拒绝: {0} / 无法连接到远程主机
    { modal: true, detail: hint }, closeRemote, retry, visitSupportDocs);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === retry) {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
        resolve({ handled: true, action: 'retry' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 处理系统不支持错误
 */
async function handleSystemNotSupportedError(error, _context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('Close Remote');
    const visitSupportDocs = vscode.l10n.t('View Documentation');
    const hint = error.description || '';
    const result = await vscode.window.showErrorMessage(error.message || vscode.l10n.t('Unsupported Operating System'), { modal: true, detail: hint }, closeRemote, visitSupportDocs);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 处理系统不兼容错误
 */
async function handleSystemNotCompatibleError(error, _context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('Close Remote');
    const visitSupportDocs = vscode.l10n.t('View Documentation');
    let message = vscode.l10n.t('Remote System Not Compatible: {0}', error.description || ''); // 远程系统不兼容: {0}
    let hint = vscode.l10n.t('This remote host is running an operating system version that is too old and not supported. We support Debian 11+ and Ubuntu 20.04+. If you are using Debian 10, you can try enabling the setting: remote.SSH.useDebian10CompatibleServer'); // 该远程主机运行的操作系统版本过旧，不在我们的支持范围内。我们支持 Debian 11+ 和 Ubuntu 20.04+。如果您使用的是 Debian 10，可以尝试开启配置：remote.SSH.useDebian10CompatibleServer
    const result = await vscode.window.showErrorMessage(message, { modal: true, detail: hint }, closeRemote, visitSupportDocs);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 处理没有下载工具错误
 */
async function handleNoDownloadToolError(error, _context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('Close Remote');
    const visitSupportDocs = vscode.l10n.t('View Documentation');
    const result = await vscode.window.showErrorMessage(vscode.l10n.t('Remote System Missing Download Tool: {0}', error.description || vscode.l10n.t('Please install curl or wget on the remote system')), // 远程系统缺少下载工具: {0} / 请在远程系统上安装curl或wget
    { modal: true }, closeRemote, visitSupportDocs);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 处理没有解压工具错误
 */
async function handleNoExtractionToolError(error, _context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('关闭远程连接');
    const visitSupportDocs = vscode.l10n.t('帮助文档');
    const result = await vscode.window.showErrorMessage(vscode.l10n.t('远程系统缺少解压工具: {0}', error.description || vscode.l10n.t('请在远程系统上安装tar')), { modal: true }, closeRemote, visitSupportDocs);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 处理网络错误
 */
async function handleNetworkError(error, context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('关闭远程连接');
    const retry = vscode.l10n.t('重试');
    const visitSupportDocs = vscode.l10n.t('帮助文档');
    // 针对字节内网用户提供额外的内网帮助选项
    const buttons = [closeRemote, retry, visitSupportDocs];
    if (context.isBytedance) {
        buttons.push(vscode.l10n.t('内网帮助'));
    }
    const result = await vscode.window.showErrorMessage(vscode.l10n.t('远程系统网络错误: {0}', error.description || error.message || ''), { modal: true }, ...buttons);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === retry) {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
        resolve({ handled: true, action: 'retry' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else if (result === vscode.l10n.t('内网帮助')) {
        // 打开字节内网帮助页面
        const internalHelpUrl = vscode.Uri.parse('https://bytedance.feishu.cn/wiki/wikcnGBXkRZQiSZdNbA1W8z6Qlb');
        await vscode.env.openExternal(internalHelpUrl);
        resolve({ handled: true, action: 'internal-docs' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 处理系统检测超时
 */
async function handleRemoteSystemCheckTimeoutError(_error, _context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('Close Remote'); // 关闭连接
    const retry = vscode.l10n.t('Retry'); // 重试
    const visitSupportDocs = vscode.l10n.t('View Documentation'); // 查看文档
    const hint = vscode.l10n.t('The system check process timed out. You can try enabling the setting remote.SSH.enhancedCompatibilityMode or configuring your default shell to bash.'); // 系统检查过程超时。您可以尝试开启配置 remote.SSH.enhancedCompatibilityMode 或将默认 shell 配置为 bash
    const result = await vscode.window.showErrorMessage(vscode.l10n.t('System check timed out.'), { modal: true, detail: hint }, retry, visitSupportDocs, closeRemote);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === retry) {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
        resolve({ handled: true, action: 'retry' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 处理通用错误
 */
async function handleGenericError(error, context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('关闭远程连接');
    const retry = vscode.l10n.t('重试');
    const visitSupportDocs = vscode.l10n.t('帮助文档');
    // 确定使用哪个帮助文档URL
    const docsUrl = context.isWSL ?
        vscodeServerConfig.wslHelpDocUrl :
        vscodeServerConfig.sshHelpDocsUrl;
    const result = await vscode.window.showErrorMessage(vscode.l10n.t('发生错误: {0}', error.message || vscode.l10n.t('未知错误')), { modal: true }, closeRemote, retry, visitSupportDocs);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === retry) {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
        resolve({ handled: true, action: 'retry' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(docsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else {
        resolve({ handled: false });
    }
}
/**
 * 收集错误事件的工具函数
 * @param command 执行的命令
 * @param errorType 错误类型
 * @param errorMessage 错误消息
 */
function collectErrorEvent(command, errorType, errorMessage) {
    // 这里可以实现错误事件收集逻辑
    // 例如使用 tea.collect 或其他遥测方式
    try {
        // 示例实现，实际使用时需要替换为项目中的遥测实现
        console.log(`[Error Event] Command: ${command}, Type: ${errorType}, Message: ${errorMessage}`);
    }
    catch (e) {
        console.error('Failed to collect error event:', e);
    }
}
/**
 * Handle client version too old error
 */
async function handleAppVersionTooOldError(error, _context, vscodeServerConfig, resolve) {
    const closeRemote = vscode.l10n.t('Close Remote');
    const visitSupportDocs = vscode.l10n.t('View Documentation');
    const hint = error.description || vscode.l10n.t('Your client version is too old to connect to this remote server. Please upgrade trae to the latest version.');
    const result = await vscode.window.showErrorMessage(error.message || vscode.l10n.t('Client Version Too Old'), { modal: true, detail: hint }, closeRemote, visitSupportDocs);
    if (result === closeRemote) {
        await vscode.commands.executeCommand('workbench.action.remote.close');
        resolve({ handled: true, action: 'close' });
    }
    else if (result === visitSupportDocs) {
        const supportDocsUrl = vscode.Uri.parse(vscodeServerConfig.sshHelpDocsUrl);
        await vscode.env.openExternal(supportDocsUrl);
        resolve({ handled: true, action: 'docs' });
    }
    else {
        resolve({ handled: false });
    }
}
//# sourceMappingURL=diagnostics.js.map