/**
 * Base class for all errors thrown by EddyJS.
 *
 * Throw `HttpError` (or one of its named helpers) inside a handler or middleware
 * and EddyJS will translate it into a structured JSON response with the right
 * status code. Anything else thrown becomes a 500.
 */
export declare class HttpError extends Error {
    readonly status: number;
    readonly expose: boolean;
    readonly details?: unknown;
    constructor(status: number, message: string, options?: {
        expose?: boolean;
        details?: unknown;
        cause?: unknown;
    });
    toJSON(): {
        error: string;
        status: number;
        message: string;
        details?: unknown;
    };
}
export declare const BadRequest: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const Unauthorized: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const Forbidden: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const NotFound: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const MethodNotAllowed: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const Conflict: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const PayloadTooLarge: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const UnsupportedMediaType: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const UnprocessableEntity: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const TooManyRequests: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const InternalServerError: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const NotImplemented: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const ServiceUnavailable: {
    new (message?: string, options?: {
        details?: unknown;
        cause?: unknown;
    }): {
        readonly status: number;
        readonly expose: boolean;
        readonly details?: unknown;
        toJSON(): {
            error: string;
            status: number;
            message: string;
            details?: unknown;
        };
        name: string;
        message: string;
        stack?: string;
        cause?: unknown;
    };
    captureStackTrace(targetObject: object, constructorOpt?: Function): void;
    prepareStackTrace(err: Error, stackTraces: NodeJS.CallSite[]): any;
    stackTraceLimit: number;
};
export declare const STATUS_TEXT: Record<number, string>;
//# sourceMappingURL=errors.d.ts.map