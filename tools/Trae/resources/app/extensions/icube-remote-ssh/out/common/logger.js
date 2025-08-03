"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportLogger = exports.ReportLogger = void 0;
exports.createReportLogger = createReportLogger;
const utils_1 = require("./utils");
/**
 * 包装后的日志记录器，会在日志信息前添加前缀
 */
class ReportLogger {
    // private output: vscode.OutputChannel;
    constructor(baseLogger, prefix = '') {
        this.baseLogger = baseLogger;
        this.prefix = prefix;
        this.type = baseLogger.type;
        // this.output = vscode.window.createOutputChannel('');
    }
    addPrefix(msg) {
        if (msg instanceof Error) {
            return `${this.prefix}${msg.message}`;
        }
        return `${this.prefix}${msg}`;
    }
    info(msg, ...args) {
        this.baseLogger.info(this.addPrefix(msg), ...args);
    }
    debug(msg, ...args) {
        this.baseLogger.debug(this.addPrefix(msg), ...args);
    }
    trace(msg, ...args) {
        this.baseLogger.trace(this.addPrefix(msg), ...args);
    }
    warn(msg, ...args) {
        this.baseLogger.warn(this.addPrefix(msg), ...args);
    }
    error(msg, ...args) {
        this.baseLogger.error(this.addPrefix(msg), ...args);
    }
    log(level, msg, ...args) {
        this.baseLogger.log(level, this.addPrefix(msg), ...args);
    }
    withContext(context) {
        const newLogger = this.baseLogger.withContext(context);
        return new ReportLogger(newLogger, this.prefix);
    }
    getLogger(type) {
        const newLogger = this.baseLogger.getLogger(type);
        return new ReportLogger(newLogger, this.prefix);
    }
    show() {
        if (this.baseLogger.show) {
            this.baseLogger.show();
        }
    }
}
exports.ReportLogger = ReportLogger;
// 创建默认的带前缀的日志记录器实例
exports.reportLogger = new ReportLogger(utils_1.logger);
// 可以创建自定义前缀的日志记录器
function createReportLogger(prefix) {
    return new ReportLogger(utils_1.logger, prefix);
}
//# sourceMappingURL=logger.js.map