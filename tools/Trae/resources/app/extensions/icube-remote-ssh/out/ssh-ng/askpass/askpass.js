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
exports.AskPass = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const http = __importStar(require("http"));
const events_1 = require("events");
const platform_1 = require("../../common/platform");
const ipc_1 = require("../provider/ipc");
const pipeHttpServer_1 = require("./pipeHttpServer");
/**
 * SSH AskPass 处理类
 * 负责处理 SSH 认证过程中的凭据请求
 */
class AskPass extends events_1.EventEmitter {
    /**
     * 创建 AskPass 实例
     * @param extensionPath 扩展路径
     * @param uniqueId 连接唯一标识
     */
    constructor(extensionPath, uniqueId, logger) {
        super();
        this.extensionPath = extensionPath;
        this.uniqueId = uniqueId;
        this.askpassServer = null;
        this.askpassHandlePath = '';
        this.tmpDir = '';
        this.shellScriptPath = '';
        this.logger = logger;
    }
    /**
     * 设置 SSH AskPass 处理程序
     * @returns 包含环境变量的对象
     */
    async setup() {
        // 创建一个临时目录用于存放结果文件和脚本
        this.tmpDir = path.join(os.tmpdir(), `trae-ssh-askpass-${Math.random().toString(36).substring(2, 10)}`);
        await fs.promises.mkdir(this.tmpDir, { recursive: true });
        // 根据平台选择不同的通信方式
        this.askpassHandlePath = await ipc_1.IPCPathManager.generateAskPassPath(this.uniqueId, this.logger);
        if (platform_1.isWindows) {
            // 使用 PipeHttpServer 类处理 Windows 上的命名管道 HTTP 请求
            await this.setupWindowsServer();
        }
        else {
            // Unix/macOS 使用 socket 文件
            await this.setupUnixServer();
        }
        // 创建 AskPass 脚本
        await this.createAskPassScript();
        // 返回需要设置的环境变量
        return {
            SSH_ASKPASS: this.shellScriptPath,
            SSH_ASKPASS_REQUIRE: 'force',
            DISPLAY: platform_1.isWindows ? '0' : 'dummy:0.0', // Windows 上使用不同的 DISPLAY 值
            VSCODE_SSH_ASKPASS_NODE: process.execPath,
            VSCODE_SSH_ASKPASS_MAIN: path.join(this.extensionPath, 'out', 'askpass-main.js'),
            VSCODE_SSH_ASKPASS_HANDLE: this.askpassHandlePath,
            VSCODE_SSH_ASKPASS_EXTRA_ARGS: ''
        };
    }
    /**
     * 设置 Windows 平台的 AskPass 服务器
     */
    async setupWindowsServer() {
        const pipeServer = new pipeHttpServer_1.PipeHttpServer(async (req, res) => {
            try {
                if (req.method === 'POST' && req.url === '/') {
                    // 解析请求数据
                    const data = JSON.parse(req.body);
                    const request = data.request || '';
                    this.logger?.trace(`[SSH AskPass] request: ${request}`);
                    // 获取用户凭据
                    const response = await this.promptForCredentials(request);
                    // 发送响应
                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify(response));
                }
                else {
                    res.statusCode = 404;
                    res.end();
                }
            }
            catch (error) {
                this.logger?.error('[SSH AskPass] 处理请求错误:', error);
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Internal server error' }));
            }
        });
        // 保存服务器引用以便后续关闭
        this.askpassServer = pipeServer;
        // 监听命名管道
        await pipeServer.listen(this.askpassHandlePath);
        this.logger?.info(`[SSH AskPass] Pipe listening: ${this.askpassHandlePath}`);
    }
    /**
     * 设置 Unix/macOS 平台的 AskPass 服务器
     */
    async setupUnixServer() {
        // 创建 HTTP 服务器来处理 AskPass 请求
        const httpServer = http.createServer(async (req, res) => {
            if (req.method === 'POST' && req.url === '/') {
                let body = '';
                req.on('data', chunk => {
                    body += chunk.toString();
                });
                req.on('end', async () => {
                    try {
                        const data = JSON.parse(body);
                        const request = data.request || '';
                        this.logger?.trace(`[SSH AskPass] request: ${request}`);
                        // 获取用户凭据
                        const response = await this.promptForCredentials(request);
                        res.statusCode = 200;
                        res.setHeader('Content-Type', 'application/json');
                        res.end(JSON.stringify(response));
                    }
                    catch (error) {
                        this.logger?.error('[SSH AskPass] handle error:', error);
                        res.statusCode = 500;
                        res.end(JSON.stringify({ error: 'Internal server error' }));
                    }
                });
            }
            else {
                res.statusCode = 404;
                res.end();
            }
        });
        this.askpassServer = httpServer;
        await new Promise((resolve, reject) => {
            this.askpassServer.on('error', reject);
            this.askpassServer.listen(this.askpassHandlePath, () => {
                this.logger?.info(`[SSH AskPass] Socket listening: ${this.askpassHandlePath}`);
                resolve();
            });
        });
    }
    /**
     * 创建 AskPass 脚本
     */
    async createAskPassScript() {
        // 获取 askpass-main.js 的路径
        const askpassMainPath = path.join(this.extensionPath, 'out', 'askpass-main.js');
        // 确保文件存在
        if (!fs.existsSync(askpassMainPath)) {
            this.logger?.error(`[SSH AskPass] cannot find askpass-main.js: ${askpassMainPath}`);
            throw new Error(`cannot find askpass-main.js: ${askpassMainPath}`);
        }
        this.logger?.info(`[SSH AskPass] askpass script: ${askpassMainPath}`);
        // 根据操作系统创建不同的脚本
        this.shellScriptPath = path.join(this.tmpDir, platform_1.isWindows ? 'askpass.bat' : 'askpass.sh');
        if (platform_1.isWindows) {
            // Windows 批处理脚本
            const batchScript = `@ECHO OFF
setlocal EnableExtensions

rem get unique file name
:uniqLoop
set VSCODE_SSH_ASKPASS_RESULT=%tmp%\\vscode-ssh-askpass-result-%RANDOM%.tmp
if exist "%VSCODE_SSH_ASKPASS_RESULT%" goto :uniqLoop

"${process.execPath}" "${askpassMainPath}" %*
if exist %VSCODE_SSH_ASKPASS_RESULT% (
    type "%VSCODE_SSH_ASKPASS_RESULT%"
    del %VSCODE_SSH_ASKPASS_RESULT%
)
`;
            fs.writeFileSync(this.shellScriptPath, batchScript);
        }
        else {
            // Unix/Mac shell 脚本
            const shellScript = `#!/bin/sh

VSCODE_SSH_ASKPASS_RESULT=\`mktemp\`
VSCODE_SSH_ASKPASS_RESULT="$VSCODE_SSH_ASKPASS_RESULT" "${process.execPath}" "${askpassMainPath}" "$@"
cat $VSCODE_SSH_ASKPASS_RESULT
rm $VSCODE_SSH_ASKPASS_RESULT
`;
            fs.writeFileSync(this.shellScriptPath, shellScript);
            fs.chmodSync(this.shellScriptPath, 0o755); // 设置可执行权限
        }
    }
    /**
     * 提示用户输入凭据
     * @param request SSH 请求的内容
     * @returns 用户响应
     */
    async promptForCredentials(request) {
        // 解析请求内容，确定是密码请求还是密钥密码请求
        const isPassword = request.toLowerCase().includes('password');
        const isPassphrase = request.toLowerCase().includes('passphrase');
        // 发出事件，让外部处理用户交互
        return new Promise((resolve) => {
            this.emit('askpass', {
                request,
                isPassword,
                isPassphrase,
                callback: (response) => {
                    if (response === null) {
                        resolve({ canceled: true });
                    }
                    else {
                        resolve({ response });
                    }
                }
            });
        });
    }
    /**
     * 清理资源
     */
    cleanup() {
        if (this.askpassServer) {
            // 关闭服务器
            this.askpassServer.close();
            this.askpassServer = null;
            // 尝试删除 socket 文件 (Unix/macOS)
            if (!platform_1.isWindows && this.askpassHandlePath && fs.existsSync(this.askpassHandlePath)) {
                try {
                    fs.unlinkSync(this.askpassHandlePath);
                }
                catch (error) {
                    this.logger?.error('[SSH AskPass] clean socket fail:', error);
                }
            }
        }
        // 清理临时目录
        if (this.tmpDir && fs.existsSync(this.tmpDir)) {
            try {
                fs.rmSync(this.tmpDir, { recursive: true, force: true });
            }
            catch (error) {
                this.logger?.error('[SSH AskPass] clean tmp dir fail:', error);
            }
        }
    }
}
exports.AskPass = AskPass;
//# sourceMappingURL=askpass.js.map