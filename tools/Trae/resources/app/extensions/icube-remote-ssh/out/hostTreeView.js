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
exports.HostTreeDataProvider = exports.HostItem = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const sshConfig_1 = __importStar(require("./ssh/sshConfig"));
const disposable_1 = require("./common/disposable");
const commands_1 = require("./commands");
const sshDestination_1 = __importDefault(require("./ssh/sshDestination"));
const utils_1 = require("./common/utils");
// import { CONNECTION_DISCONNECT_EVENT, CONNECTION_SUCCESS_EVENT, sshEvents } from './common/event';
class HostItem {
    constructor(hostname, locations, connected) {
        this.hostname = hostname;
        this.locations = locations;
        this.connected = connected;
    }
}
exports.HostItem = HostItem;
class HostLocationItem {
    constructor(path, hostname) {
        this.path = path;
        this.hostname = hostname;
    }
}
class HostTreeDataProvider extends disposable_1.Disposable {
    constructor(locationHistory, context, remoteSSHResolver) {
        super();
        this.locationHistory = locationHistory;
        this.context = context;
        this.remoteSSHResolver = remoteSSHResolver;
        this._onDidChangeTreeData = this._register(new vscode.EventEmitter());
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this._register(vscode.commands.registerCommand('trae.openremotessh.explorer.add', () => {
            (0, commands_1.hideNotification)(this.context);
            (0, commands_1.addNewHost)(this.context);
        }));
        this._register(vscode.commands.registerCommand('trae.openremotessh.explorer.configure', () => (0, commands_1.openSSHConfigFile)()));
        this._register(vscode.commands.registerCommand('trae.openremotessh.explorer.refresh', () => this.refresh()));
        this._register(vscode.commands.registerCommand('trae.openremotessh.explorer.emptyWindowInNewWindow', e => this.openRemoteSSHWindow(e, false)));
        this._register(vscode.commands.registerCommand('trae.openremotessh.explorer.emptyWindowInCurrentWindow', e => this.openRemoteSSHWindow(e, true)));
        this._register(vscode.commands.registerCommand('trae.openremotessh.explorer.reopenFolderInNewWindow', e => {
            this.openRemoteSSHLocationWindow(e, false);
        }));
        this._register(vscode.commands.registerCommand('trae.openremotessh.explorer.reopenFolderInCurrentWindow', e => this.openRemoteSSHLocationWindow(e, true)));
        this._register(vscode.commands.registerCommand('trae.openremotessh.explorer.deleteFolderHistoryItem', e => this.deleteHostLocation(e)));
        this._register(vscode.commands.registerCommand('trae.openremotessh.explorer.deleteHostItem', (e) => {
            (0, commands_1.deleteHost)(e, this.context);
        }));
        this._register(vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration('remote.SSH.configFile')) {
                this.refresh();
            }
        }));
        this._register(vscode.workspace.onDidSaveTextDocument(e => {
            if (e.uri.fsPath === (0, sshConfig_1.getSSHConfigPath)()) {
                this.refresh();
            }
        }));
    }
    getTreeItem(element) {
        if (element instanceof HostLocationItem) {
            const label = path.posix.basename(element.path).replace(/\.code-workspace$/, ' (Workspace)');
            const treeItem = new vscode.TreeItem(label);
            treeItem.description = path.posix.dirname(element.path);
            treeItem.iconPath = new vscode.ThemeIcon('icube-ProFolder');
            treeItem.contextValue = 'trae.openremotessh.explorer.folder';
            return treeItem;
        }
        const treeItem = new vscode.TreeItem(element.hostname);
        treeItem.iconPath = new vscode.ThemeIcon('icube-RemoteHost');
        treeItem.collapsibleState = element.locations.length ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None;
        treeItem.contextValue = 'trae.openremotessh.explorer.host';
        if (element.connected) {
            treeItem.description = vscode.l10n.t('connected');
            treeItem.iconPath = new vscode.ThemeIcon('icube-RemoteHost', new vscode.ThemeColor('icube.colorSuccess'));
        }
        else {
            treeItem.iconPath = new vscode.ThemeIcon('icube-RemoteHost');
        }
        return treeItem;
    }
    async getChildren(element) {
        const currentConnection = this.remoteSSHResolver.getCurrentConnection();
        if (!element) {
            const sshConfigFile = await sshConfig_1.default.loadFromFS();
            const hosts = sshConfigFile.getAllConfiguredHosts();
            return hosts.reverse().map(hostname => new HostItem(hostname, this.locationHistory.getHistory(hostname), hostname === currentConnection?.hostname));
        }
        if (element instanceof HostItem) {
            return element.locations.map(location => new HostLocationItem(location, element.hostname));
        }
        return [];
    }
    refresh() {
        utils_1.tea.collect("icube_remote_event", {
            "action": "openremotessh.explorer.refresh"
        });
        this._onDidChangeTreeData.fire();
    }
    async deleteHostLocation(element) {
        utils_1.tea.collect("icube_remote_event", {
            "action": "openremotessh.explorer.deleteFolderHistoryItem"
        });
        await this.locationHistory.removeLocation(element.hostname, element.path);
        this.refresh();
    }
    async openRemoteSSHWindow(element, reuseWindow) {
        if (reuseWindow) {
            utils_1.tea.collect("icube_remote_event", {
                "action": "openremotessh.explorer.emptyWindowInCurrentWindow"
            });
        }
        else {
            utils_1.tea.collect("icube_remote_event", {
                "action": "openremotessh.explorer.emptyWindowInNewWindow"
            });
        }
        const sshDest = new sshDestination_1.default(element.hostname);
        (0, commands_1.openRemoteSSHWindow)(sshDest.toEncodedString(), reuseWindow);
    }
    async openRemoteSSHLocationWindow(element, reuseWindow) {
        if (reuseWindow) {
            utils_1.tea.collect("icube_remote_event", {
                "action": "openremotessh.explorer.reopenFolderInCurrentWindow"
            });
        }
        else {
            utils_1.tea.collect("icube_remote_event", {
                "action": "openremotessh.explorer.reopenFolderInNewWindow"
            });
        }
        const sshDest = new sshDestination_1.default(element.hostname);
        (0, commands_1.openRemoteSSHLocationWindow)(sshDest.toEncodedString(), element.path, reuseWindow);
    }
}
exports.HostTreeDataProvider = HostTreeDataProvider;
//# sourceMappingURL=hostTreeView.js.map