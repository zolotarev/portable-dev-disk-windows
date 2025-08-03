"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResolveContext = void 0;
const utils_1 = require("./utils");
/**
 * 解析上下文实现
 */
class ResolveContext {
    constructor(logger, systemInfo, internalHostInfo, progress, authority, tea, resolved, resolveSessionId, _parent, customFields) {
        this.logger = logger;
        this.systemInfo = systemInfo;
        this.internalHostInfo = internalHostInfo;
        this.progress = progress;
        this.authority = authority;
        this.tea = tea;
        this.resolved = resolved;
        this.resolveSessionId = resolveSessionId;
        this._parent = _parent;
        this._lastStep = '';
        this._resolved = false;
        this._resolveSessionId = '';
        this._customFields = {};
        this._abortController = new AbortController();
        this._startTime = Date.now();
        this._lastUpdateTime = this._startTime;
        // 默认提供 logger 和 tea 实例
        if (!logger) {
            this.logger = utils_1.logger;
        }
        if (!tea) {
            this.tea = utils_1.tea;
        }
        this._resolved = resolved ?? false;
        this._resolveSessionId = resolveSessionId ?? '';
        this._customFields = customFields ?? {};
        // 如果有父上下文，继承其取消信号
        if (_parent) {
            _parent.signal.addEventListener('abort', () => {
                if (!this._abortController.signal.aborted) {
                    this._abortController.abort(_parent.signal.reason);
                }
            });
        }
    }
    getParent() {
        return this._parent;
    }
    get signal() {
        return this._abortController.signal;
    }
    /**
     * 取消当前上下文
     */
    abort(reason) {
        this._abortController.abort(reason);
    }
    /**
     * 报告进度
     */
    reportProgress(message, increment) {
        this.progress?.report({ message, increment });
    }
    /**
     * 创建一个新的上下文，继承当前上下文的属性
     */
    derive(options) {
        return new ResolveContext(options.logger ?? this.logger, options.systemInfo ?? this.systemInfo, options.internalHostInfo ?? this.internalHostInfo, options.progress ?? this.progress, options.authority ?? this.authority, options.tea ?? this.tea, options.resolved ?? this._resolved, options.resolveSessionId ?? this._resolveSessionId, this, options.customFields ?? { ...this._customFields });
    }
    /**
     * 获取自定义字段
     */
    getCustomField(key) {
        return this._customFields[key];
    }
    /**
     * 获取所有自定义字段
     */
    get customFields() {
        return { ...this._customFields };
    }
    /**
     * 设置自定义字段（直接修改当前实例）
     */
    updateCustomField(key, value) {
        this._customFields[key] = value;
    }
    /**
     * 批量设置自定义字段（直接修改当前实例）
     */
    updateCustomFields(fields) {
        Object.assign(this._customFields, fields);
    }
    /**
     * 创建一个带有超时的上下文
     */
    withTimeout(timeoutMs) {
        const ctx = this.derive({});
        setTimeout(() => {
            ctx.abort(new Error(`timeout ${timeoutMs}ms`));
        }, timeoutMs);
        return ctx;
    }
    /**
     * 设置系统信息
     */
    withSystemInfo(systemInfo) {
        return this.derive({ systemInfo });
    }
    /**
     * 设置内部主机信息
     */
    withInternalHostInfo(internalHostInfo) {
        return this.derive({ internalHostInfo });
    }
    /**
     * 设置日志记录器
     */
    withLogger(logger) {
        return this.derive({ logger });
    }
    /**
     * 设置进度报告器
     */
    withProgress(progress) {
        return this.derive({ progress });
    }
    /**
     * 设置权限标识
     */
    withAuthority(authority) {
        return this.derive({ authority });
    }
    withResolveSessionId(resolveSessionId) {
        return this.derive({ resolveSessionId });
    }
    /**
     * 设置TEA客户端
     */
    withTea(tea) {
        return this.derive({ tea });
    }
    /**
     * 创建一个空的根上下文
     */
    static background() {
        return new ResolveContext();
    }
    /**
     * 执行步骤并跟踪进度
     * @param stepName 步骤名称
     * @param func 要执行的函数
     * @returns 函数执行结果
     */
    async step(stepName, func) {
        this.reportStepStart(stepName);
        try {
            // 使用 AbortSignal 来支持中断
            const abortPromise = new Promise((_, reject) => {
                const abortHandler = (_event) => {
                    const reason = this.signal.reason;
                    reject(reason instanceof Error ? reason : new Error('操作已中断'));
                    // 清理事件监听器
                    this.signal.removeEventListener('abort', abortHandler);
                };
                // 如果信号已经被触发，直接拒绝
                if (this.signal.aborted) {
                    abortHandler(new Event('abort'));
                    return;
                }
                // 否则添加事件监听器
                this.signal.addEventListener('abort', abortHandler);
            });
            // 使用 Promise.race 来支持中断
            const result = await Promise.race([func(), abortPromise]);
            this.reportStepComplete(stepName);
            return result;
        }
        catch (error) {
            this.reportStepError(stepName, error);
            throw error;
        }
    }
    /**
     * 报告步骤开始
     */
    reportStepStart(step) {
        this._lastStep = step;
        this._lastUpdateTime = Date.now();
        // if (this.progress) {
        //   this.progress.report({ message: step });
        // }
        if (this.tea && this.authority) {
            this.tea.collect("icube_remote_connection_step", {
                "step": step,
                "status": "start",
                "authority": this.authority,
                "remote_platform": this.systemInfo?.platform || "",
                "remote_arch": this.systemInfo?.arch || "",
                "remote_serverArch": this.systemInfo?.serverArch || "",
                "remote_osReleaseId": this.systemInfo?.osReleaseId || "",
                "remote_glibcVersion": this.systemInfo?.glibcVersion || "",
            });
        }
    }
    /**
     * 报告步骤完成
     */
    reportStepComplete(step) {
        const stepDuration = Date.now() - this._lastUpdateTime;
        this._lastUpdateTime = Date.now();
        if (this.tea && this.authority) {
            this.tea.collect("icube_remote_connection_step", {
                "step": step,
                "status": "complete",
                "duration": stepDuration,
                "authority": this.authority,
                "remote_platform": this.systemInfo?.platform || "",
                "remote_arch": this.systemInfo?.arch || "",
                "remote_serverArch": this.systemInfo?.serverArch || "",
                "remote_osReleaseId": this.systemInfo?.osReleaseId || "",
                "remote_glibcVersion": this.systemInfo?.glibcVersion || "",
            });
        }
    }
    /**
     * 报告步骤错误
     */
    reportStepError(step, error) {
        const stepDuration = Date.now() - this._lastUpdateTime;
        this._lastUpdateTime = Date.now();
        if (this.tea && this.authority) {
            this.tea.collect("icube_remote_connection_step", {
                "step": step,
                "status": "error",
                "duration": stepDuration,
                "error": error instanceof Error ? error.message : String(error),
                "authority": this.authority,
                "remote_platform": this.systemInfo?.platform || "",
                "remote_arch": this.systemInfo?.arch || "",
                "remote_serverArch": this.systemInfo?.serverArch || "",
                "remote_osReleaseId": this.systemInfo?.osReleaseId || "",
                "remote_glibcVersion": this.systemInfo?.glibcVersion || "",
            });
        }
        this.abort(error instanceof Error ? error : new Error(String(error)));
    }
    /**
     * 报告连接成功
     */
    reportSuccess() {
        // 这里要记录一下完成状态，避免后续断链的时候上报的错误导致指标不准
        this._resolved = true;
        if (this.tea && this.authority) {
            // 构建基础上报数据
            const reportData = {
                "status": "success",
                "duration": this.getTotalTime(),
                "authority": this.authority,
                "remote_platform": this.systemInfo?.platform || "",
                "remote_arch": this.systemInfo?.arch || "",
                "remote_serverArch": this.systemInfo?.serverArch || "",
                "remote_osReleaseId": this.systemInfo?.osReleaseId || "",
                "remote_glibcVersion": this.systemInfo?.glibcVersion || "",
            };
            // 合并自定义字段到上报数据中
            if (Object.keys(this._customFields).length > 0) {
                Object.assign(reportData, this._customFields);
            }
            this.tea.collect("icube_remote_connection", reportData);
        }
    }
    /**
     * 报告连接错误
     */
    reportError(error) {
        let errorCode = 'unknown_error';
        let reason = '';
        if (error) {
            if (error instanceof Error) {
                reason = error.message || '';
                if ('errorCode' in error && error.errorCode) {
                    errorCode = String(error.errorCode);
                }
                else if ('code' in error && error.code) {
                    errorCode = String(error.code);
                }
                else {
                    errorCode = error.name || 'error';
                }
                if ('errors' in error && Array.isArray(error.errors)) {
                    const innerErrors = error.errors
                        .map((e) => (e instanceof Error ? e.message : String(e)))
                        .filter(Boolean);
                    if (innerErrors.length > 0) {
                        reason += ` [errors: ${innerErrors.join('; ')}]`;
                    }
                }
            }
            else {
                reason = String(error);
            }
        }
        errorCode = errorCode || 'unknown_error';
        reason = reason || 'unknown_reason';
        if (this.tea && this.authority) {
            let status = "failed";
            let errorStep = this._lastStep;
            if (this._resolved) {
                status = "disconnect";
                errorStep = "";
            }
            // 构建基础上报数据
            const reportData = {
                "status": status,
                "error_code": errorCode,
                "error_step": errorStep,
                "reason": reason,
                "duration": this.getTotalTime(),
                "authority": this.authority,
                "remote_platform": this.systemInfo?.platform || "",
                "remote_arch": this.systemInfo?.arch || "",
                "remote_serverArch": this.systemInfo?.serverArch || "",
                "remote_osReleaseId": this.systemInfo?.osReleaseId || "",
                "remote_glibcVersion": this.systemInfo?.glibcVersion || "",
            };
            // 合并自定义字段到上报数据中
            if (Object.keys(this._customFields).length > 0) {
                Object.assign(reportData, this._customFields);
            }
            this.tea.collect("icube_remote_connection", reportData);
        }
    }
    /**
     * 获取总时间
     */
    getTotalTime() {
        return Date.now() - this._startTime;
    }
}
exports.ResolveContext = ResolveContext;
//# sourceMappingURL=context.js.map