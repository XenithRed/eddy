import { HTTP_METHODS, type Handler, type HttpMethod, type Middleware } from "./types.js";

/**
 * Radix-tree-style router with support for:
 *   - Static segments:        /users/profile
 *   - Named params:           /users/:id
 *   - Wildcard tail:          /assets/*path
 *
 * The tree is built once and matched per request — O(depth) per lookup,
 * never iterating over all routes. Method dispatch is O(1) per node.
 */

interface Route<S> {
  method: HttpMethod;
  path: string;
  handlers: ReadonlyArray<Middleware<S> | Handler<S>>;
}

class Node<S> {
  /** Static children keyed by literal segment. */
  children: Map<string, Node<S>> = new Map();
  /** Single param child (e.g. ":id"). */
  paramChild?: { name: string; node: Node<S> };
  /** Wildcard child (e.g. "*path"). Captures the rest of the path. */
  wildcardChild?: { name: string; node: Node<S> };
  /** Method -> handlers chain at this node. */
  routes: Map<HttpMethod, ReadonlyArray<Middleware<S> | Handler<S>>> = new Map();
}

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

export class Router<S = Record<string, unknown>> {
  private root: Node<S> = new Node<S>();
  private routes: Route<S>[] = [];

  /** Register a route. Returns this for chaining. */
  add(
    method: HttpMethod,
    path: string,
    handlers: ReadonlyArray<Middleware<S> | Handler<S>>,
  ): this {
    if (!path.startsWith("/")) throw new Error(`Route path must start with '/': ${path}`);
    if (handlers.length === 0) throw new Error("At least one handler is required");

    const segments = splitPath(path);
    let node = this.root;
    for (const seg of segments) {
      if (seg.startsWith(":")) {
        const name = seg.slice(1);
        if (!name) throw new Error(`Empty param name in path: ${path}`);
        if (node.paramChild && node.paramChild.name !== name) {
          throw new Error(
            `Conflicting param name at the same position: ` +
              `'${node.paramChild.name}' vs '${name}' in '${path}'`,
          );
        }
        if (!node.paramChild) node.paramChild = { name, node: new Node<S>() };
        node = node.paramChild.node;
      } else if (seg.startsWith("*")) {
        const name = seg.slice(1) || "wildcard";
        if (!node.wildcardChild) node.wildcardChild = { name, node: new Node<S>() };
        node = node.wildcardChild.node;
        // Wildcards must be terminal
        break;
      } else {
        let child = node.children.get(seg);
        if (!child) {
          child = new Node<S>();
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
  find(method: string, pathname: string): RouteMatch<S> | undefined {
    const m = method.toUpperCase() as HttpMethod;
    const segments = splitPath(pathname);
    const params: Record<string, string> = {};

    const node = this.walk(this.root, segments, 0, params);
    if (!node) return undefined;

    const handlers = node.routes.get(m);
    if (handlers) {
      return { method: m, handlers, params, path: pathname };
    }

    // HEAD falls back to GET — standard HTTP semantics.
    if (m === "HEAD") {
      const get = node.routes.get("GET");
      if (get) return { method: "HEAD", handlers: get, params, path: pathname };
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

  private walk(
    node: Node<S>,
    segs: string[],
    idx: number,
    params: Record<string, string>,
  ): Node<S> | undefined {
    if (idx === segs.length) return node;

    const seg = segs[idx]!;

    // 1. Try a static match first — most specific.
    const staticChild = node.children.get(seg);
    if (staticChild) {
      const found = this.walk(staticChild, segs, idx + 1, params);
      if (found) return found;
    }

    // 2. Then try a param match.
    if (node.paramChild) {
      params[node.paramChild.name] = decodeSafely(seg);
      const found = this.walk(node.paramChild.node, segs, idx + 1, params);
      if (found) return found;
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
  list(): ReadonlyArray<{ method: HttpMethod; path: string }> {
    return this.routes.map((r) => ({ method: r.method, path: r.path }));
  }

  /** Throw if the method is not a known HTTP verb. */
  static assertMethod(method: string): asserts method is HttpMethod {
    if (!HTTP_METHODS.includes(method as HttpMethod)) {
      throw new Error(`Unknown HTTP method: ${method}`);
    }
  }
}

function splitPath(pathname: string): string[] {
  // Normalise: strip query/hash, collapse trailing slash (but keep root "/"),
  // then split into segments.
  let p = pathname;
  const q = p.indexOf("?");
  if (q !== -1) p = p.slice(0, q);
  const h = p.indexOf("#");
  if (h !== -1) p = p.slice(0, h);
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  if (p === "/" || p === "") return [];
  // Skip the leading slash so "/a/b" -> ["a", "b"]
  return p.slice(1).split("/");
}

function decodeSafely(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
