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
exports.hideNotification = hideNotification;
exports.promptOpenRemoteSSHWindow = promptOpenRemoteSSHWindow;
exports.openRemoteSSHWindow = openRemoteSSHWindow;
exports.openRemoteSSHLocationWindow = openRemoteSSHLocationWindow;
exports.addNewHost = addNewHost;
exports.getRemoveItems = getRemoveItems;
exports.updateRemoveItems = updateRemoveItems;
exports.deleteHost = deleteHost;
exports.openSSHConfigFile = openSSHConfigFile;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const fse = __importStar(require("fs-extra"));
const shellQuote = __importStar(require("shell-quote"));
// @ts-ignore
const posix_getopt_1 = __importDefault(require("posix-getopt"));
const sshOptionsMap_1 = require("./ssh/sshOptionsMap");
const authResolver_1 = require("./authResolver");
const sshConfig_1 = require("./ssh/sshConfig");
const files_1 = require("./common/files");
const sshDestination_1 = __importDefault(require("./ssh/sshDestination"));
const utils_1 = require("./common/utils");
const utils_2 = require("./common/utils");
function hideNotification(context) {
    if (!context.globalState.get('icube-remote-ssh.activated')) {
        context.globalState.update('icube-remote-ssh.activated', true);
        vscode.commands.executeCommand('workbench.remoteExplore.updateBadge', false);
    }
}
function parseCommandOptions(args, config) {
    const parser = new posix_getopt_1.default.BasicParser(":1246ab:c:e:fgi:kl:m:no:p:qstvxAB:CD:E:F:GI:J:KL:MNO:PQ:R:S:TVw:W:XYy", args, 0);
    const MAX_COUNT = 1000;
    let count = 0;
    while (true) {
        // 避免死循环
        if (count > MAX_COUNT)
            break;
        const option = parser.getopt();
        if (!option)
            break;
        if (option.option === ':') {
            throw new Error(`option -${option.optopt} need params`);
        }
        if (option.option === '?') {
            throw new Error(`unknown ${option.optopt}`);
        }
        const handler = sshOptionsMap_1.SSH_OPTIONS_MAP[option.option];
        if (handler) {
            handler(config, option.optarg);
        }
        count++;
    }
    return parser.optind();
}
function parseHostString(hostString) {
    // 尝试解析为 URL 格式
    try {
        const url = new URL(hostString);
        if (url.protocol === 'ssh:')
            return url;
    }
    catch { }
    // 解析 user@host:port 格式
    const atIndex = hostString.lastIndexOf("@");
    if (atIndex === -1) {
        return { hostname: hostString };
    }
    let hostname = hostString.slice(atIndex + 1);
    let username = hostString.slice(0, atIndex);
    // 处理用户名中的密码部分
    const userColonIndex = username.indexOf(":");
    if (userColonIndex !== -1) {
        username = username.slice(0, userColonIndex);
    }
    // 处理主机名中的端口
    const hostColonIndex = hostname.indexOf(":");
    if (hostColonIndex !== -1) {
        const port = hostname.slice(hostColonIndex + 1);
        hostname = hostname.slice(0, hostColonIndex);
        return { hostname, username, port };
    }
    return { hostname, username };
}
function sshCommandToConfig(sshCommand) {
    // 解析命令参数
    const args = shellQuote.parse(sshCommand);
    if (args[0] === 'ssh')
        args.shift();
    const config = {};
    // 处理所有参数
    for (let i = 0; i < args.length; i++) {
        // 处理选项参数
        i += parseCommandOptions(args.slice(i), config);
        // 处理主机参数
        if (i < args.length && !config.Host) {
            const { hostname, username, port } = parseHostString(args[i]);
            config.Host = hostname;
            config.HostName = hostname;
            if (!config.Port && port)
                config.Port = port;
            if (!config.User && username)
                config.User = username;
        }
    }
    if (!config.Host || !config.HostName) {
        throw new Error("ssh connection need host name");
    }
    // 重构返回对象
    const { Host, HostName, ...rest } = config;
    return { Host, HostName, ...rest };
}
async function promptOpenRemoteSSHWindow(reuseWindow) {
    const host = await vscode.window.showInputBox({
        title: 'Enter [user@]hostname[:port]'
    });
    if (!host) {
        return;
    }
    const sshDest = sshDestination_1.default.parse(host);
    openRemoteSSHWindow(sshDest.toEncodedString(), reuseWindow);
}
function openRemoteSSHWindow(host, reuseWindow) {
    vscode.commands.executeCommand('vscode.newWindow', { remoteAuthority: (0, authResolver_1.getRemoteAuthority)(host), reuseWindow });
}
function openRemoteSSHLocationWindow(host, path, reuseWindow) {
    vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.from({ scheme: 'vscode-remote', authority: (0, authResolver_1.getRemoteAuthority)(host), path }), { forceNewWindow: !reuseWindow });
}
async function addNewHost(_context) {
    utils_2.tea.collect("icube_remote_event", {
        "action": "openremotessh.explorer.add"
    });
    const sshConfigPath = (0, sshConfig_1.getSSHConfigPath)();
    if (!await (0, files_1.exists)(sshConfigPath)) {
        await fse.ensureFile(sshConfigPath);
    }
    const result = await new Promise(((resolve) => {
        const input = vscode.window.createInputBox();
        input.title = vscode.l10n.t("Enter SSH Connection Command");
        input.placeholder = vscode.l10n.t("E.g. ssh hello@xxxx.com -A");
        input.ignoreFocusOut = true,
            input.onDidAccept((() => {
                if (!input.value.trim())
                    return;
                resolve(input.value.trim());
                input.dispose();
            }));
        input.onDidHide((() => {
            resolve(false);
        }));
        input.show();
    }));
    if (result === false)
        return;
    try {
        const config = sshCommandToConfig(result);
        utils_1.logger.info('[addNewHost]', 'config' + JSON.stringify(config));
        const isExist = await fse.exists((0, sshConfig_1.getSSHConfigPath)());
        if (!isExist) {
            await fse.ensureFile((0, sshConfig_1.getSSHConfigPath)());
        }
        else {
            const isBakExist = await fse.exists((0, sshConfig_1.getSSHConfigPath)() + '.bak');
            if (isBakExist) {
                await fs.promises.rm((0, sshConfig_1.getSSHConfigPath)() + '.bak');
            }
        }
        await fs.promises.cp((0, sshConfig_1.getSSHConfigPath)(), (0, sshConfig_1.getSSHConfigPath)() + '.bak');
        const currentConfig = await (0, sshConfig_1.parseSSHConfigFromFileSkipInclude)((0, sshConfig_1.getSSHConfigPath)());
        utils_1.logger.info('[addNewHost]', 'currentConfig' + JSON.stringify(currentConfig));
        currentConfig.append(config);
        utils_1.logger.info('[addNewHost]', 'currentConfig' + JSON.stringify(currentConfig));
        await fs.promises.writeFile((0, sshConfig_1.getSSHConfigPath)(), currentConfig.toString());
        // await vscode.commands.executeCommand('vscode.open', vscode.Uri.file(sshConfigPath), { preview: false });
        utils_1.logger.info('[addNewHost]', JSON.stringify(config));
        const openConfigButton = vscode.l10n.t('Open Config');
        const connectButton = vscode.l10n.t('Connect');
        vscode.window.showInformationMessage(vscode.l10n.t('Remote host has added: {0}', config.HostName), {
            // @ts-ignore
            forceShow: true,
            timeout: 5000
        }, openConfigButton, connectButton).then((res) => {
            if (res === openConfigButton) {
                vscode.commands.executeCommand('vscode.open', vscode.Uri.file(sshConfigPath), { preview: false });
            }
            else if (res === connectButton) {
                vscode.commands.executeCommand('trae.openremotessh.explorer.emptyWindowInNewWindow', { hostname: config.HostName }, false);
            }
        });
        await vscode.commands.executeCommand('trae.openremotessh.explorer.refresh');
    }
    catch (err) {
        utils_1.logger.error('[addNewHost]', err.toString());
        vscode.window.showErrorMessage(vscode.l10n.t('SSH message parse error'), {
            //@ts-ignore
            timeout: 5000
        });
    }
}
function getRemoveItems(context) {
    return context.globalState.get('icube-remote-ssh.removeItems') || [];
}
function updateRemoveItems(context, value) {
    return context.globalState.update('icube-remote-ssh.removeItems', value);
}
async function deleteHost(element, _context) {
    utils_2.tea.collect("icube_remote_event", {
        "action": "openremotessh.explorer.delete"
    });
    const confirm = await vscode.window.showWarningMessage(vscode.l10n.t('Are you sure you want to delete host {0}?', element.hostname), { modal: true }, vscode.l10n.t('Confirm'));
    if (confirm === vscode.l10n.t('Confirm')) {
        const currentConfigs = await (0, sshConfig_1.parseSSHConfigFromFileInclude)((0, sshConfig_1.getSSHConfigPath)(), true, {});
        utils_1.logger.info('[removeHost]', JSON.stringify(currentConfigs));
        for (let key in currentConfigs) {
            const config = currentConfigs[key];
            if (config.find({
                Host: element.hostname
            })) {
                config.remove({
                    Host: element.hostname
                });
                await fs.promises.writeFile(key, config.toString());
            }
        }
        await vscode.commands.executeCommand('trae.openremotessh.explorer.refresh');
    }
}
async function openSSHConfigFile() {
    utils_2.tea.collect("icube_remote_event", {
        "action": "openremotessh.explorer.configure"
    });
    const sshConfigPath = (0, sshConfig_1.getSSHConfigPath)();
    if (!await (0, files_1.exists)(sshConfigPath)) {
        await fse.ensureFile(sshConfigPath);
    }
    vscode.commands.executeCommand('vscode.open', vscode.Uri.file(sshConfigPath));
}
//# sourceMappingURL=commands.js.map