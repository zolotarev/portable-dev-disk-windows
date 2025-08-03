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
exports.SSHConnection = void 0;
const events_1 = require("events");
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const sshConfig_1 = require("./sshConfig");
const localServerSSHProvider_1 = require("./provider/local-server/localServerSSHProvider");
const sshTypes_1 = require("./sshTypes");
/**
 * 类型安全的事件发射器
 */
class TypedEventEmitter {
    constructor() {
        this.emitter = new events_1.EventEmitter();
    }
    on(event, listener) {
        this.emitter.on(event, listener);
        return this;
    }
    off(event, listener) {
        this.emitter.off(event, listener);
        return this;
    }
    emit(event, ...args) {
        return this.emitter.emit(event, ...args);
    }
    once(event, listener) {
        this.emitter.once(event, listener);
        return this;
    }
    removeAllListeners(event) {
        this.emitter.removeAllListeners(event);
        return this;
    }
}
/**
 * SSH连接类，负责管理SSH连接和隧道
 * 基于LocalServerSSHProvider实现
 */
class SSHConnection extends TypedEventEmitter {
    /**
   * 记录连接事件
   */
    logEvent(event, details) {
        this.connectionLog.push({
            time: new Date(),
            event,
            details
        });
        this.ctx.logger?.info(`[SSH:Connection] ${event}${details ? `: ${JSON.stringify(details)}` : ''}`);
    }
    /**
   * 获取连接日志
   */
    getConnectionLog() {
        return [...this.connectionLog];
    }
    /**
   * 设置事件监听
   */
    setupEventListeners() {
        // 监听SSH事件
        this.sshProvider.on('ssh', (event) => {
            this.logEvent(`SSH:Connection event: ${event}`);
            if (event === 'connect') {
                this._connected = true;
                this.emit(sshTypes_1.SSHEventType.CONNECT);
            }
        });
        // 监听认证请求事件
        this.sshProvider.on('askpass', (event) => {
            const authType = event.isPassword ? 'password' :
                event.isPassphrase ? 'passphrase' : 'unknown';
            this.logEvent('Authentication required', {
                type: authType,
                request: event.request
            });
            // 转发认证请求事件，使用类型安全的事件
            const askPassData = {
                request: event.request,
                isPassword: event.isPassword,
                isPassphrase: event.isPassphrase,
                callback: (response) => {
                    // 处理用户取消认证的情况
                    if (response === undefined) {
                        this.ctx.logger?.info('[SSH:Connection] Authentication canceled by user');
                        this.logEvent('Authentication canceled by user', {
                            type: authType,
                            request: event.request
                        });
                        // 先关闭连接，回收资源
                        this.close('authentication canceled by user');
                        // 直接触发 exit 事件，结束连接
                        this.emit(sshTypes_1.SSHEventType.EXIT, 1, 'authentication canceled');
                    }
                    else {
                        // 正常情况下传递响应
                        event.callback(response);
                    }
                }
            };
            this.emit(sshTypes_1.AuthEventType.ASK_PASS, askPassData);
        });
        // 监听认证失败事件
        this.sshProvider.on('auth-failure', (event) => {
            this.logEvent('Authentication failed', event);
            const authFailureData = {
                message: event.message || 'Authentication failed',
                errorType: event.errorType,
                details: event.details
            };
            this.emit(sshTypes_1.AuthEventType.AUTH_FAILURE, authFailureData);
        });
        // 监听SSH进程退出
        this.sshProvider.on('exit', (code, signal) => {
            this.logEvent('SSH process exited', { code, signal });
            this.close(`process exited (code: ${code}${signal ? `, signal: ${signal}` : ''})`);
            this.emit(sshTypes_1.SSHEventType.EXIT, code, signal);
        });
        // 监听SSH错误
        this.sshProvider.on('error', (error) => {
            this.logEvent('SSH error', { message: error.message, stack: error.stack });
            this.close(`error: ${error.message}`);
            this.emit(sshTypes_1.SSHEventType.ERROR, error);
        });
    }
    /**
     * 创建SSH连接实例
     * @param config SSH连接配置
     */
    constructor(config, ctx) {
        super();
        this.tunnels = new Map();
        this._connected = false;
        this.connectionLog = [];
        this.extensionPath = config.extensionPath || path.dirname(path.dirname(__dirname));
        this.ctx = ctx;
        // 解析目标地址
        const parsedConfig = sshConfig_1.SSHConfig.parseDestination(config.dest);
        // 合并配置（优先级：命令行参数 > SSH配置文件 > 默认值）
        this.config = {
            dest: config.dest,
            host: config.host || parsedConfig.host,
            port: config.port || parsedConfig.port || 22,
            username: config.username || parsedConfig.username || os.userInfo().username,
            readyTimeout: config.readyTimeout || 30000,
            execTimeout: config.execTimeout || 15 * 60 * 1000,
            uniqueId: config.uniqueId || `${config.username || parsedConfig.username || os.userInfo().username}@${config.host || parsedConfig.host}`,
            extensionPath: this.extensionPath,
            socksPort: config.socksPort,
            onClose: config.onClose
        };
        // 创建SSH提供者
        this.sshProvider = new localServerSSHProvider_1.LocalServerSSHProvider(this.config, this.ctx);
        // 设置事件监听
        this.setupEventListeners();
    }
    /**
     * 建立SSH连接
     * @returns 当前实例
     * @throws 如果连接失败
     */
    async connect() {
        try {
            this.ctx.logger?.info('Initiating SSH connection');
            await this.sshProvider.connect();
            // 连接成功后设置为已连接状态
            this._connected = true;
            this.ctx.logger?.info('SSH:Connection connection established');
            return this;
        }
        catch (error) {
            this._connected = false;
            // 增强错误日志
            this.ctx.logger?.error(`[SSH:Connection] Connection failed: ${error instanceof Error ? error.message : String(error)}`);
            // 重新抛出错误，但添加更多上下文信息
            if (error instanceof Error) {
                error.message = `SSH:Connection connection failed(${this.config.dest}): ${error.message}`;
            }
            throw error;
        }
    }
    /**
     * 执行SSH命令
     * @param command 要执行的命令
     * @returns 命令的标准输出和错误输出
     * @throws 如果命令执行失败
     */
    async exec(command) {
        if (!this._connected) {
            throw new Error('SSH not connected');
        }
        return this.sshProvider.exec(command);
    }
    /**
     * 执行SSH命令并使用自定义测试函数检查输出
     * @param cmd 要执行的命令
     * @param tester 测试输出的函数
     * @param params 命令参数
     * @param options 额外选项
     * @returns 命令的标准输出和错误输出
     * @throws 如果命令执行失败
     */
    async execPartial(cmd, tester, params, options = {}) {
        if (!this._connected) {
            throw new Error('SSH not connected');
        }
        return this.sshProvider.execPartial(cmd, tester, params, options);
    }
    /**
     * 添加SSH隧道
     * @param config 隧道配置
     * @returns 隧道配置
     * @throws 如果隧道创建失败
     */
    async addTunnel(config) {
        if (!this._connected) {
            throw new Error('SSH not connected, cannot create tunnel');
        }
        try {
            // 使用提供者添加隧道
            const result = await this.sshProvider.addTunnel(config);
            // 保存隧道信息到本地映射（为了兼容性）
            const tunnelName = config.name || `${config.localPort}-${config.remotePort || 'socket'}`;
            const tunnelInfo = this.sshProvider.getTunnel(tunnelName);
            if (tunnelInfo) {
                this.tunnels.set(tunnelName, {
                    process: tunnelInfo.process || null,
                    server: tunnelInfo.server
                });
            }
            return result;
        }
        catch (error) {
            this.ctx.logger?.error(`[SSH:Connection] Failed to create tunnel: ${error instanceof Error ? error.message : String(error)}`);
            throw error;
        }
    }
    /**
     * 关闭指定隧道或所有隧道
     * @param name 隧道名称，不指定则关闭所有隧道
     */
    async closeTunnel(name) {
        try {
            await this.sshProvider.closeTunnel(name);
            // 清理本地隧道映射
            if (name) {
                this.tunnels.delete(name);
            }
            else {
                this.tunnels.clear();
            }
        }
        catch (error) {
            this.ctx.logger?.error(`[SSH:Connection] Failed to close tunnel: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * 关闭SSH连接
     * @param reason 关闭原因，默认为 'user closed'
     * @param skipProviderClose 是否跳过关闭 SSH 提供者（在 exit 和 error 事件中已经关闭）
     */
    async close(reason = 'user closed') {
        if (!this._connected) {
            return;
        }
        try {
            // 设置为断开连接状态
            this._connected = false;
            // 关闭所有隧道
            if (this.tunnels.size > 0) {
                this.logEvent(`Closing tunnels (${reason})`, { count: this.tunnels.size });
                await this.closeTunnel();
            }
            await this.sshProvider.close();
            // 发送断开连接事件
            this.config.onClose?.({ reason });
        }
        catch (error) {
            this.ctx.logger?.error(`[SSH:Connection] Failed to close connection: ${error instanceof Error ? error.message : String(error)}`);
            // 即使关闭失败，也设置为断开状态
            this._connected = false;
            this.config.onClose?.({ reason: 'error' });
        }
    }
    /**
     * 获取连接状态
     */
    get connected() {
        return this._connected;
    }
    /**
     * 检查连接是否已建立
     */
    isConnected() {
        return this._connected;
    }
    /**
     * 为了兼容性，添加一个获取隧道的方法
     */
    getTunnel(name) {
        return this.tunnels.get(name);
    }
    /**
     * 获取SOCKS代理端口
     */
    getSocksPort() {
        return this.sshProvider.getSocksPort();
    }
}
exports.SSHConnection = SSHConnection;
//# sourceMappingURL=sshConnection.js.map