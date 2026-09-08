import { describe, it, expect } from "vitest";
import { createSanitizer, defaultSanitizer } from "../src/index.js";
import { explainError } from "../src/index.js";

describe("Sanitization", () => {
  describe("Password redaction", () => {
    it("should redact password in key=value format", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("password=hunter2");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("hunter2");
    });

    it("should redact password in key:value format", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("password: hunter2");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("hunter2");
    });

    it("should redact password in JSON format", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize('{"password": "hunter2"}');
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("hunter2");
    });

    it("should redact passwd variant", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("passwd=hunter2");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("hunter2");
    });
  });

  describe("Token redaction", () => {
    it("should redact token in key=value format", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("token=abc123xyz");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("abc123xyz");
    });

    it("should redact access_token", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("access_token=secret_token_here");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("secret_token_here");
    });

    it("should redact refresh_token", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("refresh_token=refresh_secret");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("refresh_secret");
    });
  });

  describe("API key redaction", () => {
    it("should redact api_key", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("api_key=my_secret_key");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("my_secret_key");
    });

    it("should redact apikey", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("apikey=my_secret_key");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("my_secret_key");
    });
  });

  describe("Bearer token redaction", () => {
    it("should redact Bearer tokens", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize(
        "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signature_here",
      );
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("eyJhbGciOiJIUzI1NiJ9");
    });
  });

  describe("JWT redaction", () => {
    it("should redact JWT tokens", () => {
      const sanitizer = createSanitizer();
      const jwt =
        "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
      const result = sanitizer.sanitize(`Token: ${jwt}`);
      expect(result).not.toContain(jwt);
      expect(result).toContain("[REDACTED]");
    });
  });

  describe("Database credential URL redaction", () => {
    it("should redact PostgreSQL credentials in URL", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("postgres://admin:secret123@localhost/db");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("secret123");
      expect(result).toContain("admin");
      expect(result).toContain("localhost");
    });

    it("should redact MongoDB credentials in URL", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("mongodb://user:password@host:27017/db");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("password");
      expect(result).toContain("user");
      expect(result).toContain("host");
    });

    it("should redact Redis credentials in URL", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("redis://user:password@host:6379");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("password");
    });
  });

  describe("Private key redaction", () => {
    it("should redact PEM private keys", () => {
      const sanitizer = createSanitizer();
      const key = `-----BEGIN RSA PRIVATE KEY-----
MIIEpAIBAAKCAQEA1234567890
-----END RSA PRIVATE KEY-----`;
      const result = sanitizer.sanitize(key);
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("MIIEpAIBAAKCAQEA1234567890");
    });
  });

  describe("Custom patterns", () => {
    it("should support additional custom patterns", () => {
      const sanitizer = createSanitizer({
        additionalPatterns: [/my-private-secret/gi],
      });
      const result = sanitizer.sanitize("The value is my-private-secret here");
      expect(result).toContain("[REDACTED]");
      expect(result).not.toContain("my-private-secret");
    });

    it("should support custom redact placeholder", () => {
      const sanitizer = createSanitizer({
        redactPlaceholder: "***HIDDEN***",
      });
      const result = sanitizer.sanitize("password=hunter2");
      expect(result).toContain("***HIDDEN***");
      expect(result).not.toContain("hunter2");
    });
  });

  describe("Disabled sanitizer", () => {
    it("should not redact when disabled", () => {
      const sanitizer = createSanitizer({ enabled: false });
      const result = sanitizer.sanitize("password=hunter2");
      expect(result).toBe("password=hunter2");
    });
  });

  describe("Harmless text preservation", () => {
    it("should not redact normal text", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("The user logged in successfully");
      expect(result).toBe("The user logged in successfully");
    });

    it("should not redact non-sensitive key-value pairs", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize("port=3000");
      expect(result).toBe("port=3000");
    });

    it("should not redact normal JSON", () => {
      const sanitizer = createSanitizer();
      const result = sanitizer.sanitize('{"name": "John", "age": 30}');
      expect(result).toBe('{"name": "John", "age": 30}');
    });
  });

  describe("sanitizeError", () => {
    it("should sanitize an error without modifying the original", () => {
      const sanitizer = createSanitizer();
      const original = new Error("postgres://admin:secret123@localhost/db failed");
      const sanitized = sanitizer.sanitizeError(original);

      expect(sanitized.message).toContain("[REDACTED]");
      expect(sanitized.message).not.toContain("secret123");
      expect(original.message).toContain("secret123");
    });

    it("should preserve error name", () => {
      const sanitizer = createSanitizer();
      const error = new Error("password=secret");
      error.name = "CustomError";
      const sanitized = sanitizer.sanitizeError(error);

      expect(sanitized.name).toBe("CustomError");
    });
  });

  describe("Integration with explainError", () => {
    it("should sanitize error messages in explanations", () => {
      const error = new Error("postgres://admin:secret123@localhost/db connection failed");
      const result = explainError(error);

      expect(result.message).toContain("[REDACTED]");
      expect(result.message).not.toContain("secret123");
    });

    it("should sanitize suggestions and possible causes", () => {
      const error = new Error("Cannot connect to postgres://admin:secret123@localhost/db");
      const result = explainError(error);

      const allText = JSON.stringify(result);
      expect(allText).not.toContain("secret123");
    });
  });
});
