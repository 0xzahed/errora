import type { ErrorExplanation } from "../types.js";

/**
 * Format an error explanation as a compact single-line string.
 * Useful for log files.
 *
 * @example
 * ```ts
 * const result = explainError(error);
 * console.log(formatCompact(result));
 * // ✖ ECONNREFUSED — PostgreSQL connection refused — src/db.ts:18
 * ```
 */
export function formatCompact(result: ErrorExplanation): string {
  const parts: string[] = [];

  // Error identifier
  const label = result.code || result.name;
  parts.push(`✖ ${label}`);

  // Summary (truncated)
  if (result.summary) {
    parts.push(result.summary);
  }

  // Location
  if (result.location) {
    const loc = result.location.column
      ? `${result.location.file}:${result.location.line}`
      : `${result.location.file}:${result.location.line}`;
    parts.push(loc);
  }

  return parts.join(" — ");
}
