import { describe, it, expect } from "vitest";
import { explainError, buildErrorChain } from "../src/index.js";
import { createSanitizer } from "../src/index.js";

describe("Error cause", () => {
  describe("Nested causes", () => {
    it("should build error chain for nested causes", () => {
      const rootError = new Error("ECONNREFUSED 127.0.0.1:5432");
      (rootError as Record<string, unknown>).code = "ECONNREFUSED";

      const midError = new Error("Database operation failed", { cause: rootError });
      const topError = new Error("Request handler failed", { cause: midError });

      const result = explainError(topError);

      expect(result.errorChain).toBeDefined();
      expect(result.errorChain!.length).toBe(3);
      expect(result.errorChain![0]!.message).toBe("Request handler failed");
      expect(result.errorChain![1]!.message).toBe("Database operation failed");
      expect(result.errorChain![2]!.message).toBe("ECONNREFUSED 127.0.0.1:5432");
    });

    it("should categorize each error in the chain", () => {
      const rootError = new Error("ECONNREFUSED 127.0.0.1:5432");
      (rootError as Record<string, unknown>).code = "ECONNREFUSED";

      const topError = new Error("Database operation failed", { cause: rootError });

      const result = explainError(topError);

      expect(result.errorChain).toBeDefined();
      expect(result.errorChain!.length).toBe(2);
      // The root cause should be classified as NETWORK_ERROR
      expect(result.errorChain![1]!.category).toBe("NETWORK_ERROR");
    });

    it("should handle single-level cause", () => {
      const cause = new Error("Something went wrong");
      const error = new Error("Wrapper", { cause });

      const result = explainError(error);

      expect(result.errorChain).toBeDefined();
      expect(result.errorChain!.length).toBe(2);
    });
  });

  describe("Circular causes", () => {
    it("should prevent infinite recursion for circular causes", () => {
      const error1 = new Error("Error 1");
      const error2 = new Error("Error 2");
      (error1 as Record<string, unknown>).cause = error2;
      (error2 as Record<string, unknown>).cause = error1;

      const sanitizer = createSanitizer();
      const chain = buildErrorChain(error1, sanitizer);

      expect(chain.length).toBeLessThanOrEqual(10);
      // Should detect the circular reference
      expect(chain.some((item) => item.message.includes("Circular"))).toBe(true);
    });

    it("should handle self-referencing causes", () => {
      const error = new Error("Self-referencing");
      (error as Record<string, unknown>).cause = error;

      const sanitizer = createSanitizer();
      const chain = buildErrorChain(error, sanitizer);

      expect(chain.length).toBe(1);
    });
  });

  describe("Maximum depth", () => {
    it("should respect maximum depth", () => {
      // Build a chain of 20 errors
      let current = new Error("Error 0");
      for (let i = 1; i < 20; i++) {
        current = new Error(`Error ${i}`, { cause: current });
      }

      const sanitizer = createSanitizer();
      const chain = buildErrorChain(current, sanitizer, 5);

      expect(chain.length).toBe(5);
    });

    it("should use default max depth of 10", () => {
      let current = new Error("Error 0");
      for (let i = 1; i < 20; i++) {
        current = new Error(`Error ${i}`, { cause: current });
      }

      const sanitizer = createSanitizer();
      const chain = buildErrorChain(current, sanitizer);

      expect(chain.length).toBe(10);
    });
  });

  describe("Non-Error causes", () => {
    it("should handle non-Error cause gracefully", () => {
      const error = new Error("Wrapper", { cause: "just a string" });

      const result = explainError(error);

      expect(result.errorChain).toBeDefined();
      expect(result.errorChain!.length).toBe(1);
    });

    it("should handle undefined cause", () => {
      const error = new Error("No cause");

      const result = explainError(error);

      expect(result.errorChain).toBeDefined();
      expect(result.errorChain!.length).toBe(1);
    });
  });
});
