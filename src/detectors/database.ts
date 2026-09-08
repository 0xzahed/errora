import type { ErrorCategory, RuleExplanation, ErrorContext } from "../types.js";

/**
 * Detect and explain database errors for:
 * PostgreSQL, MySQL, MongoDB, Redis, and Prisma.
 *
 * Detection is based on error codes, error names, and message patterns.
 * No database drivers are installed.
 */
export function detectDatabaseError(
  error: Error,
  context: ErrorContext,
): RuleExplanation | null {
  const code = context.code;
  const message = error.message || "";
  const name = error.name || "";

  // --- Prisma --- (check before PostgreSQL since P-codes can match SQLSTATE pattern)
  if (isPrismaError(name, code, message)) {
    return explainPrismaError(code, message);
  }

  // --- PostgreSQL ---
  // PostgreSQL errors have 5-character SQLSTATE codes
  if (isPostgresError(code, name, message)) {
    return explainPostgresError(code, message);
  }

  // --- MySQL ---
  if (isMySqlError(code, name, message)) {
    return explainMySqlError(code, message);
  }

  // --- MongoDB ---
  if (isMongoError(name, code, message)) {
    return explainMongoError(code, message);
  }

  // --- Redis ---
  if (isRedisError(name, code, message)) {
    return explainRedisError(message);
  }

  // --- Generic database connection patterns ---
  if (hasDatabaseConnectionPattern(message)) {
    return explainGenericDatabaseError(message);
  }

  return null;
}

// --- PostgreSQL ---

function isPostgresError(
  code?: string,
  name?: string,
  message?: string,
): boolean {
  // PostgreSQL error names
  if (name === "DatabaseError" || name === "PostgresError") {
    return true;
  }
  // SQLSTATE codes are 5 characters, uppercase letters/numbers
  if (code && /^[0-9A-Z]{5}$/.test(code)) {
    return true;
  }
  // Message patterns
  if (message) {
    if (/relation ".*" does not exist/i.test(message)) return true;
    if (/column ".*" does not exist/i.test(message)) return true;
    if (/duplicate key value violates unique constraint/i.test(message)) return true;
    if (/violates foreign key constraint/i.test(message)) return true;
    if (/authentication failed/i.test(message) && /postgres|postgresql/i.test(message)) return true;
  }
  return false;
}

function explainPostgresError(
  code?: string,
  _message?: string,
): RuleExplanation {
  const pgMap: Record<string, Partial<RuleExplanation>> = {
    // Connection errors
    "08000": {
      summary: "PostgreSQL connection exception.",
      likelyCause: "The connection to PostgreSQL was lost.",
    },
    "08006": {
      summary: "PostgreSQL connection failure.",
      likelyCause: "The connection to PostgreSQL failed.",
    },
    "08001": {
      summary: "PostgreSQL client cannot establish a connection.",
      likelyCause: "The PostgreSQL server is not accepting connections.",
    },
    // Authentication
    "28000": {
      summary: "PostgreSQL authentication failed.",
      likelyCause: "The database credentials are incorrect or the user lacks access.",
    },
    "28P01": {
      summary: "PostgreSQL password authentication failed.",
      likelyCause: "The database password is incorrect.",
    },
    // Database does not exist
    "3D000": {
      summary: "The PostgreSQL database does not exist.",
      likelyCause: "The specified database name was not found on the server.",
    },
    "3F000": {
      summary: "The PostgreSQL schema does not exist.",
      likelyCause: "The specified schema was not found.",
    },
    // Syntax errors
    "42601": {
      summary: "PostgreSQL syntax error.",
      likelyCause: "The SQL query contains a syntax error.",
    },
    // Unique violation
    "23505": {
      summary: "A unique constraint violation occurred.",
      likelyCause: "An insert or update would create a duplicate row.",
    },
    // Foreign key violation
    "23503": {
      summary: "A foreign key constraint violation occurred.",
      likelyCause: "A referenced row does not exist in the parent table.",
    },
    // Not null violation
    "23502": {
      summary: "A NOT NULL constraint violation occurred.",
      likelyCause: "A required column was not provided a value.",
    },
    // Too many connections
    "53300": {
      summary: "Too many PostgreSQL connections.",
      likelyCause: "The connection pool or server has reached its limit.",
    },
    "57P03": {
      summary: "PostgreSQL cannot connect: server is not running.",
      likelyCause: "The PostgreSQL server is not running or not accepting connections.",
    },
  };

  const entry = code ? pgMap[code] : undefined;

  return {
    category: "DATABASE_ERROR" as ErrorCategory,
    severity: "high",
    confidence: "high",
    summary: entry?.summary || "A PostgreSQL error occurred.",
    likelyCause:
      entry?.likelyCause || "The PostgreSQL operation failed.",
    possibleCauses: [
      "The database is not running",
      "Incorrect connection configuration",
      "Invalid credentials",
      "The database or table does not exist",
      "A constraint was violated",
    ],
    suggestions: [
      "Check PostgreSQL service status",
      "Verify DATABASE_URL and connection parameters",
      "Verify database and table exist",
      "Check for constraint violations in the query",
      "Review PostgreSQL logs for details",
    ],
    ...entry,
  };
}

// --- MySQL ---

function isMySqlError(
  code?: string,
  name?: string,
  message?: string,
): boolean {
  if (name === "MysqlError" || name === "MySqlError") {
    return true;
  }
  // MySQL error codes like ER_*, or numeric codes
  if (code && /^ER_/.test(code)) {
    return true;
  }
  if (message) {
    if (/Duplicate entry/i.test(message)) return true;
    if (/Cannot add or update a child row/i.test(message)) return true;
    if (/Access denied for user/i.test(message)) return true;
    if (/Unknown database/i.test(message)) return true;
    if (/connect\s+ETIMEDOUT|ECONNREFUSED/i.test(message) && /mysql/i.test(message)) return true;
  }
  return false;
}

function explainMySqlError(
  code?: string,
  _message?: string,
): RuleExplanation {
  const mysqlMap: Record<string, Partial<RuleExplanation>> = {
    ER_ACCESS_DENIED_ERROR: {
      summary: "MySQL authentication failed.",
      likelyCause: "The database credentials are incorrect.",
    },
    ER_DB_CREATE_EXISTS: {
      summary: "The MySQL database already exists.",
      likelyCause: "A database with the same name already exists.",
    },
    ER_DUP_ENTRY: {
      summary: "A duplicate entry was inserted.",
      likelyCause: "A unique constraint was violated.",
    },
    ER_NO_REFERENCED_ROW: {
      summary: "A foreign key constraint failed.",
      likelyCause: "A referenced row does not exist.",
    },
    ER_BAD_DB_ERROR: {
      summary: "The MySQL database does not exist.",
      likelyCause: "The specified database was not found.",
    },
    ER_PARSE_ERROR: {
      summary: "MySQL SQL syntax error.",
      likelyCause: "The SQL query contains a syntax error.",
    },
    ER_CON_COUNT_ERROR: {
      summary: "Too many MySQL connections.",
      likelyCause: "The connection limit has been reached.",
    },
  };

  const entry = code ? mysqlMap[code] : undefined;

  return {
    category: "DATABASE_ERROR" as ErrorCategory,
    severity: "high",
    confidence: "high",
    summary: entry?.summary || "A MySQL error occurred.",
    likelyCause: entry?.likelyCause || "The MySQL operation failed.",
    possibleCauses: [
      "The database is not running",
      "Incorrect connection configuration",
      "Invalid credentials",
      "The database or table does not exist",
      "A constraint was violated",
    ],
    suggestions: [
      "Check MySQL service status",
      "Verify connection parameters and credentials",
      "Verify the database and table exist",
      "Check for constraint violations",
      "Review MySQL error logs",
    ],
    ...entry,
  };
}

// --- MongoDB ---

function isMongoError(
  name?: string,
  code?: string,
  message?: string,
): boolean {
  if (name === "MongoError" || name === "MongoServerError" || name === "MongoNetworkError") {
    return true;
  }
  if (code && /^(MONGODB_|Mongo)/.test(code)) {
    return true;
  }
  if (message) {
    if (/E11000 duplicate key error/i.test(message)) return true;
    if (/MongoDB|mongo/i.test(message) && /connect|connection/i.test(message)) return true;
  }
  return false;
}

function explainMongoError(
  code?: string,
  message?: string,
): RuleExplanation {
  // E11000 is the MongoDB duplicate key error code
  if (code === "E11000" || (message && /E11000/.test(message))) {
    return {
      category: "DATABASE_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "high",
      summary: "A MongoDB duplicate key error occurred.",
      likelyCause: "An insert or update would create a document with a duplicate unique key.",
      possibleCauses: [
        "A document with the same key already exists",
        "A unique index was violated",
        "The _id field is not unique",
      ],
      suggestions: [
        "Check for existing documents with the same key",
        "Review unique indexes on the collection",
        "Use upsert or updateOne instead of insert",
      ],
    };
  }

  return {
    category: "DATABASE_ERROR" as ErrorCategory,
    severity: "high",
    confidence: "high",
    summary: "A MongoDB error occurred.",
    likelyCause: "The MongoDB operation failed.",
    possibleCauses: [
      "The MongoDB server is not running",
      "Incorrect connection string",
      "Authentication failed",
      "The database or collection does not exist",
    ],
    suggestions: [
      "Check MongoDB service status",
      "Verify MONGODB_URI connection string",
      "Verify database credentials",
      "Check network connectivity to the MongoDB server",
    ],
  };
}

// --- Redis ---

function isRedisError(
  name?: string,
  _code?: string,
  message?: string,
): boolean {
  if (name === "RedisError" || name === "ReplyError") {
    return true;
  }
  if (message) {
    if (/redis/i.test(message) && /connect|connection|ECONNREFUSED|ETIMEDOUT/i.test(message)) {
      return true;
    }
    if (/WRONGPASS|NOAUTH|AUTH/i.test(message) && /redis/i.test(message)) {
      return true;
    }
  }
  return false;
}

function explainRedisError(message?: string): RuleExplanation {
  if (message && /WRONGPASS|NOAUTH|AUTH/i.test(message)) {
    return {
      category: "DATABASE_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "Redis authentication failed.",
      likelyCause: "The Redis password is incorrect or not provided.",
      possibleCauses: [
        "Incorrect REDIS_URL or password",
        "Redis requires authentication but none was provided",
        "The Redis ACL does not permit the user",
      ],
      suggestions: [
        "Verify REDIS_URL and password",
        "Check Redis ACL configuration",
        "Verify the Redis server requires authentication",
      ],
    };
  }

  return {
    category: "DATABASE_ERROR" as ErrorCategory,
    severity: "high",
    confidence: "high",
    summary: "A Redis error occurred.",
    likelyCause: "The Redis operation failed.",
    possibleCauses: [
      "Redis is not running",
      "Incorrect REDIS_URL",
      "Redis connection limit reached",
      "Network connectivity issue",
    ],
    suggestions: [
      "Check Redis service status",
      "Verify REDIS_URL configuration",
      "Check network connectivity",
      "Review Redis logs",
    ],
  };
}

// --- Prisma ---

function isPrismaError(
  name?: string,
  code?: string,
  message?: string,
): boolean {
  if (name && name.startsWith("PrismaClient")) {
    return true;
  }
  if (code && code.startsWith("P")) {
    // Prisma error codes: P1001, P2002, etc.
    if (/^P\d{4}$/.test(code)) {
      return true;
    }
  }
  if (message && /Prisma/i.test(message)) {
    return true;
  }
  return false;
}

function explainPrismaError(
  code?: string,
  _message?: string,
): RuleExplanation {
  const prismaMap: Record<string, Partial<RuleExplanation>> = {
    P1001: {
      summary: "Prisma cannot reach the database server.",
      likelyCause: "The database server is not running or is unreachable.",
    },
    P1002: {
      summary: "Prisma timed out connecting to the database.",
      likelyCause: "The database server did not respond in time.",
    },
    P1003: {
      summary: "Prisma cannot find the database.",
      likelyCause: "The database does not exist at the specified location.",
    },
    P1008: {
      summary: "Prisma client initialization timed out.",
      likelyCause: "The database connection took too long to establish.",
    },
    P1017: {
      summary: "Prisma lost connection to the database.",
      likelyCause: "The database connection was closed unexpectedly.",
    },
    P2002: {
      summary: "A Prisma unique constraint violation occurred.",
      likelyCause: "An operation would create a duplicate record.",
    },
    P2003: {
      summary: "A Prisma foreign key constraint violation occurred.",
      likelyCause: "A referenced record does not exist.",
    },
    P2025: {
      summary: "Prisma could not find the required record.",
      likelyCause: "The requested record does not exist in the database.",
    },
    P2021: {
      summary: "Prisma cannot find the table in the database.",
      likelyCause: "The table does not exist in the current database.",
    },
  };

  const entry = code ? prismaMap[code] : undefined;

  return {
    category: "DATABASE_ERROR" as ErrorCategory,
    severity: "high",
    confidence: "high",
    summary: entry?.summary || "A Prisma error occurred.",
    likelyCause: entry?.likelyCause || "The Prisma operation failed.",
    possibleCauses: [
      "The database is not running",
      "Incorrect DATABASE_URL",
      "The Prisma schema is out of sync with the database",
      "A constraint was violated",
      "The Prisma client was not generated",
    ],
    suggestions: [
      "Check database service status",
      "Verify DATABASE_URL in your .env file",
      "Run 'npx prisma db push' or 'npx prisma migrate dev'",
      "Run 'npx prisma generate' to regenerate the client",
      "Review the Prisma schema and migrations",
    ],
    ...entry,
  };
}

// --- Generic database connection patterns ---

function hasDatabaseConnectionPattern(message: string): boolean {
  const patterns = [
    /authentication failed/i,
    /connection refused/i,
    /connection timeout|connect\s+ETIMEDOUT/i,
    /database does not exist/i,
    /too many connections/i,
    /unique constraint violation/i,
    /foreign key (constraint )?violation/i,
    /duplicate key/i,
  ];

  return patterns.some((p) => p.test(message));
}

function explainGenericDatabaseError(message: string): RuleExplanation {
  if (/authentication failed/i.test(message)) {
    return {
      category: "DATABASE_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "medium",
      summary: "Database authentication failed.",
      likelyCause: "The database credentials are incorrect.",
      possibleCauses: [
        "Incorrect username or password",
        "The user does not have access to the database",
        "The authentication method is not supported",
      ],
      suggestions: [
        "Verify database credentials",
        "Check the connection string or URL",
        "Verify the user has the correct permissions",
      ],
    };
  }

  if (/connection refused/i.test(message)) {
    return {
      category: "DATABASE_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "medium",
      summary: "The database connection was refused.",
      likelyCause: "The database server is not running or is not accepting connections.",
      possibleCauses: [
        "The database service is not running",
        "Incorrect host or port",
        "The database has reached its connection limit",
      ],
      suggestions: [
        "Check if the database service is running",
        "Verify host and port configuration",
        "Check the connection pool settings",
      ],
    };
  }

  if (/connection timeout|connect\s+ETIMEDOUT/i.test(message)) {
    return {
      category: "DATABASE_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "medium",
      summary: "The database connection timed out.",
      likelyCause: "The database server did not respond in time.",
      possibleCauses: [
        "The database is overloaded",
        "Network latency is too high",
        "The connection timeout is too low",
      ],
      suggestions: [
        "Increase the connection timeout",
        "Check database server load",
        "Verify network connectivity",
      ],
    };
  }

  if (/too many connections/i.test(message)) {
    return {
      category: "DATABASE_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "medium",
      summary: "The database has too many connections.",
      likelyCause: "The connection limit has been reached.",
      possibleCauses: [
        "Connection pool is too large",
        "Connections are not being released",
        "The max_connections setting is too low",
      ],
      suggestions: [
        "Reduce pool size",
        "Ensure connections are properly closed",
        "Increase the database max_connections setting",
      ],
    };
  }

  if (/unique constraint violation|duplicate key/i.test(message)) {
    return {
      category: "DATABASE_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "medium",
      summary: "A unique constraint was violated.",
      likelyCause: "An insert or update would create a duplicate record.",
      possibleCauses: [
        "A record with the same key already exists",
        "A unique index was violated",
      ],
      suggestions: [
        "Check for existing records with the same key",
        "Use upsert or update instead of insert",
        "Review unique indexes on the table",
      ],
    };
  }

  if (/foreign key (constraint )?violation/i.test(message)) {
    return {
      category: "DATABASE_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "medium",
      summary: "A foreign key constraint was violated.",
      likelyCause: "A referenced record does not exist.",
      possibleCauses: [
        "The referenced record was deleted",
        "The referenced record was never created",
        "The foreign key value is incorrect",
      ],
      suggestions: [
        "Verify the referenced record exists",
        "Check the foreign key value",
        "Create the referenced record first",
      ],
    };
  }

  return {
    category: "DATABASE_ERROR" as ErrorCategory,
    severity: "medium",
    confidence: "low",
    summary: "A database error occurred.",
    likelyCause: "The database operation failed.",
    possibleCauses: ["Database configuration issue", "Network connectivity problem"],
    suggestions: [
      "Check database configuration",
      "Verify network connectivity",
      "Review database logs",
    ],
  };
}
