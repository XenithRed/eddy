import { type IncomingMessage, type ServerResponse } from "node:http";
import { Router } from "./router.js";
import { type AppOptions, type ErrorHandler, type Handler, type HookEvent, type HookListener, type HttpMethod, type Middleware, type Plugin } from "./types.js";
export declare class Application<S extends Record<string, unknown> = Record<string, unknown>> {
    readonly config: Required<AppOptions>;
    private readonly router;
    private readonly globalMiddleware;
    private readonly hooks;
    private readonly mounted;
    private errorHandler;
    private notFoundHandler;
    private server?;
    constructor(options?: AppOptions);
    use(mw: Middleware<S>): this;
    onError(handler: ErrorHandler<S>): this;
    onNotFound(handler: Handler<S>): this;
    hook(event: HookEvent, listener: HookListener<S>): this;
    get(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this;
    post(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this;
    put(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this;
    patch(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this;
    delete(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this;
    head(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this;
    options(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this;
    all(path: string, ...handlers: Array<Middleware<S> | Handler<S>>): this;
    mount(prefix: string, router: Router<S>): this;
    register<O = unknown>(plugin: Plugin<S, O>, options?: O): Promise<this>;
    routes(): ReadonlyArray<{
        method: HttpMethod;
        path: string;
    }>;
    readonly handler: (req: IncomingMessage, res: ServerResponse) => void;
    private handle;
    private fire;
    listen(port: number, host?: string): Promise<{
        port: number;
        host: string;
    }>;
    close(): Promise<void>;
}
//# sourceMappingURL=application.d.ts.map