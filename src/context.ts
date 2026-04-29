import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { STATUS_TEXT } from "./errors.js";
import { parseBody } from "./body.js";
import type { AppOptions, MatchedRoute } from "./types.js";

const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);

/**
 * Per-request context — EddyJS's main API surface for handlers.
 *
 * Encapsulates the raw Node.js req/res, parsed URL, route params, query,
 * a typed `state` bag, and ergonomic helpers for sending responses.
 *
 * `S` is the shape of the per-request state shared by middleware and handlers.
 */
export class Context<S = Record<string, unknown>> {
  readonly req: IncomingMessage;
  readonly res: ServerResponse;
  readonly app: { config: AppOptions };

  /** Per-request state, shared across middleware and handlers. */
  state: S;

  /** Matched route info — populated after the router matches. */
  route?: MatchedRoute;

  /** Path params from the matched route. */
  params: Record<string, string> = {};

  /** Parsed URL of the request (uses `host` from headers). */
  readonly url: URL;

  /** Query string parameters (multi-value friendly via `.queryAll`). */
  readonly query: Record<string, string>;

  private _body: unknown = undefined;
  private _bodyParsed = false;
  private _responded = false;
  private _startedAt: number = Date.now();

  constructor(
    req: IncomingMessage,
    res: ServerResponse,
    app: { config: AppOptions },
    initialState: S,
  ) {
    this.req = req;
    this.res = res;
    this.app = app;
    this.state = initialState;

    const proto = this.detectProtocol();
    const host = (req.headers["host"] as string | undefined) ?? "localhost";
    this.url = new URL(req.url ?? "/", `${proto}://${host}`);

    const q: Record<string, string> = {};
    for (const [k, v] of this.url.searchParams.entries()) {
      // Last value wins for the convenient `.query` shortcut; multi-value via .queryAll
      q[k] = v;
    }
    this.query = q;
  }

  /** Time elapsed since the request started, in milliseconds. */
  get elapsedMs(): number {
    return Date.now() - this._startedAt;
  }

  /** HTTP method, uppercased. */
  get method(): string {
    return (this.req.method ?? "GET").toUpperCase();
  }

  /** Pathname (no query string). */
  get path(): string {
    return this.url.pathname;
  }

  /** Best-effort client IP (honours X-Forwarded-For when `trustProxy`). */
  get ip(): string {
    if (this.app.config.trustProxy) {
      const fwd = this.req.headers["x-forwarded-for"];
      if (typeof fwd === "string" && fwd.length > 0) {
        const first = fwd.split(",")[0];
        if (first) return first.trim();
      }
    }
    return this.req.socket?.remoteAddress ?? "";
  }

  /** True if the response has been sent. */
  get responded(): boolean {
    return this._responded || this.res.writableEnded;
  }

  /** Multi-value query getter. */
  queryAll(name: string): string[] {
    return this.url.searchParams.getAll(name);
  }

  /** Get a request header (case-insensitive). */
  header(name: string): string | undefined {
    const v = this.req.headers[name.toLowerCase()];
    if (v === undefined) return undefined;
    return Array.isArray(v) ? v.join(", ") : v;
  }

  /** Set a response header. Returns the context for chaining. */
  set(name: string, value: string | number | readonly string[]): this {
    this.res.setHeader(name, value as string | number | string[]);
    return this;
  }

  /** Set the response status. Returns the context for chaining. */
  status(code: number): this {
    this.res.statusCode = code;
    if (STATUS_TEXT[code]) this.res.statusMessage = STATUS_TEXT[code]!;
    return this;
  }

  /** Read & cache the parsed request body. */
  async body<T = unknown>(): Promise<T> {
    if (this._bodyParsed) return this._body as T;
    this._body = await parseBody(this.req, this.app.config.maxBodySize ?? 1024 * 1024);
    this._bodyParsed = true;
    return this._body as T;
  }

  /** Send a JSON response. */
  json(payload: unknown, status?: number): void {
    if (this.responded) return;
    if (status !== undefined) this.status(status);
    const body = JSON.stringify(payload);
    if (!this.res.hasHeader("content-type")) {
      this.res.setHeader("content-type", "application/json; charset=utf-8");
    }
    this.res.setHeader("content-length", Buffer.byteLength(body));
    this._responded = true;
    this.res.end(body);
  }

  /** Send a plain-text response. */
  text(payload: string, status?: number): void {
    if (this.responded) return;
    if (status !== undefined) this.status(status);
    if (!this.res.hasHeader("content-type")) {
      this.res.setHeader("content-type", "text/plain; charset=utf-8");
    }
    this.res.setHeader("content-length", Buffer.byteLength(payload));
    this._responded = true;
    this.res.end(payload);
  }

  /** Send an HTML response. */
  html(payload: string, status?: number): void {
    if (this.responded) return;
    if (status !== undefined) this.status(status);
    if (!this.res.hasHeader("content-type")) {
      this.res.setHeader("content-type", "text/html; charset=utf-8");
    }
    this.res.setHeader("content-length", Buffer.byteLength(payload));
    this._responded = true;
    this.res.end(payload);
  }

  /** Send a raw buffer/stream response. */
  send(payload: Buffer | Uint8Array | Readable | string, status?: number): void {
    if (this.responded) return;
    if (status !== undefined) this.status(status);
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
  end(status: number = 204): void {
    if (this.responded) return;
    this.status(status);
    this._responded = true;
    this.res.end();
  }

  /** Issue a redirect. */
  redirect(location: string, status: number = 302): void {
    if (!REDIRECT_CODES.has(status)) {
      throw new RangeError(`Invalid redirect status: ${status}`);
    }
    this.set("location", location);
    this.status(status);
    this._responded = true;
    this.res.end();
  }

  private detectProtocol(): string {
    if (this.app.config.trustProxy) {
      const fwdProto = this.req.headers["x-forwarded-proto"];
      if (typeof fwdProto === "string" && fwdProto.length > 0) {
        const first = fwdProto.split(",")[0];
        if (first) return first.trim();
      }
    }
    // `req.socket.encrypted` is true on TLS sockets
    return (this.req.socket as unknown as { encrypted?: boolean })?.encrypted ? "https" : "http";
  }
}
