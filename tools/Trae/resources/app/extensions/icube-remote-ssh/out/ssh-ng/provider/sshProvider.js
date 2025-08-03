"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SSHProviderFactory = void 0;
/**
 * SSH连接提供者工厂
 * 根据配置创建合适的SSH连接提供者
 */
class SSHProviderFactory {
    /**
     * 创建SSH连接提供者
     * @param config SSH连接配置
     * @param useLocalServer 是否使用LocalServer模式
     * @returns SSH连接提供者实例
     */
    static createProvider(config, useLocalServer = true) {
        if (useLocalServer) {
            // 动态导入LocalServerSSHProvider以避免循环依赖
            const { LocalServerSSHProvider } = require('./localServerSSHProvider');
            return new LocalServerSSHProvider(config);
        }
        else {
            // 动态导入DirectSSHProvider以避免循环依赖
            const { DirectSSHProvider } = require('./directSSHProvider');
            return new DirectSSHProvider(config);
        }
    }
}
exports.SSHProviderFactory = SSHProviderFactory;
//# sourceMappingURL=sshProvider.js.map