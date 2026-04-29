export function cors(options = {}) {
    const { origin = "*", methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], allowedHeaders, exposedHeaders, credentials = false, maxAge, optionsSuccessStatus = 204, } = options;
    const resolveOrigin = (reqOrigin) => {
        if (origin === true)
            return reqOrigin ?? "*";
        if (origin === false)
            return undefined;
        if (typeof origin === "string")
            return origin;
        if (Array.isArray(origin)) {
            return reqOrigin && origin.includes(reqOrigin) ? reqOrigin : undefined;
        }
        if (typeof origin === "function") {
            return reqOrigin && origin(reqOrigin) ? reqOrigin : undefined;
        }
        return undefined;
    };
    return async (ctx, next) => {
        const reqOrigin = ctx.header("origin");
        const allowed = resolveOrigin(reqOrigin);
        if (allowed)
            ctx.set("access-control-allow-origin", allowed);
        if (allowed && allowed !== "*")
            ctx.set("vary", "Origin");
        if (credentials)
            ctx.set("access-control-allow-credentials", "true");
        if (exposedHeaders && exposedHeaders.length > 0) {
            ctx.set("access-control-expose-headers", exposedHeaders.join(", "));
        }
        if (ctx.method === "OPTIONS" && ctx.header("access-control-request-method")) {
            ctx.set("access-control-allow-methods", methods.join(", "));
            const reqHeaders = allowedHeaders
                ? allowedHeaders.join(", ")
                : ctx.header("access-control-request-headers");
            if (reqHeaders)
                ctx.set("access-control-allow-headers", reqHeaders);
            if (typeof maxAge === "number")
                ctx.set("access-control-max-age", String(maxAge));
            ctx.end(optionsSuccessStatus);
            return;
        }
        await next();
    };
}
//# sourceMappingURL=cors.js.map