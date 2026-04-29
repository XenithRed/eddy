import type { IncomingMessage, ServerResponse } from "node:http";
import type { Context } from "./context.js";

/** HTTP methods supported by EddyJS. */
export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";

export const HTTP_METHODS: readonly HttpMethod[] = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
] as const;

/** A handler that processes a request inside a context. */
export type Handler<S = Record<string, unknown>> = (
  ctx: Context<S>,
) => unknown | Promise<unknown>;

/** Onion-model middleware. Call `next()` to invoke the rest of the chain. */
export type Middleware<S = Record<string, unknown>> = (
  ctx: Context<S>,
  next: Next,
) => unknown | Promise<unknown>;

/** Continuation function passed to middleware. */
export type Next = () => Promise<void>;

/** Centralised error handler signature. */
export type ErrorHandler<S = Record<string, unknown>> = (
  err: unknown,
  ctx: Context<S>,
) => unknown | Promise<unknown>;

/** Hook events fired by the application. */
export type HookEvent =
  | "request"
  | "response"
  | "error"
  | "route"
  | "close";

export type HookListener<S = Record<string, unknown>> = (
  ctx: Context<S>,
  extra?: unknown,
) => unknown | Promise<unknown>;

/** Raw Node.js request/response pair. */
export interface RawHttp {
  req: IncomingMessage;
  res: ServerResponse;
}

/** Compiled route information attached to a context after matching. */
export interface MatchedRoute {
  method: HttpMethod;
  path: string;
  params: Record<string, string>;
}

/** Application options. */
export interface AppOptions {
  /** Trust the X-Forwarded-* headers when set by a reverse proxy. */
  trustProxy?: boolean;
  /** Maximum body size in bytes for the built-in body parser. Default 1 MiB. */
  maxBodySize?: number;
  /** Hide internal stack traces from JSON error responses. Default true in production. */
  hideErrorDetails?: boolean;
  /** Optional default response timeout in ms. */
  requestTimeoutMs?: number;
}

/** Plugin contract — receives the application instance to register routes/hooks. */
export interface Plugin<
  S extends Record<string, unknown> = Record<string, unknown>,
  O = unknown,
> {
  name: string;
  // Forward declared — full type lives in application.ts
  register: (app: import("./application.js").Application<S>, options?: O) => void | Promise<void>;
}
