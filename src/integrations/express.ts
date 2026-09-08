import type {
  ErrorExplanation,
  ErroraMiddlewareOptions,
  Environment,
} from "../types.js";
import { explainError } from "../core/analyzer.js";
import { formatTerminal } from "../formatters/terminal.js";
import { createSanitizer, defaultSanitizer } from "../sanitizer/sanitizer.js";
import { randomBytes } from "node:crypto";

/**
 * Generate a secure random request ID.
 */
function generateRequestId(): string {
  return "req_" + randomBytes(12).toString("hex");
}

/**
 * Get the request ID from the request, preserving existing IDs where available.
 */
function getRequestId(
  req: { headers?: Record<string, string | string[] | undefined> },
  options: ErroraMiddlewareOptions,
): string | undefined {
  if (!options.requestId) {
    return undefined;
  }

  // Preserve existing request ID from headers
  if (options.requestId === "preserve" || options.requestId === true) {
    const existingId =
      req.headers?.["x-request-id"] ||
      req.headers?.["x-correlation-id"] ||
      req.headers?.["request-id"];
    if (existingId && typeof existingId === "string") {
      return existingId;
    }
  }

  // Generate a new ID
  if (options.requestId === true || options.requestId === "generate") {
    return generateRequestId();
  }

  return undefined;
}

/**
 * Express error-handling middleware powered by Errora.
 *
 * In development: shows detailed diagnostic information.
 * In production: returns only a safe, sanitized response.
 *
 * @example
 * ```ts
 * import express from "express";
 * import { erroraMiddleware } from "@devtosoft/errora";
 *
 * const app = express();
 *
 * app.use(erroraMiddleware({ environment: "development" }));
 * ```
 */
export function erroraMiddleware(options?: ErroraMiddlewareOptions) {
  const environment: Environment = options?.environment || "production";
  const sanitizer = options?.sanitizer || defaultSanitizer;
  const rules = options?.rules;
  const log = options?.log;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function erroraErrorHandler(
    err: Error,
    _req: { headers?: Record<string, string | string[] | undefined> },
    res: {
      status: (code: number) => { json: (body: unknown) => void };
      setHeader?: (name: string, value: string) => void;
    },
    _next: unknown,
  ): void {
    if (!err) {
      return;
    }

    // Analyze the error
    const explanation = explainError(err, {
      environment,
      sanitizer,
      rules,
    });

    // Log the error (server-side, always sanitized)
    if (log === true || typeof log === "function") {
      if (typeof log === "function") {
        log(err, explanation);
      } else {
        // Default: log to stderr with terminal formatting
        const output = formatTerminal(explanation, { color: false });
        console.error(output);
      }
    }

    // Get or generate request ID
    const requestId = getRequestId(_req, options || {});

    if (environment === "development") {
      // Development: return detailed diagnostics
      const response: Record<string, unknown> = {
        success: false,
        error: {
          name: explanation.name,
          code: explanation.code,
          category: explanation.category,
          severity: explanation.severity,
          summary: explanation.summary,
          likelyCause: explanation.likelyCause,
          possibleCauses: explanation.possibleCauses,
          suggestions: explanation.suggestions,
          location: explanation.location,
          errorChain: explanation.errorChain,
          confidence: explanation.confidence,
        },
        requestId,
      };

      // Set request ID header if present
      if (requestId && res.setHeader) {
        res.setHeader("X-Request-Id", requestId);
      }

      res.status(getHttpStatus(explanation)).json(response);
    } else {
      // Production: return only safe, sanitized response
      const response: Record<string, unknown> = {
        success: false,
        message: "Internal server error",
        requestId,
      };

      // Set request ID header if present
      if (requestId && res.setHeader) {
        res.setHeader("X-Request-Id", requestId);
      }

      res.status(getHttpStatus(explanation)).json(response);
    }
  };
}

/**
 * Determine the appropriate HTTP status code from the error explanation.
 */
function getHttpStatus(explanation: ErrorExplanation): number {
  switch (explanation.category) {
    case "VALIDATION_ERROR":
      return 400;
    case "AUTHENTICATION_ERROR":
      return 401;
    case "AUTHORIZATION_ERROR":
      return 403;
    case "FILESYSTEM_ERROR":
      if (explanation.code === "ENOENT") {
        return 404;
      }
      return 500;
    case "PERMISSION_ERROR":
      return 403;
    case "SERVER_ERROR":
      return 500;
    case "NETWORK_ERROR":
      return 502;
    case "DATABASE_ERROR":
      return 503;
    default:
      return 500;
  }
}
