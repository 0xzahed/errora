// @devtosoft/errora - Core type definitions

/**
 * Error categories supported by Errora.
 */
export const ErrorCategory = {
  RUNTIME_ERROR: "RUNTIME_ERROR",
  TYPE_ERROR: "TYPE_ERROR",
  REFERENCE_ERROR: "REFERENCE_ERROR",
  SYNTAX_ERROR: "SYNTAX_ERROR",
  NETWORK_ERROR: "NETWORK_ERROR",
  SERVER_ERROR: "SERVER_ERROR",
  DATABASE_ERROR: "DATABASE_ERROR",
  FILESYSTEM_ERROR: "FILESYSTEM_ERROR",
  PERMISSION_ERROR: "PERMISSION_ERROR",
  CONFIGURATION_ERROR: "CONFIGURATION_ERROR",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  AUTHENTICATION_ERROR: "AUTHENTICATION_ERROR",
  AUTHORIZATION_ERROR: "AUTHORIZATION_ERROR",
  MODULE_ERROR: "MODULE_ERROR",
  DEPENDENCY_ERROR: "DEPENDENCY_ERROR",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
} as const;

export type ErrorCategory = (typeof ErrorCategory)[keyof typeof ErrorCategory];

/**
 * Severity levels for an error.
 */
export type Severity = "low" | "medium" | "high" | "critical";

/**
 * Confidence levels for the analysis.
 */
export type Confidence = "low" | "medium" | "high";

/**
 * Environment modes controlling output detail.
 */
export type Environment = "development" | "production";

/**
 * A parsed source location from a stack frame.
 */
export interface SourceLocation {
  functionName?: string;
  file: string;
  line: number;
  column?: number;
}

/**
 * A single parsed stack frame.
 */
export interface StackFrame {
  functionName?: string;
  file?: string;
  line?: number;
  column?: number;
  raw: string;
  isInternal: boolean;
}

/**
 * An item in the error chain (caused-by chain).
 */
export interface ErrorChainItem {
  name: string;
  message: string;
  code?: string;
  category: ErrorCategory;
}

/**
 * The full explanation produced by Errora for an error.
 */
export interface ErrorExplanation {
  name: string;
  message: string;
  code?: string;

  category: ErrorCategory;
  severity: Severity;
  confidence: Confidence;

  summary: string;
  likelyCause?: string;
  possibleCauses: string[];
  suggestions: string[];

  location?: SourceLocation;
  errorChain?: ErrorChainItem[];
  metadata?: Record<string, unknown>;

  originalError: Error;
}

/**
 * Options for explainError.
 */
export interface ExplainErrorOptions {
  environment?: Environment;
  sanitizer?: Sanitizer;
  rules?: ErroraRule[];
  maxCauseDepth?: number;
}

/**
 * Options for createErrora.
 */
export interface ErroraOptions {
  rules?: ErroraRule[];
  environment?: Environment;
  sanitizer?: Sanitizer;
  maxCauseDepth?: number;
}

/**
 * The partial explanation a rule/detector returns.
 * This gets merged with computed defaults.
 */
export interface RuleExplanation {
  category?: ErrorCategory;
  severity?: Severity;
  confidence?: Confidence;
  summary?: string;
  likelyCause?: string;
  possibleCauses?: string[];
  suggestions?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * A custom rule that can extend Errora's analysis.
 */
export interface ErroraRule {
  name: string;
  priority?: number;
  match(error: Error, context: ErrorContext): boolean;
  explain(error: Error, context: ErrorContext): RuleExplanation;
}

/**
 * Context passed to rules during matching/explanation.
 */
export interface ErrorContext {
  code?: string;
  stack?: string;
  frames?: StackFrame[];
  cause?: unknown;
  environment: Environment;
  sanitizer: Sanitizer;
}

/**
 * Sanitizer interface for redacting sensitive data.
 */
export interface Sanitizer {
  sanitize(text: string): string;
  sanitizeError(error: Error): Error;
}

/**
 * Options for createSanitizer.
 */
export interface SanitizerOptions {
  additionalPatterns?: RegExp[];
  redactPlaceholder?: string;
  enabled?: boolean;
}

/**
 * Options for formatTerminal.
 */
export interface TerminalFormatOptions {
  color?: boolean;
}

/**
 * Options for erroraMiddleware.
 */
export interface ErroraMiddlewareOptions {
  environment?: Environment;
  requestId?: boolean | "preserve" | "generate";
  sanitizer?: Sanitizer;
  rules?: ErroraRule[];
  log?: boolean | ((error: Error, explanation: ErrorExplanation) => void);
}
