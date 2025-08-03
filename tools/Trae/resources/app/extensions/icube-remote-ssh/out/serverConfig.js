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
exports.getVSCodeProductJson = getVSCodeProductJson;
exports.getVSCodeServerConfig = getVSCodeServerConfig;
exports.getRemoteSSHConfig = getRemoteSSHConfig;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
let vscodeProductJson;
async function getVSCodeProductJson() {
    if (!vscodeProductJson) {
        const productJsonStr = await fs.promises.readFile(path.join(vscode.env.appRoot, 'product.json'), 'utf8');
        vscodeProductJson = JSON.parse(productJsonStr);
    }
    return vscodeProductJson;
}
async function getVSCodeServerConfig() {
    const productJson = await getVSCodeProductJson();
    const quality = productJson.quality === 'insider' ? 'beta' : productJson.quality;
    const sshHelpDocsUrl = productJson?.iCubeApp?.sshManualUrl || "https://docs.trae.cn/docs/ssh-remote";
    const wslHelpDocUrl = productJson?.iCubeApp?.wslManualUrl || "https://docs.trae.cn/docs/wsl";
    const cloudideUserOncallUrl = productJson?.iCubeApp?.cloudideUserOncallUrl || "https://applink.larkoffice.com/client/chat/chatter/add_by_link?link_token=17cv9d22-b3b4-48f7-b091-735128adcb5c";
    const traeRemoteSSHDevConfig = vscode.workspace.getConfiguration('trae.remote-ssh.dev');
    const disableInternalCDN = traeRemoteSSHDevConfig.get('disableInternalCDN', false);
    const customQuality = traeRemoteSSHDevConfig.get('quality', '');
    const customCommit = traeRemoteSSHDevConfig.get('commit', '');
    const useCDN = traeRemoteSSHDevConfig.get('useCDN', false);
    const customDebugServerPort = traeRemoteSSHDevConfig.get('debugServerPort', -1);
    const customDebugManagerPort = traeRemoteSSHDevConfig.get('debugManagerPort', -1);
    return {
        version: vscode.version.replace('-insider', ''),
        commit: customCommit || productJson.commit,
        quality: customQuality || quality || 'dev',
        pipelineId: productJson.pipelineId || '',
        pipelineNo: productJson.pipelineNo || '',
        release: productJson.release,
        useCDN: useCDN,
        provider: productJson.provider,
        tronBuildVersion: productJson.tronBuildVersion,
        date: productJson.date,
        appVersion: productJson.appVersion,
        brandName: productJson.brandName,
        debugServerPort: customDebugServerPort,
        debugManagerPort: customDebugManagerPort,
        serverApplicationName: productJson.nameShort || 'Trae',
        // serverApplicationName: 'Trae',
        serverApplicationQuality: customQuality || productJson.serverApplicationQuality || "dev",
        serverApplicationVersion: '',
        // serverDataFolderName: productJson.serverDataFolderName,
        serverDataFolderName: vscodeProductJson.serverDataFolderName || '.trae-server',
        // serverDownloadUrlTemplate: "https://tosv.byted.org/obj/cloudide-vscode/server/releases/${serverApplicationQuality}/${commit}/${os}/${serverApplicationName}-${os}-${arch}.tar.gz", // productJson.serverDownloadUrlTemplate
        internalCDNDisable: disableInternalCDN,
        sshHelpDocsUrl: sshHelpDocsUrl,
        wslHelpDocUrl: wslHelpDocUrl,
        cloudideUserOncallUrl: cloudideUserOncallUrl,
    };
}
// 新增获取 RemoteSSHConfig 的函数
function getRemoteSSHConfig() {
    const remoteSSHconfig = vscode.workspace.getConfiguration('remote.SSH');
    return {
        serverDownloadUrlTemplate: remoteSSHconfig.get('serverDownloadUrlTemplate'),
        defaultExtensions: remoteSSHconfig.get('defaultExtensions', []),
        remotePlatformMap: remoteSSHconfig.get('remotePlatform', {}),
        remoteServerListenOnSocket: false, // 这个配置不支持，如果打开了会有问题。
        // remoteServerListenOnSocket: remoteSSHconfig.get<boolean>('remoteServerListenOnSocket', false),
        useXzCompression: remoteSSHconfig.get('useXzCompression', false),
        remoteAIPreferIPv6: remoteSSHconfig.get('remoteAIPreferIPv6', false),
        useDebian10CompatibleServer: remoteSSHconfig.get('useDebian10CompatibleServer', false),
        enhancedCompatibilityMode: remoteSSHconfig.get('enhancedCompatibilityMode', false)
    };
}
//# sourceMappingURL=serverConfig.js.map