// @devtosoft/errora
// Understand errors. Fix faster.

// Core types
export type {
  ErrorCategory,
  Severity,
  Confidence,
  Environment,
  SourceLocation,
  StackFrame,
  ErrorChainItem,
  ErrorExplanation,
  ExplainErrorOptions,
  ErroraOptions,
  RuleExplanation,
  ErroraRule,
  ErrorContext,
  Sanitizer,
  SanitizerOptions,
  TerminalFormatOptions,
  ErroraMiddlewareOptions,
} from "./types.js";

export { ErrorCategory as ErrorCategoryEnum } from "./types.js";

// Core API
export { explainError, createErrora } from "./core/analyzer.js";
export type { ErroraAnalyzer } from "./core/analyzer.js";
export { classifyError } from "./core/classifier.js";
export { RuleEngine, createRuleEngine } from "./core/rule-engine.js";
export { buildErrorChain, getRootCause } from "./core/error-chain.js";

// Stack parser
export { parseStack, parseStackFrame, getFirstUserFrame } from "./parser/stack.js";

// Log parser
export { parseLog, getPrimaryError } from "./parser/logs.js";
export type { DetectedError } from "./parser/logs.js";

// Sanitizer
export { createSanitizer, defaultSanitizer, sanitizeString } from "./sanitizer/sanitizer.js";

// Formatters
export { formatTerminal } from "./formatters/terminal.js";
export { formatJson } from "./formatters/json.js";
export { formatCompact } from "./formatters/compact.js";
export { formatMarkdown } from "./formatters/markdown.js";

// Express integration
export { erroraMiddleware } from "./integrations/express.js";

// Detectors (for plugin authors)
export {
  detectNodeError,
  detectRuntimeError,
  detectNetworkError,
  detectDatabaseError,
  detectFilesystemError,
  detectModuleError,
  detectError,
} from "./detectors/index.js";
