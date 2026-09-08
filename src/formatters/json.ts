import type { ErrorExplanation } from "../types.js";

/**
 * Format an error explanation as machine-readable JSON.
 *
 * The `originalError` is never included in the output.
 *
 * @example
 * ```ts
 * const result = explainError(error);
 * const json = formatJson(result);
 * ```
 */
export function formatJson(result: ErrorExplanation): string {
  const output: Record<string, unknown> = {
    name: result.name,
    message: result.message,
    code: result.code,
    category: result.category,
    severity: result.severity,
    confidence: result.confidence,
    summary: result.summary,
    likelyCause: result.likelyCause,
    possibleCauses: result.possibleCauses,
    suggestions: result.suggestions,
    location: result.location,
    errorChain: result.errorChain,
    metadata: result.metadata,
  };

  // Remove undefined fields for cleaner output
  const cleaned = removeUndefined(output);

  return JSON.stringify(cleaned, null, 2);
}

/**
 * Remove undefined fields from an object recursively.
 */
function removeUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) {
      continue;
    }
    if (Array.isArray(value)) {
      if (value.length === 0) {
        result[key] = [];
      } else {
        result[key] = value;
      }
    } else if (value !== null && typeof value === "object") {
      result[key] = removeUndefined(value as Record<string, unknown>);
    } else {
      result[key] = value;
    }
  }
  return result;
}
