import type {
  ErrorExplanation,
  TerminalFormatOptions,
} from "../types.js";

/**
 * ANSI color codes for terminal output.
 */
const COLORS = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
  white: "\x1b[37m",
  bgRed: "\x1b[41m",
} as const;

/**
 * The horizontal rule used in terminal output.
 */
const RULE = "━".repeat(48);

/**
 * Determine if colors should be used.
 * Respects NO_COLOR, CI, and TTY environment variables.
 */
function shouldUseColor(options?: TerminalFormatOptions): boolean {
  if (options?.color !== undefined) {
    return options.color;
  }

  // Respect NO_COLOR
  if (process.env["NO_COLOR"]) {
    return false;
  }

  // In CI environments, default to no color
  if (process.env["CI"]) {
    return false;
  }

  // Check if stdout is a TTY
  if (process.stdout && typeof process.stdout.isTTY === "boolean") {
    return process.stdout.isTTY;
  }

  return false;
}

/**
 * Colorize text if colors are enabled.
 */
function colorize(text: string, color: keyof typeof COLORS, useColor: boolean): string {
  if (!useColor) {
    return text;
  }
  return `${COLORS[color]}${text}${COLORS.reset}`;
}

/**
 * Get severity color.
 */
function severityColor(severity: string): keyof typeof COLORS {
  switch (severity) {
    case "critical":
      return "bgRed";
    case "high":
      return "red";
    case "medium":
      return "yellow";
    case "low":
      return "green";
    default:
      return "yellow";
  }
}

/**
 * Format an error explanation for terminal output.
 *
 * @example
 * ```ts
 * const result = explainError(error);
 * console.log(formatTerminal(result));
 * ```
 */
export function formatTerminal(
  result: ErrorExplanation,
  options?: TerminalFormatOptions,
): string {
  const useColor = shouldUseColor(options);
  const lines: string[] = [];

  // Header
  lines.push(colorize(RULE, "gray", useColor));
  lines.push(colorize(" ERRORA", "bold", useColor));
  lines.push(colorize(RULE, "gray", useColor));
  lines.push("");

  // Error name / code
  const errorLabel = result.code || result.name;
  lines.push(colorize(`✖ ${errorLabel}`, "red", useColor));
  lines.push("");

  // Category
  lines.push(colorize("Category", "dim", useColor));
  lines.push(`  ${formatCategoryName(result.category)}`);
  lines.push("");

  // Severity
  lines.push(colorize("Severity", "dim", useColor));
  lines.push(`  ${colorize(result.severity.toUpperCase(), severityColor(result.severity), useColor)}`);
  lines.push("");

  // What happened
  lines.push(colorize("What happened", "dim", useColor));
  lines.push(`  ${result.summary}`);
  lines.push("");

  // Likely cause
  if (result.likelyCause) {
    lines.push(colorize("Likely cause", "dim", useColor));
    lines.push(`  ${result.likelyCause}`);
    lines.push("");
  }

  // Possible causes
  if (result.possibleCauses.length > 0) {
    lines.push(colorize("Possible causes", "dim", useColor));
    for (const cause of result.possibleCauses) {
      lines.push(`  • ${cause}`);
    }
    lines.push("");
  }

  // Suggestions / Try
  if (result.suggestions.length > 0) {
    lines.push(colorize("Try", "dim", useColor));
    result.suggestions.forEach((suggestion, i) => {
      lines.push(`  ${i + 1}. ${suggestion}`);
    });
    lines.push("");
  }

  // Location
  if (result.location) {
    lines.push(colorize("Location", "dim", useColor));
    lines.push(`  ${formatLocation(result.location)}`);
    lines.push("");
  }

  // Error chain
  if (result.errorChain && result.errorChain.length > 1) {
    lines.push(colorize("Error chain", "dim", useColor));
    result.errorChain.forEach((item, i) => {
      const prefix = i === 0 ? "  " : "  ← ";
      lines.push(`${prefix}${item.name}: ${item.message}`);
    });
    lines.push("");
  }

  // Confidence
  lines.push(colorize("Confidence", "dim", useColor));
  lines.push(`  ${result.confidence.toUpperCase()}`);

  // Footer
  lines.push("");
  lines.push(colorize(RULE, "gray", useColor));

  return lines.join("\n");
}

/**
 * Format a category enum value into a human-readable name.
 */
function formatCategoryName(category: string): string {
  return category
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/(?:^|\s)\S/g, (c) => c.toUpperCase());
}

/**
 * Format a source location for display.
 */
function formatLocation(loc: { file: string; line: number; column?: number }): string {
  if (loc.column) {
    return `${loc.file}:${loc.line}:${loc.column}`;
  }
  return `${loc.file}:${loc.line}`;
}
