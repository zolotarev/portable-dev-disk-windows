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
exports.RemoteSystemCheckTimeoutError = exports.RemoteSystemNetworkError = exports.RemoteSystemNoExtractionToolError = exports.RemoteSystemNoDownloadToolError = exports.RemoteSystemNotCompatibleError = exports.RemoteSystemNotSupportedError = exports.SshPermissionDeniedError = exports.SshOperationTimeoutError = exports.SshConnectionFailedError = exports.AppVersionTooOldError = exports.ServerInstallError = void 0;
const vscode = __importStar(require("vscode"));
class ServerInstallError extends Error {
    constructor(name, message) {
        super(message);
        this.name = name;
    }
    getLocalizedMessage() {
        switch (this.name) {
            case 'server_dir_error':
                return vscode.l10n.t('Failed to create server directory on remote host.');
            case 'check_region_error':
                return vscode.l10n.t('Failed to check region. Please verify network connectivity on remote host.');
            case 'cdn_access_error':
                return vscode.l10n.t('Unable to access CDN. Please verify network connectivity on remote host.');
            case 'server_download_error':
                return vscode.l10n.t('Failed to download server package. Please check network connection and try again.');
            case 'server_extract_error':
                return vscode.l10n.t('Failed to extract server package.');
            case 'parse_resultMap_error':
                return vscode.l10n.t('Unable to parse install script output. {0}', this.message || '');
            case 'parse_exitCode_error':
                return vscode.l10n.t('Failed to install Trae server on remote host. Install script exited with code {0}.', this.message || '');
            default:
                return vscode.l10n.t('Failed to install Trae server on remote host. {0}', this.message || '');
        }
        ;
    }
}
exports.ServerInstallError = ServerInstallError;
class AppVersionTooOldError extends Error {
    constructor(description, reason, message) {
        super(message);
        this.description = description;
        this.reason = reason;
    }
}
exports.AppVersionTooOldError = AppVersionTooOldError;
class SshConnectionFailedError extends Error {
    constructor(description, reason, message) {
        super(message);
        this.description = description;
        this.reason = reason;
    }
}
exports.SshConnectionFailedError = SshConnectionFailedError;
class SshOperationTimeoutError extends Error {
    constructor(message) {
        super(message);
    }
}
exports.SshOperationTimeoutError = SshOperationTimeoutError;
class SshPermissionDeniedError extends Error {
    constructor(description, message) {
        super(message);
        this.description = description;
    }
}
exports.SshPermissionDeniedError = SshPermissionDeniedError;
class RemoteSystemNotSupportedError extends Error {
    constructor(description, message) {
        super(message);
        this.description = description;
    }
}
exports.RemoteSystemNotSupportedError = RemoteSystemNotSupportedError;
class RemoteSystemNotCompatibleError extends Error {
    constructor(description, glibcVersion, message) {
        super(message);
        this.description = description;
        this.glibcVersion = glibcVersion;
    }
}
exports.RemoteSystemNotCompatibleError = RemoteSystemNotCompatibleError;
// 远程系统没有下载工具异常
class RemoteSystemNoDownloadToolError extends Error {
    constructor(description, message) {
        super(message);
        this.description = description;
    }
}
exports.RemoteSystemNoDownloadToolError = RemoteSystemNoDownloadToolError;
// 远程系统没有解压工具异常
class RemoteSystemNoExtractionToolError extends Error {
    constructor(description, message) {
        super(message);
        this.description = description;
    }
}
exports.RemoteSystemNoExtractionToolError = RemoteSystemNoExtractionToolError;
// 远程系统网络异常
class RemoteSystemNetworkError extends Error {
    constructor(description, message) {
        super(message);
        this.description = description;
    }
}
exports.RemoteSystemNetworkError = RemoteSystemNetworkError;
// 远程系统检测超时
class RemoteSystemCheckTimeoutError extends Error {
    constructor(message) {
        super(message);
    }
}
exports.RemoteSystemCheckTimeoutError = RemoteSystemCheckTimeoutError;
//# sourceMappingURL=error.js.map