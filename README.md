# Errora

> Understand errors. Fix faster.

Errora is a developer-first Node.js error analysis and explanation toolkit that transforms confusing errors and stack traces into clear, actionable debugging information.

```text
Raw Error
   ↓
Errora Analyzer
   ↓
Classification
   ↓
Root-cause analysis
   ↓
Actionable suggestions
   ↓
Beautiful output
```

---

## Why Errora?

When you encounter an error like:

```text
TypeError: Cannot read properties of undefined (reading 'map')
```

Errora tells you **what happened**, **why it likely happened**, and **what to do about it**:

```text
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 ERRORA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✖ TypeError

Category
  Type Error

Severity
  HIGH

What happened
  You tried to access '.map' on a value that is undefined.

Likely cause
  A value was used in an incompatible way.

Possible causes
  • A variable was undefined or null when a property was accessed
  • A function was called on a non-function value
  • An operation was performed on an incompatible type
  • An expected value was not initialized

Try
  1. Check where the variable is assigned
  2. Add null/undefined guards before property access
  3. Verify the data structure matches expectations
  4. Use optional chaining (?.) for safe property access

Confidence
  HIGH

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## Features

- **Error Classification** — 16 error categories (Type, Reference, Syntax, Network, Database, Filesystem, Module, Permission, etc.)
- **Node.js Error Detection** — Full support for system error codes (EADDRINUSE, ECONNREFUSED, ENOENT, EACCES, etc.)
- **Database Error Support** — PostgreSQL, MySQL, MongoDB, Redis, and Prisma error detection (no drivers required)
- **Stack Trace Parsing** — Robust parser for Unix, Windows, file:// URLs, async, and anonymous frames
- **Error Cause Chains** — Traverses `error.cause` with circular reference protection
- **Sanitization** — Automatically redacts passwords, tokens, API keys, JWTs, and database credentials
- **Multiple Output Formats** — Terminal, JSON, Compact, and Markdown
- **Express Middleware** — Production-safe error handling with request IDs
- **Custom Rules** — Extensible rule engine with priority support
- **CLI** — Analyze error logs from the command line
- **Zero Runtime Dependencies** — Lightweight and fast
- **Offline** — No AI, no external APIs, no telemetry
- **Strict TypeScript** — Fully typed with strict mode

---

## Installation

```bash
npm install @devtosoft/errora
```

---

## Quick Start

```ts
import { explainError, formatTerminal } from "@devtosoft/errora";

try {
  // your application code
  const data: undefined = undefined;
  data.map((x: unknown) => x);
} catch (error) {
  const result = explainError(error as Error);
  console.log(formatTerminal(result));
}
```

---

## Example Output

### Network Error (ECONNREFUSED)

```text
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 ERRORA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✖ ECONNREFUSED

Category
  Network Error

Severity
  HIGH

What happened
  The connection was refused by the target service.

Likely cause
  The target service is not running or not accepting connections.

Possible causes
  • The service is not running
  • The service is listening on a different host or port
  • A firewall is blocking the connection
  • The service has reached its connection limit

Try
  1. Check if the target service is running
  2. Verify the host and port in your configuration
  3. Check firewall and network settings
  4. Verify environment configuration (e.g., DATABASE_URL, REDIS_URL)

Confidence
  HIGH

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## Error Categories

| Category | Description |
|---|---|
| `RUNTIME_ERROR` | General runtime errors (RangeError, URIError, etc.) |
| `TYPE_ERROR` | Type-related errors |
| `REFERENCE_ERROR` | Undefined variable references |
| `SYNTAX_ERROR` | Syntax parsing errors |
| `NETWORK_ERROR` | Network connection failures |
| `SERVER_ERROR` | Server-side errors (EADDRINUSE, etc.) |
| `DATABASE_ERROR` | Database operation failures |
| `FILESYSTEM_ERROR` | File system operation failures |
| `PERMISSION_ERROR` | Permission denied errors |
| `CONFIGURATION_ERROR` | Configuration issues |
| `VALIDATION_ERROR` | Input validation errors |
| `AUTHENTICATION_ERROR` | Authentication failures |
| `AUTHORIZATION_ERROR` | Authorization failures |
| `MODULE_ERROR` | Module loading/resolution errors |
| `DEPENDENCY_ERROR` | Dependency-related errors |
| `UNKNOWN_ERROR` | Unclassified errors |

---

## Node.js Errors

Errora detects and explains all common Node.js system error codes:

| Code | Category | Description |
|---|---|---|
| `EADDRINUSE` | SERVER_ERROR | Port already in use |
| `ECONNREFUSED` | NETWORK_ERROR | Connection refused |
| `ECONNRESET` | NETWORK_ERROR | Connection reset by peer |
| `ETIMEDOUT` | NETWORK_ERROR | Connection timed out |
| `ENOTFOUND` | NETWORK_ERROR | Hostname not found |
| `EHOSTUNREACH` | NETWORK_ERROR | Host unreachable |
| `EPIPE` | NETWORK_ERROR | Broken pipe |
| `EACCES` | PERMISSION_ERROR | Permission denied |
| `ENOENT` | FILESYSTEM_ERROR | File not found |
| `EPERM` | PERMISSION_ERROR | Operation not permitted |
| `ENOSPC` | FILESYSTEM_ERROR | No space left on device |
| `EMFILE` | FILESYSTEM_ERROR | Too many open files |
| `EISDIR` | FILESYSTEM_ERROR | Expected file, found directory |
| `ENOTDIR` | FILESYSTEM_ERROR | Expected directory, found file |
| `EEXIST` | FILESYSTEM_ERROR | File already exists |
| `MODULE_NOT_FOUND` | MODULE_ERROR | Module not found |
| `ERR_MODULE_NOT_FOUND` | MODULE_ERROR | ESM module not found |
| `ERR_REQUIRE_ESM` | MODULE_ERROR | require() on ESM module |
| `ERR_INVALID_ARG_TYPE` | TYPE_ERROR | Invalid argument type |
| `ERR_OSSL_*` | RUNTIME_ERROR | OpenSSL errors |

---

## Network Errors

```ts
const error = new Error("connect ECONNREFUSED 127.0.0.1:5432");
(error as Record<string, unknown>).code = "ECONNREFUSED";

const result = explainError(error);
console.log(formatTerminal(result));
```

Errora recognizes: `ECONNREFUSED`, `ECONNRESET`, `ETIMEDOUT`, `ENOTFOUND`, `EHOSTUNREACH`, `EPIPE`, `EAI_AGAIN`.

---

## Database Errors

Errora detects database errors from PostgreSQL, MySQL, MongoDB, Redis, and Prisma — **without installing any database drivers**. Detection is based on error codes, error names, and message patterns.

```ts
// PostgreSQL unique constraint violation
const error = new Error("duplicate key value violates unique constraint");
(error as Record<string, unknown>).code = "23505";

const result = explainError(error);
console.log(result.category); // "DATABASE_ERROR"
console.log(result.summary);   // "A unique constraint violation occurred."
```

Supported databases:
- **PostgreSQL** — SQLSTATE codes (28P01, 23505, 23503, 3D000, 53300, etc.)
- **MySQL** — ER_* codes (ER_ACCESS_DENIED_ERROR, ER_DUP_ENTRY, etc.)
- **MongoDB** — E11000, MongoServerError, MongoNetworkError
- **Redis** — WRONGPASS, RedisError, connection patterns
- **Prisma** — P1001, P2002, P2003, P2025, etc.

---

## Filesystem Errors

```ts
const error = new Error("no such file or directory, open '/tmp/missing'");
(error as Record<string, unknown>).code = "ENOENT";

const result = explainError(error);
console.log(result.category); // "FILESYSTEM_ERROR"
```

Supported: `ENOENT`, `EACCES`, `EPERM`, `ENOSPC`, `EMFILE`, `EISDIR`, `ENOTDIR`, `EEXIST`.

---

## Stack Trace Parsing

```ts
import { parseStack } from "@devtosoft/errora";

const frames = parseStack(`Error: test
    at getUsers (/app/src/users.ts:42:17)
    at main (/app/src/index.ts:10:3)`);

console.log(frames[0]);
// {
//   functionName: "getUsers",
//   file: "/app/src/users.ts",
//   line: 42,
//   column: 17,
//   isInternal: false,
//   raw: "at getUsers (/app/src/users.ts:42:17)"
// }
```

Supports: Unix paths, Windows paths, `file://` URLs, async functions, anonymous functions, Node internal frames, and malformed stack traces (never crashes).

---

## Error Causes

Errora traverses `error.cause` chains and builds a full error chain:

```ts
const rootError = new Error("ECONNREFUSED 127.0.0.1:5432");
(rootError as Record<string, unknown>).code = "ECONNREFUSED";

const dbError = new Error("Database operation failed", { cause: rootError });
const result = explainError(dbError);

console.log(result.errorChain);
// [
//   { name: "Error", message: "Database operation failed", category: "DATABASE_ERROR" },
//   { name: "Error", message: "ECONNREFUSED 127.0.0.1:5432", category: "NETWORK_ERROR" }
// ]
```

Circular references are detected and handled safely. Maximum depth is configurable (default: 10).

---

## Express Integration

```ts
import express from "express";
import { erroraMiddleware } from "@devtosoft/errora";

const app = express();

// Your routes...

// Errora middleware — must be registered after routes
app.use(erroraMiddleware({
  environment: "development", // or "production"
  requestId: true,            // generate/preserve request IDs
  log: true,                   // log errors server-side
}));
```

### Development mode

Returns detailed diagnostics including category, summary, suggestions, and error chain.

### Production mode

Returns only a safe, sanitized response:

```json
{
  "success": false,
  "message": "Internal server error",
  "requestId": "req_abc123..."
}
```

**Never** exposes stack traces, source paths, database credentials, environment variables, or internal implementation details.

---

## CLI

```bash
# Analyze an error log file
npx errora error.log

# Pipe an error from stdin
cat error.log | npx errora

# Output as JSON
npx errora --json error.txt

# Compact output
npx errora --compact error.log

# Show help
npx errora --help

# Show version
npx errora --version
```

The CLI works completely offline. It detects Node.js errors in log files, identifies the primary error, extracts the stack trace, classifies it, and explains it.

---

## JSON Output

```ts
import { explainError, formatJson } from "@devtosoft/errora";

const result = explainError(error);
console.log(formatJson(result));
```

```json
{
  "name": "Error",
  "code": "ECONNREFUSED",
  "category": "NETWORK_ERROR",
  "severity": "high",
  "confidence": "high",
  "summary": "The connection was refused by the target service.",
  "likelyCause": "The target service is not running or not accepting connections.",
  "possibleCauses": [],
  "suggestions": [],
  "location": {
    "file": "src/db.ts",
    "line": 18,
    "column": 11
  }
}
```

The raw `Error` object is never included in JSON output.

---

## Sanitization

Errora automatically redacts sensitive data from all output:

- Passwords (`password`, `passwd`, `pwd`)
- Tokens (`token`, `access_token`, `refresh_token`)
- API keys (`api_key`, `apikey`)
- Authorization headers and Bearer tokens
- JWT tokens
- Database credentials in URLs (`postgres://user:pass@host/db`)
- Private keys (PEM format)
- Environment variable values

```ts
// Credentials in URLs are automatically redacted
const error = new Error("postgres://admin:secret123@localhost/db failed");
const result = explainError(error);
console.log(result.message);
// "postgres://admin:[REDACTED]@localhost/db failed"
```

### Custom Sanitizer

```ts
import { createSanitizer } from "@devtosoft/errora";

const sanitizer = createSanitizer({
  additionalPatterns: [/my-private-secret/gi],
  redactPlaceholder: "***HIDDEN***",
});

const result = explainError(error, { sanitizer });
```

Sanitization is **enabled by default**.

---

## Custom Rules

```ts
import { createErrora, formatTerminal } from "@devtosoft/errora";

const redisRule = {
  name: "RedisConnectionError",
  priority: 100, // higher priority runs first
  match(error: Error) {
    return error.message.includes("Redis connection");
  },
  explain() {
    return {
      category: "DATABASE_ERROR" as const,
      severity: "high" as const,
      confidence: "high" as const,
      summary: "Redis connection failed.",
      likelyCause: "Redis is unavailable.",
      possibleCauses: ["Redis is not running", "Incorrect REDIS_URL"],
      suggestions: ["Check Redis status", "Verify REDIS_URL"],
    };
  },
};

const errora = createErrora({ rules: [redisRule] });
const result = errora.analyze(new Error("Redis connection failed"));
console.log(formatTerminal(result));
```

Rules support priority ordering. Higher-priority rules execute first.

---

## Configuration

```ts
import { createErrora } from "@devtosoft/errora";

const errora = createErrora({
  environment: "production",     // "development" | "production"
  rules: [customRule],           // custom rules
  maxCauseDepth: 10,             // max error.cause traversal depth
  // sanitizer: customSanitizer, // custom sanitizer
});
```

---

## Production Safety

Errora is designed with production safety in mind:

- **Never** exposes secrets in output
- **Never** includes the raw `Error` object in JSON
- **Never** monkey-patches Node.js globals
- **Sanitizes** all output by default
- **Respects** `NO_COLOR` and `CI` environment variables
- **Works** completely offline
- **Zero** runtime dependencies
- **No** telemetry or data collection

---

## API Reference

### Core

| Function | Description |
|---|---|
| `explainError(error, options?)` | Analyze an error and return a full explanation |
| `createErrora(options?)` | Create a configured Errora instance |
| `classifyError(error)` | Classify an error into a category |
| `parseStack(stack)` | Parse a stack trace string into frames |
| `parseLog(log)` | Parse a log file and detect errors |
| `createSanitizer(options?)` | Create a custom sanitizer |
| `sanitizeError(error)` | Sanitize an error (returns a new Error) |

### Formatters

| Function | Description |
|---|---|
| `formatTerminal(result, options?)` | Format as terminal output |
| `formatJson(result)` | Format as JSON |
| `formatCompact(result)` | Format as a single compact line |
| `formatMarkdown(result)` | Format as Markdown |

### Integration

| Function | Description |
|---|---|
| `erroraMiddleware(options?)` | Express error-handling middleware |

### Types

| Type | Description |
|---|---|
| `ErrorExplanation` | The full explanation result |
| `ErrorCategory` | Error category enum |
| `ErroraRule` | Custom rule interface |
| `Sanitizer` | Sanitizer interface |
| `SourceLocation` | Parsed source location |
| `StackFrame` | Parsed stack frame |

---

## Performance

Errora is lightweight and fast:

- **Zero** runtime dependencies
- **No** external service calls
- **No** AI APIs
- **No** background workers
- **No** global monkey-patching
- Only analyzes errors when explicitly requested

---

## Limitations

- Errora uses **heuristic** analysis based on error patterns. It does not have access to your runtime state.
- Confidence levels indicate how certain the analysis is. Always use judgment when following suggestions.
- Stack trace parsing depends on the format provided by the runtime. Some environments may produce non-standard traces.
- Database error detection is based on patterns, not actual database connections.

---

## Roadmap

- [ ] `@devtosoft/errora-prisma` — Enhanced Prisma error detection
- [ ] `@devtosoft/errora-postgres` — Enhanced PostgreSQL error detection
- [ ] `@devtosoft/errora-mongodb` — Enhanced MongoDB error detection
- [ ] `@devtosoft/errora-redis` — Enhanced Redis error detection
- [ ] Framework integrations (Fastify, Koa, NestJS)
- [ ] VS Code extension
- [ ] Web-based error analyzer

---

## Contributing

Contributions are welcome! Please see the [contributing guidelines](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

MIT © [Devtosoft](https://github.com/devtosoft)
