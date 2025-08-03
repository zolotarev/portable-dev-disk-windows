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
exports.HttpIPCClient = exports.IPCPathManager = exports.IPCPathType = void 0;
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const fs = __importStar(require("fs"));
const crypto = __importStar(require("crypto"));
const platform_1 = require("../../common/platform");
const http = __importStar(require("http"));
const url_1 = require("url");
/**
 * IPC 路径类型
 */
var IPCPathType;
(function (IPCPathType) {
    /**
     * 用于 SSH 连接的 IPC 路径
     */
    IPCPathType["SSH_CONNECTION"] = "ssh";
    /**
     * 用于 AskPass 的 IPC 路径
     */
    IPCPathType["ASK_PASS"] = "askpass";
    /**
     * 用于隧道的 IPC 路径
     */
    IPCPathType["TUNNEL"] = "tunnel";
})(IPCPathType || (exports.IPCPathType = IPCPathType = {}));
/**
 * IPC 工具类，用于生成和管理 IPC 路径。（适配 local server 用的）
 */
class IPCPathManager {
    /**
     * 生成 SSH 连接 IPC 路径
     * @param uniqueId 唯一标识符
     * @returns 生成的 SSH 连接 IPC 路径
    /**
     * 生成唯一的 IPC 路径
     * @param type IPC 路径类型
     * @param uniqueId 唯一标识符
     * @param additionalInfo 额外信息
     * @returns 生成的 IPC 路径
     */
    static async generatePath(type, uniqueId, additionalInfo = '', logger) {
        const MAX_ATTEMPTS = 10;
        let attempts = 0;
        while (attempts < MAX_ATTEMPTS) {
            attempts++;
            // 生成唯一哈希
            const baseId = `${uniqueId}-${process.pid}-${Date.now()}`;
            const hash = this.hashString(baseId + additionalInfo);
            if (platform_1.isWindows) {
                // Windows 使用命名管道，格式: \\.\pipe\trae-{type}-{hash}
                const pipePath = `\\\\.\\pipe\\trae-${type}-${hash}`;
                return pipePath;
            }
            else {
                // Unix/macOS 使用 socket 文件，格式: trae-{type}-{hash}.sock
                const socketPath = path.join(os.tmpdir(), `trae-${type}-${hash}.sock`);
                // 检查 socket 文件是否已存在
                if (fs.existsSync(socketPath)) {
                    logger?.trace(`[IPC] Socket file already exists, trying to generate a new path: ${socketPath}`);
                    continue; // 尝试下一个路径
                }
                else {
                    return socketPath; // 路径可用，返回
                }
            }
        }
        // 如果所有尝试都失败了
        throw new Error(`Failed to generate a unique IPC path after ${MAX_ATTEMPTS} attempts`);
    }
    /**
     * 生成 AskPass IPC 路径
     * @param uniqueId 唯一标识符
     * @returns 生成的 AskPass IPC 路径
     */
    static async generateAskPassPath(uniqueId, logger) {
        return this.generatePath(IPCPathType.ASK_PASS, uniqueId, undefined, logger);
    }
    /**
     * 生成 SSH 连接 IPC 路径
     * @param uniqueId 唯一标识符
     * @returns 生成的 SSH 连接 IPC 路径
     */
    static async generateSSHConnectionPath(uniqueId, logger) {
        return this.generatePath(IPCPathType.SSH_CONNECTION, uniqueId, undefined, logger);
    }
    /**
     * 生成隧道 IPC 路径
     * @param uniqueId 唯一标识符
     * @param tunnelName 隧道名称
     * @returns 生成的隧道 IPC 路径
     */
    static async generateTunnelPath(uniqueId, tunnelName, logger) {
        return this.generatePath(IPCPathType.TUNNEL, uniqueId, tunnelName, logger);
    }
    /**
     * 清理 IPC 路径
     * @param ipcPath IPC 路径
     */
    static async cleanup(ipcPath, logger) {
        try {
            if (!platform_1.isWindows && fs.existsSync(ipcPath)) {
                // Unix/macOS 平台清理 socket 文件
                fs.unlinkSync(ipcPath);
                logger?.trace(`[IPC] Socket file cleaned up: ${ipcPath}`);
            }
            // Windows 命名管道会自动清理，不需要额外操作
        }
        catch (error) {
            logger?.error(`[IPC] Failed to clean up IPC path: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * 查找可用的 TCP 端口
     * @returns 可用的 TCP 端口
     */
    static async findAvailablePort() {
        return new Promise((resolve, reject) => {
            const server = require('net').createServer();
            server.unref();
            server.on('error', reject);
            server.listen(0, () => {
                const port = server.address().port;
                server.close(() => {
                    resolve(port);
                });
            });
        });
    }
    /**
     * 对字符串进行哈希处理
     * @param input 输入字符串
     * @returns 哈希结果（32位十六进制字符）
     */
    static hashString(input) {
        return crypto.createHash('sha1').update(input).digest('hex');
    }
}
exports.IPCPathManager = IPCPathManager;
/**
 * HTTP IPC 客户端实现
 */
class HttpIPCClient {
    /**
     * 心跳失败时的回调函数
     */
    /**
     * 创建 HTTP IPC 客户端
     * @param ipcPath IPC 路径
     * @param intervalMs 心跳间隔(毫秒)
     */
    constructor(ipcPath, intervalMs = 2000, logger) {
        this.isRunning = false;
        this.ipcPath = ipcPath;
        this.intervalMs = intervalMs;
        this.logger = logger;
    }
    /**
     * 发送请求到 IPC 服务器
     * @param path 请求路径
     * @param method 请求方法
     * @param body 请求体
     * @returns 响应数据
     */
    async sendRequest(path, method = 'GET', body) {
        return new Promise((resolve, reject) => {
            // 创建请求配置
            let requestOptions;
            if (platform_1.isWindows && this.ipcPath.startsWith('\\\\')) {
                // Windows 命名管道
                requestOptions = {
                    socketPath: this.ipcPath,
                    path: path,
                    method: method,
                    headers: body ? { 'Content-Type': 'application/json' } : {},
                    timeout: 2000
                };
            }
            else if (platform_1.isWindows && this.ipcPath.startsWith('http://')) {
                // Windows HTTP
                const url = new url_1.URL(this.ipcPath);
                requestOptions = {
                    hostname: url.hostname,
                    port: parseInt(url.port),
                    path: path,
                    method: method,
                    headers: body ? { 'Content-Type': 'application/json' } : {},
                    timeout: 2000
                };
            }
            else {
                // Unix/macOS socket
                requestOptions = {
                    socketPath: this.ipcPath,
                    path: path,
                    method: method,
                    headers: body ? { 'Content-Type': 'application/json' } : {},
                    timeout: 2000
                };
            }
            const req = http.request(requestOptions, (res) => {
                let data = '';
                res.on('data', (chunk) => {
                    data += chunk.toString();
                });
                res.on('end', () => {
                    if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                        resolve(data);
                    }
                    else {
                        reject(new Error(`HTTP error: ${res.statusCode} - ${data}`));
                    }
                });
            });
            req.on('error', (err) => {
                reject(err);
            });
            req.on('timeout', () => {
                req.destroy();
                reject(new Error('Request timeout'));
            });
            if (body) {
                req.write(JSON.stringify(body));
            }
            req.end();
        });
    }
    /**
     * 开始发送心跳
     * @param callback 心跳失败时的回调函数
     */
    startKeepAlive(callback) {
        // 先停止可能存在的心跳
        this.stopKeepAlive();
        this.isRunning = true;
        // 立即发送一次心跳
        this.sendKeepAliveRequest().catch(err => {
            this.logger?.error(`[IPC] Heartbeat request failed: ${err.message}`);
            if (callback) {
                callback(err);
            }
        });
        // 定期发送心跳
        this.keepAliveInterval = setInterval(() => {
            if (!this.isRunning) {
                this.stopKeepAlive();
                return;
            }
            this.sendKeepAliveRequest().catch(err => {
                this.logger?.error(`[IPC] Heartbeat request failed: ${err.message}`);
                if (callback) {
                    callback(err);
                }
            });
        }, this.intervalMs);
    }
    /**
     * 发送心跳请求
     */
    async sendKeepAliveRequest() {
        await this.sendRequest('/delay-shutdown');
    }
    /**
     * 停止心跳
     */
    stopKeepAlive() {
        this.isRunning = false;
        if (this.keepAliveInterval) {
            clearInterval(this.keepAliveInterval);
            this.keepAliveInterval = undefined;
        }
    }
    /**
     * 关闭客户端
     */
    close() {
        this.stopKeepAlive();
    }
}
exports.HttpIPCClient = HttpIPCClient;
//# sourceMappingURL=ipc.js.map