# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-09-08

### Added

- Initial release of `@devtosoft/errora`.
- Core `explainError()` API for analyzing errors.
- `createErrora()` factory for custom-configured instances.
- 16 error categories: RUNTIME_ERROR, TYPE_ERROR, REFERENCE_ERROR, SYNTAX_ERROR, NETWORK_ERROR, SERVER_ERROR, DATABASE_ERROR, FILESYSTEM_ERROR, PERMISSION_ERROR, CONFIGURATION_ERROR, VALIDATION_ERROR, AUTHENTICATION_ERROR, AUTHORIZATION_ERROR, MODULE_ERROR, DEPENDENCY_ERROR, UNKNOWN_ERROR.
- Node.js system error detection: EADDRINUSE, ECONNREFUSED, ECONNRESET, ETIMEDOUT, ENOTFOUND, EHOSTUNREACH, EPIPE, EAI_AGAIN, EACCES, EPERM, ENOENT, ENOSPC, EMFILE, EISDIR, ENOTDIR, EEXIST, MODULE_NOT_FOUND, ERR_MODULE_NOT_FOUND, ERR_REQUIRE_ESM, ERR_INVALID_ARG_TYPE, ERR_ASSERTION, ERR_OSSL_*.
- Runtime error detection: TypeError, ReferenceError, SyntaxError, RangeError, URIError, EvalError, AggregateError.
- Database error detection: PostgreSQL, MySQL, MongoDB, Redis, Prisma (no drivers required).
- Filesystem error detection: ENOENT, EACCES, EPERM, ENOSPC, EMFILE, EISDIR, ENOTDIR, EEXIST.
- Module error detection: MODULE_NOT_FOUND, ERR_MODULE_NOT_FOUND, ERR_REQUIRE_ESM.
- Network error detection: ECONNREFUSED, ECONNRESET, ETIMEDOUT, ENOTFOUND, EHOSTUNREACH, EPIPE, EAI_AGAIN.
- Stack trace parser supporting Unix paths, Windows paths, file:// URLs, async functions, anonymous functions, and Node internal frames.
- Log file parser for detecting errors in multi-line logs.
- Error cause chain traversal with circular reference protection and configurable max depth.
- Sanitization module with automatic redaction of passwords, tokens, API keys, JWTs, Bearer tokens, database credentials, and private keys.
- Custom sanitizer support with additional patterns and custom placeholders.
- Four output formatters: terminal (with color support), JSON, compact, and Markdown.
- Express error-handling middleware with development/production modes, request ID generation/preservation, and safe client responses.
- Custom rule engine with priority-based execution.
- CLI (`errora`) for analyzing error logs from the command line.
- Full TypeScript type definitions with strict mode.
- Zero runtime dependencies.
- Comprehensive test suite with Vitest.
- GitHub Actions CI workflow.
- ESLint and Prettier configuration.
- tsup build configuration with ESM and CommonJS output.
