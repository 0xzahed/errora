import type { ErroraRule, ErrorContext, RuleExplanation } from "../types.js";

/**
 * The rule engine manages built-in and custom rules.
 * Rules are executed in priority order (higher priority first).
 */
export class RuleEngine {
  private rules: ErroraRule[] = [];

  /**
   * Add a rule to the engine.
   */
  addRule(rule: ErroraRule): void {
    this.rules.push(rule);
    this.sortRules();
  }

  /**
   * Add multiple rules.
   */
  addRules(rules: ErroraRule[]): void {
    this.rules.push(...rules);
    this.sortRules();
  }

  /**
   * Get all rules sorted by priority (descending).
   */
  getRules(): ErroraRule[] {
    return [...this.rules];
  }

  /**
   * Run rules against an error and return the first matching explanation.
   */
  run(
    error: Error,
    context: ErrorContext,
  ): RuleExplanation | null {
    for (const rule of this.rules) {
      try {
        if (rule.match(error, context)) {
          const explanation = rule.explain(error, context);
          if (explanation) {
            return explanation;
          }
        }
      } catch {
        // A rule should never crash the analysis — continue to the next rule
      }
    }
    return null;
  }

  private sortRules(): void {
    // Higher priority runs first. Default priority is 0.
    this.rules.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  }
}

/**
 * Create a new rule engine with optional initial rules.
 */
export function createRuleEngine(rules?: ErroraRule[]): RuleEngine {
  const engine = new RuleEngine();
  if (rules && rules.length > 0) {
    engine.addRules(rules);
  }
  return engine;
}
