"use strict";
// import { logger } from '../common/logger';
Object.defineProperty(exports, "__esModule", { value: true });
class SSHDestination {
    constructor(hostname, user, port) {
        this.hostname = hostname;
        this.user = user;
        this.port = port;
    }
    static parse(dest) {
        let user;
        const atPos = dest.lastIndexOf('@');
        if (atPos !== -1) {
            user = dest.substring(0, atPos);
        }
        let port;
        const colonPos = dest.lastIndexOf(':');
        if (colonPos !== -1) {
            port = parseInt(dest.substring(colonPos + 1), 10);
        }
        const start = atPos !== -1 ? atPos + 1 : 0;
        const end = colonPos !== -1 ? colonPos : dest.length;
        const hostname = dest.substring(start, end);
        return new SSHDestination(hostname, user, port);
    }
    toString() {
        let result = this.hostname;
        if (this.user) {
            result = `${this.user}@` + result;
        }
        if (this.port) {
            result = result + `:${this.port}`;
        }
        return result;
    }
    // vscode.uri implementation lowercases the authority, so when reopen or restore
    // a remote session from the recently openend list the connection fails
    static parseEncoded(dest) {
        try {
            const data = JSON.parse(Buffer.from(dest, 'hex').toString());
            if (data?.hostName) {
                return new SSHDestination(data.hostName, data.user, data.port);
            }
            else {
                return SSHDestination.parse(dest.replace(/\\x([0-9a-f]{2})/g, (_, charCode) => String.fromCharCode(parseInt(charCode, 16))));
            }
        }
        catch (err) {
            // logger.info('[parseEncoded err]', err);
        }
        return SSHDestination.parse(dest.replace(/\\x([0-9a-f]{2})/g, (_, charCode) => String.fromCharCode(parseInt(charCode, 16))));
    }
    toEncodedString() {
        const data = {
            hostName: this.hostname,
            user: this.user,
            port: this.port
        };
        const jsonString = JSON.stringify(data);
        return Buffer.from(jsonString).toString('hex');
    }
}
exports.default = SSHDestination;
//# sourceMappingURL=sshDestination.js.map