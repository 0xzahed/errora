import type { ErrorCategory, ErrorContext } from "../types.js";
import { detectError } from "../detectors/index.js";
import { getErrorCode } from "./error-utils.js";

/**
 * Classify an error into a category.
 * Uses the built-in detectors to determine the category.
 */
export function classifyError(
  error: Error,
  context?: ErrorContext,
): ErrorCategory {
  const ctx: ErrorContext = context || {
    environment: "development",
    sanitizer: { sanitize: (s) => s, sanitizeError: (e) => e },
    code: getErrorCode(error),
    stack: error.stack,
    cause: error.cause,
  };

  const result = detectError(error, ctx);
  if (result?.category) {
    return result.category;
  }

  // Fallback: classify by error name
  switch (error.name) {
    case "TypeError":
      return "TYPE_ERROR" as ErrorCategory;
    case "ReferenceError":
      return "REFERENCE_ERROR" as ErrorCategory;
    case "SyntaxError":
      return "SYNTAX_ERROR" as ErrorCategory;
    case "RangeError":
    case "URIError":
    case "EvalError":
    case "AggregateError":
      return "RUNTIME_ERROR" as ErrorCategory;
    default:
      // Check for HTTP/server errors
      if (
        error.message &&
        /\b(5\d{2}|server error|internal server error)\b/i.test(error.message)
      ) {
        return "SERVER_ERROR" as ErrorCategory;
      }
      // Check for validation errors
      if (error.message && /\b(valid|invalid|schema)\b/i.test(error.message)) {
        return "VALIDATION_ERROR" as ErrorCategory;
      }
      // Check for auth errors
      if (error.message && /\b(auth|unauthorized|forbidden|login)\b/i.test(error.message)) {
        return "AUTHENTICATION_ERROR" as ErrorCategory;
      }
      return "UNKNOWN_ERROR" as ErrorCategory;
  }
}
