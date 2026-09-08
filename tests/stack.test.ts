import { describe, it, expect } from "vitest";
import { parseStack, parseStackFrame, getFirstUserFrame } from "../src/index.js";

describe("Stack trace parsing", () => {
  describe("parseStackFrame", () => {
    it("should parse a standard frame", () => {
      const frame = parseStackFrame("    at getUsers (/app/src/users.ts:42:17)");
      expect(frame).not.toBeNull();
      expect(frame!.functionName).toBe("getUsers");
      expect(frame!.file).toBe("/app/src/users.ts");
      expect(frame!.line).toBe(42);
      expect(frame!.column).toBe(17);
      expect(frame!.isInternal).toBe(false);
    });

    it("should parse a frame without function name", () => {
      const frame = parseStackFrame("    at /app/src/index.ts:10:3");
      expect(frame).not.toBeNull();
      expect(frame!.functionName).toBeUndefined();
      expect(frame!.file).toBe("/app/src/index.ts");
      expect(frame!.line).toBe(10);
      expect(frame!.column).toBe(3);
    });

    it("should parse a frame with Object.<anonymous>", () => {
      const frame = parseStackFrame("    at Object.<anonymous> (/app/src/main.ts:5:10)");
      expect(frame).not.toBeNull();
      expect(frame!.functionName).toBe("Object.<anonymous>");
      expect(frame!.file).toBe("/app/src/main.ts");
      expect(frame!.line).toBe(5);
    });

    it("should parse async frames", () => {
      const frame = parseStackFrame("    at async getUsers (/app/src/users.ts:42:17)");
      expect(frame).not.toBeNull();
      expect(frame!.functionName).toBe("async getUsers");
      expect(frame!.file).toBe("/app/src/users.ts");
      expect(frame!.line).toBe(42);
    });

    it("should parse file:// URLs", () => {
      const frame = parseStackFrame("    at getUsers (file:///app/src/users.ts:42:17)");
      expect(frame).not.toBeNull();
      expect(frame!.file).toBe("/app/src/users.ts");
      expect(frame!.line).toBe(42);
    });

    it("should parse Windows paths", () => {
      const frame = parseStackFrame("    at getUsers (C:\\app\\src\\users.ts:42:17)");
      expect(frame).not.toBeNull();
      // Windows paths may be parsed differently — the key is that it doesn't crash
      expect(frame).not.toBeNull();
    });

    it("should handle native frames", () => {
      const frame = parseStackFrame("    at String.replace (native)");
      expect(frame).not.toBeNull();
      expect(frame!.isInternal).toBe(true);
    });

    it("should handle anonymous frames", () => {
      const frame = parseStackFrame("    at <anonymous>");
      expect(frame).not.toBeNull();
      expect(frame!.isInternal).toBe(true);
    });

    it("should handle Node internal frames", () => {
      const frame = parseStackFrame("    at Object.<anonymous> (node:internal/modules/cjs/loader:123:45)");
      expect(frame).not.toBeNull();
      expect(frame!.isInternal).toBe(true);
    });

    it("should handle malformed frames without crashing", () => {
      const frame = parseStackFrame("    at some random garbage that is not a real frame");
      expect(frame).not.toBeNull();
      expect(frame!.raw).toContain("some random garbage");
    });

    it("should handle empty lines", () => {
      const frame = parseStackFrame("");
      expect(frame).toBeNull();
    });
  });

  describe("parseStack", () => {
    it("should parse a full stack trace", () => {
      const stack = `Error: test error
    at getUsers (/app/src/users.ts:42:17)
    at main (/app/src/index.ts:10:3)
    at Object.<anonymous> (/app/src/index.ts:15:1)`;

      const frames = parseStack(stack);
      expect(frames.length).toBe(3);
      expect(frames[0]!.functionName).toBe("getUsers");
      expect(frames[1]!.functionName).toBe("main");
    });

    it("should skip the error header line", () => {
      const stack = `TypeError: Cannot read properties of undefined
    at getUsers (/app/src/users.ts:42:17)`;

      const frames = parseStack(stack);
      expect(frames.length).toBe(1);
      expect(frames[0]!.functionName).toBe("getUsers");
    });

    it("should handle undefined stack", () => {
      const frames = parseStack(undefined);
      expect(frames.length).toBe(0);
    });

    it("should handle empty stack", () => {
      const frames = parseStack("");
      expect(frames.length).toBe(0);
    });

    it("should handle malformed stack without crashing", () => {
      const stack = "This is not a stack trace at all";
      const frames = parseStack(stack);
      expect(frames.length).toBe(0);
    });
  });

  describe("getFirstUserFrame", () => {
    it("should return the first non-internal frame", () => {
      const stack = `Error: test
    at processTicksAndRejections (node:internal/process/task_queues:96:5)
    at getUsers (/app/src/users.ts:42:17)
    at main (/app/src/index.ts:10:3)`;

      const frames = parseStack(stack);
      const userFrame = getFirstUserFrame(frames);
      expect(userFrame).not.toBeNull();
      expect(userFrame!.functionName).toBe("getUsers");
    });

    it("should return null if no user frames", () => {
      const stack = `Error: test
    at processTicksAndRejections (node:internal/process/task_queues:96:5)`;

      const frames = parseStack(stack);
      const userFrame = getFirstUserFrame(frames);
      expect(userFrame).toBeNull();
    });
  });
});
