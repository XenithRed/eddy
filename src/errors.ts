/**
 * Base class for all errors thrown by EddyJS.
 *
 * Throw `HttpError` (or one of its named helpers) inside a handler or middleware
 * and EddyJS will translate it into a structured JSON response with the right
 * status code. Anything else thrown becomes a 500.
 */
export class HttpError extends Error {
  public readonly status: number;
  public readonly expose: boolean;
  public readonly details?: unknown;

  constructor(
    status: number,
    message: string,
    options: { expose?: boolean; details?: unknown; cause?: unknown } = {},
  ) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.expose = options.expose ?? status < 500;
    this.details = options.details;
    if (options.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }

  toJSON(): { error: string; status: number; message: string; details?: unknown } {
    return {
      error: STATUS_TEXT[this.status] ?? "Error",
      status: this.status,
      message: this.expose ? this.message : "Internal Server Error",
      ...(this.expose && this.details !== undefined ? { details: this.details } : {}),
    };
  }
}

const make = (status: number, defaultMsg: string) =>
  class extends HttpError {
    constructor(message: string = defaultMsg, options?: { details?: unknown; cause?: unknown }) {
      super(status, message, options);
    }
  };

export const BadRequest = make(400, "Bad Request");
export const Unauthorized = make(401, "Unauthorized");
export const Forbidden = make(403, "Forbidden");
export const NotFound = make(404, "Not Found");
export const MethodNotAllowed = make(405, "Method Not Allowed");
export const Conflict = make(409, "Conflict");
export const PayloadTooLarge = make(413, "Payload Too Large");
export const UnsupportedMediaType = make(415, "Unsupported Media Type");
export const UnprocessableEntity = make(422, "Unprocessable Entity");
export const TooManyRequests = make(429, "Too Many Requests");
export const InternalServerError = make(500, "Internal Server Error");
export const NotImplemented = make(501, "Not Implemented");
export const ServiceUnavailable = make(503, "Service Unavailable");

export const STATUS_TEXT: Record<number, string> = {
  100: "Continue",
  101: "Switching Protocols",
  200: "OK",
  201: "Created",
  202: "Accepted",
  204: "No Content",
  301: "Moved Permanently",
  302: "Found",
  304: "Not Modified",
  307: "Temporary Redirect",
  308: "Permanent Redirect",
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  408: "Request Timeout",
  409: "Conflict",
  413: "Payload Too Large",
  415: "Unsupported Media Type",
  422: "Unprocessable Entity",
  429: "Too Many Requests",
  500: "Internal Server Error",
  501: "Not Implemented",
  502: "Bad Gateway",
  503: "Service Unavailable",
  504: "Gateway Timeout",
};
