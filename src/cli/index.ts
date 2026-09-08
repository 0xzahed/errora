#!/usr/bin/env node

import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { explainError } from "../core/analyzer.js";
import { formatTerminal } from "../formatters/terminal.js";
import { formatJson } from "../formatters/json.js";
import { formatCompact } from "../formatters/compact.js";
import { getPrimaryError } from "../parser/logs.js";

const VERSION = "1.0.0";

/**
 * Print the help message.
 */
function printHelp(): void {
  console.log(`
Errora — Understand errors. Fix faster.

USAGE
  errora [options] [file]
  errora < file
  echo "error text" | errora

OPTIONS
  --help, -h       Show this help message
  --version, -v    Show the version number
  --json           Output as machine-readable JSON
  --compact        Output as a single compact line
  --no-color       Disable colored output

EXAMPLES
  errora error.log
  errora --json error.txt
  cat error.log | errora
  errora --help

Errora analyzes Node.js errors and stack traces and provides
actionable diagnostics to help you fix problems faster.
`);
}

/**
 * Read input from a file or stdin.
 */
function readInput(filePath?: string): string {
  if (filePath) {
    const resolved = resolve(filePath);
    if (!existsSync(resolved)) {
      console.error(`Errora: file not found: ${resolved}`);
      process.exit(1);
    }
    return readFileSync(resolved, "utf-8");
  }

  // Read from stdin
  return readFileSync(0, "utf-8");
}

/**
 * Detect an error from raw text input (file or stdin).
 * Tries to parse as a log file first, then falls back to treating
 * the input as a raw error message.
 */
function detectErrorFromText(text: string): Error | null {
  // Try parsing as a log file
  const detected = getPrimaryError(text);
  if (detected) {
    const error = new Error(detected.message);
    error.name = detected.name;
    if (detected.stack) {
      error.stack = `${detected.name}: ${detected.message}\n${detected.stack}`;
    }
    // Extract error code from message (e.g., ECONNREFUSED, ENOENT, MODULE_NOT_FOUND)
    const codeMatch = detected.message.match(/\b([A-Z][A-Z0-9_]{3,})\b/);
    if (codeMatch) {
      (error as unknown as Record<string, unknown>).code = codeMatch[1];
    }
    return error;
  }

  // Try to parse as a direct error string
  // Pattern: "ErrorName: message" optionally followed by stack trace
  const errorMatch = text.match(/^([A-Z][A-Za-z0-9_]*(?:Error)?)\s*:\s*(.+?)(?:\n|$)/);
  if (errorMatch) {
    const name = errorMatch[1] || "Error";
    const message = errorMatch[2] || "";
    const error = new Error(message);
    error.name = name;
    // If there's a stack trace in the text, use it
    const stackLines = text.split("\n").slice(1).join("\n");
    if (stackLines.includes("at ")) {
      error.stack = `${name}: ${message}\n${stackLines}`;
    }
    // Extract error code from message (e.g., ECONNREFUSED, ENOENT)
    const codeMatch = message.match(/\b([A-Z][A-Z0-9_]{3,})\b/);
    if (codeMatch) {
      (error as unknown as Record<string, unknown>).code = codeMatch[1];
    }
    return error;
  }

  // If the text looks like a stack trace (contains "at " lines)
  if (text.includes("at ")) {
    const lines = text.trim().split("\n");
    const firstLine = lines[0] || "";
    const match = firstLine.match(/^([A-Z][A-Za-z0-9_]*)\s*:\s*(.+)$/);
    if (match) {
      const error = new Error(match[2] || "");
      error.name = match[1] || "Error";
      error.stack = text;
      // Extract error code from message
      const codeMatch = (match[2] || "").match(/\b([A-Z][A-Z0-9_]{3,})\b/);
      if (codeMatch) {
        (error as unknown as Record<string, unknown>).code = codeMatch[1];
      }
      return error;
    }
  }

  // Last resort: treat the whole text as an error message
  const trimmed = text.trim();
  if (trimmed.length > 0) {
    const error = new Error(trimmed);
    // Extract error code from message
    const codeMatch = trimmed.match(/\b([A-Z][A-Z0-9_]{3,})\b/);
    if (codeMatch) {
      (error as unknown as Record<string, unknown>).code = codeMatch[1];
    }
    return error;
  }

  return null;
}

/**
 * Main CLI entry point.
 */
function main(): void {
  const args = process.argv.slice(2);

  // Parse arguments
  let filePath: string | undefined;
  let outputFormat: "terminal" | "json" | "compact" = "terminal";
  let color: boolean | undefined;
  let showHelp = false;
  let showVersion = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg) continue;
    switch (arg) {
      case "--help":
      case "-h":
        showHelp = true;
        break;
      case "--version":
      case "-v":
        showVersion = true;
        break;
      case "--json":
        outputFormat = "json";
        break;
      case "--compact":
        outputFormat = "compact";
        break;
      case "--no-color":
        color = false;
        break;
      default:
        if (!arg.startsWith("-")) {
          filePath = arg;
        }
        break;
    }
  }

  if (showHelp) {
    printHelp();
    return;
  }

  if (showVersion) {
    console.log(`errora v${VERSION}`);
    return;
  }

  // Read input
  let input: string;
  try {
    input = readInput(filePath);
  } catch {
    console.error("Errora: could not read input");
    process.exit(1);
    return;
  }

  if (!input.trim()) {
    console.error("Errora: no input provided");
    console.error("Usage: errora [file] or pipe input via stdin");
    process.exit(1);
    return;
  }

  // Detect error from text
  const error = detectErrorFromText(input);
  if (!error) {
    console.error("Errora: could not detect an error in the input");
    process.exit(1);
    return;
  }

  // Analyze the error
  const result = explainError(error);

  // Output based on format
  switch (outputFormat) {
    case "json":
      console.log(formatJson(result));
      break;
    case "compact":
      console.log(formatCompact(result));
      break;
    case "terminal":
    default:
      console.log(formatTerminal(result, { color }));
      break;
  }
}

main();
