import type {
  ErrorCategory,
  ErrorContext,
  ErrorExplanation,
  RuleExplanation,
  Sanitizer,
  Severity,
  Confidence,
  SourceLocation,
  StackFrame,
} from "../types.js";
import { detectError } from "../detectors/index.js";
import { parseStack, getFirstUserFrame } from "../parser/stack.js";
import { buildErrorChain } from "./error-chain.js";
import { classifyError } from "./classifier.js";

/**
 * Default severity for unknown errors.
 */
const DEFAULT_SEVERITY: Severity = "medium";

/**
 * Default confidence for unknown errors.
 */
const DEFAULT_CONFIDENCE: Confidence = "low";

/**
 * Default summary for unknown errors.
 */
const DEFAULT_SUMMARY = "An error occurred that could not be classified.";

/**
 * Explain an error by running detectors and building a full explanation.
 *
 * @param error - The error to explain
 * @param context - Error context with sanitizer, environment, etc.
 * @param chain - Pre-built error chain (optional)
 * @returns Full error explanation
 */
export function explainErrorInternal(
  error: Error,
  context: ErrorContext,
  chain?: ReturnType<typeof buildErrorChain>,
): ErrorExplanation {
  // Run built-in detectors
  const detected = detectError(error, context);

  // Build the explanation from detector results or defaults
  const category: ErrorCategory = detected?.category || classifyError(error, context);
  const severity: Severity = detected?.severity || inferSeverity(category, error);
  const confidence: Confidence = detected?.confidence || DEFAULT_CONFIDENCE;
  const summary: string = detected?.summary || DEFAULT_SUMMARY;
  const likelyCause: string | undefined = detected?.likelyCause;
  const possibleCauses: string[] = detected?.possibleCauses || [];
  const suggestions: string[] = detected?.suggestions || [];

  // Parse the stack trace
  const frames = context.frames || parseStack(error.stack);
  const location = extractLocation(frames);

  // Build error chain if not provided
  const errorChain = chain || buildErrorChain(error, context.sanitizer);

  // Sanitize the error message
  const sanitizedMessage = context.sanitizer.sanitize(error.message || "");
  const code = context.code || (error as Record<string, unknown>).code as string | undefined;

  return {
    name: error.name || "Error",
    message: sanitizedMessage,
    code: code ? String(code) : undefined,
    category,
    severity,
    confidence,
    summary: context.sanitizer.sanitize(summary),
    likelyCause: likelyCause ? context.sanitizer.sanitize(likelyCause) : undefined,
    possibleCauses: possibleCauses.map((c) => context.sanitizer.sanitize(c)),
    suggestions: suggestions.map((s) => context.sanitizer.sanitize(s)),
    location,
    errorChain,
    metadata: detected?.metadata,
    originalError: error,
  };
}

/**
 * Extract the first user (non-internal) source location from stack frames.
 */
function extractLocation(frames: StackFrame[]): SourceLocation | undefined {
  const userFrame = getFirstUserFrame(frames);
  if (!userFrame || !userFrame.file) {
    return undefined;
  }

  return {
    functionName: userFrame.functionName,
    file: userFrame.file,
    line: userFrame.line || 0,
    column: userFrame.column,
  };
}

/**
 * Infer severity from the error category.
 */
function inferSeverity(category: ErrorCategory, error: Error): Severity {
  switch (category) {
    case "NETWORK_ERROR":
    case "DATABASE_ERROR":
    case "SERVER_ERROR":
    case "MODULE_ERROR":
    case "DEPENDENCY_ERROR":
    case "PERMISSION_ERROR":
      return "high";
    case "FILESYSTEM_ERROR":
      // ENOSPC is critical
      if ((error as Record<string, unknown>).code === "ENOSPC") {
        return "critical";
      }
      return "medium";
    case "TYPE_ERROR":
    case "REFERENCE_ERROR":
    case "SYNTAX_ERROR":
      return "high";
    case "VALIDATION_ERROR":
    case "CONFIGURATION_ERROR":
      return "medium";
    case "AUTHENTICATION_ERROR":
    case "AUTHORIZATION_ERROR":
      return "high";
    case "RUNTIME_ERROR":
      return "medium";
    case "UNKNOWN_ERROR":
    default:
      return DEFAULT_SEVERITY;
  }
}

/**
 * Merge a custom rule explanation with defaults.
 */
export function mergeExplanation(
  base: ErrorExplanation,
  custom: RuleExplanation,
  sanitizer: Sanitizer,
): ErrorExplanation {
  return {
    ...base,
    category: custom.category || base.category,
    severity: custom.severity || base.severity,
    confidence: custom.confidence || base.confidence,
    summary: custom.summary ? sanitizer.sanitize(custom.summary) : base.summary,
    likelyCause: custom.likelyCause ? sanitizer.sanitize(custom.likelyCause) : base.likelyCause,
    possibleCauses: custom.possibleCauses
      ? custom.possibleCauses.map((c) => sanitizer.sanitize(c))
      : base.possibleCauses,
    suggestions: custom.suggestions
      ? custom.suggestions.map((s) => sanitizer.sanitize(s))
      : base.suggestions,
    metadata: { ...base.metadata, ...custom.metadata },
  };
}
