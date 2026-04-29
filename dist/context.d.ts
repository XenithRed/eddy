import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import type { AppOptions, MatchedRoute } from "./types.js";
/**
 * Per-request context — EddyJS's main API surface for handlers.
 *
 * Encapsulates the raw Node.js req/res, parsed URL, route params, query,
 * a typed `state` bag, and ergonomic helpers for sending responses.
 *
 * `S` is the shape of the per-request state shared by middleware and handlers.
 */
export declare class Context<S = Record<string, unknown>> {
    readonly req: IncomingMessage;
    readonly res: ServerResponse;
    readonly app: {
        config: AppOptions;
    };
    /** Per-request state, shared across middleware and handlers. */
    state: S;
    /** Matched route info — populated after the router matches. */
    route?: MatchedRoute;
    /** Path params from the matched route. */
    params: Record<string, string>;
    /** Parsed URL of the request (uses `host` from headers). */
    readonly url: URL;
    /** Query string parameters (multi-value friendly via `.queryAll`). */
    readonly query: Record<string, string>;
    private _body;
    private _bodyParsed;
    private _responded;
    private _startedAt;
    constructor(req: IncomingMessage, res: ServerResponse, app: {
        config: AppOptions;
    }, initialState: S);
    /** Time elapsed since the request started, in milliseconds. */
    get elapsedMs(): number;
    /** HTTP method, uppercased. */
    get method(): string;
    /** Pathname (no query string). */
    get path(): string;
    /** Best-effort client IP (honours X-Forwarded-For when `trustProxy`). */
    get ip(): string;
    /** True if the response has been sent. */
    get responded(): boolean;
    /** Multi-value query getter. */
    queryAll(name: string): string[];
    /** Get a request header (case-insensitive). */
    header(name: string): string | undefined;
    /** Set a response header. Returns the context for chaining. */
    set(name: string, value: string | number | readonly string[]): this;
    /** Set the response status. Returns the context for chaining. */
    status(code: number): this;
    /** Read & cache the parsed request body. */
    body<T = unknown>(): Promise<T>;
    /** Send a JSON response. */
    json(payload: unknown, status?: number): void;
    /** Send a plain-text response. */
    text(payload: string, status?: number): void;
    /** Send an HTML response. */
    html(payload: string, status?: number): void;
    /** Send a raw buffer/stream response. */
    send(payload: Buffer | Uint8Array | Readable | string, status?: number): void;
    /** Send an empty response with a status (defaults to 204). */
    end(status?: number): void;
    /** Issue a redirect. */
    redirect(location: string, status?: number): void;
    private detectProtocol;
}
//# sourceMappingURL=context.d.ts.map