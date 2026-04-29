# EddyJS

> A modern, type-safe, high-performance HTTP framework for Node.js — designed to surpass Express in clarity, performance, and developer experience.

<p>
  <img src="https://img.shields.io/npm/v/eddyjs?style=flat-square&label=npm&color=0ea5e9" alt="npm version" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="license" />
  <img src="https://img.shields.io/badge/dependencies-zero-violet?style=flat-square" alt="zero dependencies" />
  <img src="https://img.shields.io/badge/module-ESM-f97316?style=flat-square" alt="ESM" />
  <img src="https://img.shields.io/badge/TypeScript-first--class-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

```ts
import { EddyJS, logger, cors } from "eddyjs";

const app = new EddyJS();
app.use(logger());
app.use(cors());

app.get("/health", (ctx) => ctx.json({ ok: true }));
app.get("/users/:id", (ctx) => ctx.json({ id: ctx.params.id }));

await app.listen(3000);
```

---

## Why EddyJS?

|  | EddyJS | Express |
|---|---|---|
| TypeScript-first | First-class, end-to-end types — no `@types/*` needed | Bolt-on types via DefinitelyTyped |
| Router | O(depth) radix tree with params and wildcards | O(n) regex iteration |
| Middleware | Async onion model (Koa-style) with full typing | Callback-based, untyped `next(err)` |
| Errors | Structured `HttpError` class hierarchy + JSON output | DIY error middleware |
| Body parsing | Built-in (JSON, urlencoded, text, binary) with size limits | Requires `body-parser`/`express.json()` |
| Hooks | `request` / `response` / `error` / `route` / `close` | None |
| Plugins | Explicit `Plugin.register(app, opts)` contract | Ad-hoc middleware |
| Dependencies | **Zero** runtime dependencies | Several |
| Module system | Native ESM | CJS by default |

---

## Features

<img src="https://cdn.jsdelivr.net/npm/lucide-static@0.321.0/icons/zap.svg" width="16" height="16" align="top" alt="fast" /> &nbsp;**Fast** — radix-tree router, no regex iteration, minimal allocations.

<img src="https://cdn.jsdelivr.net/npm/lucide-static@0.321.0/icons/shield.svg" width="16" height="16" align="top" alt="type-safe" /> &nbsp;**Type-safe** — generic `Application<S>` and `Context<S>` carry your per-request state across middleware.

<img src="https://cdn.jsdelivr.net/npm/lucide-static@0.321.0/icons/layers.svg" width="16" height="16" align="top" alt="onion middleware" /> &nbsp;**Onion middleware** — `(ctx, next)` model with proper before/after semantics.

<img src="https://cdn.jsdelivr.net/npm/lucide-static@0.321.0/icons/shield-check.svg" width="16" height="16" align="top" alt="robust" /> &nbsp;**Robust** — central `HttpError` hierarchy and a default JSON error handler that hides internals in production.

<img src="https://cdn.jsdelivr.net/npm/lucide-static@0.321.0/icons/plug.svg" width="16" height="16" align="top" alt="pluggable" /> &nbsp;**Pluggable** — built-in `cors` and `logger` plugins; bring your own with the `Plugin` contract.

<img src="https://cdn.jsdelivr.net/npm/lucide-static@0.321.0/icons/activity.svg" width="16" height="16" align="top" alt="observable" /> &nbsp;**Observable** — lifecycle hooks for tracing, metrics, and audit logging.

<img src="https://cdn.jsdelivr.net/npm/lucide-static@0.321.0/icons/package.svg" width="16" height="16" align="top" alt="zero dependencies" /> &nbsp;**Zero dependencies** — pure Node.js standard library at runtime.

---

## Install

```bash
npm install eddyjs
# or
pnpm add eddyjs
```

---

## Routing

```ts
app.get("/users", listUsers);
app.get("/users/:id", getUser);
app.post("/users", createUser);
app.get("/files/*path", serveFile);   // wildcard tail
app.all("/health", healthCheck);      // any verb

// Sub-routers
import { Router } from "eddyjs";
const api = new Router();
api.add("GET", "/posts", listPosts);
app.mount("/api/v1", api);
```

## Middleware

```ts
app.use(async (ctx, next) => {
  const started = Date.now();
  await next();
  ctx.set("x-response-time", `${Date.now() - started}ms`);
});
```

## Errors

```ts
import { NotFound, BadRequest } from "eddyjs";

app.get("/users/:id", (ctx) => {
  const user = db.find(ctx.params.id);
  if (!user) throw new NotFound(`User ${ctx.params.id} not found`);
  ctx.json(user);
});

// Anything thrown becomes a structured JSON response:
// { "error": "Not Found", "status": 404, "message": "User abc not found" }
```

## Hooks

```ts
app.hook("request", (ctx) => metrics.increment("http.requests"));
app.hook("response", (ctx) => metrics.timing("http.duration", ctx.elapsedMs));
app.hook("error", (ctx, err) => sentry.captureException(err));
```

## Plugins

```ts
import { cors, logger } from "eddyjs";

app.use(logger());
app.use(cors({ origin: true, credentials: true }));
```

Bring your own:

```ts
import type { Plugin } from "eddyjs";

const requestId: Plugin = {
  name: "request-id",
  register(app) {
    app.use(async (ctx, next) => {
      ctx.set("x-request-id", crypto.randomUUID());
      await next();
    });
  },
};

await app.register(requestId);
```

---

## Demo

A full demo lives in [`examples/server.ts`](./examples/server.ts).

```bash
pnpm install
pnpm start         # http://localhost:5000
```

---

## License

MIT