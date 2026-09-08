import type {
  ErrorExplanation,
  ErroraOptions,
  ErrorContext,
  ExplainErrorOptions,
  ErroraRule,
} from "../types.js";
import { createSanitizer, defaultSanitizer } from "../sanitizer/sanitizer.js";
import { parseStack } from "../parser/stack.js";
import { buildErrorChain } from "./error-chain.js";
import { explainErrorInternal, mergeExplanation } from "./explainer.js";
import { createRuleEngine } from "./rule-engine.js";

/**
 * The main Errora analyzer.
 *
 * This is the core class that orchestrates error analysis.
 * Use `createErrora()` to create an instance with custom configuration.
 */
export class ErroraAnalyzer {
  private rules: ErroraRule[];
  private environment: "development" | "production";
  private sanitizer: ReturnType<typeof createSanitizer>;
  private maxCauseDepth: number;

  constructor(options?: ErroraOptions) {
    this.rules = options?.rules || [];
    this.environment = options?.environment || "development";
    this.sanitizer = options?.sanitizer || createSanitizer();
    this.maxCauseDepth = options?.maxCauseDepth || 10;
  }

  /**
   * Analyze an error and produce a full explanation.
   */
  analyze(error: Error): ErrorExplanation {
    if (!error) {
      throw new TypeError("explainError() requires an Error object");
    }

    // Ensure we have an Error instance
    if (!(error instanceof Error)) {
      // Wrap non-Error values
      const wrapped = new Error(String(error));
      return this.analyze(wrapped);
    }

    // Build context
    const code = (error as Record<string, unknown>).code as string | undefined;
    const frames = parseStack(error.stack);

    const context: ErrorContext = {
      code,
      stack: error.stack,
      frames,
      cause: error.cause,
      environment: this.environment,
      sanitizer: this.sanitizer,
    };

    // Build error chain
    const chain = buildErrorChain(error, this.sanitizer, this.maxCauseDepth);

    // Get base explanation from built-in detectors
    const baseExplanation = explainErrorInternal(error, context, chain);

    // Run custom rules (higher priority first)
    const ruleEngine = createRuleEngine(this.rules);
    const customExplanation = ruleEngine.run(error, context);

    // Merge custom rule explanation if it matched
    if (customExplanation) {
      return mergeExplanation(baseExplanation, customExplanation, this.sanitizer);
    }

    return baseExplanation;
  }
}

/**
 * Create an Errora analyzer instance with custom configuration.
 *
 * @example
 * ```ts
 * const errora = createErrora({
 *   rules: [myCustomRule],
 *   environment: "production",
 * });
 * const result = errora.analyze(error);
 * ```
 */
export function createErrora(options?: ErroraOptions): ErroraAnalyzer {
  return new ErroraAnalyzer(options);
}

/**
 * Explain an error with actionable diagnostics.
 *
 * This is the simplest way to use Errora:
 *
 * @example
 * ```ts
 * try {
 *   // application code
 * } catch (error) {
 *   const result = explainError(error);
 *   console.log(formatTerminal(result));
 * }
 * ```
 */
export function explainError(
  error: Error,
  options?: ExplainErrorOptions,
): ErrorExplanation {
  const analyzer = new ErroraAnalyzer({
    rules: options?.rules,
    environment: options?.environment,
    sanitizer: options?.sanitizer || defaultSanitizer,
    maxCauseDepth: options?.maxCauseDepth,
  });

  return analyzer.analyze(error);
}
