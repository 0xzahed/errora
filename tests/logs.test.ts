import { describe, it, expect } from "vitest";
import { parseLog, getPrimaryError } from "../src/index.js";

describe("Log parsing", () => {
  describe("parseLog", () => {
    it("should detect a simple error in a log", () => {
      const log = `TypeError: Cannot read properties of undefined (reading 'map')
    at getUsers (/app/src/users.ts:42:17)
    at main (/app/src/index.ts:10:3)`;

      const errors = parseLog(log);
      expect(errors.length).toBe(1);
      expect(errors[0]!.name).toBe("TypeError");
      expect(errors[0]!.message).toContain("Cannot read properties");
    });

    it("should detect multiple errors in a log", () => {
      const log = `Some info message
Error: first error
    at foo (/app/foo.ts:1:1)
Some other message
TypeError: second error
    at bar (/app/bar.ts:2:2)`;

      const errors = parseLog(log);
      expect(errors.length).toBe(2);
      expect(errors[0]!.name).toBe("Error");
      expect(errors[1]!.name).toBe("TypeError");
    });

    it("should extract stack frames from log errors", () => {
      const log = `Error: something went wrong
    at getUsers (/app/src/users.ts:42:17)
    at main (/app/src/index.ts:10:3)`;

      const errors = parseLog(log);
      expect(errors.length).toBe(1);
      expect(errors[0]!.frames.length).toBe(2);
    });

    it("should handle errors with codes", () => {
      const log = `Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'express'`;

      const errors = parseLog(log);
      expect(errors.length).toBe(1);
      expect(errors[0]!.name).toBe("Error");
    });

    it("should handle empty log", () => {
      const errors = parseLog("");
      expect(errors.length).toBe(0);
    });

    it("should handle log with no errors", () => {
      const log = `Server started on port 3000
All systems operational`;

      const errors = parseLog(log);
      expect(errors.length).toBe(0);
    });
  });

  describe("getPrimaryError", () => {
    it("should return the first detected error", () => {
      const log = `TypeError: first error
    at foo (/app/foo.ts:1:1)
Error: second error
    at bar (/app/bar.ts:2:2)`;

      const primary = getPrimaryError(log);
      expect(primary).not.toBeNull();
      expect(primary!.name).toBe("TypeError");
    });

    it("should return null for no errors", () => {
      const primary = getPrimaryError("no errors here");
      expect(primary).toBeNull();
    });
  });
});
