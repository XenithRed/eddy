/**
 * EddyJS — a modern, type-safe, high-performance HTTP framework for Node.js.
 *
 * @example
 * ```ts
 * import { EddyJS, logger, cors } from "eddyjs";
 *
 * const app = new EddyJS();
 * app.use(logger());
 * app.use(cors());
 *
 * app.get("/health", (ctx) => ctx.json({ ok: true }));
 * app.get("/users/:id", (ctx) => ctx.json({ id: ctx.params.id }));
 *
 * await app.listen(3000);
 * ```
 */
export { Application, Application as EddyJS } from "./application.js";
export { Context } from "./context.js";
export { Router } from "./router.js";
export {
  HttpError,
  BadRequest,
  Unauthorized,
  Forbidden,
  NotFound,
  MethodNotAllowed,
  Conflict,
  PayloadTooLarge,
  UnsupportedMediaType,
  UnprocessableEntity,
  TooManyRequests,
  InternalServerError,
  NotImplemented,
  ServiceUnavailable,
  STATUS_TEXT,
} from "./errors.js";
export type {
  AppOptions,
  ErrorHandler,
  Handler,
  HookEvent,
  HookListener,
  HttpMethod,
  MatchedRoute,
  Middleware,
  Next,
  Plugin,
} from "./types.js";

export { cors, type CorsOptions } from "./plugins/cors.js";
export { logger, type LoggerOptions } from "./plugins/logger.js";
