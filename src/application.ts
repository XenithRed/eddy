import { createServer, type Server, type IncomingMessage, type ServerResponse } from "node:http";
import { Context } from "./context.js";
import { Router, type RouteMatch } from "./router.js";
import { HttpError, MethodNotAllowed, NotFound, STATUS_TEXT } from "./errors.js";
import {
  HTTP_METHODS,
  type AppOptions,
  type ErrorHandler,
  type Handler,
  type HookEvent,
  type HookListener,
  type HttpMethod,
  type Middleware,
  type Plugin,
} from "./types.js";

const ALL_METHODS = HTTP_METHODS;
export class Application<S extends Record<string, unknown> = Record<string, unknown>> {
  readonly config: Required<AppOptions>;
  private readonly router = new Router<S>();
  private readonly globalMiddleware: Middleware<S>[] = [];
  private readonly hooks: Map<HookEvent, HookListener<S>[]> = new Map();
  private readonly mounted: { prefix: string; router: Router<S> }[] = [];
  private errorHandler: ErrorHandler<S> = defaultErrorHandler;
  private notFoundHandler: Handler<S> = defaultNotFound;
  private server?: Server;
  constructor(options: AppOptions = {}) {
    this.config = {
      trustProxy: options.trustProxy ?? false,
      maxBodySize: options.maxBodySize ?? 1024 * 1024,
      hideErrorDetails: options.hideErrorDetails ?? process.env["NODE_ENV"] === "production",
      requestTimeoutMs: options.requestTimeoutMs ?? 0,
    };
  }
  use(mw: Middleware<S>): this {
    this.globalMiddleware.push(mw);
    return this;
  }
  onError(handler: ErrorHandler<S>): this {
    this.errorHandler = handler;
    return this;
  }
  onNotFound(handler: Handler<S>): this {
    this.notFoundHandler = handler;
    return this;
  }
  hook(event: HookEvent, listener: HookListener<S>): this {
    let arr = this.hooks.get(event);
    if (!arr) {
      arr = [];
      this.hooks.set(event, arr);
    }
    arr.push(listener);
    return this;
  }
  get(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this {
    this.router.add("GET", path, handlers);
    return this;
  }
  post(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this {
    this.router.add("POST", path, handlers);
    return this;
  }
  put(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this {
    this.router.add("PUT", path, handlers);
    return this;
  }
  patch(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this {
    this.router.add("PATCH", path, handlers);
    return this;
  }
  delete(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this {
    this.router.add("DELETE", path, handlers);
    return this;
  }
  head(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this {
    this.router.add("HEAD", path, handlers);
    return this;
  }
  options(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this {
    this.router.add("OPTIONS", path, handlers);
    return this;
  }
  all(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this {
    for (const m of ALL_METHODS) this.router.add(m, path, handlers);
    return this;
  }
  mount(prefix: string, router: Router<S>): this {
    if (!prefix.startsWith("/")) throw new Error("Mount prefix must start with '/'");
    const normalised = prefix === "/" ? "" : prefix.replace(/\/$/, "");
    for (const r of router.list()) {
      const composed = `${normalised}${r.path}` || "/";
      const handlers = router.find(r.method, r.path)?.handlers ?? [];
      this.router.add(r.method, composed, handlers);
    }
    this.mounted.push({ prefix: normalised || "/", router });
    return this;
  }
  async register<O = unknown>(plugin: Plugin<S, O>, options?: O): Promise<this> {
    await plugin.register(this, options);
    return this;
  }
  routes(): ReadonlyArray<{ method: HttpMethod; path: string }> {
    return this.router.list();
  }
  readonly handler = (req: IncomingMessage, res: ServerResponse): void => {
    void this.handle(req, res);
  };
  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const ctx = new Context<S>(req, res, this, {} as S);
    let timeoutHandle: NodeJS.Timeout | undefined;
    if (this.config.requestTimeoutMs > 0) {
      timeoutHandle = setTimeout(() => {
        if (!ctx.responded) {
          res.statusCode = 408;
          res.setHeader("content-type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ error: "Request Timeout", status: 408, message: "Request timed out" }));
        }
      }, this.config.requestTimeoutMs);
      timeoutHandle.unref?.();
    }
    try {
      await this.fire("request", ctx);
      const match = this.router.find(ctx.method, ctx.path);
      if (match) {
        ctx.params = match.params;
        ctx.route = { method: match.method, path: match.path, params: match.params };
        await this.fire("route", ctx);
      }
      const chain = buildChain<S>(this.globalMiddleware, match, this.notFoundHandler);
      await runChain(chain, ctx);
      if (!ctx.responded) {
        ctx.end(204);
      }
      await this.fire("response", ctx);
    } catch (err) {
      try {
        await this.fire("error", ctx, err);
        await this.errorHandler(err, ctx);
      } catch (handlerErr) {
        if (!ctx.responded) {
          res.statusCode = 500;
          res.setHeader("content-type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ error: "Internal Server Error", status: 500, message: "Internal Server Error" }));
        }
        console.error("[eddyjs] error handler threw:", handlerErr);
      }
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  }
  private async fire(event: HookEvent, ctx: Context<S>, extra?: unknown): Promise<void> {
    const arr = this.hooks.get(event);
    if (!arr || arr.length === 0) return;
    for (const fn of arr) {
      try {
        await fn(ctx, extra);
      } catch (err) {
        console.error(`[eddyjs] hook "${event}" threw:`, err);
      }
    }
  }
  listen(port: number, host: string = "0.0.0.0"): Promise<{ port: number; host: string }> {
    return new Promise((resolve, reject) => {
      const server = createServer(this.handler);
      const onError = (err: Error) => {
        server.off("listening", onListening);
        reject(err);
      };
      const onListening = () => {
        server.off("error", onError);
        this.server = server;
        const addr = server.address();
        const actualPort = typeof addr === "object" && addr ? addr.port : port;
        resolve({ port: actualPort, host });
      };
      server.once("error", onError);
      server.once("listening", onListening);
      server.listen(port, host);
    });
  }
  async close(): Promise<void> {
    const server = this.server;
    if (!server) return;
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    this.server = undefined;
    await this.fire("close", undefined as any);
  }
}
function buildChain<S>(
  globals: ReadonlyArray<Middleware<S>>,
  match: RouteMatch<S> | undefined,
  notFound: Handler<S>,
): Array<Middleware<S>> {
  const chain: Array<Middleware<S>> = [...globals];
  if (!match) {
    chain.push(async (ctx, next) => {
      await notFound(ctx);
      void next;
    });
    return chain;
  }
  if (match.methodNotAllowed) {
    chain.push(async (ctx) => {
      const allowed = (match.allowedMethods ?? []).join(", ");
      ctx.set("allow", allowed);
      throw new MethodNotAllowed(`Method ${ctx.method} not allowed on ${ctx.path}`);
    });
    return chain;
  }
  const handlers = match.handlers;
  for (let i = 0; i < handlers.length; i++) {
    const h = handlers[i]!;
    const isLast = i === handlers.length - 1;
    if (isLast) {
      chain.push(async (ctx, next) => {
        if (h.length >= 2) {
          await (h as Middleware<S>)(ctx, next);
        } else {
          await (h as Handler<S>)(ctx);
        }
      });
    } else {
      chain.push(h as Middleware<S>);
    }
  }
  return chain;
}
async function runChain<S>(chain: ReadonlyArray<Middleware<S>>, ctx: Context<S>): Promise<void> {
  let lastIndex = -1;
  const dispatch = async (i: number): Promise<void> => {
    if (i <= lastIndex) {
      throw new Error("next() called multiple times");
    }
    lastIndex = i;
    const fn = chain[i];
    if (!fn) return;
    await fn(ctx, () => dispatch(i + 1));
  };
  await dispatch(0);
}
function defaultNotFound<S>(ctx: Context<S>): void {
  throw new NotFound(`Cannot ${ctx.method} ${ctx.path}`);
}
async function defaultErrorHandler<S>(err: unknown, ctx: Context<S>): Promise<void> {
  if (ctx.responded) return;

  if (err instanceof HttpError) {
    ctx.status(err.status).json(err.toJSON());
    return;
  }
  console.error("[eddyjs] unhandled error:", err);
  const hide = ctx.app.config.hideErrorDetails ?? false;
  const message = err instanceof Error ? err.message : String(err);
  ctx.status(500).json({
    error: STATUS_TEXT[500],
    status: 500,
    message: hide ? "Internal Server Error" : message,
    ...(hide ? {} : { stack: err instanceof Error ? err.stack : undefined }),
  });
}
