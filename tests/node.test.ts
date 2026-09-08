import { describe, it, expect } from "vitest";
import { explainError } from "../src/index.js";

function createNodeError(
  code: string,
  message: string,
  extra?: Record<string, unknown>,
): Error {
  const error = new Error(message);
  error.name = "Error";
  (error as Record<string, unknown>).code = code;
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      (error as Record<string, unknown>)[key] = value;
    }
  }
  return error;
}

describe("Node.js errors", () => {
  describe("EADDRINUSE", () => {
    it("should classify as SERVER_ERROR", () => {
      const error = createNodeError("EADDRINUSE", "listen EADDRINUSE: address already in use");
      const result = explainError(error);

      expect(result.code).toBe("EADDRINUSE");
      expect(result.category).toBe("SERVER_ERROR");
      expect(result.severity).toBe("high");
      expect(result.confidence).toBe("high");
    });

    it("should provide actionable suggestions", () => {
      const error = createNodeError("EADDRINUSE", "listen EADDRINUSE: address already in use");
      const result = explainError(error);

      expect(result.suggestions.length).toBeGreaterThan(0);
      expect(result.suggestions.some((s) => s.includes("port"))).toBe(true);
    });
  });

  describe("ECONNREFUSED", () => {
    it("should classify as NETWORK_ERROR", () => {
      const error = createNodeError("ECONNREFUSED", "connect ECONNREFUSED 127.0.0.1:5432");
      const result = explainError(error);

      expect(result.code).toBe("ECONNREFUSED");
      expect(result.category).toBe("NETWORK_ERROR");
      expect(result.severity).toBe("high");
    });

    it("should mention connection refused", () => {
      const error = createNodeError("ECONNREFUSED", "connect ECONNREFUSED 127.0.0.1:5432");
      const result = explainError(error);

      expect(result.summary.toLowerCase()).toContain("refused");
    });
  });

  describe("ECONNRESET", () => {
    it("should classify as NETWORK_ERROR", () => {
      const error = createNodeError("ECONNRESET", "read ECONNRESET");
      const result = explainError(error);

      expect(result.code).toBe("ECONNRESET");
      expect(result.category).toBe("NETWORK_ERROR");
    });
  });

  describe("ETIMEDOUT", () => {
    it("should classify as NETWORK_ERROR", () => {
      const error = createNodeError("ETIMEDOUT", "connect ETIMEDOUT 1.2.3.4:443");
      const result = explainError(error);

      expect(result.code).toBe("ETIMEDOUT");
      expect(result.category).toBe("NETWORK_ERROR");
    });
  });

  describe("ENOTFOUND", () => {
    it("should classify as NETWORK_ERROR", () => {
      const error = createNodeError("ENOTFOUND", "getaddrinfo ENOTFOUND example.invalid");
      const result = explainError(error);

      expect(result.code).toBe("ENOTFOUND");
      expect(result.category).toBe("NETWORK_ERROR");
    });
  });

  describe("EACCES", () => {
    it("should classify as PERMISSION_ERROR", () => {
      const error = createNodeError("EACCES", "permission denied, open '/etc/passwd'");
      const result = explainError(error);

      expect(result.code).toBe("EACCES");
      expect(result.category).toBe("PERMISSION_ERROR");
    });
  });

  describe("ENOENT", () => {
    it("should classify as FILESYSTEM_ERROR", () => {
      const error = createNodeError("ENOENT", "no such file or directory, open '/tmp/missing'");
      const result = explainError(error);

      expect(result.code).toBe("ENOENT");
      expect(result.category).toBe("FILESYSTEM_ERROR");
    });
  });

  describe("EPERM", () => {
    it("should classify as PERMISSION_ERROR", () => {
      const error = createNodeError("EPERM", "operation not permitted");
      const result = explainError(error);

      expect(result.code).toBe("EPERM");
      expect(result.category).toBe("PERMISSION_ERROR");
    });
  });

  describe("MODULE_NOT_FOUND", () => {
    it("should classify as MODULE_ERROR", () => {
      const error = createNodeError("MODULE_NOT_FOUND", "Cannot find module 'express'");
      const result = explainError(error);

      expect(result.code).toBe("MODULE_NOT_FOUND");
      expect(result.category).toBe("MODULE_ERROR");
    });

    it("should mention the missing module name", () => {
      const error = createNodeError("MODULE_NOT_FOUND", "Cannot find module 'express'");
      const result = explainError(error);

      expect(result.summary).toContain("express");
    });
  });

  describe("ERR_MODULE_NOT_FOUND", () => {
    it("should classify as MODULE_ERROR", () => {
      const error = createNodeError("ERR_MODULE_NOT_FOUND", "Cannot find package 'express'");
      const result = explainError(error);

      expect(result.code).toBe("ERR_MODULE_NOT_FOUND");
      expect(result.category).toBe("MODULE_ERROR");
    });
  });

  describe("ERR_REQUIRE_ESM", () => {
    it("should classify as MODULE_ERROR and explain ESM issue", () => {
      const error = createNodeError("ERR_REQUIRE_ESM", "require() of ES Module not supported");
      const result = explainError(error);

      expect(result.code).toBe("ERR_REQUIRE_ESM");
      expect(result.category).toBe("MODULE_ERROR");
      expect(result.summary.toLowerCase()).toContain("esm");
    });
  });

  describe("ERR_INVALID_ARG_TYPE", () => {
    it("should classify as TYPE_ERROR", () => {
      const error = createNodeError("ERR_INVALID_ARG_TYPE", 'The "path" argument must be of type string');
      const result = explainError(error);

      expect(result.code).toBe("ERR_INVALID_ARG_TYPE");
      expect(result.category).toBe("TYPE_ERROR");
    });
  });

  describe("ERR_OSSL_*", () => {
    it("should detect OpenSSL errors", () => {
      const error = createNodeError("ERR_OSSL_EVP_UNSUPPORTED", "unsupported algorithm");
      const result = explainError(error);

      expect(result.code).toBe("ERR_OSSL_EVP_UNSUPPORTED");
      expect(result.category).toBe("RUNTIME_ERROR");
      expect(result.summary).toContain("OpenSSL");
    });
  });

  describe("EISDIR", () => {
    it("should classify as FILESYSTEM_ERROR", () => {
      const error = createNodeError("EISDIR", "illegal operation on a directory, read");
      const result = explainError(error);

      expect(result.code).toBe("EISDIR");
      expect(result.category).toBe("FILESYSTEM_ERROR");
    });
  });

  describe("ENOSPC", () => {
    it("should classify as FILESYSTEM_ERROR with critical severity", () => {
      const error = createNodeError("ENOSPC", "no space left on device");
      const result = explainError(error);

      expect(result.code).toBe("ENOSPC");
      expect(result.category).toBe("FILESYSTEM_ERROR");
      expect(result.severity).toBe("critical");
    });
  });

  describe("EMFILE", () => {
    it("should classify as FILESYSTEM_ERROR", () => {
      const error = createNodeError("EMFILE", "too many open files");
      const result = explainError(error);

      expect(result.code).toBe("EMFILE");
      expect(result.category).toBe("FILESYSTEM_ERROR");
    });
  });

  describe("EEXIST", () => {
    it("should classify as FILESYSTEM_ERROR", () => {
      const error = createNodeError("EEXIST", "file already exists");
      const result = explainError(error);

      expect(result.code).toBe("EEXIST");
      expect(result.category).toBe("FILESYSTEM_ERROR");
    });
  });
});
