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
exports.debugServer = debugServer;
exports.getCDNBaseURL = getCDNBaseURL;
exports.installICubeServer = installICubeServer;
exports.installCodeServerForWSL = installCodeServerForWSL;
exports.installCodeServer = installCodeServer;
exports.preCheckSystem = preCheckSystem;
const crypto = __importStar(require("crypto"));
// import * as vscode from 'vscode';
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const serverConfig_1 = require("./serverConfig");
const error_1 = require("./common/error");
// import { ILogger } from '@byted-icube/devtools-base';
const CDN_URLS = {
    public: {
        sg: 'https://lf-cdn.trae.ai/obj/trae-ai-sg/pkg/server/releases',
        us: 'https://lf-cdn.trae.ai/obj/trae-ai-us/pkg/server/releases',
        cn: 'https://lf-cdn.trae.com.cn/obj/trae-com-cn/pkg/server/releases'
    },
    private: {
        stable: 'https://cdn-tos.bytedance.net/pkg/server/releases',
        dev: 'https://cdn-tos.bytedance.net/trae-server/server/releases'
    }
};
// const DEFAULT_MARSCODE_SERVER_DOWNLOAD_URL = 'https://tosv.byted.org/obj/cloudide-vscode/server/releases/${serverApplicationQuality}/${commit}/${os}/${serverApplicationName}-${os}-${arch}.tar.gz';
// const DEFAULT_DOWNLOAD_URL_TEMPLATE = 'https://github.com/VSCodium/vscodium/releases/download/${version}.${release}/vscodium-reh-${os}-${arch}-${version}.${release}.tar.gz';
async function debugServer(debugServerPort, connectionToken) {
    return {
        exitCode: 0,
        listeningOn: debugServerPort,
        rustManagerListeningOn: 0,
        connectionToken: connectionToken,
        logFile: '',
        osReleaseId: '',
        arch: '',
        platform: '',
        tmpDir: '/tmp',
        regionDetectJson: '{}',
        downloadRetryCount: '0',
        extractRetryCount: '0',
    };
}
async function getCDNBaseURL(quality, region, useCDN, useByteCDN) {
    // 非 stable 环境
    if (quality !== 'stable') {
        // 优先走内网 dev CDN
        if (!useCDN) {
            return CDN_URLS.private.dev;
        }
        // 强制使用 CDN 时走公网中国节点
        return CDN_URLS.public.cn;
    }
    // stable 环境
    if (useByteCDN) {
        // 字节内部环境走 private stable CDN
        return CDN_URLS.private.stable;
    }
    // 默认根据 region 返回对应的公网 CDN
    return CDN_URLS.public[region] ?? CDN_URLS.public.cn;
}
async function installICubeServer(conn, serverDownloadUrlTemplate, extensionIds, envVariables, platform, useSocketPath, logger) {
    conn;
    serverDownloadUrlTemplate;
    extensionIds;
    envVariables;
    platform;
    useSocketPath;
    logger;
    const vscodeServerConfig = await (0, serverConfig_1.getVSCodeServerConfig)();
    logger?.trace('vscodeServerConfig version:', vscodeServerConfig.version);
    return {
        exitCode: 0,
        listeningOn: 9888,
        rustManagerListeningOn: 9899,
        connectionToken: '123123123',
        logFile: '',
        osReleaseId: '',
        arch: '',
        platform: '',
        tmpDir: '/tmp',
        regionDetectJson: '{}',
        downloadRetryCount: '0',
        extractRetryCount: '0',
    };
}
async function installCodeServerForWSL(wslManager, distroName, systemInfo, remoteSSHconfig, envVariables, ctx) {
    const scriptId = crypto.randomBytes(12).toString("hex");
    if (!systemInfo) {
        systemInfo = {
            platform: "linux",
            arch: "x86_64",
            serverArch: "x64",
            osVersionId: "debian",
            osReleaseId: "debian",
            glibcVersion: "2.31",
        };
    }
    const vscodeServerConfig = await (0, serverConfig_1.getVSCodeServerConfig)();
    const installOptions = {
        id: scriptId,
        version: vscodeServerConfig.version,
        commit: vscodeServerConfig.commit,
        quality: vscodeServerConfig.quality,
        release: vscodeServerConfig.release,
        serverVersion: [vscodeServerConfig.pipelineId, vscodeServerConfig.pipelineNo]
            .filter(Boolean)
            .join('_') || '',
        extensionIds: remoteSSHconfig.defaultExtensions,
        envVariables,
        useSocketPath: false,
        serverApplicationName: vscodeServerConfig.serverApplicationName,
        serverApplicationQuality: vscodeServerConfig.serverApplicationQuality,
        serverApplicationVersion: vscodeServerConfig.serverApplicationVersion,
        serverDataFolderName: vscodeServerConfig.serverDataFolderName,
        serverDownloadUrlTemplate: '',
        // 添加系统信息
        platform: systemInfo.platform,
        arch: systemInfo.arch,
        serverArch: systemInfo.serverArch,
        osReleaseId: systemInfo.osReleaseId,
        useCDN: vscodeServerConfig.useCDN,
        provider: vscodeServerConfig.provider,
        date: vscodeServerConfig.date,
        appVersion: vscodeServerConfig.appVersion,
        brandName: vscodeServerConfig.brandName,
        tronBuildVersion: vscodeServerConfig.tronBuildVersion,
        region: 'cn',
        useXzCompression: false,
        remoteAIPreferIPv6: false,
        connectionSessionId: ctx?.resolveSessionId,
        skipRemoteRegionCheck: true,
    };
    const debian10Server = systemInfo.debian10CompatibleServer || remoteSSHconfig.useDebian10CompatibleServer;
    const serverDownloadPrefix = await getServerDownloadPrefix(installOptions.quality, installOptions.commit, systemInfo.platform, "cn", installOptions.useCDN || false, false, // 这个要判断用户当前的网络，这里最好先都是走的公网
    debian10Server);
    const defaultPackageName = `${installOptions.serverApplicationName}-${systemInfo.platform}-${systemInfo.serverArch}.tar.gz`;
    installOptions.serverDownloadUrlTemplate = serverDownloadPrefix;
    installOptions.defaultPackageName = defaultPackageName;
    installOptions.pipelineId = vscodeServerConfig.pipelineId;
    installOptions.pipelineNo = vscodeServerConfig.pipelineNo;
    installOptions.serverDirPostfix = debian10Server ? "-debian10" : "";
    const installServerScript = generateWSLBashInstallScript(installOptions);
    // Fish shell does not support heredoc so let's workaround it using -c option,
    // also replace single quotes (') within the script with ('\'') as there's no quoting within single quotes, see https://unix.stackexchange.com/a/24676
    const resp = await wslManager.exec('bash', ['-c', `'${installServerScript.replace(/'/g, `'\\''`)}'`], distroName);
    const endScriptRegex = new RegExp(`${scriptId}: Server installation script done`, "m");
    const commandOutput = await Promise.race([
        resp.exitPromise.then((result) => ({
            stdout: resp.stdout,
            stderr: resp.stderr,
            exitCode: result.exitCode,
        })),
        new Promise((resolve) => {
            resp.onStdoutData((buffer) => {
                ctx?.logger?.trace("Server install command stdout:", buffer.toString("utf8"));
                if (endScriptRegex.test(buffer.toString("utf8"))) {
                    resolve({ stdout: resp.stdout, stderr: resp.stderr, exitCode: 0 });
                }
            });
        }),
    ]);
    if (commandOutput.exitCode) {
        ctx?.logger?.trace("Server install command stderr:", commandOutput.stderr);
    }
    ctx?.logger?.trace("Server install command stdout:", commandOutput.stdout);
    const resultMap = parseServerInstallOutput(commandOutput.stdout, scriptId);
    if (!resultMap) {
        throw new error_1.ServerInstallError('parse_resultMap_error', commandOutput.stderr || `Failed parsing install script output`);
    }
    const exitCode = parseInt(resultMap.exitCode, 10);
    if (exitCode !== 0) {
        throw new error_1.ServerInstallError('parse_exitCode_error', `exitCode: ${exitCode}, ${resultMap.errorMessage || 'unknown error'}`);
    }
    const listeningOn = parseInt(resultMap.listeningOn, 10);
    const rustManagerListeningOn = resultMap.rustManagerListeningOn.match(/^\d+$/)
        ? parseInt(resultMap.rustManagerListeningOn, 10)
        : resultMap.rustManagerListeningOn;
    const remoteEnvVars = Object.fromEntries(Object.entries(resultMap).filter(([key]) => envVariables.includes(key)));
    return {
        exitCode,
        listeningOn,
        rustManagerListeningOn: rustManagerListeningOn,
        connectionToken: resultMap.connectionToken,
        logFile: resultMap.logFile,
        osReleaseId: resultMap.osReleaseId,
        arch: resultMap.arch,
        platform: resultMap.platform,
        tmpDir: resultMap.tmpDir,
        regionDetectJson: resultMap.regionDetectJson,
        downloadRetryCount: resultMap.downloadRetryCount,
        extractRetryCount: resultMap.extractRetryCount,
        ...remoteEnvVars,
    };
}
async function installCodeServer(conn, region, remoteExtensionRegion, systemInfo, remoteSSHconfig, envVariables, platform, ctx) {
    const logger = ctx?.logger;
    let shell = 'powershell';
    // detect plaform and shell for windows
    if (!platform || platform === 'windows') {
        const result = await conn.exec('uname -s');
        if (result.stdout) {
            if (result.stdout.includes('windows32')) {
                platform = 'windows';
            }
            else if (result.stdout.includes('MINGW64')) {
                platform = 'windows';
                shell = 'bash';
            }
        }
        else if (result.stderr) {
            if (result.stderr.includes('FullyQualifiedErrorId : CommandNotFoundException')) {
                platform = 'windows';
            }
            if (result.stderr.includes('is not recognized as an internal or external command')) {
                platform = 'windows';
                shell = 'cmd';
            }
        }
        if (platform) {
            logger?.trace(`Detected platform: ${platform}, ${shell}`);
        }
    }
    const scriptId = crypto.randomBytes(12).toString('hex');
    const vscodeServerConfig = await (0, serverConfig_1.getVSCodeServerConfig)();
    const installOptions = {
        resolveType: 'ssh',
        id: scriptId,
        version: vscodeServerConfig.version,
        commit: vscodeServerConfig.commit,
        quality: vscodeServerConfig.quality,
        release: vscodeServerConfig.release,
        serverVersion: [vscodeServerConfig.pipelineId, vscodeServerConfig.pipelineNo]
            .filter(Boolean)
            .join('_') || '',
        extensionIds: remoteSSHconfig.defaultExtensions,
        envVariables,
        useSocketPath: remoteSSHconfig.remoteServerListenOnSocket,
        serverApplicationName: vscodeServerConfig.serverApplicationName,
        serverApplicationQuality: vscodeServerConfig.serverApplicationQuality,
        serverApplicationVersion: vscodeServerConfig.serverApplicationVersion,
        serverDataFolderName: vscodeServerConfig.serverDataFolderName,
        serverDownloadUrlTemplate: '',
        // 添加系统信息
        platform: systemInfo.platform,
        arch: systemInfo.arch,
        serverArch: systemInfo.serverArch,
        osReleaseId: systemInfo.osReleaseId,
        useCDN: vscodeServerConfig.useCDN,
        provider: vscodeServerConfig.provider,
        date: vscodeServerConfig.date,
        appVersion: vscodeServerConfig.appVersion,
        brandName: vscodeServerConfig.brandName,
        tronBuildVersion: vscodeServerConfig.tronBuildVersion,
        region: region,
        useXzCompression: remoteSSHconfig.useXzCompression,
        remoteAIPreferIPv6: remoteSSHconfig.remoteAIPreferIPv6,
        connectionSessionId: ctx?.resolveSessionId,
        remoteExtensionRegion: remoteExtensionRegion,
    };
    let commandOutput;
    if (platform === 'windows') {
        const installServerScript = generatePowerShellInstallScript(installOptions);
        logger?.trace('Server install command:', installServerScript);
        const installDir = `$HOME\\${vscodeServerConfig.serverDataFolderName}\\install`;
        const installScript = `${installDir}\\${vscodeServerConfig.commit}.ps1`;
        const endRegex = new RegExp(`${scriptId}: end`);
        // investigate if it's possible to use `-EncodedCommand` flag
        // https://devblogs.microsoft.com/powershell/invoking-powershell-with-complex-expressions-using-scriptblocks/
        let command = '';
        if (shell === 'powershell') {
            command = `md -Force ${installDir}; echo @'\n${installServerScript}\n'@ | Set-Content ${installScript}; powershell -ExecutionPolicy ByPass -File "${installScript}"`;
        }
        else if (shell === 'bash') {
            command = `mkdir -p ${installDir.replace(/\\/g, '/')} && echo '\n${installServerScript.replace(/'/g, '\'"\'"\'')}\n' > ${installScript.replace(/\\/g, '/')} && powershell -ExecutionPolicy ByPass -File "${installScript}"`;
        }
        else if (shell === 'cmd') {
            const script = installServerScript.trim()
                // remove comments
                .replace(/^#.*$/gm, '')
                // remove empty lines
                .replace(/\n{2,}/gm, '\n')
                // remove leading spaces
                .replace(/^\s*/gm, '')
                // escape double quotes (from powershell/cmd)
                .replace(/"/g, '"""')
                // escape single quotes (from cmd)
                .replace(/'/g, `''`)
                // escape redirect (from cmd)
                .replace(/>/g, `^>`)
                // escape new lines (from powershell/cmd)
                .replace(/\n/g, '\'`n\'');
            command = `powershell "md -Force ${installDir}" && powershell "echo '${script}'" > ${installScript.replace('$HOME', '%USERPROFILE%')} && powershell -ExecutionPolicy ByPass -File "${installScript.replace('$HOME', '%USERPROFILE%')}"`;
            logger?.trace('Command length (8191 max):', command.length);
            if (command.length > 8191) {
                throw new error_1.ServerInstallError('system_error', "Command line too long");
            }
        }
        else {
            throw new error_1.ServerInstallError('system_error', `Not supported shell: ${shell}`);
        }
        commandOutput = await conn.execPartial(command, (stdout) => endRegex.test(stdout));
    }
    else {
        vscodeServerConfig.internalCDNDisable;
        const internalHost = !vscodeServerConfig.internalCDNDisable && !!((systemInfo.bytedHostIP && systemInfo.bytedHostIP.length > 0) ||
            (systemInfo.bytedHostIPV6 && systemInfo.bytedHostIPV6.length > 0) ||
            (systemInfo.consulDataCenter && systemInfo.consulDataCenter.length > 0) ||
            (systemInfo.runtimeIDCName && systemInfo.runtimeIDCName.length > 0));
        const debian10Server = systemInfo.debian10CompatibleServer || remoteSSHconfig.useDebian10CompatibleServer;
        const serverDownloadPrefix = await getServerDownloadPrefix(installOptions.quality, installOptions.commit, systemInfo.platform, region, installOptions.useCDN || false, internalHost, debian10Server);
        // 构建默认的安装包名称
        const defaultPackageName = `${installOptions.serverApplicationName}-${platform}-${systemInfo.serverArch}.tar.gz`;
        installOptions.serverDownloadUrlTemplate = serverDownloadPrefix;
        installOptions.defaultPackageName = defaultPackageName;
        installOptions.pipelineId = vscodeServerConfig.pipelineId;
        installOptions.pipelineNo = vscodeServerConfig.pipelineNo;
        installOptions.serverDirPostfix = debian10Server ? "-debian10" : "";
        const installServerScript = await generateCompleteInstallScript(installOptions);
        logger?.trace('Server install command:', installServerScript);
        // Fish shell does not support heredoc so let's workaround it using -c option,
        // also replace single quotes (') within the script with ('\'') as there's no quoting within single quotes, see https://unix.stackexchange.com/a/24676
        commandOutput = await conn.execPartial(`bash -c '${installServerScript.replace(/'/g, `'\\''`)}'`, (stdout) => stdout.includes(`${scriptId}: end`));
    }
    if (commandOutput.stderr) {
        logger?.trace('Server install command stderr:', commandOutput.stderr);
    }
    logger?.trace('Server install command stdout:', commandOutput.stdout);
    const resultMap = parseServerInstallOutput(commandOutput.stdout, scriptId);
    const stepMap = parseServerInstallStepOutput(commandOutput.stdout, scriptId);
    if (!resultMap) {
        const stepError = detectServerInstallErrorFromStepMap(stepMap, commandOutput.stderr || '');
        if (stepError) {
            throw stepError;
        }
        else {
            throw new error_1.ServerInstallError('parse_resultMap_error', commandOutput.stderr || '');
        }
    }
    const exitCode = parseInt(resultMap.exitCode, 10);
    ctx?.updateCustomFields({
        downloadRetryCount: resultMap.downloadRetryCount,
        extractRetryCount: resultMap.extractRetryCount,
    });
    if (exitCode !== 0) {
        if (exitCode === 3003) {
            throw new error_1.AppVersionTooOldError();
        }
        const stepError = detectServerInstallErrorFromStepMap(stepMap, `exitCode: ${exitCode}, ${resultMap.errorMessage || 'unknown error'}`);
        if (stepError) {
            throw stepError;
        }
        else {
            throw new error_1.ServerInstallError('parse_exitCode_error', `exitCode: ${exitCode}, ${resultMap.errorMessage || 'unknown error'}`);
        }
    }
    const listeningOn = resultMap.listeningOn.match(/^\d+$/)
        ? parseInt(resultMap.listeningOn, 10)
        : resultMap.listeningOn;
    const rustManagerListeningOn = resultMap.rustManagerListeningOn.match(/^\d+$/)
        ? parseInt(resultMap.rustManagerListeningOn, 10)
        : resultMap.rustManagerListeningOn;
    const remoteEnvVars = Object.fromEntries(Object.entries(resultMap).filter(([key,]) => envVariables.includes(key)));
    return {
        exitCode,
        listeningOn,
        rustManagerListeningOn: rustManagerListeningOn,
        connectionToken: resultMap.connectionToken,
        logFile: resultMap.logFile,
        osReleaseId: resultMap.osReleaseId,
        arch: resultMap.arch,
        platform: resultMap.platform,
        tmpDir: resultMap.tmpDir,
        regionDetectJson: resultMap.regionDetectJson,
        downloadRetryCount: resultMap.downloadRetryCount,
        extractRetryCount: resultMap.extractRetryCount,
        ...remoteEnvVars
    };
}
function detectServerInstallErrorFromStepMap(stepMap, message = '') {
    if (stepMap && stepMap.trae_start) {
        if (!stepMap.server_dir) {
            // 无法创建 server 目录
            return new error_1.ServerInstallError('server_dir_error', message);
        }
        else if (!stepMap.check_region) {
            // 请检查远程主机的网络是否正常
            return new error_1.ServerInstallError('check_region_error', message);
        }
        else if (!stepMap.get_remote_version) {
            // 无法访问到 CDN，请检查远程主机的网络是否正常
            return new error_1.ServerInstallError('cdn_access_error', message);
        }
        else {
            if (stepMap.need_install_true) {
                if (!stepMap.server_download) {
                    // 下载 server 失败
                    return new error_1.ServerInstallError('server_download_error', message);
                }
                else if (!stepMap.server_extract) {
                    // 解压 server 失败
                    return new error_1.ServerInstallError('server_extract_error', message);
                }
            }
        }
        return new error_1.ServerInstallError('parse_resultMap_error', message);
    }
    return undefined;
}
async function getServerDownloadPrefix(quality, commit, platform, region, useCDN, useByteCDN, useDebian10CompatibleServer) {
    const systemPlatform = useDebian10CompatibleServer ? `${platform}-debian10` : platform;
    const baseURL = await getCDNBaseURL(quality, region, useCDN, useByteCDN);
    return new URL(`${quality}/${commit}/${systemPlatform}/`, baseURL + '/').toString();
}
function parseServerInstallStepOutput(str, scriptId) {
    const resultMap = {};
    const stepRegex = new RegExp(`${scriptId}: \\[step\\] ([\\w_]+)`, 'g');
    let match;
    // 遍历所有匹配项
    while ((match = stepRegex.exec(str)) !== null) {
        if (match[1]) {
            // 提取步骤名称并设置为 true
            resultMap[match[1]] = 'true';
        }
    }
    return Object.keys(resultMap).length > 0 ? resultMap : undefined;
    // if (str.includes(`${scriptId}: [step] trae_start`)) {
    //   resultMap['trae_start'] = 'true';
    // }
    // if (str.includes(`${scriptId}: [step] server_dir`)) {
    //   resultMap['server_dir'] = 'true';
    // }
    // if (str.includes(`${scriptId}: [step] server_download`)) {
    //   resultMap['server_download'] = 'true';
    // }
    // if (str.includes(`${scriptId}: [step] need_install_true`)) {
    //   resultMap['need_install_true'] = 'true';
    // }
    // if (str.includes(`${scriptId}: [step] get_remote_version`)) {
    //   resultMap['get_remote_version'] = 'true';
    // }
    // if (str.includes(`${scriptId}: [step] check_region`)) {
    //   resultMap['check_region'] = 'true';
    // }
    // if (str.includes(`${scriptId}: [step] server_extract`)) {
    //   resultMap['server_extract'] = 'true';
    // }
    // return resultMap;
}
function parseServerInstallOutput(str, scriptId) {
    const startResultStr = `${scriptId}: start`;
    const endResultStr = `${scriptId}: end`;
    const startResultIdx = str.indexOf(startResultStr);
    if (startResultIdx < 0) {
        return undefined;
    }
    const endResultIdx = str.indexOf(endResultStr, startResultIdx + startResultStr.length);
    if (endResultIdx < 0) {
        return undefined;
    }
    const installResult = str.substring(startResultIdx + startResultStr.length, endResultIdx);
    const resultMap = {};
    const resultArr = installResult.split(/\r?\n/);
    for (const line of resultArr) {
        const [key, value] = line.split('==');
        resultMap[key] = value;
    }
    return resultMap;
}
async function preCheckSystem(options) {
    const { enhancedCompatibilityMode, conn, wslManager, distroName, logger } = options;
    const scriptPath = path.join(__dirname, 'scripts', 'check-remote-system.sh');
    const unixScript = fs.readFileSync(scriptPath, 'utf8');
    try {
        const systemInfo = {
            platform: '',
            arch: '',
            serverArch: '',
            osReleaseId: '',
            osVersionId: '',
            glibcVersion: undefined,
            runtimeIDCName: undefined,
            consulDataCenter: undefined,
            bytedHostIP: undefined,
            bytedHostIPV6: undefined,
            region: undefined,
            downloadTool: undefined,
            decompressTool: undefined,
            noProxyByted: undefined,
        };
        let result;
        if (conn) {
            const bashOptions = enhancedCompatibilityMode ? '' : '--noprofile --norc';
            // SSHConnection 情况
            result = await conn.execPartial(`bash ${bashOptions} -c '${unixScript.replace(/'/g, "'\\''")}'`, (stdout) => {
                return stdout.includes('==check-remote-system.sh=finish==');
            });
        }
        else if (wslManager && distroName) {
            // WSLManager 情况
            const resp = await wslManager.exec('bash', ['-c', `'${unixScript.replace(/'/g, `'\\''`)}'`], distroName);
            result = await new Promise((resolve) => {
                let stdoutData = '';
                let stderrData = '';
                resp.onStdoutData((buffer) => {
                    const data = buffer.toString('utf8');
                    stdoutData += data;
                    if (data.includes('==check-remote-system.sh=finish==')) {
                        resolve({ stdout: stdoutData, stderr: stderrData });
                    }
                });
                resp.onStderrData((buffer) => {
                    stderrData += buffer.toString('utf8');
                });
                // 确保在进程结束时也能获取结果
                resp.exitPromise.then((_exitResult) => {
                    resolve({ stdout: stdoutData, stderr: stderrData });
                });
            });
        }
        else {
            // 无效的参数组合
            return systemInfo;
        }
        // 这里不用检查 stderr 了，因为 stderr 可能包含警告信息
        // if (result.stderr && !result.stderr.includes('Warning: Permanently added') && !result.stderr.includes('to the list of known hosts')) {
        //   throw new Error(vscode.l10n.t("The operating system is not supported: {0}", result.stderr));
        // }
        result.stdout.split('\n').forEach(line => {
            const [key, value] = line.split('=');
            if (key && value) {
                switch (key) {
                    case 'PLATFORM':
                        systemInfo.platform = value;
                        break;
                    case 'ARCH':
                        systemInfo.arch = value;
                        break;
                    case 'SERVER_ARCH':
                        systemInfo.serverArch = value;
                        break;
                    case 'OS_RELEASE_ID':
                        systemInfo.osReleaseId = value;
                        break;
                    case 'OS_VERSION_ID':
                        systemInfo.osVersionId = value;
                        break;
                    case 'GLIBC_VERSION':
                        systemInfo.glibcVersion = value || undefined;
                        break;
                    case 'RUNTIME_IDC_NAME':
                        systemInfo.runtimeIDCName = value || undefined;
                        break;
                    case 'CONSUL_DATACENTER':
                        systemInfo.consulDataCenter = value || undefined;
                        break;
                    case 'BYTED_HOST_IP':
                        systemInfo.bytedHostIP = value || undefined;
                        break;
                    case 'BYTED_HOST_IPV6':
                        systemInfo.bytedHostIPV6 = value || undefined;
                        break;
                    case 'REGION':
                        systemInfo.region = value || undefined;
                        break;
                    case 'DOWNLOAD_TOOL':
                        systemInfo.downloadTool = value || undefined;
                        break;
                    case 'DECOMPRESS_TOOL':
                        systemInfo.decompressTool = value || undefined;
                        break;
                    case 'NO_PROXY_BYTED':
                        systemInfo.noProxyByted = value || undefined;
                        break;
                    case 'CLOUDIDE_WORKSPACE_ID':
                        systemInfo.cloudideWorkspaceId = value || undefined;
                        break;
                }
            }
        });
        return systemInfo;
    }
    catch (error) {
        // Unix 检测失败，继续尝试 Windows 检测
        logger?.error(error);
        throw new Error(`preCheckSystem error: ${error}`);
    }
}
function generateBashInstallScript({ resolveType, id, quality, version, commit, release, extensionIds, envVariables, useSocketPath, serverApplicationName, serverApplicationQuality, serverApplicationVersion, serverDataFolderName, serverDownloadUrlTemplate, platform, arch, serverArch, osReleaseId, defaultPackageName, provider, pipelineId, pipelineNo, useCDN, date, appVersion, brandName, tronBuildVersion, serverHost, region, useXzCompression, remoteAIPreferIPv6, connectionSessionId, serverDirPostfix, remoteExtensionRegion, skipRemoteRegionCheck, installScriptContent, installServerVersion, }) {
    const logsDir = connectionSessionId ? `manager-logs/${connectionSessionId}` : `manager-logs`;
    const extensions = extensionIds.map(id => '--install-extension ' + id).join(' ');
    envVariables;
    useCDN;
    pipelineId;
    pipelineNo;
    // 环境变量设置部分
    const envSetup = `
# Server installation script

# Set environment variables
export TMP_DIR="\${XDG_RUNTIME_DIR:-"/tmp"}"
export TRAE_RESOLVE_TYPE="${resolveType ?? 'ssh'}"
export DISTRO_VERSION="${version}"
export DISTRO_COMMIT="${commit}"
export DISTRO_QUALITY="${quality}"
export DISTRO_VSCODIUM_RELEASE="${release ?? ''}"
export SERVER_APP_NAME="${serverApplicationName}"
export SERVER_APP_QUALITY="${serverApplicationQuality}"
export SERVER_APP_VERSION="${serverApplicationVersion}"
export SERVER_INITIAL_EXTENSIONS="${extensions}"
export SERVER_LISTEN_FLAG='${useSocketPath ? `--socket-path="\${TMP_DIR}/vscode-server-sock-${crypto.randomUUID()}"` : "--port=0"}'
export SERVER_DATA_DIR="\$HOME/${serverDataFolderName}"
export SERVER_LOGS_DIR="$SERVER_DATA_DIR/logs"
export MANAGER_LOGS_DIR="$SERVER_DATA_DIR/${logsDir}"
export SERVER_EXTENSIONS_DIR="$SERVER_DATA_DIR/extensions"
export SERVER_DIR="$SERVER_DATA_DIR/bin/$DISTRO_QUALITY-$DISTRO_COMMIT${serverDirPostfix || ''}"
export SERVER_SCRIPT="$SERVER_DIR/index_trae.js"
export SERVER_SCRIPT_PRODUCT="$SERVER_DIR/product.json"
export SERVER_LOGFILE="$SERVER_DATA_DIR/.$DISTRO_QUALITY-$DISTRO_COMMIT.log"
export SERVER_PIDFILE="$SERVER_DATA_DIR/.$DISTRO_QUALITY-$DISTRO_COMMIT.pid"
export SERVER_TOKENFILE="$SERVER_DATA_DIR/.$DISTRO_QUALITY-$DISTRO_COMMIT.token"
export PLATFORM="${platform || ''}"
export ARCH="${arch || ''}"
export SERVER_ARCH="${serverArch || ''}"
export OS_RELEASE_ID="${osReleaseId || ''}"
export SERVER_DOWNLOAD_PREFIX="${serverDownloadUrlTemplate}"
export SERVER_PACKAGE_NAME="${defaultPackageName}"
export SCRIPT_ID="${id}"
export ICUBE_PRODUCT_PROVIDER="${provider || ''}"
export ICUBE_PRODUCT_QUALITY="${quality || ''}"
export ICUBE_PRODUCT_BUILD_VERSION="${tronBuildVersion || ''}"
export ICUBE_PRODUCT_DATE="${date || ''}"
export ICUBE_PRODUCT_APP_VERSION="${appVersion || ''}"
export ICUBE_PRODUCT_BRAND_NAME="${brandName || ''}"
export SERVER_HOST="${serverHost || '127.0.0.1'}"
export ICUBE_REMOTE_REGION="${region || 'cn'}"
export ICUBE_REMOTE_USE_XZ_COMPRESSION="${useXzCompression ? 'true' : 'false'}"
export ICUBE_REMOTE_AIPREFER_IPV6="${remoteAIPreferIPv6 ? 'true' : 'false'}"
export TRAE_REMOTE_EXTENSION_REGION="${remoteExtensionRegion || ''}"
export TRAE_REMOTE_SKIP_REMOTE_CHECK="${skipRemoteRegionCheck ? 'true' : ''}"
export REMOTE_VERSION="${installServerVersion || ''}"
`;
    // 原有的远程下载执行函数
    const originalDownloadFunction = `
INSTALL_SCRIPT_URL="${serverDownloadUrlTemplate}install.sh"
download_and_execute() {
  local url="$1"
  local exit_code=0
  local error_msg=""

  # Try curl if available
  if command -v curl >/dev/null 2>&1; then
    echo "\${SCRIPT_ID}: [step] using_curl"

    # Check if URL is accessible
    local http_code=$(curl --retry 2 --connect-timeout 5 --head --silent --output /dev/null --write-out "%{http_code}" "$url")
    if [ "$http_code" -eq 200 ] || [ "$http_code" -eq 302 ] || [ "$http_code" -eq 301 ]; then
      echo "\${SCRIPT_ID}: [step] url_accessible"
      # Download and execute script
      curl --retry 3 --connect-timeout 10 --location --silent "$url" | bash
      exit_code=$?
    else
      error_msg="Error: Unable to access URL: $url (HTTP Status: $http_code)"
      exit_code=$http_code
    fi
  # Try wget if curl is not available
  elif command -v wget >/dev/null 2>&1; then
    echo "\${SCRIPT_ID}: [step] using_wget"

    # Check if URL is accessible
    local wget_output=$(wget --spider --tries=2 --timeout=5 --server-response "$url" 2>&1)
    local wget_status=$(echo "$wget_output" | grep -i "HTTP/" | tail -1 | awk '{print $2}')
    if [ -n "$wget_status" ] && { [ "$wget_status" -eq 200 ] || [ "$wget_status" -eq 302 ] || [ "$wget_status" -eq 301 ]; }; then
      echo "\${SCRIPT_ID}: [step] url_accessible"
      # Download and execute script
      wget --tries=3 --timeout=10 -qO- "$url" | bash
      exit_code=$?
    else
      error_msg="Error: Unable to access URL: $url (HTTP Status: $wget_status)"
      exit_code=$wget_status
    fi
  else
    # No download tool available
    error_msg="Error: Neither curl nor wget is installed on the system"
    exit_code=1
  fi

  # Handle error cases
  if [ $exit_code -ne 0 ]; then
    # If execution failed but no error message, add a generic error
    if [ ! -z "$error_msg" ]; then
      echo "\${SCRIPT_ID}: start"
      echo "exitCode==$exit_code=="
      echo "errorMessage==$error_msg=="
      echo "\${SCRIPT_ID}: end"
    fi
    return $exit_code
  fi

  return 0
}
`;
    // 如果提供了本地下载的脚本内容，则直接使用
    if (installScriptContent) {
        return `${envSetup}
# Using pre-downloaded installation script
echo "\${SCRIPT_ID}: [step] using_local_script"

# Execute the pre-downloaded script
${installScriptContent}
`;
    }
    else {
        // 否则使用原有的远程下载执行方式
        return `${envSetup}${originalDownloadFunction}

download_and_execute "$INSTALL_SCRIPT_URL"
`;
    }
}
async function generateCompleteInstallScript(options) {
    // 下载安装脚本
    const installScriptUrl = `${options.serverDownloadUrlTemplate}install.sh`;
    const installServerVersionUrl = `${options.serverDownloadUrlTemplate}version`;
    try {
        // 添加 5 秒超时设置
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10秒超时
        const [scriptResponse, versionResponse] = await Promise.all([
            fetch(installScriptUrl, { signal: controller.signal }),
            fetch(installServerVersionUrl, { signal: controller.signal })
        ]);
        clearTimeout(timeoutId); // 清除超时计时器
        if (scriptResponse.ok) {
            const installScriptContent = await scriptResponse.text();
            options.installScriptContent = installScriptContent;
        }
        else {
            console.error(`Failed to download install script: ${scriptResponse.statusText}`);
        }
        if (versionResponse.ok) {
            const versionContent = await versionResponse.text();
            if (versionContent && versionContent.trim() !== '') {
                options.installServerVersion = versionContent.trim();
                console.log(`Server version detected: ${options.installServerVersion}`);
            }
        }
    }
    catch (error) {
        if (error.name === 'AbortError') {
            console.error('Error downloading install script: Request timed out after 5 seconds');
        }
        else {
            console.error('Error downloading install script:', error);
        }
    }
    return generateBashInstallScript(options);
}
/**
 * 为 WSL 环境生成带有永久运行逻辑的安装脚本
 * 复用 generateBashInstallScript 并添加额外的监控逻辑
 */
function generateWSLBashInstallScript(options) {
    // 首先获取基础安装脚本
    const baseScript = generateBashInstallScript(options);
    // 添加额外的监控和永久运行逻辑
    const additionalScript = `

echo "\${SCRIPT_ID}: Server installation script done"


# 永久运行逻辑，确保脚本不会退出
while true; do
    # 检查服务器进程是否存在
    if [ -f "\${SERVER_PIDFILE}" ]; then
        SERVER_PID=\$(cat "\${SERVER_PIDFILE}")
        if ! ps -p \${SERVER_PID} > /dev/null; then
            echo "服务器进程已退出，尝试重启..."
            # 可以在这里添加重启逻辑
        fi
    fi

    # 休眠30秒后再次检查
    sleep 30
done
`;
    // 合并脚本
    return baseScript + additionalScript;
}
function generatePowerShellInstallScript({ id, quality, version, commit, release, extensionIds, envVariables, useSocketPath, serverApplicationName, serverDataFolderName, serverDownloadUrlTemplate }) {
    const extensions = extensionIds.map(id => '--install-extension ' + id).join(' ');
    const downloadUrl = serverDownloadUrlTemplate
        .replace(/\$\{quality\}/g, quality)
        .replace(/\$\{version\}/g, version)
        .replace(/\$\{commit\}/g, commit)
        .replace(/\$\{os\}/g, 'win32')
        .replace(/\$\{arch\}/g, 'x64')
        .replace(/\$\{release\}/g, release ?? '');
    return `
# Server installation script

$TMP_DIR="$env:TEMP\\$([System.IO.Path]::GetRandomFileName())"

$DISTRO_VERSION="${version}"
$DISTRO_COMMIT="${commit}"
$DISTRO_QUALITY="${quality}"
$DISTRO_VSCODIUM_RELEASE="${release ?? ''}"

$SERVER_APP_NAME="${serverApplicationName}"
$SERVER_INITIAL_EXTENSIONS="${extensions}"
$SERVER_LISTEN_FLAG="${useSocketPath ? `--socket-path="$TMP_DIR/vscode-server-sock-${crypto.randomUUID()}"` : '--port=0'}"
$SERVER_DATA_DIR="$(Resolve-Path ~)\\${serverDataFolderName}"
$SERVER_DIR="$SERVER_DATA_DIR\\bin\\$DISTRO_COMMIT"
$SERVER_SCRIPT="$SERVER_DIR\\bin\\$SERVER_APP_NAME.cmd"
$SERVER_LOGFILE="$SERVER_DATA_DIR\\.$DISTRO_COMMIT.log"
$SERVER_PIDFILE="$SERVER_DATA_DIR\\.$DISTRO_COMMIT.pid"
$SERVER_TOKENFILE="$SERVER_DATA_DIR\\.$DISTRO_COMMIT.token"
$SERVER_ARCH=
$SERVER_CONNECTION_TOKEN=
$SERVER_DOWNLOAD_URL=

$LISTENING_ON=
$OS_RELEASE_ID=
$ARCH=
$PLATFORM="win32"

function printInstallResults($code) {
    "${id}: start"
    "exitCode==$code=="
    "listeningOn==$LISTENING_ON=="
    "connectionToken==$SERVER_CONNECTION_TOKEN=="
    "logFile==$SERVER_LOGFILE=="
    "osReleaseId==$OS_RELEASE_ID=="
    "arch==$ARCH=="
    "platform==$PLATFORM=="
    "tmpDir==$TMP_DIR=="
    ${envVariables.map(envVar => `"${envVar}==$${envVar}=="`).join('\n')}
    "${id}: end"
}

# Check machine architecture
$ARCH=$env:PROCESSOR_ARCHITECTURE
# Use x64 version for ARM64, as it's not yet available.
if(($ARCH -eq "AMD64") -or ($ARCH -eq "IA64") -or ($ARCH -eq "ARM64")) {
    $SERVER_ARCH="x64"
}
else {
    "Error architecture not supported: $ARCH"
    printInstallResults 1
    exit 0
}

# Create installation folder
if(!(Test-Path $SERVER_DIR)) {
    try {
        ni -it d $SERVER_DIR -f -ea si
    } catch {
        "Error creating server install directory - $($_.ToString())"
        exit 1
    }

    if(!(Test-Path $SERVER_DIR)) {
        "Error creating server install directory"
        exit 1
    }
}

cd $SERVER_DIR

# Check if server script is already installed
if(!(Test-Path $SERVER_SCRIPT)) {
    del vscode-server.tar.gz

    $REQUEST_ARGUMENTS = @{
        Uri="${downloadUrl}"
        TimeoutSec=20
        OutFile="vscode-server.tar.gz"
        UseBasicParsing=$True
    }

    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

    Invoke-RestMethod @REQUEST_ARGUMENTS

    if(Test-Path "vscode-server.tar.gz") {
        tar -xf vscode-server.tar.gz --strip-components 1

        del vscode-server.tar.gz
    }

    if(!(Test-Path $SERVER_SCRIPT)) {
        "Error while installing the server binary"
        exit 1
    }
}
else {
    "Server script already installed in $SERVER_SCRIPT"
}

# Try to find if server is already running
if(Get-Process node -ErrorAction SilentlyContinue | Where-Object Path -Like "$SERVER_DIR\\*") {
    echo "Server script is already running $SERVER_SCRIPT"
}
else {
    if(Test-Path $SERVER_LOGFILE) {
        del $SERVER_LOGFILE
    }
    if(Test-Path $SERVER_PIDFILE) {
        del $SERVER_PIDFILE
    }
    if(Test-Path $SERVER_TOKENFILE) {
        del $SERVER_TOKENFILE
    }

    $SERVER_CONNECTION_TOKEN="${crypto.randomUUID()}"
    [System.IO.File]::WriteAllLines($SERVER_TOKENFILE, $SERVER_CONNECTION_TOKEN)

    $SCRIPT_ARGUMENTS="--start-server --host=127.0.0.1 $SERVER_LISTEN_FLAG $SERVER_INITIAL_EXTENSIONS --connection-token-file $SERVER_TOKENFILE --telemetry-level off --enable-remote-auto-shutdown --accept-server-license-terms *> '$SERVER_LOGFILE'"

    $START_ARGUMENTS = @{
        FilePath = "powershell.exe"
        WindowStyle = "hidden"
        ArgumentList = @(
            "-ExecutionPolicy", "Unrestricted", "-NoLogo", "-NoProfile", "-NonInteractive", "-c", "$SERVER_SCRIPT $SCRIPT_ARGUMENTS"
        )
        PassThru = $True
    }

    $SERVER_ID = (start @START_ARGUMENTS).ID

    if($SERVER_ID) {
        [System.IO.File]::WriteAllLines($SERVER_PIDFILE, $SERVER_ID)
    }
}

if(Test-Path $SERVER_TOKENFILE) {
    $SERVER_CONNECTION_TOKEN="$(cat $SERVER_TOKENFILE)"
}
else {
    "Error server token file not found $SERVER_TOKENFILE"
    printInstallResults 1
    exit 0
}

sleep -Milliseconds 500

$SELECT_ARGUMENTS = @{
    Path = $SERVER_LOGFILE
    Pattern = "Extension host agent listening on (\\d+)"
}

for($I = 1; $I -le 5; $I++) {
    if(Test-Path $SERVER_LOGFILE) {
        $GROUPS = (Select-String @SELECT_ARGUMENTS).Matches.Groups

        if($GROUPS) {
            $LISTENING_ON = $GROUPS[1].Value
            break
        }
    }

    sleep -Milliseconds 500
}

if(!(Test-Path $SERVER_LOGFILE)) {
    "Error server log file not found $SERVER_LOGFILE"
    printInstallResults 1
    exit 0
}

# Finish server setup
printInstallResults 0

if($SERVER_ID) {
    while($True) {
        if(!(gps -Id $SERVER_ID)) {
            "server died, exit"
            exit 0
        }

        sleep 30
    }
}
`;
}
//# sourceMappingURL=serverSetup.js.map