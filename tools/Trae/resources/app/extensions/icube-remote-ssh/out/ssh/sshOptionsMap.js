"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SSH_OPTIONS_MAP = void 0;
exports.SSH_OPTIONS_MAP = {
    1: (e) => e.Protocol = "1",
    2: (e) => e.Protocol = "2",
    4: (e) => e.AddressFamily = "inet",
    6: (e) => e.AddressFamily = "inet6",
    A: (e) => e.ForwardAgent = "yes",
    b: (e, t) => e.BindAddress = t,
    C: (e) => e.Compression = "yes",
    c: (e, t) => e.Cipher = t,
    D: (e, t) => e.DynamicForward = t,
    e: null,
    F: null,
    f: null,
    g: (e) => e.GatewayPorts = "yes",
    I: (e, t) => e.SmartcardDevice = t,
    i: (e, t) => e.IdentityFile = t,
    J: (e, t) => e.ProxyJump = t,
    K: (e) => e.GSSAPIAuthentication = "yes",
    k: (e) => e.GSSAPIDelegateCredentials = "no",
    L: (e, t) => {
        const n = t.match(/^((.*):?\d+)?:(.+?)?$/);
        if (n) {
            const [, r, , o] = n;
            if (r && o) {
                e.LocalForward = `${r} ${o}`;
                return;
            }
            ;
            throw new Error(`LocalFoward needs a listener and a destination separate by a colon. ${t} does not match.`);
        }
        let r = t.indexOf(":");
        if (-1 === r)
            throw new Error(`LocalFoward needs a listener and a destination separate by a colon. ${t} does not match.`);
        e.LocalForward = `${t.substring(0, r)} ${t.substring(r + 1)}`;
    },
    l: (e, t) => e.User = t,
    M: (e) => e.ControlMaster = "yes",
    m: (e, t) => e.MACs = t,
    N: null,
    n: null,
    o: (e, t) => {
        const n = t.indexOf("=");
        if (-1 === n)
            throw new Error(`Argument missing for option ${t}`);
        e[t.slice(0, n)] = t.slice(n + 1);
    },
    p: (e, t) => e.Port = t,
    q: null,
    R: (e, t) => e.RemoteForward = t,
    S: (e, t) => e.ControlPath = t,
    s: null,
    T: null,
    t: null,
    V: null,
    v: (e) => e.LogLevel = "verbose",
    W: (e, t) => e.RemoteForward = t,
    w: (e, t) => e.TunnelDevice = t,
    X: (e) => e.ForwardX11 = "yes",
    x: (e) => e.ForwardX11 = "no",
    Y: (e) => e.ForwardX11Trusted = "yes",
    y: null
};
//# sourceMappingURL=sshOptionsMap.js.map