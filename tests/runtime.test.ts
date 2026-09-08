import { describe, it, expect } from "vitest";
import { explainError } from "../src/index.js";
import type { ErrorCategory } from "../src/index.js";

describe("Runtime errors", () => {
  describe("TypeError", () => {
    it("should classify TypeError correctly", () => {
      const error = new TypeError("Cannot read properties of undefined (reading 'map')");
      const result = explainError(error);

      expect(result.name).toBe("TypeError");
      expect(result.category).toBe("TYPE_ERROR" as ErrorCategory);
      expect(result.severity).toBe("high");
      expect(result.confidence).toBe("high");
    });

    it("should provide summary for undefined.map", () => {
      const error = new TypeError("Cannot read properties of undefined (reading 'map')");
      const result = explainError(error);

      expect(result.summary).toContain(".map");
      expect(result.summary).toContain("undefined");
    });

    it("should provide summary for null property access", () => {
      const error = new TypeError("Cannot read properties of null (reading 'foo')");
      const result = explainError(error);

      expect(result.summary).toContain(".foo");
      expect(result.summary).toContain("null");
    });

    it("should provide summary for 'is not a function'", () => {
      const error = new TypeError("undefined is not a function");
      const result = explainError(error);

      expect(result.summary).toContain("not a function");
    });

    it("should provide summary for 'is not iterable'", () => {
      const error = new TypeError("undefined is not iterable (cannot read property Symbol(Symbol.iterator))");
      const result = explainError(error);

      expect(result.summary).toContain("iterable");
    });

    it("should provide possible causes and suggestions", () => {
      const error = new TypeError("Cannot read properties of undefined (reading 'map')");
      const result = explainError(error);

      expect(result.possibleCauses.length).toBeGreaterThan(0);
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it("should include the original error", () => {
      const error = new TypeError("test error");
      const result = explainError(error);

      expect(result.originalError).toBe(error);
    });
  });

  describe("ReferenceError", () => {
    it("should classify ReferenceError correctly", () => {
      const error = new ReferenceError("foo is not defined");
      const result = explainError(error);

      expect(result.name).toBe("ReferenceError");
      expect(result.category).toBe("REFERENCE_ERROR" as ErrorCategory);
      expect(result.severity).toBe("high");
    });

    it("should extract variable name from message", () => {
      const error = new ReferenceError("myVar is not defined");
      const result = explainError(error);

      expect(result.summary).toContain("myVar");
    });
  });

  describe("SyntaxError", () => {
    it("should classify SyntaxError correctly", () => {
      const error = new SyntaxError("Unexpected token }");
      const result = explainError(error);

      expect(result.name).toBe("SyntaxError");
      expect(result.category).toBe("SYNTAX_ERROR" as ErrorCategory);
      expect(result.severity).toBe("high");
    });
  });

  describe("RangeError", () => {
    it("should classify RangeError correctly", () => {
      const error = new RangeError("Invalid array length");
      const result = explainError(error);

      expect(result.name).toBe("RangeError");
      expect(result.category).toBe("RUNTIME_ERROR" as ErrorCategory);
    });
  });

  describe("URIError", () => {
    it("should classify URIError correctly", () => {
      const error = new URIError("URI malformed");
      const result = explainError(error);

      expect(result.name).toBe("URIError");
      expect(result.category).toBe("RUNTIME_ERROR" as ErrorCategory);
    });
  });

  describe("AggregateError", () => {
    it("should classify AggregateError correctly", () => {
      const error = new AggregateError([new Error("sub1"), new Error("sub2")], "multiple errors");
      const result = explainError(error);

      expect(result.name).toBe("AggregateError");
      expect(result.category).toBe("RUNTIME_ERROR" as ErrorCategory);
    });
  });
});
