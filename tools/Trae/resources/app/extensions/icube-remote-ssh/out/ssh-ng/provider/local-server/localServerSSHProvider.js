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
exports.LocalServerSSHProvider = void 0;
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const child_process_1 = require("child_process");
const net = __importStar(require("net"));
const ipc_1 = require("../ipc");
const fs = __importStar(require("fs"));
const crypto = __importStar(require("crypto"));
const socks_1 = require("socks");
const sshConfig_1 = require("../../sshConfig");
const baseSSHProvider_1 = require("../baseSSHProvider");
const error_1 = require("../../../common/error");
/**
 * 通过LocalServer实现的SSH连接提供者
 * 使用本地Node.js服务器作为中介来管理SSH连接
 */
class LocalServerSSHProvider extends baseSSHProvider_1.BaseSSHProvider {
    /**
     * 创建LocalServer SSH连接提供者实例
     * @param config SSH连接配置
     */
    constructor(config, ctx) {
        super(config, ctx);
        this.localServerProcess = null;
        this.connectFailed = false;
        this.connectFailedReason = null;
        this.connectionId = null;
        // 解析目标地址
        const parsedConfig = sshConfig_1.SSHConfig.parseDestination(config.dest);
        // 合并配置（优先级：命令行参数 > SSH配置文件 > 默认值）
        this.config = {
            ...this.config,
            host: config.host || parsedConfig.host,
            port: config.port || parsedConfig.port || 22,
            username: config.username || parsedConfig.username || os.userInfo().username,
            readyTimeout: config.readyTimeout || 30000,
            execTimeout: config.execTimeout || 15 * 60 * 1000,
        };
        this.config.uniqueId = this.config.uniqueId || `${this.config.username}@${this.config.host}`;
        // 生成一个随机字符串作为额外的唯一标识
        const randomId = Math.random().toString(36).substring(2, 10);
        const uniqueSocketId = `${this.config.uniqueId}-${process.pid}-${randomId}`;
        // 初始化服务器详情
        this.serverDetails = {
            serverId: this.config.uniqueId,
            sshCommand: '',
            sshArgs: this.buildSSHArgs(),
            ipcHandlePath: '',
            serverDataFolderName: '.vscode-server',
            dataFilePath: path.join(os.tmpdir(), `vscode-ssh-${uniqueSocketId}.json`)
        };
    }
    /**
     * 构建SSH命令参数
     * @returns SSH命令参数数组
     */
    buildSSHArgs() {
        // 原有的buildSSHArgs实现
        const args = [
            '-v',
            '-T', // 禁用TTY分配
            '-D', `${this.config.socksPort}`,
            '-o', 'StrictHostKeyChecking=no',
            '-o', 'UserKnownHostsFile=/dev/null',
        ];
        const sshConfigOptions = sshConfig_1.SSHConfig.getSSHConfigOptions();
        if (sshConfigOptions.configFile) {
            this.ctx?.logger?.info(`[SSH:LocalServer] Using SSH config file: ${sshConfigOptions.configFile}`);
            args.push('-F', sshConfigOptions.configFile);
        }
        if (!sshConfigOptions.enhancedCompatibilityMode) {
            // 默认不启用增强兼容性模式(enhancedCompatibilityMode=false)
            // 不启用时会添加RemoteCommand参数，可能导致使用fish等非标准shell的用户连接失败
            // 启用增强兼容性模式主要用于不支持RemoteCommand参数的远程主机
            args.push('-o', 'RemoteCommand=bash -l -c "exec bash --norc"');
            //args.push('-o', 'RemoteCommand=sh -c "exec sh"');
        }
        // 设置连接超时。【注意，有些用户的电脑 openssh 有 bug，设置多的参数反而可能导致问题，这里非必要都别设置了】
        // const timeoutSeconds = Math.floor((this.config.readyTimeout || 30000) / 1000);
        // args.push('-o', `ConnectTimeout=${timeoutSeconds}`);
        // 目标地址
        args.push(this.config.dest);
        return args;
    }
    /**
     * 获取本地服务器路径
     * @throws 如果本地服务器不存在
     */
    getLocalServerPath() {
        const localServerPath = path.join(this.extensionPath, 'out', 'localServer.js');
        if (!fs.existsSync(localServerPath)) {
            throw new Error(`Local server not found: ${localServerPath}`);
        }
        return localServerPath;
    }
    /**
     * 建立SSH连接
     * @returns 当前SSH连接实例
     * @throws 如果连接失败
     */
    async connect() {
        this.serverDetails.sshCommand = await sshConfig_1.SSHConfig.getSSHBinaryPath(this.ctx);
        this.ctx?.logger?.info(`[SSH:LocalServer] Connecting to ${this.config.dest}`);
        this.ctx?.logger?.info(`[SSH:LocalServer] Full SSH command: ${this.serverDetails.sshCommand} ${this.serverDetails.sshArgs.join(' ')}`);
        if (this.isConnectedFlag) {
            this.ctx?.logger?.info(`[SSH:LocalServer] Connection already exists to ${this.config.dest}`);
            return this;
        }
        this.emit('ssh', 'beforeconnect');
        try {
            // 启动本地服务器进程
            const localServerPath = this.getLocalServerPath();
            // 根据平台设置 IPC 处理路径
            this.serverDetails.ipcHandlePath = await ipc_1.IPCPathManager.generateSSHConnectionPath(`${this.config.uniqueId}`, this.ctx?.logger);
            // 设置 AskPass
            const askpassEnv = await this.setupAskPass();
            this.ctx?.logger?.info(`[SSH:LocalServer] AskPass environment variables set: ${JSON.stringify(askpassEnv)}`);
            // 将服务器详情写入临时文件
            if (this.serverDetails.dataFilePath) {
                fs.writeFileSync(this.serverDetails.dataFilePath, JSON.stringify({
                    ...this.serverDetails,
                    pid: process.pid,
                    env: askpassEnv // 添加环境变量到服务器详情
                }));
            }
            // 合并当前进程环境变量和 AskPass 环境变量
            const env = { ...process.env, ...askpassEnv };
            this.localServerProcess = (0, child_process_1.spawn)(process.execPath, [
                localServerPath,
                JSON.stringify(this.serverDetails)
            ], { env });
            // 处理进程输出
            this.setupProcessListeners(this.localServerProcess);
            // 等待连接建立
            try {
                // 服务器就绪，但还需要验证SSH连接是否真正建立
                // 通过执行一个简单的echo命令来测试SSH连接
                await this.waitForConnection();
            }
            catch (connectionError) {
                // 连接失败，确保清理资源
                this.ctx?.logger?.error(`[SSH:LocalServer] Connection failed during wait: ${connectionError instanceof Error ? connectionError.message : String(connectionError)}`);
                await this.cleanup();
                throw connectionError; // 重新抛出错误
            }
            // 连接建立后启动保活机制
            this.startKeepAlive();
            this.isConnectedFlag = true;
            this.emit('ssh', 'connect');
            return this;
        }
        catch (error) {
            // 增强错误日志
            this.ctx?.logger?.error(`[SSH:LocalServer] Connection failed: ${error instanceof Error ? error.message : String(error)}`);
            // 清理资源
            await this.cleanup();
            // 重新抛出错误，但添加更多上下文信息
            if (error instanceof Error) {
                error.message = `SSH connection failed(${this.config.dest}): ${error.message}`;
            }
            throw error;
        }
    }
    /**
     * 启动保活机制，定期发送请求防止连接超时
     */
    startKeepAlive() {
        // 如果已经有保活客户端，先停止它
        if (this.keepAliveClient) {
            this.keepAliveClient.stopKeepAlive();
            this.keepAliveClient = null;
        }
        // 创建新的保活客户端
        this.keepAliveClient = new ipc_1.HttpIPCClient(this.serverDetails.ipcHandlePath, 2000, this.ctx?.logger);
        // 启动保活，并设置失败回调
        this.keepAliveClient.startKeepAlive(async (err) => {
            this.ctx?.logger?.info(`[SSH:LocalServer] Keep-alive request failed: ${err.message}`);
            // 检查本地服务器进程是否仍然存在
            if (this.localServerProcess && this.isConnectedFlag) {
                // 尝试检查进程是否仍然活跃
                try {
                    // 发送信号0检查进程是否存在
                    let isAlive = false;
                    if (this.localServerProcess && typeof this.localServerProcess.pid === 'number') {
                        isAlive = process.kill(this.localServerProcess.pid, 0);
                    }
                    if (!isAlive) {
                        this.ctx?.logger?.info('[SSH:LocalServer] Local server process has exited, closing connection');
                        this.close().catch(e => this.ctx?.logger?.error(`[SSH:LocalServer] Failed to close connection: ${e instanceof Error ? e.message : String(e)}`));
                    }
                }
                catch (e) {
                    // 如果发送信号失败，进程可能已经退出
                    this.ctx?.logger?.info('[SSH:LocalServer] Unable to check local server process status, closing connection');
                    this.close().catch(e => this.ctx?.logger?.error(`[SSH:LocalServer] Failed to close connection: ${e instanceof Error ? e.message : String(e)}`));
                }
            }
        });
    }
    /**
     * 设置进程监听器
     * @param process 子进程
     */
    setupProcessListeners(process) {
        // 合并两个 stdout 监听器
        process.stdout?.on('data', (data) => {
            const output = data.toString();
            // this.ctx?.logger?.info(`[Local Server] stdout: ${output}`);
            // 检测超时信息
            if (output.includes('> Timed out')) {
                this.ctx?.logger?.info('[SSH:LocalServer] Detected local server timeout message');
                // 如果连接仍然标记为活跃，尝试关闭连接
                if (this.isConnectedFlag) {
                    this.close().catch(e => this.ctx?.logger?.error(`[SSH:LocalServer] Failed to close connection: ${e instanceof Error ? e.message : String(e)}`));
                }
            }
            else if (output.includes('Permission denied')) {
                // 针对内场 kerberos 专门给个提示
                if (output.includes('Permission denied (gssapi-with-mic)')) {
                    // 检测到鉴权失败，立即抛出错误
                    const errorMessage = 'kerberos 鉴权失败，请先在终端执行 kinit 命令进行认证';
                    this.ctx?.logger?.error(`[SSH:LocalServer] ${errorMessage}: ${output}`);
                    // 发出鉴权失败事件
                    this.emit('auth-failure', {
                        message: errorMessage,
                        details: output,
                        errorType: 'PermissionDenied'
                    });
                }
                else {
                    // 检测到鉴权失败，立即抛出错误
                    const errorMessage = 'Authentication failed, please check your credentials';
                    this.ctx?.logger?.error(`[SSH:LocalServer] ${errorMessage}: ${output}`);
                    // 发出鉴权失败事件
                    this.emit('auth-failure', {
                        message: errorMessage,
                        details: output,
                        errorType: 'PermissionDenied'
                    });
                }
                this.connectFailed = true;
                // 关闭连接
                this.close().catch(e => this.ctx?.logger?.error(`[SSH:LocalServer] Failed to close connection: ${e instanceof Error ? e.message : String(e)}`));
            }
        });
        process.stderr?.on('data', (data) => {
            const output = data.toString();
            // this.ctx?.logger?.info(`[Local Server] stderr: ${output}`);
            // 检测鉴权失败信息
            if (output.includes('Permission denied')) {
                const permissionDeniedRegex = /(Permission denied[^:\n]*):?\s*(.*)/i;
                const match = permissionDeniedRegex.exec(output);
                const errorMessage = match ? match[0] : 'Authentication failed, please check your credentials';
                this.ctx?.logger?.error(`[SSH:LocalServer] ${errorMessage}: ${output}`);
                // 发出鉴权失败事件
                this.emit('auth-failure', {
                    message: errorMessage,
                    details: output,
                    errorType: 'PermissionDenied'
                });
                this.connectFailed = true;
                // 关闭连接
                this.close().catch(e => this.ctx?.logger?.error(`[SSH:LocalServer] Failed to close connection: ${e instanceof Error ? e.message : String(e)}`));
            }
        });
        process.on('error', (err) => {
            this.ctx?.logger?.error('[SSH:LocalServer] process error:', err);
            this.emit('error', err);
            // 标记连接失败
            this.connectFailed = true;
            this.connectFailedReason = err.message;
            // 确保资源被清理
            this.cleanup().catch(e => this.ctx?.logger?.error(`[SSH:LocalServer] Failed to cleanup after process error: ${e instanceof Error ? e.message : String(e)}`));
            this.emit('error', err);
        });
        process.on('exit', (code, signal) => {
            if (code !== 0) {
                this.ctx?.logger?.error(`[SSH:LocalServer] process exit: code=${code}${signal ? `, signal=${signal}` : ''}`);
            }
            // 标记连接已断开
            this.isConnectedFlag = false;
            // 确保资源被清理
            this.cleanup().catch(e => this.ctx?.logger?.error(`[SSH:LocalServer] Failed to cleanup after process exit: ${e instanceof Error ? e.message : String(e)}`));
            // 触发exit事件，确保传递退出信息给 sshConnection
            this.emit('exit', code, signal);
        });
    }
    /**
     * 等待连接建立
     * @throws 如果连接超时或失败
     */
    async waitForConnection() {
        return new Promise((resolve, reject) => {
            if (!this.localServerProcess) {
                return reject(new Error('localServerProcess is not set'));
            }
            let isFirstCheck = true;
            let checkCount = 0;
            const MAX_CHECKS = 50; // 最多尝试50次
            let isRejected = false;
            let timeout = null;
            let scriptExecuted = false;
            // 生成唯一的连接ID
            this.connectionId = crypto.randomBytes(6).toString('hex');
            // 创建临时客户端用于检查服务器
            const client = new ipc_1.HttpIPCClient(this.serverDetails.ipcHandlePath, 0, this.ctx?.logger);
            // 统一的资源清理函数
            const cleanup = () => {
                if (timeout) {
                    clearTimeout(timeout);
                    timeout = null;
                }
                client.close();
            };
            // 统一的拒绝处理函数
            const rejectWithCleanup = (error) => {
                if (isRejected)
                    return; // 防止多次拒绝
                isRejected = true;
                cleanup();
                reject(error);
            };
            // 创建并执行远程脚本
            const executeRemoteScript = () => {
                if (!this.localServerProcess || scriptExecuted)
                    return;
                scriptExecuted = true;
                // 创建远程执行脚本 - 不再获取子shell PID
                const script = `
#!/bin/sh
echo "ready: ${this.connectionId}"
uname -a
echo "$SHELL"
echo "${this.connectionId}: running"
`;
                // 发送脚本到远程执行
                this.localServerProcess.stdin?.write(`${script}\n`);
                // 设置输出处理器来验证连接
                const stdoutHandler = (data) => {
                    const output = data.toString();
                    // this.ctx?.logger?.info(`[SSH:RemoteScript] ${output}`);
                    // 检查脚本是否已完成运行
                    if (output.includes(`${this.connectionId}: running`)) {
                        // 脚本已成功运行，可以移除监听器
                        if (this.localServerProcess) {
                            this.localServerProcess.stdout?.removeListener('data', stdoutHandler);
                        }
                        // 连接已验证
                        cleanup();
                        resolve();
                    }
                };
                // 添加输出监听器
                this.localServerProcess.stdout?.on('data', stdoutHandler);
            };
            // 检查服务器是否已经可用
            const checkServer = () => {
                // 如果已经被拒绝，不再继续检查
                if (isRejected)
                    return;
                // 如果连接已经失败，不再继续检查
                if (this.connectFailed) {
                    return rejectWithCleanup(new error_1.SshConnectionFailedError(this.connectFailedReason || 'SSH connection failed'));
                }
                // 如果是第一次检查，给进程一点启动时间
                if (isFirstCheck) {
                    isFirstCheck = false;
                    setTimeout(checkServer, 500);
                    return;
                }
                // 检查次数限制
                checkCount++;
                if (checkCount > MAX_CHECKS) {
                    return rejectWithCleanup(new error_1.SshOperationTimeoutError(`SSH:waitForConnection timeout> ${this.config.readyTimeout}ms`));
                }
                // 发送请求检查服务器是否就绪
                client.sendRequest('/delay-shutdown')
                    .then(() => {
                    // 服务器就绪，执行远程脚本
                    this.ctx?.logger?.info('[SSH:LocalServer] localServerProcess is ready, executing remote script');
                    executeRemoteScript();
                })
                    .catch(() => {
                    // 连接失败，继续等待或拒绝
                    if (this.connectFailed) {
                        // 已经失败了，可以直接返回
                        rejectWithCleanup(new error_1.SshConnectionFailedError(this.connectFailedReason || 'SSH connection failed'));
                    }
                    else {
                        // 继续尝试
                        this.ctx?.logger?.trace(`[SSH:LocalServer] waiting localServerProcess (${checkCount}/${MAX_CHECKS})`);
                        setTimeout(checkServer, 200);
                    }
                });
            };
            // 设置进程事件监听
            this.localServerProcess.once('error', (err) => {
                rejectWithCleanup(err);
            });
            this.localServerProcess.once('exit', (code, signal) => {
                const exitMessage = `SSH:waitForConnection process exit: ${code !== null ? code : 'unknown'}${signal ? `, 信号: ${signal}` : ''}`;
                rejectWithCleanup(new Error(exitMessage));
            });
            // 设置超时
            timeout = setTimeout(() => {
                rejectWithCleanup(new error_1.SshOperationTimeoutError(`SSH:waitForConnection timeout> ${this.config.readyTimeout}ms`));
            }, this.config.readyTimeout);
            // 开始检查服务器
            checkServer();
        });
    }
    /**
     * 执行SSH命令
     * @param command 要执行的命令
     * @returns 命令的标准输出和错误输出
     * @throws 如果命令执行失败
     */
    async exec(command) {
        if (!this.localServerProcess || !this.isConnectedFlag) {
            throw new Error('SSH not connected');
        }
        // 执行命令前发送保活请求
        if (this.keepAliveClient) {
            await this.keepAliveClient.sendRequest('/delay-shutdown').catch(err => {
                this.ctx?.logger?.info(`[SSH:LocalServer] Keep-alive request before command execution failed: ${err instanceof Error ? err.message : String(err)}`);
            });
        }
        return new Promise((resolve, reject) => {
            if (!this.localServerProcess) {
                return reject(new Error('SSH connection not established'));
            }
            let stdout = '';
            let stderr = '';
            let commandTimeout;
            let isResolved = false;
            // 创建一次性的stdout监听器
            const stdoutHandler = (data) => {
                const chunk = data.toString();
                stdout += chunk;
                this.ctx?.logger?.trace(`[SSH:Exec] stdout: ${chunk}`);
            };
            // 创建一次性的stderr监听器
            const stderrHandler = (data) => {
                const chunk = data.toString();
                stderr += chunk;
                this.ctx?.logger?.trace(`[SSH:Exec] stderr: ${chunk}`);
            };
            // 清理函数
            const cleanup = () => {
                clearTimeout(commandTimeout);
                if (this.localServerProcess) {
                    this.localServerProcess.stdout?.removeListener('data', stdoutHandler);
                    this.localServerProcess.stderr?.removeListener('data', stderrHandler);
                }
            };
            // 设置超时
            commandTimeout = setTimeout(() => {
                if (!isResolved) {
                    cleanup();
                    reject(new Error(`Command timed out: ${command}`));
                }
            }, this.config.execTimeout || 15 * 60 * 1000); // 默认15分钟超时
            // 添加监听器
            this.localServerProcess.stdout?.on('data', stdoutHandler);
            this.localServerProcess.stderr?.on('data', stderrHandler);
            // 直接向SSH会话发送命令
            this.localServerProcess.stdin?.write(`${command}\n`);
            this.localServerProcess.stdin?.write(`echo "COMMAND_EXECUTION_COMPLETED_$?"\n`);
            // 检查命令是否完成的监听器
            const completionChecker = (data) => {
                const chunk = data.toString();
                stdout += chunk;
                // 检查是否包含结束标记
                const match = chunk.match(/COMMAND_EXECUTION_COMPLETED_(\d+)/);
                if (match) {
                    const exitCode = parseInt(match[1], 10);
                    cleanup();
                    this.localServerProcess?.stdout?.removeListener('data', completionChecker);
                    isResolved = true;
                    if (exitCode === 0) {
                        // 移除结束标记行
                        stdout = stdout.replace(/COMMAND_EXECUTION_COMPLETED_\d+\r?\n?/, '');
                        resolve({ stdout, stderr });
                    }
                    else {
                        reject(new Error(`Command failed with exit code ${exitCode}: ${stderr || stdout}`));
                    }
                }
            };
            // 添加完成检查监听器
            this.localServerProcess.stdout?.on('data', completionChecker);
        });
    }
    async execPartial(cmd, tester, params, options) {
        if (!this.localServerProcess || !this.isConnectedFlag) {
            throw new Error('SSH not connected');
        }
        // 构建完整命令
        const command = cmd + (Array.isArray(params) ? ' ' + params.join(' ') : '');
        // 执行命令前发送保活请求
        if (this.keepAliveClient) {
            await this.keepAliveClient.sendRequest('/delay-shutdown').catch(err => {
                this.ctx?.logger?.info(`[SSH:LocalServer] Keep-alive request before command execution failed: ${err instanceof Error ? err.message : String(err)}`);
            });
        }
        return new Promise((resolve, reject) => {
            if (!this.localServerProcess) {
                return reject(new Error('SSH connection not established'));
            }
            let stdout = '';
            let stderr = '';
            let commandTimeout;
            let isResolved = false;
            // 创建stdout监听器
            const stdoutHandler = (data) => {
                const chunk = data.toString();
                stdout += chunk;
                // 记录命令输出到日志
                this.ctx?.logger?.info(`[SSH:ExecPartial] stdout: ${chunk}`);
                // 使用测试函数检查输出
                if (tester(stdout, stderr)) {
                    cleanup();
                    isResolved = true;
                    resolve({ stdout, stderr });
                }
            };
            // 创建stderr监听器
            const stderrHandler = (data) => {
                const chunk = data.toString();
                stderr += chunk;
                // 记录命令输出到日志
                this.ctx?.logger?.info(`[SSH:ExecPartial] stderr: ${chunk}`);
                // 使用测试函数检查输出
                if (tester(stdout, stderr)) {
                    cleanup();
                    isResolved = true;
                    resolve({ stdout, stderr });
                }
            };
            // 清理函数
            const cleanup = () => {
                clearTimeout(commandTimeout);
                if (this.localServerProcess) {
                    this.localServerProcess.stdout?.removeListener('data', stdoutHandler);
                    this.localServerProcess.stderr?.removeListener('data', stderrHandler);
                }
            };
            // 设置超时
            const timeout = options?.timeout || this.config.execTimeout || 15 * 60 * 1000;
            commandTimeout = setTimeout(() => {
                if (!isResolved) {
                    cleanup();
                    this.ctx?.logger?.error(`[SSH:ExecPartial] Command timed out: ${command}`);
                    reject(new error_1.SshOperationTimeoutError(`Connection timed out: ${timeout}ms`));
                }
            }, timeout);
            // 添加监听器
            this.localServerProcess.stdout?.on('data', stdoutHandler);
            this.localServerProcess.stderr?.on('data', stderrHandler);
            // 直接向SSH会话发送命令
            this.localServerProcess.stdin?.write(`${command}\n`);
            // 记录日志
            this.ctx?.logger?.info(`[SSH:ExecPartial] Executing command: ${command}`);
        });
    }
    /**
     * 创建端口转发隧道
     * @param config 隧道配置
     * @param tunnelName 隧道名称
     */
    async createPortForwardingTunnel(config, tunnelName) {
        // 查找SOCKS代理端口
        const socksPort = this.findSocksPort();
        if (!socksPort) {
            throw new Error('SOCKS proxy port not found');
        }
        // 如果是SOCKS代理，直接返回
        if (config.socks) {
            return;
        }
        // 使用SOCKS代理创建端口转发
        await this.createPortForwardingViaSocks(socksPort, config, tunnelName);
    }
    /**
     * 使用SOCKS代理创建端口转发
     * @param socksPort SOCKS代理端口
     * @param config 隧道配置
     * @param tunnelName 隧道名称
     */
    async createPortForwardingViaSocks(socksPort, config, tunnelName) {
        // 创建一个本地服务器监听 config.localPort
        const server = net.createServer((clientSocket) => {
            this.ctx?.logger?.trace(`[SSH Tunnel] New connection on port ${config.localPort}`);
            // 通过SOCKS代理连接到远程地址和端口
            socks_1.SocksClient.createConnection({
                proxy: {
                    host: '127.0.0.1',
                    port: socksPort,
                    type: 5 // SOCKS5
                },
                destination: {
                    host: config.remoteAddr || '127.0.0.1',
                    port: config.remotePort || 0
                },
                command: 'connect'
            }).then(info => {
                const socksSocket = info.socket;
                this.ctx?.logger?.trace(`[SSH Tunnel] SOCKS connected to ${config.remoteAddr}:${config.remotePort}`);
                // 双向转发数据
                clientSocket.pipe(socksSocket);
                socksSocket.pipe(clientSocket);
                // 处理错误和关闭事件
                socksSocket.on('error', (err) => {
                    this.ctx?.logger?.error(`[SSH Tunnel] SOCKS socket error: ${err.message}`);
                    clientSocket.destroy();
                });
                clientSocket.on('error', (err) => {
                    this.ctx?.logger?.error(`[SSH Tunnel] Client socket error: ${err.message}`);
                    socksSocket.destroy();
                });
                socksSocket.on('close', () => {
                    clientSocket.end();
                });
                clientSocket.on('close', () => {
                    socksSocket.end();
                });
            }).catch(err => {
                this.ctx?.logger?.error(`[SSH Tunnel] SOCKS connection error: ${err.message}`);
                clientSocket.destroy();
            });
        });
        // 监听指定端口
        server.listen(config.localPort, '127.0.0.1');
        // 保存隧道信息
        this.tunnels.set(tunnelName, {
            server: server,
            process: null
        });
        // 等待端口就绪
        await this.waitForPortReady(config.localPort);
    }
    /**
     * 查找SOCKS代理端口
     * @returns SOCKS代理端口，如果未找到则返回undefined
     */
    findSocksPort() {
        // 首先检查配置中的端口
        if (this.config.socksPort) {
            return this.config.socksPort;
        }
        // 然后检查SSH参数中的端口
        for (let i = 0; i < this.serverDetails.sshArgs.length; i++) {
            if (this.serverDetails.sshArgs[i] === '-D' && i + 1 < this.serverDetails.sshArgs.length) {
                const port = parseInt(this.serverDetails.sshArgs[i + 1], 10);
                if (!isNaN(port)) {
                    return port;
                }
            }
        }
        return undefined;
    }
    /**
     * 清理资源
     */
    async cleanup() {
        // 防止重复清理
        if (!this.localServerProcess && !this.keepAliveClient && !this.serverDetails?.dataFilePath) {
            this.ctx?.logger?.info('[SSH:LocalServer] Resources already cleaned up, skipping');
            return;
        }
        this.ctx?.logger?.info('[SSH:LocalServer] Cleaning up resources');
        // 先调用基类的清理方法
        await super.cleanup();
        // 关闭保活客户端
        if (this.keepAliveClient) {
            try {
                this.keepAliveClient.stopKeepAlive();
                this.keepAliveClient.close();
            }
            catch (e) {
                this.ctx?.logger?.error(`[SSH:LocalServer] Failed to close keep-alive client: ${e instanceof Error ? e.message : String(e)}`);
            }
            finally {
                this.keepAliveClient = null;
            }
        }
        // 关闭本地服务器进程
        if (this.localServerProcess) {
            try {
                this.localServerProcess.kill();
            }
            catch (e) {
                this.ctx?.logger?.error(`[SSH:LocalServer] Failed to kill local server process: ${e instanceof Error ? e.message : String(e)}`);
            }
            finally {
                this.localServerProcess = null;
            }
        }
        // 删除临时文件
        if (this.serverDetails.dataFilePath && fs.existsSync(this.serverDetails.dataFilePath)) {
            try {
                fs.unlinkSync(this.serverDetails.dataFilePath);
            }
            catch (e) {
                this.ctx?.logger?.error(`[SSH:LocalServer] Failed to delete temporary file: ${e instanceof Error ? e.message : String(e)}`);
            }
            finally {
                this.serverDetails.dataFilePath = '';
            }
        }
        // 清理IPC路径
        if (this.serverDetails.ipcHandlePath) {
            try {
                await ipc_1.IPCPathManager.cleanup(this.serverDetails.ipcHandlePath, this.ctx?.logger);
            }
            catch (e) {
                this.ctx?.logger?.error(`[SSH:LocalServer] Failed to cleanup IPC path: ${e instanceof Error ? e.message : String(e)}`);
            }
            finally {
                this.serverDetails.ipcHandlePath = '';
            }
        }
        // 重置连接状态
        this.connectFailed = false;
        this.isConnectedFlag = false;
    }
}
exports.LocalServerSSHProvider = LocalServerSSHProvider;
//# sourceMappingURL=localServerSSHProvider.js.map