import { parseStack } from "./stack.js";
import type { StackFrame } from "../types.js";

/**
 * A detected error within a log file.
 */
export interface DetectedError {
  name: string;
  message: string;
  stack?: string;
  frames: StackFrame[];
  startIndex: number;
  endIndex: number;
  rawBlock: string;
}

/**
 * Parse a log file or multi-line string and detect Node.js errors within it.
 *
 * Handles logs that contain multiple unrelated messages by scanning for
 * error-like patterns and extracting the associated stack traces.
 */
export function parseLog(log: string): DetectedError[] {
  if (!log) {
    return [];
  }

  const lines = log.split("\n");
  const errors: DetectedError[] = [];

  // Pattern to detect error header lines:
  // "TypeError: message"
  // "Error: message"
  // "Error [ERR_CODE]: message"
  // "UnhandledPromiseRejection: Error: message"
  // The name MUST be "Error" or end with Error/Exception/Rejection to avoid
  // matching error codes like EADDRINUSE that appear in messages.
  const errorHeaderPattern =
    /^(?:.*?\s)?(Error|[A-Z][A-Za-z0-9_]*(?:Error|Exception|Rejection))(?:\s+\[([A-Z_][A-Z0-9_]*)\])?\s*:\s*(.+)$/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) {
      continue;
    }
    const match = line.match(errorHeaderPattern);
    if (!match) {
      continue;
    }

    const name = match[1] || "Error";
    const code = match[2];
    const message = match[3] || "";

    // Collect the error block: the header line + following stack trace lines
    const blockLines: string[] = [line];
    let j = i + 1;

    while (j < lines.length) {
      const nextLine = lines[j];
      if (!nextLine) {
        break;
      }
      const trimmed = nextLine.trim();

      // Stack trace lines start with "at " or are indented
      if (trimmed.startsWith("at ") || trimmed === "" || /^\s+/.test(nextLine)) {
        if (trimmed === "" && j + 1 < lines.length) {
          // Check if next line after blank is still part of stack
          const afterBlank = lines[j + 1] || "";
          if (afterBlank.trim().startsWith("at ")) {
            blockLines.push(nextLine);
            j++;
            continue;
          } else {
            break;
          }
        }
        if (trimmed === "") {
          break;
        }
        blockLines.push(nextLine);
        j++;
      } else {
        // Not a stack line — stop
        break;
      }
    }

    const rawBlock = blockLines.join("\n");
    // Build a synthetic stack string for parsing
    const stackString = [
      `${name}${code ? ` [${code}]` : ""}: ${message}`,
      ...blockLines.slice(1),
    ].join("\n");
    const frames = parseStack(stackString);

    errors.push({
      name,
      message,
      stack: blockLines.slice(1).join("\n"),
      frames,
      startIndex: i,
      endIndex: j - 1,
      rawBlock,
    });

    // Skip ahead past this error block
    i = j - 1;
  }

  return errors;
}

/**
 * Get the primary (first) error from a log.
 */
export function getPrimaryError(log: string): DetectedError | null {
  const errors = parseLog(log);
  if (errors.length === 0) {
    return null;
  }
  return errors[0] ?? null;
}
