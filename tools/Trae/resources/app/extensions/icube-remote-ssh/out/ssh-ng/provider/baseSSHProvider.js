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
exports.BaseSSHProvider = void 0;
const events_1 = require("events");
const path = __importStar(require("path"));
const net = __importStar(require("net"));
const askpass_1 = require("../askpass/askpass");
/**
 * SSH连接提供者的抽象基类
 * 实现共享的功能，如隧道管理、AskPass等
 */
class BaseSSHProvider extends events_1.EventEmitter {
    /**
     * 创建SSH连接提供者实例
     * @param config SSH连接配置
     */
    constructor(config, ctx) {
        super();
        this.tunnels = new Map();
        this.isConnectedFlag = false;
        this.askpass = null;
        this.keepAliveClient = null;
        this.extensionPath = config.extensionPath || path.dirname(path.dirname(__dirname));
        this.config = config;
        this.ctx = ctx;
    }
    /**
     * 设置AskPass
     * @returns AskPass环境变量
     */
    async setupAskPass() {
        // 如果已经有AskPass实例，先关闭它
        if (this.askpass) {
            this.askpass.cleanup();
            this.askpass = null;
        }
        // 创建 AskPass 实例
        this.askpass = new askpass_1.AskPass(this.extensionPath, this.config.uniqueId, this.ctx?.logger);
        // 转发 askpass 事件
        this.askpass.on('askpass', (event) => {
            this.emit('askpass', event);
        });
        // 设置 AskPass 并获取环境变量
        return await this.askpass.setup();
    }
    /**
     * 添加SSH隧道
     * @param config 隧道配置
     * @returns 隧道配置
     */
    async addTunnel(config) {
        if (!this.isConnectedFlag) {
            throw new Error('SSH not connected, cannot create tunnel');
        }
        const tunnelName = config.name || `${config.localPort}-${config.remotePort || 'socket'}`;
        // 如果隧道已存在，直接返回
        if (this.tunnels.has(tunnelName)) {
            return config;
        }
        try {
            await this.createPortForwardingTunnel(config, tunnelName);
            return config;
        }
        catch (error) {
            this.ctx?.logger?.error(`[SSH:Provider] Failed to create tunnel: ${error instanceof Error ? error.message : String(error)}`);
            // 尝试清理可能部分创建的隧道
            await this.closeTunnel(tunnelName);
            throw error;
        }
    }
    /**
     * 等待端口就绪
     * @param port 要检查的端口
     * @throws 如果端口检查超时
     */
    async waitForPortReady(port) {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                clearInterval(checkInterval);
                reject(new Error(`port: ${port} checkInterval timeout`));
            }, this.config.readyTimeout);
            const checkInterval = setInterval(() => {
                const testSocket = new net.Socket();
                testSocket.connect(port, '127.0.0.1', () => {
                    testSocket.end();
                    clearInterval(checkInterval);
                    clearTimeout(timeout);
                    resolve();
                });
                testSocket.on('error', () => {
                    testSocket.destroy();
                });
            }, 100);
        });
    }
    /**
     * 关闭指定隧道或所有隧道
     * @param name 隧道名称，不指定则关闭所有隧道
     */
    async closeTunnel(name) {
        if (name) {
            const tunnel = this.tunnels.get(name);
            if (tunnel) {
                try {
                    if (tunnel.process) {
                        tunnel.process.kill();
                    }
                    if (tunnel.server) {
                        await new Promise(resolve => {
                            tunnel.server.close(() => resolve());
                        });
                    }
                    this.tunnels.delete(name);
                    this.ctx?.logger?.trace(`[SSH:Provider] tunnel ${name} already closed`);
                }
                catch (error) {
                    this.ctx?.logger?.error(`[SSH:Provider] close tunnel ${name} fail:`, error);
                }
            }
        }
        else {
            const closePromises = Array.from(this.tunnels.entries()).map(async ([tunnelName, tunnel]) => {
                try {
                    if (tunnel.process) {
                        tunnel.process.kill();
                    }
                    if (tunnel.server) {
                        await new Promise(resolve => {
                            tunnel.server.close(() => resolve());
                        });
                    }
                    this.ctx?.logger?.trace(`[SSH:Provider] tunnel ${tunnelName} already closed`);
                }
                catch (error) {
                    this.ctx?.logger?.error(`[SSH:Provider] close tunnel ${tunnelName} fail:`, error);
                }
            });
            await Promise.all(closePromises);
            this.tunnels.clear();
        }
    }
    /**
  * 获取指定名称的隧道信息
  * @param name 隧道名称
  * @returns 隧道信息，如果不存在则返回undefined
  */
    getTunnel(name) {
        return this.tunnels.get(name);
    }
    /**
     * 关闭SSH连接
     */
    async close() {
        if (!this.isConnectedFlag) {
            return;
        }
        // 设置标志，防止重复调用
        const wasConnected = this.isConnectedFlag;
        this.isConnectedFlag = false;
        if (wasConnected) {
            this.emit('ssh', 'beforedisconnect');
        }
        // 清理所有资源
        await this.cleanup();
        if (wasConnected) {
            this.emit('ssh', 'disconnect');
            this.config.onClose?.({ reason: 'closed' });
        }
    }
    /**
     * 清理资源（由子类扩展）
     */
    async cleanup() {
        // 关闭所有隧道
        await this.closeTunnel();
        // 关闭AskPass
        if (this.askpass) {
            this.askpass.cleanup();
            this.askpass = null;
        }
        // 重置连接状态
        this.isConnectedFlag = false;
    }
    /**
     * 获取SOCKS代理端口
     * @returns SOCKS代理端口
     */
    getSocksPort() {
        return this.config.socksPort;
    }
    /**
     * 检查连接是否已建立
     * @returns 是否已连接
     */
    isConnected() {
        return this.isConnectedFlag;
    }
}
exports.BaseSSHProvider = BaseSSHProvider;
//# sourceMappingURL=baseSSHProvider.js.map