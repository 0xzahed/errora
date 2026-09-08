import type { ErrorCategory, RuleExplanation, ErrorContext } from "../types.js";
import { detectNodeError } from "./node.js";
import { detectRuntimeError } from "./runtime.js";
import { detectNetworkError } from "./network.js";
import { detectDatabaseError } from "./database.js";
import { detectFilesystemError } from "./filesystem.js";
import { detectModuleError } from "./module.js";

export { detectNodeError, detectRuntimeError, detectNetworkError, detectDatabaseError, detectFilesystemError, detectModuleError };

/**
 * Built-in detector functions in priority order.
 * Each detector returns a RuleExplanation or null.
 */
export const builtInDetectors = [
  detectNodeError,
  detectModuleError,
  detectFilesystemError,
  detectDatabaseError,
  detectNetworkError,
  detectRuntimeError,
];

/**
 * Run all built-in detectors against an error.
 * Returns the first non-null explanation.
 */
export function detectError(
  error: Error,
  context: ErrorContext,
): RuleExplanation | null {
  for (const detector of builtInDetectors) {
    try {
      const result = detector(error, context);
      if (result) {
        return result;
      }
    } catch {
      // A detector should never crash the analysis — continue to the next one
    }
  }
  return null;
}
