import type { ErrorExplanation } from "../types.js";

/**
 * Format an error explanation as Markdown.
 * Suitable for GitHub issues, Slack, documentation, and bug reports.
 *
 * @example
 * ```ts
 * const result = explainError(error);
 * console.log(formatMarkdown(result));
 * ```
 */
export function formatMarkdown(result: ErrorExplanation): string {
  const lines: string[] = [];

  // Title
  const label = result.code || result.name;
  lines.push(`## ${label}`);
  lines.push("");

  // Category and severity
  lines.push(`**Category:** ${formatCategoryName(result.category)}`);
  lines.push("");
  lines.push(`**Severity:** ${result.severity.toUpperCase()}`);
  lines.push("");

  // What happened
  lines.push("### What happened");
  lines.push("");
  lines.push(result.summary);
  lines.push("");

  // Likely cause
  if (result.likelyCause) {
    lines.push("### Likely cause");
    lines.push("");
    lines.push(result.likelyCause);
    lines.push("");
  }

  // Possible causes
  if (result.possibleCauses.length > 0) {
    lines.push("### Possible causes");
    lines.push("");
    for (const cause of result.possibleCauses) {
      lines.push(`- ${cause}`);
    }
    lines.push("");
  }

  // Suggested fixes
  if (result.suggestions.length > 0) {
    lines.push("### Suggested fixes");
    lines.push("");
    result.suggestions.forEach((suggestion, i) => {
      lines.push(`${i + 1}. ${suggestion}`);
    });
    lines.push("");
  }

  // Location
  if (result.location) {
    lines.push("### Location");
    lines.push("");
    lines.push(`\`${formatLocation(result.location)}\``);
    lines.push("");
  }

  // Error chain
  if (result.errorChain && result.errorChain.length > 1) {
    lines.push("### Error chain");
    lines.push("");
    result.errorChain.forEach((item, i) => {
      const prefix = i === 0 ? "" : "← ";
      lines.push(`- ${prefix}**${item.name}**: ${item.message}`);
    });
    lines.push("");
  }

  // Confidence
  lines.push(`**Confidence:** ${result.confidence.toUpperCase()}`);
  lines.push("");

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
