import type { Middleware } from "../types.js";

export interface LoggerOptions {
  write?: (line: string) => void;
  skip?: (method: string, path: string) => boolean;
}

const RESET = "\x1b[0m";
const COLOURS = {
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  cyan: "\x1b[36m",
  grey: "\x1b[90m",
} as const;

function colourise(status: number): string {
  if (status >= 500) return COLOURS.red;
  if (status >= 400) return COLOURS.yellow;
  if (status >= 300) return COLOURS.cyan;
  return COLOURS.green;
}
export function logger(options: LoggerOptions = {}): Middleware {
  const write = options.write ?? ((line) => console.log(line));
  return async (ctx, next) => {
    if (options.skip?.(ctx.method, ctx.path)) {
      await next();
      return;
    }
    const start = Date.now();
    try {
      await next();
    } finally {
      const ms = Date.now() - start;
      const status = ctx.res.statusCode;
      const colour = colourise(status);
      write(
        `${COLOURS.grey}${new Date().toISOString()}${RESET} ` +
          `${ctx.method.padEnd(6)} ${ctx.path} ${colour}${status}${RESET} ${COLOURS.grey}${ms}ms${RESET}`,
      );
    }
  };
}