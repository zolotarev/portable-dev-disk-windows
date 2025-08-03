"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRemoteRegion = getRemoteRegion;
exports.getExtensionRegion = getExtensionRegion;
exports.extensionRegionTypeToRegionType = extensionRegionTypeToRegionType;
function getRemoteRegion(regionInfo) {
    if (regionInfo.systemInfo.region) {
        const region = regionInfo.systemInfo.region.toLowerCase();
        const validRegions = {
            'cn': 'cn',
            'sg': 'sg',
            'us': 'us'
        };
        return validRegions[region] || 'cn';
    }
    // 兜底逻辑
    if (regionInfo.vscodeServerConfig?.provider === 'Spring') {
        return 'sg';
    }
    else {
        return 'cn';
    }
}
function getExtensionRegion(regionInfo) {
    const isCloudIDE = regionInfo.isBytedance && regionInfo.systemInfo.cloudideWorkspaceId;
    const remoteRegion = getRemoteRegion(regionInfo);
    if (regionInfo.isBytedance && regionInfo.systemInfo.consulDataCenter?.includes('boe') && !isCloudIDE) {
        // BOE 环境，但不包含 CloudIDE
        return 'cn';
    }
    else {
        if (remoteRegion === 'sg' || remoteRegion === 'us') {
            return 'us';
        }
        else {
            return 'cn';
        }
    }
}
function extensionRegionTypeToRegionType(extensionRegion) {
    const validRegions = {
        'cn': 'CN',
        'us': 'US'
    };
    return validRegions[extensionRegion] || 'CN';
}
//# sourceMappingURL=region.js.map