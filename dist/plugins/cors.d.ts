import type { Middleware } from "../types.js";
export interface CorsOptions {
    origin?: string | string[] | boolean | ((origin: string) => boolean);
    methods?: string[];
    allowedHeaders?: string[];
    exposedHeaders?: string[];
    credentials?: boolean;
    maxAge?: number;
    optionsSuccessStatus?: number;
}
export declare function cors(options?: CorsOptions): Middleware;
//# sourceMappingURL=cors.d.ts.map