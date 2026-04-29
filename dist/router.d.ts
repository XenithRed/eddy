import { type Handler, type HttpMethod, type Middleware } from "./types.js";
export interface RouteMatch<S> {
    method: HttpMethod;
    handlers: ReadonlyArray<Middleware<S> | Handler<S>>;
    params: Record<string, string>;
    path: string;
    /** True when the path matched some node, but not the requested method. */
    methodNotAllowed?: boolean;
    /** Set of methods registered at the matched node. */
    allowedMethods?: HttpMethod[];
}
export declare class Router<S = Record<string, unknown>> {
    private root;
    private routes;
    /** Register a route. Returns this for chaining. */
    add(method: HttpMethod, path: string, handlers: ReadonlyArray<Middleware<S> | Handler<S>>): this;
    /** Match a method+path; never throws. */
    find(method: string, pathname: string): RouteMatch<S> | undefined;
    private walk;
    /** Iterate over all registered routes — useful for debugging. */
    list(): ReadonlyArray<{
        method: HttpMethod;
        path: string;
    }>;
    /** Throw if the method is not a known HTTP verb. */
    static assertMethod(method: string): asserts method is HttpMethod;
}
//# sourceMappingURL=router.d.ts.map