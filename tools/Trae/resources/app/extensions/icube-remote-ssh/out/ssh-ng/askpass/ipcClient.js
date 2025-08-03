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
exports.IPCClient = void 0;
const http = __importStar(require("http"));
/**
 * IPC 客户端类，用于通过命名管道或 Unix 套接字与服务器通信
 */
class IPCClient {
    /**
     * 创建一个新的 IPC 客户端
     * @param socketPath 套接字路径
     * @param handlerPath 处理程序路径
     */
    constructor(socketPath, handlerPath = '/') {
        this.socketPath = socketPath;
        this.handlerPath = handlerPath;
        if (!socketPath) {
            throw new Error('Missing socket path');
        }
    }
    /**
     * 发送请求并获取响应
     * @param request 请求数据
     * @returns 响应数据的 Promise
     */
    call(request) {
        const opts = {
            socketPath: this.socketPath,
            path: this.handlerPath,
            method: 'POST'
        };
        return new Promise((resolve, reject) => {
            const req = http.request(opts, res => {
                if (res.statusCode !== 200) {
                    return reject(new Error(`Bad status code: ${res.statusCode}`));
                }
                const chunks = [];
                res.on('data', d => chunks.push(d));
                res.on('end', () => {
                    try {
                        const responseText = Buffer.concat(chunks).toString('utf8');
                        resolve(JSON.parse(responseText));
                    }
                    catch (error) {
                        reject(new Error(`Failed to parse response: ${error}`));
                    }
                });
            });
            req.on('error', err => {
                console.error(`[IPCClient] Request error: ${err.message}`);
                reject(err);
            });
            req.write(JSON.stringify(request));
            req.end();
        });
    }
}
exports.IPCClient = IPCClient;
//# sourceMappingURL=ipcClient.js.map