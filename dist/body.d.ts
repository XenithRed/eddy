import type { IncomingMessage } from "node:http";
export declare function readRawBody(req: IncomingMessage, maxBytes: number): Promise<Buffer>;
export declare function parseBody(req: IncomingMessage, maxBytes: number): Promise<unknown>;
//# sourceMappingURL=body.d.ts.map