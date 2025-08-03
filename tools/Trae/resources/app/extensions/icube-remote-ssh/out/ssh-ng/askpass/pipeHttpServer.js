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
exports.PipeHttpServer = exports.TcpHttpServer = exports.HttpServerBase = exports.HttpParser = void 0;
const net = __importStar(require("net"));
const events_1 = require("events");
const os = __importStar(require("os"));
/**
 * HTTP 解析器类，负责从 TCP 流中解析 HTTP 请求
 */
class HttpParser {
    /**
     * 解析 HTTP 请求
     * @param data HTTP 请求数据
     * @returns 解析结果，如果请求不完整则返回 null
     */
    static parseHttpRequest(data) {
        // 查找请求头和请求体的分隔符
        const headerEndPos = data.indexOf('\r\n\r\n');
        if (headerEndPos === -1) {
            return null; // 请求不完整
        }
        // 提取请求头
        const headerSection = data.substring(0, headerEndPos);
        const headerLines = headerSection.split('\r\n');
        // 解析请求行
        const requestLine = headerLines[0];
        const [method, url] = requestLine.split(' ');
        // 解析请求头
        const headers = {};
        for (let i = 1; i < headerLines.length; i++) {
            const line = headerLines[i];
            const colonPos = line.indexOf(':');
            if (colonPos !== -1) {
                const name = line.substring(0, colonPos).trim().toLowerCase();
                const value = line.substring(colonPos + 1).trim();
                headers[name] = value;
            }
        }
        // 提取请求体
        const bodyStart = headerEndPos + 4; // 跳过 \r\n\r\n
        // 处理不同的传输编码
        if (headers['transfer-encoding']?.toLowerCase() === 'chunked') {
            return HttpParser.parseChunkedBody(data, method, url, headers, bodyStart);
        }
        else if (headers['content-length']) {
            return HttpParser.parseContentLengthBody(data, method, url, headers, bodyStart);
        }
        else {
            // 没有请求体或者不支持的编码方式
            return {
                method,
                url,
                headers,
                parsedBody: '',
                remainingData: data.substring(bodyStart)
            };
        }
    }
    /**
     * 解析基于 Content-Length 的请求体
     */
    static parseContentLengthBody(data, method, url, headers, bodyStart) {
        const contentLength = parseInt(headers['content-length'], 10);
        const bodyContent = data.substring(bodyStart);
        // 检查是否接收到足够长度的请求体
        if (bodyContent.length < contentLength) {
            return null; // 请求体不完整
        }
        // 提取请求体和剩余数据
        const parsedBody = bodyContent.substring(0, contentLength);
        const remainingData = bodyContent.substring(contentLength);
        return {
            method,
            url,
            headers,
            parsedBody,
            remainingData
        };
    }
    /**
     * 解析分块传输编码的请求体
     */
    static parseChunkedBody(data, method, url, headers, bodyStart) {
        const bodyContent = data.substring(bodyStart);
        // 检查是否收到了结束块 (0\r\n\r\n)
        if (!bodyContent.includes('0\r\n\r\n')) {
            return null; // 请求不完整
        }
        // 解析分块编码的请求体
        const chunks = [];
        let pos = 0;
        let endPos = 0;
        while (pos < bodyContent.length) {
            // 查找块大小行结束位置
            const sizeEndPos = bodyContent.indexOf('\r\n', pos);
            if (sizeEndPos === -1)
                break;
            // 解析块大小（十六进制）
            const sizeHex = bodyContent.substring(pos, sizeEndPos).trim();
            const size = parseInt(sizeHex, 16);
            // 如果是0大小的块，表示请求结束
            if (size === 0) {
                endPos = bodyContent.indexOf('\r\n\r\n', sizeEndPos) + 4;
                break;
            }
            // 提取块内容
            const contentStart = sizeEndPos + 2; // 跳过 \r\n
            const contentEnd = contentStart + size;
            if (contentEnd > bodyContent.length) {
                return null; // 块不完整
            }
            const chunk = bodyContent.substring(contentStart, contentEnd);
            chunks.push(chunk);
            // 移动到下一个块
            pos = contentEnd + 2; // 跳过块后的 \r\n
        }
        // 合并所有块
        const parsedBody = chunks.join('');
        const remainingData = endPos > 0 ? bodyContent.substring(endPos) : '';
        return {
            method,
            url,
            headers,
            parsedBody,
            remainingData
        };
    }
}
exports.HttpParser = HttpParser;
/**
 * HTTP 服务器基类，处理 HTTP 请求的核心逻辑
 */
class HttpServerBase extends events_1.EventEmitter {
    constructor(requestHandler, logger) {
        super();
        this.requestHandler = requestHandler;
        this.logger = logger;
    }
    /**
     * 处理 socket 连接
     */
    handleConnection(socket) {
        const logger = this.logger;
        // 收集请求体
        let body = '';
        // 处理 socket 数据
        socket.on('data', async (data) => {
            this.logger?.info(`[HttpServer] received data chunk: ${data.length} bytes`);
            // 将新数据添加到已有的 body 中
            body += data.toString();
            try {
                // 检查是否有完整的 HTTP 请求
                const result = HttpParser.parseHttpRequest(body);
                if (!result) {
                    // 请求不完整，继续等待数据
                    return;
                }
                const { method, url, headers, parsedBody, remainingData } = result;
                // 创建简化的请求和响应对象
                const req = {
                    method,
                    url,
                    headers,
                    body: parsedBody
                };
                const res = {
                    statusCode: 200,
                    headers: new Map(),
                    setHeader(name, value) {
                        this.headers.set(name, value);
                    },
                    end(responseBody) {
                        try {
                            // 构建 HTTP 响应
                            const statusLine = `HTTP/1.1 ${this.statusCode} ${this.getStatusText(this.statusCode)}`;
                            const responseHeaders = Array.from(this.headers.entries())
                                .map(([name, value]) => `${name}: ${value}`)
                                .join('\r\n');
                            const content = responseBody || '';
                            const contentLength = Buffer.byteLength(content);
                            // 添加 Content-Length 头（如果没有设置）
                            if (!this.headers.has('Content-Length')) {
                                this.headers.set('Content-Length', contentLength.toString());
                            }
                            // 构建完整的 HTTP 响应
                            const httpResponse = [
                                statusLine,
                                responseHeaders,
                                `Content-Length: ${contentLength}`,
                                'Connection: close',
                                '',
                                content
                            ].join('\r\n');
                            // 发送响应
                            socket.write(httpResponse, (err) => {
                                if (err) {
                                    logger?.error('[HttpServer] 发送响应错误:', err);
                                }
                                else {
                                    logger?.info('[HttpServer] 响应已发送');
                                }
                            });
                        }
                        catch (error) {
                            logger?.error('[HttpServer] 构建响应错误:', error);
                            socket.destroy();
                        }
                    },
                    getStatusText(statusCode) {
                        const statusTexts = {
                            200: 'OK',
                            201: 'Created',
                            204: 'No Content',
                            400: 'Bad Request',
                            401: 'Unauthorized',
                            403: 'Forbidden',
                            404: 'Not Found',
                            500: 'Internal Server Error'
                        };
                        return statusTexts[statusCode] || 'Unknown';
                    }
                };
                // 调用请求处理函数
                await this.requestHandler(req, res);
                // 处理剩余数据（如果有的话）
                body = remainingData;
            }
            catch (error) {
                logger?.error('[HttpServer] 处理请求错误:', error);
                try {
                    // 发送错误响应
                    const errorResponse = [
                        'HTTP/1.1 500 Internal Server Error',
                        'Content-Type: application/json',
                        'Content-Length: 36',
                        'Connection: close',
                        '',
                        JSON.stringify({ error: 'Internal server error' })
                    ].join('\r\n');
                    socket.write(errorResponse);
                }
                catch (writeError) {
                    logger?.error('[HttpServer] 发送错误响应失败:', writeError);
                }
                body = '';
            }
        });
        // 处理错误
        socket.on('error', (err) => {
            logger?.error('[HttpServer] Socket error:', err);
            socket.destroy();
        });
        // 处理连接关闭
        socket.on('close', () => {
            logger?.trace('[HttpServer] Connection closed');
        });
    }
}
exports.HttpServerBase = HttpServerBase;
/**
 * TCP HTTP 服务器
 * 用于在所有平台上通过 TCP 处理 HTTP 请求
 */
class TcpHttpServer extends HttpServerBase {
    constructor(requestHandler, logger) {
        super(requestHandler, logger);
        this.server = net.createServer(this.handleConnection.bind(this));
    }
    /**
     * 监听指定的 TCP 端口
     * @param port TCP 端口
     */
    async listen(port) {
        this.port = port;
        return new Promise((resolve, reject) => {
            this.server.on('error', (err) => {
                this.logger?.error(`[TcpHttpServer] Failed to listen on port ${port}: ${err.message}`);
                reject(err);
            });
            this.server.listen(this.port, () => {
                this.logger?.info(`[TcpHttpServer] TCP listening on port: ${port}`);
                resolve();
            });
        });
    }
    /**
     * 关闭服务器
     */
    close() {
        return new Promise((resolve) => {
            if (!this.server) {
                resolve();
                return;
            }
            this.server.close(() => {
                this.logger?.info('[TcpHttpServer] Server closed');
                resolve();
            });
        });
    }
}
exports.TcpHttpServer = TcpHttpServer;
/**
 * Windows 命名管道 HTTP 服务器
 * 用于在 Windows 平台上通过命名管道处理 HTTP 请求
 */
class PipeHttpServer extends HttpServerBase {
    /**
     * 创建一个新的命名管道 HTTP 服务器
     * @param requestHandler 请求处理函数
     */
    constructor(requestHandler, logger) {
        super(requestHandler, logger);
        this.server = net.createServer(this.handleConnection.bind(this));
    }
    /**
     * 监听指定的命名管道路径
     * @param pipePath 命名管道路径
     */
    async listen(pipePath) {
        this.pipePath = pipePath;
        return new Promise((resolve, reject) => {
            this.server.on('error', (err) => {
                this.logger?.error(`[PipeHttpServer] Failed to listen on pipe: ${err.message}`);
                reject(err);
            });
            this.server.listen(this.pipePath, () => {
                this.logger?.info(`[PipeHttpServer] Pipe listening: ${pipePath}`);
                resolve();
            });
        });
    }
    /**
     * 关闭服务器
     */
    close() {
        return new Promise((resolve) => {
            if (!this.server) {
                resolve();
                return;
            }
            this.server.close(() => {
                this.logger?.info('[PipeHttpServer] Server closed');
                resolve();
            });
        });
    }
    /**
     * 检查当前平台是否支持命名管道
     */
    static isSupported() {
        return os.platform() === 'win32';
    }
}
exports.PipeHttpServer = PipeHttpServer;
//# sourceMappingURL=pipeHttpServer.js.map