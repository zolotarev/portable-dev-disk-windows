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
exports.SSHConfig = void 0;
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const platform_1 = require("../common/platform");
const child_process_1 = require("child_process");
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const files_1 = require("../common/files");
/**
 * SSH类型枚举
 */
var SshType;
(function (SshType) {
    SshType[SshType["NotFound"] = 0] = "NotFound";
    SshType[SshType["WindowsSsh"] = 1] = "WindowsSsh";
    SshType[SshType["Other"] = 2] = "Other";
})(SshType || (SshType = {}));
// 缓存SSH命令路径
let cachedSshBinaryPath;
const isWoW64 = process.env.hasOwnProperty("PROCESSOR_ARCHITEW6432");
class SSHConfig {
    /**
     * 获取系统 OpenSSH 客户端二进制路径
     */
    static async getSSHBinaryPath(ctx) {
        // 检查是否有用户配置的SSH路径
        const configuredSshPath = vscode.workspace.getConfiguration('remote.SSH').get('path');
        // 如果有缓存且没有用户配置的路径，直接返回缓存
        if (cachedSshBinaryPath && !configuredSshPath) {
            return cachedSshBinaryPath;
        }
        try {
            // 如果有用户配置的路径，优先使用
            if (configuredSshPath) {
                if (await this.isSshAvailable(configuredSshPath, ctx)) {
                    cachedSshBinaryPath = configuredSshPath;
                    return configuredSshPath;
                }
                ctx?.logger?.error(`[SSH] Configured SSH path ${configuredSshPath} is not a valid SSH binary`);
            }
            // 根据平台查找SSH路径
            const sshPath = platform_1.isWindows
                ? await this.findWindowsSshCommand(ctx)
                : await this.findUnixSshCommand(ctx);
            cachedSshBinaryPath = sshPath;
            return sshPath;
        }
        catch (error) {
            ctx?.logger?.error(`[SSH] Failed to find SSH binary: ${error instanceof Error ? error.message : String(error)}`);
            // 返回默认路径作为后备
            // return isWindows ? 'ssh.exe' : 'ssh';
            throw error;
        }
    }
    /**
     * 检查SSH命令是否可用
     */
    static async isSshAvailable(sshPath, ctx) {
        return (await this.checkSshType(sshPath, ctx)) !== SshType.NotFound;
    }
    /**
     * 检查SSH类型
     */
    static checkSshType(sshPath, ctx) {
        return new Promise((resolve) => {
            ctx?.logger?.debug(`[SSH] Checking ssh with "${sshPath} -V"`);
            // 首先检查文件是否存在
            if (!fs.existsSync(sshPath) && !sshPath.includes('/') && !sshPath.includes('\\')) {
                // 如果是不带路径的命令，可能在PATH中，继续检查
                ctx?.logger?.debug(`[SSH] ${sshPath} not found as file, will check as command`);
            }
            else if (!fs.existsSync(sshPath)) {
                ctx?.logger?.info(`[SSH] Client not found at ${sshPath}`);
                resolve(SshType.NotFound);
                return;
            }
            const stdoutChunks = [];
            const stderrChunks = [];
            let spawnOptions = undefined;
            let execPath = sshPath;
            if (platform_1.isWindows && (execPath.endsWith(".bat") || execPath.endsWith(".cmd"))) {
                execPath = `"${execPath}"`;
                spawnOptions = { shell: true };
            }
            const sshProcess = (0, child_process_1.spawn)(execPath, ["-V"], spawnOptions);
            sshProcess.stdout.on("data", (data) => {
                stdoutChunks.push(data);
                ctx?.logger?.debug(`[SSH] stdout> ${data.toString()}`);
            });
            sshProcess.stderr.on("data", (data) => {
                stderrChunks.push(data);
                ctx?.logger?.debug(`[SSH] stderr> ${data.toString()}`);
            });
            sshProcess.on("error", (err) => {
                ctx?.logger?.debug(`[SSH] Got error from ssh: ${err.message}`);
                clearTimeout(timeoutId);
                resolve(SshType.NotFound);
            });
            let killed = false;
            const timeoutId = setTimeout(() => {
                killed = true;
                ctx?.logger?.debug("[SSH] ssh is not exiting, continuing");
                resolve(SshType.NotFound);
                sshProcess.kill();
            }, 10000);
            sshProcess.on("exit", (code) => {
                if (killed)
                    return;
                clearTimeout(timeoutId);
                if (code) {
                    ctx?.logger?.debug(`[SSH] ssh exited with code: ${code}`);
                    resolve(SshType.NotFound);
                    return;
                }
                const stdout = Buffer.concat(stdoutChunks).toString("utf8").trim();
                const stderr = Buffer.concat(stderrChunks).toString("utf8").trim() || stdout;
                if (stderr) {
                    if (stderr.match(/OpenSSH_for_Windows/i)) {
                        resolve(SshType.WindowsSsh);
                    }
                    else if (stderr.match(/OpenSSH/i)) {
                        resolve(SshType.Other);
                    }
                    else {
                        ctx?.logger?.debug("[SSH] ssh output did not match /OpenSSH/");
                        resolve(SshType.NotFound);
                    }
                }
                else {
                    resolve(SshType.NotFound);
                }
            });
        });
    }
    /**
     * 在Windows上查找SSH命令
     */
    static async findWindowsSshCommand(ctx) {
        const pathEnv = process.env.PATH;
        let sshPaths = [];
        if (pathEnv) {
            sshPaths = pathEnv
                .split(";")
                .filter((p) => p.length > 0)
                .map((p) => p.trim())
                .filter((p) => p.length > 0 && p.indexOf('\\') !== -1)
                .map((p) => path.join(p, "ssh.exe"));
        }
        // 添加常见的SSH安装路径
        sshPaths.push(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32\\OpenSSH\\ssh.exe'), path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Git\\usr\\bin\\ssh.exe'), path.join(process.env["ProgramFiles(x86)"] || 'C:\\Program Files (x86)', 'Git\\usr\\bin\\ssh.exe'), path.join(process.env.LOCALAPPDATA || 'C:\\Users\\Default\\AppData\\Local', 'Programs\\Git\\usr\\bin\\ssh.exe'));
        // 处理WoW64情况
        if (isWoW64) {
            const systemRoot = process.env.SystemRoot || 'C:\\Windows';
            const sysnativePath = path.join(systemRoot, 'Sysnative', 'OpenSSH', 'ssh.exe');
            sshPaths.unshift(sysnativePath);
        }
        // 首先尝试通过 PowerShell 查找
        try {
            const psCommand = 'powershell.exe -Command "Get-Command ssh.exe | Select-Object -ExpandProperty Source"';
            const sshPath = (0, child_process_1.execSync)(psCommand, { encoding: 'utf8' }).trim();
            if (sshPath && await this.isSshAvailable(sshPath, ctx)) {
                return sshPath;
            }
        }
        catch (error) {
            ctx?.logger?.debug(`[SSH] PowerShell lookup failed: ${error instanceof Error ? error.message : String(error)}`);
        }
        // 优先查找非Windows OpenSSH
        const useLocalServer = vscode.workspace.getConfiguration('remote.SSH').get('useLocalServer', true);
        if (useLocalServer) {
            for (const path of sshPaths) {
                if ((await this.checkSshType(path, ctx)) === SshType.Other) {
                    return path;
                }
            }
            ctx?.logger?.debug("[SSH] Preferring non-windows OpenSSH, but none found");
        }
        // 查找任何可用的SSH
        for (const path of sshPaths) {
            if (await this.isSshAvailable(path, ctx)) {
                return path;
            }
        }
        // 如果找不到，尝试使用PATH中的ssh.exe
        if (await this.isSshAvailable('ssh.exe', ctx)) {
            return 'ssh.exe';
        }
        throw new Error("ssh installation not found");
    }
    /**
     * 在Unix系统上查找SSH命令
     */
    static async findUnixSshCommand(ctx) {
        ctx?.logger?.debug(`[SSH] PATH: ${process.env.PATH}`);
        // 常见的Unix SSH路径
        const unixPaths = [
            'ssh', // 首先尝试PATH中的ssh
            '/usr/bin/ssh',
            '/usr/local/bin/ssh',
            '/opt/homebrew/bin/ssh', // macOS Homebrew 安装路径
            '/opt/local/bin/ssh', // MacPorts 安装路径
            '/usr/local/opt/ssh/bin/ssh'
        ];
        for (const path of unixPaths) {
            if (await this.isSshAvailable(path, ctx)) {
                return path;
            }
        }
        throw new Error("ssh is not on the PATH");
    }
    /**
     * 获取系统 SSH 配置文件路径
     */
    static getSystemSSHConfigPath() {
        if (platform_1.isWindows) {
            return path.resolve(process.env.ALLUSERSPROFILE || 'C:\\ProgramData', 'ssh\\ssh_config');
        }
        return '/etc/ssh/ssh_config';
    }
    /**
     * 获取用户 SSH 配置文件路径
     */
    static getUserSSHConfigPath() {
        return path.join(os.homedir(), '.ssh/config');
    }
    /**
     * 获取SSH配置选项
     * @returns SSH配置选项对象
     */
    static getSSHConfigOptions() {
        const config = vscode.workspace.getConfiguration('remote.SSH');
        const configFile = config.get('configFile');
        const enhancedCompatibilityMode = config.get('enhancedCompatibilityMode') || false;
        return {
            configFile: configFile ? (0, files_1.untildify)(configFile) : undefined,
            enhancedCompatibilityMode
        };
    }
    static getSSHConfigPath() {
        const sshConfigPath = vscode.workspace.getConfiguration('remote.SSH').get('configFile');
        return sshConfigPath ? (0, files_1.untildify)(sshConfigPath) : undefined;
    }
    /**
     * 解析 SSH 目标地址
     * @param dest 格式可以是 "host" 或 "user@host" 或 "user@host:port"
     */
    static parseDestination(dest) {
        const config = { host: '' };
        // 解析端口
        const [hostPart, port] = dest.split(':');
        if (port) {
            config.port = parseInt(port, 10);
        }
        // 解析用户名和主机
        const [username, host] = hostPart.split('@');
        if (host) {
            config.host = host;
            config.username = username;
        }
        else {
            config.host = username; // 如果没有@，则整个字符串都是host
        }
        return config;
    }
}
exports.SSHConfig = SSHConfig;
//# sourceMappingURL=sshConfig.js.map