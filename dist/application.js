import { createServer } from "node:http";
import { Context } from "./context.js";
import { Router } from "./router.js";
import { HttpError, MethodNotAllowed, NotFound, STATUS_TEXT } from "./errors.js";
import { HTTP_METHODS, } from "./types.js";
const ALL_METHODS = HTTP_METHODS;
export class Application {
    config;
    router = new Router();
    globalMiddleware = [];
    hooks = new Map();
    mounted = [];
    errorHandler = defaultErrorHandler;
    notFoundHandler = defaultNotFound;
    server;
    constructor(options = {}) {
        this.config = {
            trustProxy: options.trustProxy ?? false,
            maxBodySize: options.maxBodySize ?? 1024 * 1024,
            hideErrorDetails: options.hideErrorDetails ?? process.env["NODE_ENV"] === "production",
            requestTimeoutMs: options.requestTimeoutMs ?? 0,
        };
    }
    use(mw) {
        this.globalMiddleware.push(mw);
        return this;
    }
    onError(handler) {
        this.errorHandler = handler;
        return this;
    }
    onNotFound(handler) {
        this.notFoundHandler = handler;
        return this;
    }
    hook(event, listener) {
        let arr = this.hooks.get(event);
        if (!arr) {
            arr = [];
            this.hooks.set(event, arr);
        }
        arr.push(listener);
        return this;
    }
    get(path, ...handlers) {
        this.router.add("GET", path, handlers);
        return this;
    }
    post(path, ...handlers) {
        this.router.add("POST", path, handlers);
        return this;
    }
    put(path, ...handlers) {
        this.router.add("PUT", path, handlers);
        return this;
    }
    patch(path, ...handlers) {
        this.router.add("PATCH", path, handlers);
        return this;
    }
    delete(path, ...handlers) {
        this.router.add("DELETE", path, handlers);
        return this;
    }
    head(path, ...handlers) {
        this.router.add("HEAD", path, handlers);
        return this;
    }
    options(path, ...handlers) {
        this.router.add("OPTIONS", path, handlers);
        return this;
    }
    all(path, ...handlers) {
        for (const m of ALL_METHODS)
            this.router.add(m, path, handlers);
        return this;
    }
    mount(prefix, router) {
        if (!prefix.startsWith("/"))
            throw new Error("Mount prefix must start with '/'");
        const normalised = prefix === "/" ? "" : prefix.replace(/\/$/, "");
        for (const r of router.list()) {
            const composed = `${normalised}${r.path}` || "/";
            const handlers = router.find(r.method, r.path)?.handlers ?? [];
            this.router.add(r.method, composed, handlers);
        }
        this.mounted.push({ prefix: normalised || "/", router });
        return this;
    }
    async register(plugin, options) {
        await plugin.register(this, options);
        return this;
    }
    routes() {
        return this.router.list();
    }
    handler = (req, res) => {
        void this.handle(req, res);
    };
    async handle(req, res) {
        const ctx = new Context(req, res, this, {});
        let timeoutHandle;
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
            const chain = buildChain(this.globalMiddleware, match, this.notFoundHandler);
            await runChain(chain, ctx);
            if (!ctx.responded) {
                ctx.end(204);
            }
            await this.fire("response", ctx);
        }
        catch (err) {
            try {
                await this.fire("error", ctx, err);
                await this.errorHandler(err, ctx);
            }
            catch (handlerErr) {
                if (!ctx.responded) {
                    res.statusCode = 500;
                    res.setHeader("content-type", "application/json; charset=utf-8");
                    res.end(JSON.stringify({ error: "Internal Server Error", status: 500, message: "Internal Server Error" }));
                }
                console.error("[eddyjs] error handler threw:", handlerErr);
            }
        }
        finally {
            if (timeoutHandle)
                clearTimeout(timeoutHandle);
        }
    }
    async fire(event, ctx, extra) {
        const arr = this.hooks.get(event);
        if (!arr || arr.length === 0)
            return;
        for (const fn of arr) {
            try {
                await fn(ctx, extra);
            }
            catch (err) {
                console.error(`[eddyjs] hook "${event}" threw:`, err);
            }
        }
    }
    listen(port, host = "0.0.0.0") {
        return new Promise((resolve, reject) => {
            const server = createServer(this.handler);
            const onError = (err) => {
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
    async close() {
        const server = this.server;
        if (!server)
            return;
        await new Promise((resolve, reject) => {
            server.close((err) => (err ? reject(err) : resolve()));
        });
        this.server = undefined;
        await this.fire("close", undefined);
    }
}
function buildChain(globals, match, notFound) {
    const chain = [...globals];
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
        const h = handlers[i];
        const isLast = i === handlers.length - 1;
        if (isLast) {
            chain.push(async (ctx, next) => {
                if (h.length >= 2) {
                    await h(ctx, next);
                }
                else {
                    await h(ctx);
                }
            });
        }
        else {
            chain.push(h);
        }
    }
    return chain;
}
async function runChain(chain, ctx) {
    let lastIndex = -1;
    const dispatch = async (i) => {
        if (i <= lastIndex) {
            throw new Error("next() called multiple times");
        }
        lastIndex = i;
        const fn = chain[i];
        if (!fn)
            return;
        await fn(ctx, () => dispatch(i + 1));
    };
    await dispatch(0);
}
function defaultNotFound(ctx) {
    throw new NotFound(`Cannot ${ctx.method} ${ctx.path}`);
}
async function defaultErrorHandler(err, ctx) {
    if (ctx.responded)
        return;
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
//# sourceMappingURL=application.js.map