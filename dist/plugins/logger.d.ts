import type { Middleware } from "../types.js";
export interface LoggerOptions {
    write?: (line: string) => void;
    skip?: (method: string, path: string) => boolean;
}
export declare function logger(options?: LoggerOptions): Middleware;
//# sourceMappingURL=logger.d.ts.map