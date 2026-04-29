import { HTTP_METHODS } from "./types.js";
class Node {
    /** Static children keyed by literal segment. */
    children = new Map();
    /** Single param child (e.g. ":id"). */
    paramChild;
    /** Wildcard child (e.g. "*path"). Captures the rest of the path. */
    wildcardChild;
    /** Method -> handlers chain at this node. */
    routes = new Map();
}
export class Router {
    root = new Node();
    routes = [];
    /** Register a route. Returns this for chaining. */
    add(method, path, handlers) {
        if (!path.startsWith("/"))
            throw new Error(`Route path must start with '/': ${path}`);
        if (handlers.length === 0)
            throw new Error("At least one handler is required");
        const segments = splitPath(path);
        let node = this.root;
        for (const seg of segments) {
            if (seg.startsWith(":")) {
                const name = seg.slice(1);
                if (!name)
                    throw new Error(`Empty param name in path: ${path}`);
                if (node.paramChild && node.paramChild.name !== name) {
                    throw new Error(`Conflicting param name at the same position: ` +
                        `'${node.paramChild.name}' vs '${name}' in '${path}'`);
                }
                if (!node.paramChild)
                    node.paramChild = { name, node: new Node() };
                node = node.paramChild.node;
            }
            else if (seg.startsWith("*")) {
                const name = seg.slice(1) || "wildcard";
                if (!node.wildcardChild)
                    node.wildcardChild = { name, node: new Node() };
                node = node.wildcardChild.node;
                // Wildcards must be terminal
                break;
            }
            else {
                let child = node.children.get(seg);
                if (!child) {
                    child = new Node();
                    node.children.set(seg, child);
                }
                node = child;
            }
        }
        if (node.routes.has(method)) {
            throw new Error(`Duplicate route registered: ${method} ${path}`);
        }
        node.routes.set(method, handlers);
        this.routes.push({ method, path, handlers });
        return this;
    }
    /** Match a method+path; never throws. */
    find(method, pathname) {
        const m = method.toUpperCase();
        const segments = splitPath(pathname);
        const params = {};
        const node = this.walk(this.root, segments, 0, params);
        if (!node)
            return undefined;
        const handlers = node.routes.get(m);
        if (handlers) {
            return { method: m, handlers, params, path: pathname };
        }
        // HEAD falls back to GET — standard HTTP semantics.
        if (m === "HEAD") {
            const get = node.routes.get("GET");
            if (get)
                return { method: "HEAD", handlers: get, params, path: pathname };
        }
        const allowed = [...node.routes.keys()];
        if (allowed.length > 0) {
            return {
                method: m,
                handlers: [],
                params,
                path: pathname,
                methodNotAllowed: true,
                allowedMethods: allowed,
            };
        }
        return undefined;
    }
    walk(node, segs, idx, params) {
        if (idx === segs.length)
            return node;
        const seg = segs[idx];
        // 1. Try a static match first — most specific.
        const staticChild = node.children.get(seg);
        if (staticChild) {
            const found = this.walk(staticChild, segs, idx + 1, params);
            if (found)
                return found;
        }
        // 2. Then try a param match.
        if (node.paramChild) {
            params[node.paramChild.name] = decodeSafely(seg);
            const found = this.walk(node.paramChild.node, segs, idx + 1, params);
            if (found)
                return found;
            delete params[node.paramChild.name];
        }
        // 3. Finally fall back to a wildcard, capturing the rest.
        if (node.wildcardChild) {
            params[node.wildcardChild.name] = segs.slice(idx).map(decodeSafely).join("/");
            return node.wildcardChild.node;
        }
        return undefined;
    }
    /** Iterate over all registered routes — useful for debugging. */
    list() {
        return this.routes.map((r) => ({ method: r.method, path: r.path }));
    }
    /** Throw if the method is not a known HTTP verb. */
    static assertMethod(method) {
        if (!HTTP_METHODS.includes(method)) {
            throw new Error(`Unknown HTTP method: ${method}`);
        }
    }
}
function splitPath(pathname) {
    // Normalise: strip query/hash, collapse trailing slash (but keep root "/"),
    // then split into segments.
    let p = pathname;
    const q = p.indexOf("?");
    if (q !== -1)
        p = p.slice(0, q);
    const h = p.indexOf("#");
    if (h !== -1)
        p = p.slice(0, h);
    if (p.length > 1 && p.endsWith("/"))
        p = p.slice(0, -1);
    if (p === "/" || p === "")
        return [];
    // Skip the leading slash so "/a/b" -> ["a", "b"]
    return p.slice(1).split("/");
}
function decodeSafely(s) {
    try {
        return decodeURIComponent(s);
    }
    catch {
        return s;
    }
}
//# sourceMappingURL=router.js.map