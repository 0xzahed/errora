import type { StackFrame } from "../types.js";

/**
 * Parse a single stack frame line.
 *
 * Supports:
 * - `at functionName (file:line:col)`
 * - `at file:line:col`
 * - `at functionName (native)`
 * - `at Object.<anonymous> (file:line:col)`
 * - `at async functionName (file:line:col)`
 * - Windows paths `C:\path\to\file.ts:line:col`
 * - file:// URLs
 * - anonymous frames
 */
export function parseStackFrame(line: string): StackFrame | null {
  const raw = line.trim();

  if (raw === "") {
    return null;
  }

  // Remove leading "at " (with optional "async ")
  let working = raw;
  const atMatch = working.match(/^\s*at\s+/);
  if (atMatch) {
    working = working.slice(atMatch[0].length);
  }

  // Pattern: functionName (location)
  // e.g. "getUsers (/app/src/users.ts:42:17)"
  // e.g. "Object.<anonymous> (/app/src/users.ts:42:17)"
  // e.g. "async getUsers (/app/src/users.ts:42:17)"
  const parenMatch = working.match(/^(.*)\s+\((.+)\)$/);
  if (parenMatch) {
    const functionName = parenMatch[1]?.trim() || undefined;
    const location = parenMatch[2]?.trim() ?? "";
    const parsed = parseLocation(location);
    if (parsed) {
      return {
        functionName: functionName || undefined,
        file: parsed.file,
        line: parsed.line,
        column: parsed.column,
        raw,
        isInternal: isInternalFrame(parsed.file),
      };
    }
    // e.g. "at functionName (native)"
    if (location === "native" || location === "<anonymous>") {
      return {
        functionName: functionName || undefined,
        raw,
        isInternal: true,
      };
    }
  }

  // Pattern: location only (no parens)
  // e.g. "at /app/src/users.ts:42:17"
  const parsed = parseLocation(working);
  if (parsed) {
    return {
      file: parsed.file,
      line: parsed.line,
      column: parsed.column,
      raw,
      isInternal: isInternalFrame(parsed.file),
    };
  }

  // Unknown / malformed frame — return a raw frame so we never crash
  return {
    raw,
    isInternal: true,
  };
}

interface ParsedLocation {
  file: string;
  line: number;
  column?: number;
}

/**
 * Parse a location string like `/path/to/file.ts:42:17` or `file:///path/to/file.ts:42:17`.
 */
function parseLocation(location: string): ParsedLocation | null {
  if (!location || location === "native" || location === "<anonymous>") {
    return null;
  }

  // Handle file:// URLs
  let filePart = location;
  if (filePart.startsWith("file://")) {
    try {
      const url = new URL(filePart);
      filePart = url.pathname;
      // On Windows, pathname might start with /C:/ — normalize
      if (/^\/[A-Za-z]:/.test(filePart)) {
        filePart = filePart.slice(1);
      }
    } catch {
      // If URL parsing fails, strip the prefix manually
      filePart = filePart.slice("file://".length);
    }
  }

  // Match file:line:column at the end
  // The file path can contain colons on Windows (C:\path)
  // So we need to be careful: match from the right side
  // Try file:line:column first (3 parts), then file:line (2 parts)
  // This prevents the greedy (.+) from swallowing the line number
  let match = filePart.match(/^(.+):(\d+):(\d+)$/);
  if (match) {
    const file = match[1] ?? "";
    const line = parseInt(match[2] ?? "0", 10);
    const column = parseInt(match[3] ?? "0", 10);
    if (line > 0 && line < 1_000_000) {
      return { file, line, column };
    }
  }

  // Try file:line (2 parts)
  match = filePart.match(/^(.+):(\d+)$/);
  if (match) {
    const file = match[1] ?? "";
    const line = parseInt(match[2] ?? "0", 10);
    if (line > 0 && line < 1_000_000) {
      return { file, line };
    }
  }

  // If we couldn't parse line:column, the whole thing is a file path
  // This handles cases like "at eval" or just a path without line numbers
  if (filePart.length > 0 && !filePart.includes(" ")) {
    return { file: filePart, line: 0 };
  }

  return null;
}

/**
 * Determine if a frame is internal to Node.js or the runtime.
 */
function isInternalFrame(file?: string): boolean {
  if (!file) {
    return true;
  }

  // Node.js internal modules
  if (file.startsWith("node:") || file.startsWith("internal/")) {
    return true;
  }

  // Native code
  if (file === "native" || file === "<anonymous>") {
    return true;
  }

  // eval frames
  if (file.startsWith("eval ") || file.includes("<eval>")) {
    return true;
  }

  return false;
}

/**
 * Parse a full stack trace string into frames.
 * Never throws — malformed lines produce raw frames.
 */
export function parseStack(stack: string | undefined): StackFrame[] {
  if (!stack) {
    return [];
  }

  const lines = stack.split("\n");
  const frames: StackFrame[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "") {
      continue;
    }

    // The first line is usually the error name and message, skip it
    // It won't start with "at " and won't match frame patterns
    if (!trimmed.startsWith("at ") && !trimmed.match(/^\s*at\s+/)) {
      // Could be the error header line or a continuation
      continue;
    }

    const frame = parseStackFrame(trimmed);
    if (frame) {
      frames.push(frame);
    }
  }

  return frames;
}

/**
 * Get the first user (non-internal) frame from a stack.
 */
export function getFirstUserFrame(frames: StackFrame[]): StackFrame | null {
  for (const frame of frames) {
    if (!frame.isInternal && frame.file) {
      return frame;
    }
  }
  return null;
}
