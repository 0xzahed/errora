import { describe, it, expect } from "vitest";
import { createErrora, explainError } from "../src/index.js";
import type { ErroraRule } from "../src/index.js";

describe("Custom rules", () => {
  describe("Rule matching", () => {
    it("should match and apply a custom rule", () => {
      const redisRule: ErroraRule = {
        name: "RedisConnectionError",
        priority: 100,
        match(error) {
          return error.message.includes("Redis connection");
        },
        explain() {
          return {
            category: "DATABASE_ERROR",
            severity: "high",
            confidence: "high",
            summary: "Redis connection failed.",
            likelyCause: "Redis is unavailable.",
            possibleCauses: ["Redis is not running", "Incorrect REDIS_URL"],
            suggestions: ["Check Redis status", "Verify REDIS_URL"],
          };
        },
      };

      const errora = createErrora({ rules: [redisRule] });
      const error = new Error("Redis connection to 127.0.0.1:6379 failed");
      const result = errora.analyze(error);

      expect(result.summary).toBe("Redis connection failed.");
      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.likelyCause).toBe("Redis is unavailable.");
      expect(result.possibleCauses).toContain("Redis is not running");
      expect(result.suggestions).toContain("Check Redis status");
    });

    it("should not apply a rule that does not match", () => {
      const rule: ErroraRule = {
        name: "CustomRule",
        match(error) {
          return error.message.includes("SPECIAL_TRIGGER");
        },
        explain() {
          return {
            summary: "Custom explanation",
          };
        },
      };

      const errora = createErrora({ rules: [rule] });
      const error = new TypeError("Cannot read properties of undefined");
      const result = errora.analyze(error);

      // Should fall back to built-in detector
      expect(result.summary).not.toBe("Custom explanation");
      expect(result.category).toBe("TYPE_ERROR");
    });
  });

  describe("Rule priority", () => {
    it("should execute higher-priority rules first", () => {
      const lowPriorityRule: ErroraRule = {
        name: "LowPriorityRule",
        priority: 10,
        match() {
          return true;
        },
        explain() {
          return {
            summary: "Low priority explanation",
          };
        },
      };

      const highPriorityRule: ErroraRule = {
        name: "HighPriorityRule",
        priority: 100,
        match() {
          return true;
        },
        explain() {
          return {
            summary: "High priority explanation",
          };
        },
      };

      const errora = createErrora({
        rules: [lowPriorityRule, highPriorityRule],
      });
      const result = errora.analyze(new Error("test"));

      expect(result.summary).toBe("High priority explanation");
    });

    it("should fall back to lower-priority rule if higher one does not match", () => {
      const highPriorityRule: ErroraRule = {
        name: "HighPriorityRule",
        priority: 100,
        match(error) {
          return error.message.includes("NEVER_MATCHES");
        },
        explain() {
          return { summary: "High priority" };
        },
      };

      const lowPriorityRule: ErroraRule = {
        name: "LowPriorityRule",
        priority: 10,
        match() {
          return true;
        },
        explain() {
          return { summary: "Low priority" };
        },
      };

      const errora = createErrora({
        rules: [highPriorityRule, lowPriorityRule],
      });
      const result = errora.analyze(new Error("test"));

      expect(result.summary).toBe("Low priority");
    });
  });

  describe("Fallback to built-in detectors", () => {
    it("should use built-in detectors when no custom rules match", () => {
      const errora = createErrora({
        rules: [
          {
            name: "NeverMatch",
            match: () => false,
            explain: () => ({ summary: "never" }),
          },
        ],
      });

      const error = new TypeError("test");
      const result = errora.analyze(error);

      expect(result.category).toBe("TYPE_ERROR");
    });
  });

  describe("Custom explanations with partial data", () => {
    it("should merge custom explanation with defaults", () => {
      const rule: ErroraRule = {
        name: "PartialRule",
        match: () => true,
        explain() {
          return {
            summary: "Custom summary only",
          };
        },
      };

      const errora = createErrora({ rules: [rule] });
      const result = errora.analyze(new Error("test"));

      expect(result.summary).toBe("Custom summary only");
      // Should still have category from built-in classification
      expect(result.category).toBeDefined();
    });
  });

  describe("Rule that throws", () => {
    it("should not crash if a rule throws", () => {
      const badRule: ErroraRule = {
        name: "BadRule",
        match() {
          throw new Error("rule crashed");
        },
        explain() {
          return { summary: "bad" };
        },
      };

      const errora = createErrora({ rules: [badRule] });
      const result = errora.analyze(new Error("test"));

      // Should fall back to built-in detectors
      expect(result).toBeDefined();
    });
  });

  describe("Using explainError with rules option", () => {
    it("should support rules in explainError", () => {
      const rule: ErroraRule = {
        name: "TestRule",
        priority: 100,
        match(error) {
          return error.message.includes("CUSTOM_ERROR");
        },
        explain() {
          return {
            summary: "Custom error detected",
            category: "CONFIGURATION_ERROR",
          };
        },
      };

      const result = explainError(new Error("CUSTOM_ERROR happened"), {
        rules: [rule],
      });

      expect(result.summary).toBe("Custom error detected");
      expect(result.category).toBe("CONFIGURATION_ERROR");
    });
  });
});
