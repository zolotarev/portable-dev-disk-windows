"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = exports.tea = void 0;
const devtools_base_1 = require("@byted-icube/devtools-base");
const packageJson = require('../../package.json');
_a = (0, devtools_base_1.initBaseClient)({
    outputChannelName: 'Remote - SSH(TRAE)',
    name: 'icube-remote-ssh',
    pageId: 'icube-remote-ssh',
    globalTags: { extension_name: 'icube-remote-ssh', extension_version: packageJson.version },
}), exports.tea = _a.tea, exports.logger = _a.logger;
//# sourceMappingURL=utils.js.map