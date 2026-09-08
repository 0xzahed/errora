import { describe, it, expect } from "vitest";
import { explainError } from "../src/index.js";

function createError(
  name: string,
  message: string,
  extra?: Record<string, unknown>,
): Error {
  const error = new Error(message);
  error.name = name;
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      (error as Record<string, unknown>)[key] = value;
    }
  }
  return error;
}

describe("Database errors", () => {
  describe("PostgreSQL", () => {
    it("should detect PostgreSQL authentication error (code 28P01)", () => {
      const error = createError("DatabaseError", "password authentication failed for user 'admin'", {
        code: "28P01",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("authentication");
    });

    it("should detect PostgreSQL unique violation (code 23505)", () => {
      const error = createError("DatabaseError", "duplicate key value violates unique constraint", {
        code: "23505",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("unique");
    });

    it("should detect PostgreSQL foreign key violation (code 23503)", () => {
      const error = createError("DatabaseError", "insert or update violates foreign key constraint", {
        code: "23503",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("foreign key");
    });

    it("should detect PostgreSQL database does not exist (code 3D000)", () => {
      const error = createError("DatabaseError", 'database "mydb" does not exist', {
        code: "3D000",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
    });

    it("should detect PostgreSQL too many connections (code 53300)", () => {
      const error = createError("DatabaseError", "too many connections", {
        code: "53300",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("connection");
    });

    it("should detect PostgreSQL server not running (code 57P03)", () => {
      const error = createError("DatabaseError", "cannot connect now", {
        code: "57P03",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
    });
  });

  describe("MySQL", () => {
    it("should detect MySQL access denied", () => {
      const error = createError("MysqlError", "Access denied for user 'root'@'localhost'", {
        code: "ER_ACCESS_DENIED_ERROR",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("authentication");
    });

    it("should detect MySQL duplicate entry", () => {
      const error = createError("MysqlError", "Duplicate entry 'test' for key 'PRIMARY'", {
        code: "ER_DUP_ENTRY",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("duplicate");
    });

    it("should detect MySQL foreign key violation", () => {
      const error = createError("MysqlError", "Cannot add or update a child row: foreign key constraint fails", {
        code: "ER_NO_REFERENCED_ROW",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("foreign key");
    });
  });

  describe("MongoDB", () => {
    it("should detect MongoDB duplicate key error (E11000)", () => {
      const error = createError("MongoServerError", "E11000 duplicate key error collection: test.users index: _id_", {
        code: "E11000",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("duplicate");
    });

    it("should detect MongoDB connection error", () => {
      const error = createError("MongoNetworkError", "MongoDB connection failed: ECONNREFUSED");
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
    });
  });

  describe("Redis", () => {
    it("should detect Redis authentication error", () => {
      const error = createError("ReplyError", "WRONGPASS invalid username-password pair");
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("authentication");
    });

    it("should detect Redis connection error", () => {
      const error = createError("RedisError", "Redis connection to 127.0.0.1:6379 failed - connect ECONNREFUSED");
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
    });
  });

  describe("Prisma", () => {
    it("should detect Prisma connection error (P1001)", () => {
      const error = createError("PrismaClientInitializationError", "Can't reach database server", {
        code: "P1001",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("database");
    });

    it("should detect Prisma unique constraint violation (P2002)", () => {
      const error = createError("PrismaClientKnownRequestError", "Unique constraint failed on the fields: (`email`)", {
        code: "P2002",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("unique");
    });

    it("should detect Prisma foreign key violation (P2003)", () => {
      const error = createError("PrismaClientKnownRequestError", "Foreign key constraint failed", {
        code: "P2003",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("foreign key");
    });

    it("should detect Prisma record not found (P2025)", () => {
      const error = createError("PrismaClientKnownRequestError", "Record not found", {
        code: "P2025",
      });
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
      expect(result.summary.toLowerCase()).toContain("record");
    });
  });

  describe("Generic database patterns", () => {
    it("should detect generic authentication failed", () => {
      const error = new Error("authentication failed for user admin");
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
    });

    it("should detect generic connection refused", () => {
      const error = new Error("connection refused to database");
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
    });

    it("should detect generic too many connections", () => {
      const error = new Error("too many connections to database server");
      const result = explainError(error);

      expect(result.category).toBe("DATABASE_ERROR");
    });
  });
});
