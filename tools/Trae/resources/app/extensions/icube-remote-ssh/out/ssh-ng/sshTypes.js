"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthEventType = exports.SSHEventType = void 0;
/**
 * SSH事件类型枚举
 */
var SSHEventType;
(function (SSHEventType) {
    SSHEventType["CONNECT"] = "connect";
    SSHEventType["ERROR"] = "error";
    SSHEventType["EXIT"] = "exit";
})(SSHEventType || (exports.SSHEventType = SSHEventType = {}));
/**
 * 认证事件类型
 */
var AuthEventType;
(function (AuthEventType) {
    AuthEventType["ASK_PASS"] = "askpass";
    AuthEventType["AUTH_FAILURE"] = "auth-failure";
})(AuthEventType || (exports.AuthEventType = AuthEventType = {}));
//# sourceMappingURL=sshTypes.js.map