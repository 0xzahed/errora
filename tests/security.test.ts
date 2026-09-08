import { describe, it, expect } from "vitest";
import { explainError, formatJson, formatTerminal } from "../src/index.js";

describe("Security tests", () => {
  describe("Production output never contains secrets", () => {
    it("should not expose passwords", () => {
      const error = new Error("Connection failed with password=hunter2");
      const result = explainError(error);
      const json = formatJson(result);
      const terminal = formatTerminal(result, { color: false });

      expect(json).not.toContain("hunter2");
      expect(terminal).not.toContain("hunter2");
    });

    it("should not expose tokens", () => {
      const error = new Error("API call failed with token=abc123secret");
      const result = explainError(error);
      const json = formatJson(result);

      expect(json).not.toContain("abc123secret");
    });

    it("should not expose authorization headers", () => {
      const error = new Error("Request failed with authorization=Bearer secret_token");
      const result = explainError(error);
      const json = formatJson(result);

      expect(json).not.toContain("secret_token");
    });

    it("should not expose JWT tokens", () => {
      const jwt =
        "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
      const error = new Error(`Auth failed with token ${jwt}`);
      const result = explainError(error);
      const json = formatJson(result);

      expect(json).not.toContain(jwt);
    });

    it("should not expose API keys", () => {
      const error = new Error("Request failed with api_key=sk_test_12345secret");
      const result = explainError(error);
      const json = formatJson(result);

      expect(json).not.toContain("sk_test_12345secret");
    });

    it("should not expose database credentials", () => {
      const error = new Error("Failed to connect to postgres://admin:supersecret@localhost:5432/db");
      const result = explainError(error);
      const json = formatJson(result);
      const terminal = formatTerminal(result, { color: false });

      expect(json).not.toContain("supersecret");
      expect(terminal).not.toContain("supersecret");
    });

    it("should not expose private keys", () => {
      const privateKey = `-----BEGIN RSA PRIVATE KEY-----
MIIEpAIBAAKCAQEA1234567890abcdef
-----END RSA PRIVATE KEY-----`;
      const error = new Error(`Crypto error with key:\n${privateKey}`);
      const result = explainError(error);
      const json = formatJson(result);

      expect(json).not.toContain("MIIEpAIBAAKCAQEA1234567890abcdef");
    });
  });

  describe("Harmless text is not redacted", () => {
    it("should not redact normal error messages", () => {
      const error = new TypeError("Cannot read properties of undefined (reading 'map')");
      const result = explainError(error);
      const json = formatJson(result);

      expect(json).toContain("Cannot read properties of undefined");
    });

    it("should not redact file paths", () => {
      const error = new Error("File not found: /app/src/index.ts");
      const result = explainError(error);
      const json = formatJson(result);

      expect(json).toContain("/app/src/index.ts");
    });

    it("should not redact port numbers", () => {
      const error = new Error("Connection refused on port 3000");
      const result = explainError(error);
      const json = formatJson(result);

      expect(json).toContain("3000");
    });

    it("should not redact normal JSON values", () => {
      const error = new Error('Failed with response: {"status": 500, "ok": false}');
      const result = explainError(error);
      const json = formatJson(result);

      // JSON output escapes inner quotes, so check for the content without quotes
      expect(json).toContain("status");
      expect(json).toContain("500");
      expect(json).not.toContain("[REDACTED]");
    });
  });

  describe("Error chain sanitization", () => {
    it("should sanitize credentials in error chain", () => {
      const rootError = new Error("postgres://admin:secret123@localhost/db connection refused");
      const topError = new Error("Database operation failed", { cause: rootError });

      const result = explainError(topError);
      const json = formatJson(result);

      expect(json).not.toContain("secret123");
    });
  });
});
