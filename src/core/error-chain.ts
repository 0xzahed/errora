import type { ErrorChainItem, ErrorCategory, Sanitizer } from "../types.js";
import { classifyError } from "./classifier.js";
import { getErrorCode, getErrorCause } from "./error-utils.js";

/**
 * Default maximum depth for traversing error causes.
 */
const DEFAULT_MAX_DEPTH = 10;

/**
 * Build the error chain by traversing the `cause` property.
 * Prevents infinite recursion for circular error causes.
 *
 * @param error - The root error
 * @param sanitizer - Sanitizer for redacting sensitive data
 * @param maxDepth - Maximum traversal depth (default: 10)
 * @returns Array of error chain items from root to deepest cause
 */
export function buildErrorChain(
  error: Error,
  sanitizer: Sanitizer,
  maxDepth: number = DEFAULT_MAX_DEPTH,
): ErrorChainItem[] {
  const chain: ErrorChainItem[] = [];
  const visited = new WeakSet<Error>();

  let current: unknown = error;
  let depth = 0;

  while (current && depth < maxDepth) {
    if (!(current instanceof Error)) {
      break;
    }

    // Prevent circular references
    if (visited.has(current)) {
      chain.push({
        name: current.name || "Error",
        message: "[Circular error cause detected]",
        category: "UNKNOWN_ERROR" as ErrorCategory,
      });
      break;
    }
    visited.add(current);

    const message = sanitizer.sanitize(current.message || "");
    const code = getErrorCode(current);

    chain.push({
      name: current.name || "Error",
      message,
      code,
      category: classifyError(current, {
        environment: "development",
        sanitizer,
        code,
        stack: current.stack,
        cause: getErrorCause(current),
      }),
    });

    const nextCause = getErrorCause(current);
    // If the cause is the same object, stop without adding circular message
    if (nextCause === current) {
      break;
    }
    current = nextCause;
    depth++;
  }

  return chain;
}

/**
 * Get the root cause (deepest cause) from an error.
 */
export function getRootCause(
  error: Error,
  maxDepth: number = DEFAULT_MAX_DEPTH,
): Error | null {
  const visited = new WeakSet<Error>();
  let current: unknown = error;
  let depth = 0;
  let lastError: Error | null = null;

  while (current && depth < maxDepth) {
    if (!(current instanceof Error)) {
      break;
    }
    if (visited.has(current)) {
      break;
    }
    visited.add(current);
    lastError = current;
    current = getErrorCause(current);
    depth++;
  }

  return lastError;
}
