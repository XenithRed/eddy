/**
 * Demo server showing off EddyJS's API.
 *
 * Run from the project root:
 *   pnpm start          # tsx examples/server.ts
 *   pnpm dev            # tsx watch examples/server.ts
 *
 * Then visit http://localhost:5000/
 */
import {
  EddyJS,
  Router,
  cors,
  logger,
  NotFound,
  BadRequest,
  type Middleware,
} from "../src/index.js";

interface AppState extends Record<string, unknown> {
  requestId: string;
  user?: { id: string; name: string };
}

const app = new EddyJS<AppState>({
  trustProxy: true,
  hideErrorDetails: false,
});

// ---- Global middleware ----------------------------------------------------

app.use(logger());
app.use(cors({ origin: true, credentials: true }));

// Attach a per-request id and expose it as a response header.
const requestId: Middleware<AppState> = async (ctx, next) => {
  const id = ctx.header("x-request-id") ?? crypto.randomUUID();
  ctx.state.requestId = id;
  ctx.set("x-request-id", id);
  await next();
};
app.use(requestId);

// ---- Pages ----------------------------------------------------------------

const HOME_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>EddyJS — a modern HTTP framework</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root { color-scheme: light dark; }
      body {
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
        max-width: 760px;
        margin: 4rem auto;
        padding: 0 1.5rem;
        line-height: 1.6;
      }
      h1 { font-size: 2.25rem; margin-bottom: 0.25rem; }
      .tag { color: #6b7280; margin-top: 0; }
      code, pre {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        background: rgba(127,127,127,0.12);
        border-radius: 6px;
      }
      code { padding: 0.1rem 0.35rem; }
      pre { padding: 1rem; overflow-x: auto; }
      ul { padding-left: 1.25rem; }
      a { color: #2563eb; }
      .grid {
        display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem 1.5rem;
        margin: 1rem 0 2rem;
      }
      .grid div { padding: 0.5rem 0; border-bottom: 1px solid rgba(127,127,127,0.2); }
    </style>
  </head>
  <body>
    <h1>EddyJS</h1>
    <p class="tag">A modern, type-safe, high-performance HTTP framework for Node.js.</p>

    <h2>Try the demo endpoints</h2>
    <div class="grid">
      <div><a href="/health">GET /health</a></div><div>liveness probe</div>
      <div><a href="/hello/world">GET /hello/:name</a></div><div>named params</div>
      <div><a href="/api/users">GET /api/users</a></div><div>mounted sub-router</div>
      <div><a href="/api/users/42">GET /api/users/:id</a></div><div>typed params</div>
      <div><a href="/assets/img/logo.png">GET /assets/*path</a></div><div>wildcard tail</div>
      <div><a href="/error">GET /error</a></div><div>structured error response</div>
      <div><a href="/missing">GET /missing</a></div><div>404 handler</div>
    </div>

    <h2>Quick start</h2>
    <pre><code>import { EddyJS, logger, cors } from "eddyjs";

const app = new EddyJS();
app.use(logger());
app.use(cors());

app.get("/health", (ctx) =&gt; ctx.json({ ok: true }));
app.get("/users/:id", (ctx) =&gt; ctx.json({ id: ctx.params.id }));

await app.listen(3000);</code></pre>
  </body>
</html>`;

app.get("/", (ctx) => ctx.html(HOME_HTML));

app.get("/health", (ctx) =>
  ctx.json({
    ok: true,
    framework: "eddyjs",
    uptimeSeconds: Math.round(process.uptime()),
    requestId: ctx.state.requestId,
  }),
);

app.get("/hello/:name", (ctx) => {
  const name = ctx.params["name"];
  if (!name) throw new BadRequest("Missing :name");
  ctx.json({ greeting: `Hello, ${name}!` });
});

// ---- Sub-router (mounted under /api) --------------------------------------

const api = new Router<AppState>();

const users = [
  { id: "1", name: "Ada Lovelace" },
  { id: "42", name: "Grace Hopper" },
];

api.add("GET", "/users", [(ctx) => ctx.json({ users })]);
api.add("GET", "/users/:id", [
  (ctx) => {
    const id = ctx.params["id"];
    const user = users.find((u) => u.id === id);
    if (!user) throw new NotFound(`User ${id} not found`);
    ctx.json(user);
  },
]);
api.add("POST", "/users", [
  async (ctx) => {
    const body = await ctx.body<{ name?: unknown }>();
    if (!body || typeof body !== "object" || typeof (body as { name?: unknown }).name !== "string") {
      throw new BadRequest("Body must be { name: string }", { details: { received: body } });
    }
    const name = (body as { name: string }).name.trim();
    if (name.length === 0) throw new BadRequest("name must be non-empty");
    const id = String(users.length + 1);
    const created = { id, name };
    users.push(created);
    ctx.json(created, 201);
  },
]);

app.mount("/api", api);

// ---- Wildcard route -------------------------------------------------------

app.get("/assets/*path", (ctx) => {
  ctx.json({ servedAsset: ctx.params["path"] ?? "" });
});

// ---- Error demo -----------------------------------------------------------

app.get("/error", () => {
  throw new Error("Something broke on purpose — check the JSON response");
});

// ---- Boot -----------------------------------------------------------------

const PORT = Number(process.env["PORT"] ?? 5000);
const HOST = process.env["HOST"] ?? "0.0.0.0";
const { port, host } = await app.listen(PORT, HOST);
console.log(`\n  EddyJS listening on http://${host}:${port}\n`);
console.log("  Routes:");
for (const r of app.routes()) {
  console.log(`    ${r.method.padEnd(6)} ${r.path}`);
}
console.log();
const shutdown = async (signal: string) => {
  console.log(`\n  ${signal} received — shutting down`);
  try {
    await app.close();
    process.exit(0);
  } catch (err) {
    console.error("Error during shutdown:", err);
    process.exit(1);
  }
};
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
