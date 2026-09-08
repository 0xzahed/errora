import { describe, it, expect } from "vitest";
import {
  formatTerminal,
  formatJson,
  formatCompact,
  formatMarkdown,
} from "../src/index.js";
import { explainError } from "../src/index.js";

describe("Formatters", () => {
  const error = new TypeError("Cannot read properties of undefined (reading 'map')");
  const result = explainError(error);

  describe("formatTerminal", () => {
    it("should produce terminal output with ERRORA header", () => {
      const output = formatTerminal(result, { color: false });
      expect(output).toContain("ERRORA");
    });

    it("should include error name", () => {
      const output = formatTerminal(result, { color: false });
      expect(output).toContain("TypeError");
    });

    it("should include category", () => {
      const output = formatTerminal(result, { color: false });
      expect(output).toContain("Category");
    });

    it("should include severity", () => {
      const output = formatTerminal(result, { color: false });
      expect(output).toContain("Severity");
    });

    it("should include summary", () => {
      const output = formatTerminal(result, { color: false });
      expect(output).toContain("What happened");
      expect(output).toContain(result.summary);
    });

    it("should include suggestions", () => {
      const output = formatTerminal(result, { color: false });
      expect(output).toContain("Try");
    });

    it("should include confidence", () => {
      const output = formatTerminal(result, { color: false });
      expect(output).toContain("Confidence");
    });

    it("should support color enabled", () => {
      const output = formatTerminal(result, { color: true });
      // ANSI codes should be present
      expect(output).toContain("\x1b[");
    });

    it("should support color disabled", () => {
      const output = formatTerminal(result, { color: false });
      // No ANSI codes
      expect(output).not.toContain("\x1b[");
    });
  });

  describe("formatJson", () => {
    it("should produce valid JSON", () => {
      const output = formatJson(result);
      const parsed = JSON.parse(output);
      expect(parsed).toBeDefined();
    });

    it("should include name", () => {
      const output = formatJson(result);
      const parsed = JSON.parse(output);
      expect(parsed.name).toBe("TypeError");
    });

    it("should include category", () => {
      const output = formatJson(result);
      const parsed = JSON.parse(output);
      expect(parsed.category).toBe("TYPE_ERROR");
    });

    it("should include severity and confidence", () => {
      const output = formatJson(result);
      const parsed = JSON.parse(output);
      expect(parsed.severity).toBeDefined();
      expect(parsed.confidence).toBeDefined();
    });

    it("should NOT include originalError", () => {
      const output = formatJson(result);
      const parsed = JSON.parse(output);
      expect(parsed.originalError).toBeUndefined();
    });

    it("should include suggestions", () => {
      const output = formatJson(result);
      const parsed = JSON.parse(output);
      expect(Array.isArray(parsed.suggestions)).toBe(true);
    });
  });

  describe("formatCompact", () => {
    it("should produce a single-line output", () => {
      const output = formatCompact(result);
      expect(output.split("\n").length).toBe(1);
    });

    it("should include error identifier", () => {
      const output = formatCompact(result);
      expect(output).toContain("TypeError");
    });

    it("should include summary", () => {
      const output = formatCompact(result);
      expect(output).toContain(result.summary);
    });

    it("should use em-dash separator", () => {
      const output = formatCompact(result);
      expect(output).toContain("—");
    });
  });

  describe("formatMarkdown", () => {
    it("should produce markdown with heading", () => {
      const output = formatMarkdown(result);
      expect(output).toContain("## TypeError");
    });

    it("should include category and severity", () => {
      const output = formatMarkdown(result);
      expect(output).toContain("**Category:**");
      expect(output).toContain("**Severity:**");
    });

    it("should include What happened section", () => {
      const output = formatMarkdown(result);
      expect(output).toContain("### What happened");
    });

    it("should include Suggested fixes section", () => {
      const output = formatMarkdown(result);
      expect(output).toContain("### Suggested fixes");
    });

    it("should include numbered suggestions", () => {
      const output = formatMarkdown(result);
      expect(output).toMatch(/1\.\s/);
    });

    it("should include confidence", () => {
      const output = formatMarkdown(result);
      expect(output).toContain("**Confidence:**");
    });
  });

  describe("All formatters with network error", () => {
    const networkError = new Error("connect ECONNREFUSED 127.0.0.1:5432");
    (networkError as Record<string, unknown>).code = "ECONNREFUSED";
    const networkResult = explainError(networkError);

    it("terminal should show ECONNREFUSED", () => {
      const output = formatTerminal(networkResult, { color: false });
      expect(output).toContain("ECONNREFUSED");
    });

    it("json should show NETWORK_ERROR category", () => {
      const output = formatJson(networkResult);
      const parsed = JSON.parse(output);
      expect(parsed.category).toBe("NETWORK_ERROR");
    });

    it("compact should show ECONNREFUSED", () => {
      const output = formatCompact(networkResult);
      expect(output).toContain("ECONNREFUSED");
    });

    it("markdown should show ECONNREFUSED", () => {
      const output = formatMarkdown(networkResult);
      expect(output).toContain("ECONNREFUSED");
    });
  });
});
