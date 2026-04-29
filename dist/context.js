import { Readable } from "node:stream";
import { STATUS_TEXT } from "./errors.js";
import { parseBody } from "./body.js";
const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);
/**
 * Per-request context — EddyJS's main API surface for handlers.
 *
 * Encapsulates the raw Node.js req/res, parsed URL, route params, query,
 * a typed `state` bag, and ergonomic helpers for sending responses.
 *
 * `S` is the shape of the per-request state shared by middleware and handlers.
 */
export class Context {
    req;
    res;
    app;
    /** Per-request state, shared across middleware and handlers. */
    state;
    /** Matched route info — populated after the router matches. */
    route;
    /** Path params from the matched route. */
    params = {};
    /** Parsed URL of the request (uses `host` from headers). */
    url;
    /** Query string parameters (multi-value friendly via `.queryAll`). */
    query;
    _body = undefined;
    _bodyParsed = false;
    _responded = false;
    _startedAt = Date.now();
    constructor(req, res, app, initialState) {
        this.req = req;
        this.res = res;
        this.app = app;
        this.state = initialState;
        const proto = this.detectProtocol();
        const host = req.headers["host"] ?? "localhost";
        this.url = new URL(req.url ?? "/", `${proto}://${host}`);
        const q = {};
        for (const [k, v] of this.url.searchParams.entries()) {
            // Last value wins for the convenient `.query` shortcut; multi-value via .queryAll
            q[k] = v;
        }
        this.query = q;
    }
    /** Time elapsed since the request started, in milliseconds. */
    get elapsedMs() {
        return Date.now() - this._startedAt;
    }
    /** HTTP method, uppercased. */
    get method() {
        return (this.req.method ?? "GET").toUpperCase();
    }
    /** Pathname (no query string). */
    get path() {
        return this.url.pathname;
    }
    /** Best-effort client IP (honours X-Forwarded-For when `trustProxy`). */
    get ip() {
        if (this.app.config.trustProxy) {
            const fwd = this.req.headers["x-forwarded-for"];
            if (typeof fwd === "string" && fwd.length > 0) {
                const first = fwd.split(",")[0];
                if (first)
                    return first.trim();
            }
        }
        return this.req.socket?.remoteAddress ?? "";
    }
    /** True if the response has been sent. */
    get responded() {
        return this._responded || this.res.writableEnded;
    }
    /** Multi-value query getter. */
    queryAll(name) {
        return this.url.searchParams.getAll(name);
    }
    /** Get a request header (case-insensitive). */
    header(name) {
        const v = this.req.headers[name.toLowerCase()];
        if (v === undefined)
            return undefined;
        return Array.isArray(v) ? v.join(", ") : v;
    }
    /** Set a response header. Returns the context for chaining. */
    set(name, value) {
        this.res.setHeader(name, value);
        return this;
    }
    /** Set the response status. Returns the context for chaining. */
    status(code) {
        this.res.statusCode = code;
        if (STATUS_TEXT[code])
            this.res.statusMessage = STATUS_TEXT[code];
        return this;
    }
    /** Read & cache the parsed request body. */
    async body() {
        if (this._bodyParsed)
            return this._body;
        this._body = await parseBody(this.req, this.app.config.maxBodySize ?? 1024 * 1024);
        this._bodyParsed = true;
        return this._body;
    }
    /** Send a JSON response. */
    json(payload, status) {
        if (this.responded)
            return;
        if (status !== undefined)
            this.status(status);
        const body = JSON.stringify(payload);
        if (!this.res.hasHeader("content-type")) {
            this.res.setHeader("content-type", "application/json; charset=utf-8");
        }
        this.res.setHeader("content-length", Buffer.byteLength(body));
        this._responded = true;
        this.res.end(body);
    }
    /** Send a plain-text response. */
    text(payload, status) {
        if (this.responded)
            return;
        if (status !== undefined)
            this.status(status);
        if (!this.res.hasHeader("content-type")) {
            this.res.setHeader("content-type", "text/plain; charset=utf-8");
        }
        this.res.setHeader("content-length", Buffer.byteLength(payload));
        this._responded = true;
        this.res.end(payload);
    }
    /** Send an HTML response. */
    html(payload, status) {
        if (this.responded)
            return;
        if (status !== undefined)
            this.status(status);
        if (!this.res.hasHeader("content-type")) {
            this.res.setHeader("content-type", "text/html; charset=utf-8");
        }
        this.res.setHeader("content-length", Buffer.byteLength(payload));
        this._responded = true;
        this.res.end(payload);
    }
    /** Send a raw buffer/stream response. */
    send(payload, status) {
        if (this.responded)
            return;
        if (status !== undefined)
            this.status(status);
        this._responded = true;
        if (payload instanceof Readable) {
            payload.pipe(this.res);
            return;
        }
        if (typeof payload === "string") {
            this.res.end(payload);
            return;
        }
        this.res.end(Buffer.isBuffer(payload) ? payload : Buffer.from(payload));
    }
    /** Send an empty response with a status (defaults to 204). */
    end(status = 204) {
        if (this.responded)
            return;
        this.status(status);
        this._responded = true;
        this.res.end();
    }
    /** Issue a redirect. */
    redirect(location, status = 302) {
        if (!REDIRECT_CODES.has(status)) {
            throw new RangeError(`Invalid redirect status: ${status}`);
        }
        this.set("location", location);
        this.status(status);
        this._responded = true;
        this.res.end();
    }
    detectProtocol() {
        if (this.app.config.trustProxy) {
            const fwdProto = this.req.headers["x-forwarded-proto"];
            if (typeof fwdProto === "string" && fwdProto.length > 0) {
                const first = fwdProto.split(",")[0];
                if (first)
                    return first.trim();
            }
        }
        // `req.socket.encrypted` is true on TLS sockets
        return this.req.socket?.encrypted ? "https" : "http";
    }
}
//# sourceMappingURL=context.js.map