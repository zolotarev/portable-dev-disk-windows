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
exports.BannerNotificationService = void 0;
const vscode = __importStar(require("vscode"));
class BannerNotificationService {
    constructor(context) {
        this.activeNotifications = new Map();
        this.actionCommands = new Map();
        this.context = context;
    }
    static getInstance(context) {
        if (!BannerNotificationService.instance) {
            BannerNotificationService.instance = new BannerNotificationService(context);
        }
        return BannerNotificationService.instance;
    }
    show(options) {
        // 检查是否已经显示过
        if (!options.persistent) {
            const storageKey = `banner.${options.id}.dismissed`;
            const isDismissed = this.context.globalState.get(storageKey, false);
            if (isDismissed) {
                return;
            }
        }
        // 如果已经有相同ID的通知，先关闭
        if (this.activeNotifications.has(options.id)) {
            this.hide(options.id);
        }
        // 创建状态栏项
        const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 1000 // 高优先级，确保显示在最左侧
        );
        // 设置图标
        const icon = options.icon || 'warning';
        // 设置文本
        statusBarItem.text = `$(${icon}) ${options.message}`;
        // 设置工具提示
        statusBarItem.tooltip = options.message;
        // 设置背景颜色 (警告色)
        statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
        // 设置命令
        const commandId = `icube-remote-ssh.banner.${options.id}`;
        statusBarItem.command = commandId;
        // 注册命令
        const commandDisposable = vscode.commands.registerCommand(commandId, async () => {
            // 创建标准按钮
            const items = [];
            // 添加查看文档按钮
            if (options.documentationUrl) {
                items.push({
                    label: '$(book) 查看文档',
                    description: '打开相关文档'
                });
            }
            // 添加关闭远程连接按钮
            if (options.closeRemoteCallback) {
                items.push({
                    label: '$(debug-disconnect) 关闭远程连接',
                    description: '断开当前远程连接'
                });
            }
            // 添加自定义操作按钮
            if (options.actions && options.actions.length > 0) {
                options.actions.forEach(action => {
                    items.push({
                        label: action.label,
                        description: action.href ? '打开链接' : undefined
                    });
                });
            }
            // 如果不是持久通知，添加关闭按钮
            if (!options.persistent) {
                items.push({
                    label: `$(close) ${options.closeLabel || '不再显示'}`,
                    description: '关闭此通知'
                });
            }
            // 显示快速选择菜单
            const selected = await vscode.window.showQuickPick(items, {
                placeHolder: options.message
            });
            if (selected) {
                // 处理查看文档
                if (selected.label.includes('查看文档') && options.documentationUrl) {
                    vscode.env.openExternal(vscode.Uri.parse(options.documentationUrl));
                    return;
                }
                // 处理关闭远程连接
                if (selected.label.includes('关闭远程连接') && options.closeRemoteCallback) {
                    options.closeRemoteCallback();
                    return;
                }
                // 处理不再显示
                if (selected.label.includes(options.closeLabel || '不再显示')) {
                    if (options.onClose) {
                        options.onClose();
                    }
                    // 记住用户的选择
                    const storageKey = `banner.${options.id}.dismissed`;
                    this.context.globalState.update(storageKey, true);
                    // 关闭通知
                    this.hide(options.id);
                    return;
                }
                // 处理自定义操作
                if (options.actions) {
                    const action = options.actions.find(a => selected.label.includes(a.label));
                    if (action) {
                        if (action.href) {
                            vscode.env.openExternal(vscode.Uri.parse(action.href));
                        }
                        if (action.callback) {
                            action.callback();
                        }
                    }
                }
            }
        });
        // 存储命令
        this.actionCommands.set(options.id, commandDisposable);
        // 显示状态栏项
        statusBarItem.show();
        // 存储状态栏项
        this.activeNotifications.set(options.id, statusBarItem);
    }
    hide(id) {
        // 处理状态栏项
        const statusBarItem = this.activeNotifications.get(id);
        if (statusBarItem) {
            statusBarItem.dispose();
            this.activeNotifications.delete(id);
        }
        // 处理命令
        const commandDisposable = this.actionCommands.get(id);
        if (commandDisposable) {
            commandDisposable.dispose();
            this.actionCommands.delete(id);
        }
    }
    reset(id) {
        const storageKey = `banner.${id}.dismissed`;
        this.context.globalState.update(storageKey, false);
    }
}
exports.BannerNotificationService = BannerNotificationService;
//# sourceMappingURL=banner.js.map