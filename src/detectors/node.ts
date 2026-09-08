import type { ErrorCategory, RuleExplanation, ErrorContext } from "../types.js";
import { getErrorCode } from "../core/error-utils.js";

/**
 * Detect and explain Node.js system errors (E* codes).
 */
export function detectNodeError(
  error: Error,
  context: ErrorContext,
): RuleExplanation | null {
  const code = context.code || getErrorCode(error);
  if (!code) {
    return null;
  }

  const nodeErrorMap: Record<string, RuleExplanation> = {
    EADDRINUSE: {
      category: "SERVER_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "A port or address is already in use.",
      likelyCause: "Another process is already listening on the same port.",
      possibleCauses: [
        "Another instance of the application is running",
        "A different process is using the same port",
        "The application was not shut down cleanly",
      ],
      suggestions: [
        "Find the process using the port: lsof -i :<port> or netstat -ano | findstr :<port>",
        "Stop the conflicting process or use a different port",
        "Ensure graceful shutdown of previous instances",
      ],
    },
    ECONNREFUSED: {
      category: "NETWORK_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "The connection was refused by the target service.",
      likelyCause: "The target service is not running or not accepting connections.",
      possibleCauses: [
        "The service is not running",
        "The service is listening on a different host or port",
        "A firewall is blocking the connection",
        "The service has reached its connection limit",
      ],
      suggestions: [
        "Check if the target service is running",
        "Verify the host and port in your configuration",
        "Check firewall and network settings",
        "Verify environment configuration (e.g., DATABASE_URL, REDIS_URL)",
      ],
    },
    ECONNRESET: {
      category: "NETWORK_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "high",
      summary: "The connection was reset by the peer.",
      likelyCause: "The remote server closed the connection unexpectedly.",
      possibleCauses: [
        "The server crashed or restarted",
        "Network instability",
        "The server has a keep-alive timeout",
        "A proxy or load balancer dropped the connection",
      ],
      suggestions: [
        "Implement retry logic with exponential backoff",
        "Check server stability",
        "Verify network connectivity",
        "Review connection timeout settings",
      ],
    },
    ETIMEDOUT: {
      category: "NETWORK_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "high",
      summary: "The connection timed out.",
      likelyCause: "The target service did not respond within the timeout period.",
      possibleCauses: [
        "The service is overloaded or slow",
        "Network latency is too high",
        "The timeout value is too low",
        "The service is unreachable",
      ],
      suggestions: [
        "Increase the connection timeout",
        "Check network connectivity to the target",
        "Verify the target service is healthy",
        "Implement retry logic",
      ],
    },
    ENOTFOUND: {
      category: "NETWORK_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "The hostname could not be resolved.",
      likelyCause: "DNS resolution failed for the specified hostname.",
      possibleCauses: [
        "Incorrect hostname in configuration",
        "DNS server is unavailable",
        "The domain does not exist",
        "Network configuration issue",
      ],
      suggestions: [
        "Verify the hostname is correct",
        "Check your DNS settings",
        "Try resolving the hostname: nslookup <hostname>",
        "Verify environment variables for the correct URL",
      ],
    },
    EHOSTUNREACH: {
      category: "NETWORK_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "The host is unreachable.",
      likelyCause: "No route to the destination host exists.",
      possibleCauses: [
        "Network routing issue",
        "The host is down",
        "Firewall blocking access",
        "VPN or network configuration issue",
      ],
      suggestions: [
        "Check network connectivity",
        "Verify the host address is correct",
        "Check firewall rules",
        "Verify VPN/network configuration",
      ],
    },
    EPIPE: {
      category: "NETWORK_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "high",
      summary: "A write was attempted on a broken pipe.",
      likelyCause: "The other end of the connection has closed.",
      possibleCauses: [
        "The client disconnected before the response was sent",
        "The connection was closed unexpectedly",
        "The process at the other end crashed",
      ],
      suggestions: [
        "Handle write errors gracefully",
        "Check if the connection is still open before writing",
        "Implement proper connection lifecycle management",
      ],
    },
    EAI_AGAIN: {
      category: "NETWORK_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "high",
      summary: "A temporary DNS resolution failure occurred.",
      likelyCause: "The DNS server returned a temporary failure.",
      possibleCauses: [
        "DNS server is temporarily unavailable",
        "Network connectivity issue",
        "DNS rate limiting",
      ],
      suggestions: [
        "Retry the operation after a short delay",
        "Check DNS server availability",
        "Verify network connectivity",
      ],
    },
    EACCES: {
      category: "PERMISSION_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "Permission was denied.",
      likelyCause: "The process does not have permission to access the resource.",
      possibleCauses: [
        "Insufficient file permissions",
        "The process is running as the wrong user",
        "The resource requires elevated privileges",
      ],
      suggestions: [
        "Check file and directory permissions",
        "Verify the process is running with the correct user",
        "Ensure the resource is accessible by the current user",
      ],
    },
    EPERM: {
      category: "PERMISSION_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "Operation not permitted.",
      likelyCause: "The operation requires elevated privileges.",
      possibleCauses: [
        "Insufficient privileges for the operation",
        "The resource is locked or protected",
        "The process lacks required capabilities",
      ],
      suggestions: [
        "Verify the process has the required permissions",
        "Check if the resource is locked",
        "Run with appropriate privileges if safe to do so",
      ],
    },
    ENOENT: {
      category: "FILESYSTEM_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "high",
      summary: "A file or directory was not found.",
      likelyCause: "The specified path does not exist.",
      possibleCauses: [
        "The file or directory was deleted",
        "The path is incorrect",
        "The working directory changed",
        "The file was never created",
      ],
      suggestions: [
        "Verify the file path is correct",
        "Check if the file exists: ls -la <path>",
        "Verify the current working directory",
        "Ensure the file is created before it is accessed",
      ],
    },
    ENOSPC: {
      category: "FILESYSTEM_ERROR" as ErrorCategory,
      severity: "critical",
      confidence: "high",
      summary: "No space left on device.",
      likelyCause: "The disk is full.",
      possibleCauses: [
        "The disk has run out of space",
        "Disk quota exceeded",
        "Temporary files filling the disk",
      ],
      suggestions: [
        "Free up disk space",
        "Check disk usage: df -h",
        "Clean up temporary and log files",
        "Check disk quotas",
      ],
    },
    EMFILE: {
      category: "FILESYSTEM_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "Too many open files.",
      likelyCause: "The process has exceeded the file descriptor limit.",
      possibleCauses: [
        "File descriptors are not being closed",
        "The system file descriptor limit is too low",
        "Resource leak in the application",
      ],
      suggestions: [
        "Check for file descriptor leaks",
        "Increase the file descriptor limit: ulimit -n",
        "Ensure files and connections are properly closed",
        "Use a connection pool",
      ],
    },
    EISDIR: {
      category: "FILESYSTEM_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "high",
      summary: "A directory was expected to be a file.",
      likelyCause: "The operation expected a file but encountered a directory.",
      possibleCauses: [
        "A directory path was provided where a file was expected",
        "Incorrect path construction",
      ],
      suggestions: [
        "Verify the path points to a file, not a directory",
        "Check the path construction logic",
      ],
    },
    ENOTDIR: {
      category: "FILESYSTEM_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "high",
      summary: "A file was expected to be a directory.",
      likelyCause: "The operation expected a directory but encountered a file.",
      possibleCauses: [
        "A file path was provided where a directory was expected",
        "Incorrect path construction",
      ],
      suggestions: [
        "Verify the path points to a directory, not a file",
        "Check the path construction logic",
      ],
    },
    EEXIST: {
      category: "FILESYSTEM_ERROR" as ErrorCategory,
      severity: "low",
      confidence: "high",
      summary: "The file or directory already exists.",
      likelyCause: "An operation that requires a new path found an existing one.",
      possibleCauses: [
        "The file or directory already exists",
        "A previous run created the resource",
      ],
      suggestions: [
        "Check if the file or directory already exists",
        "Use a different path or overwrite the existing one",
        "Handle the case where the resource already exists",
      ],
    },
    ERR_INVALID_ARG_TYPE: {
      category: "TYPE_ERROR" as ErrorCategory,
      severity: "medium",
      confidence: "high",
      summary: "An invalid argument type was provided.",
      likelyCause: "A function received an argument of the wrong type.",
      possibleCauses: [
        "Incorrect argument type passed to a Node.js API",
        "A value was not properly validated before use",
      ],
      suggestions: [
        "Check the argument types expected by the function",
        "Add type validation before calling the API",
        "Review the Node.js documentation for the expected types",
      ],
    },
    ERR_ASSERTION: {
      category: "RUNTIME_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "An assertion failed.",
      likelyCause: "A runtime assertion did not hold.",
      possibleCauses: [
        "An invariant was violated",
        "Unexpected internal state",
        "A programming error was detected",
      ],
      suggestions: [
        "Review the assertion condition",
        "Check the code path that led to the assertion",
        "Verify assumptions about the application state",
      ],
    },
  };

  // Handle ERR_OSSL_* (OpenSSL) errors
  if (code.startsWith("ERR_OSSL_")) {
    return {
      category: "RUNTIME_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: `An OpenSSL error occurred: ${code}`,
      likelyCause:
        "An encryption or TLS operation failed due to an OpenSSL error.",
      possibleCauses: [
        "Incompatible SSL/TLS configuration",
        "Missing or invalid key/certificate",
        "Unsupported cipher or algorithm",
        "OpenSSL version mismatch",
      ],
      suggestions: [
        "Verify SSL/TLS configuration",
        "Check that certificates and keys are valid",
        "Ensure the OpenSSL version supports the required algorithms",
        "Review the Node.js crypto documentation",
      ],
    };
  }

  // Handle MODULE_NOT_FOUND and ERR_MODULE_NOT_FOUND
  if (code === "MODULE_NOT_FOUND" || code === "ERR_MODULE_NOT_FOUND") {
    return {
      category: "MODULE_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "A module could not be found.",
      likelyCause: "The specified module is not installed or the path is incorrect.",
      possibleCauses: [
        "The dependency is not installed (run npm install)",
        "The import path is incorrect",
        "The package name is misspelled",
        "The module is not exported by the package",
        "Node.js module resolution failed",
      ],
      suggestions: [
        "Run npm install to ensure dependencies are installed",
        "Verify the import path is correct",
        "Check the package name in package.json",
        "Verify the module is exported from the package",
        "Check for typos in the import statement",
      ],
    };
  }

  // Handle ERR_REQUIRE_ESM
  if (code === "ERR_REQUIRE_ESM") {
    return {
      category: "MODULE_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "A CommonJS require() was used on an ESM module.",
      likelyCause:
        "The module is an ESM-only package but was loaded using require().",
      possibleCauses: [
        "The package only supports ESM imports",
        "The importing code uses CommonJS require()",
        "Package.json has 'type': 'module' set",
      ],
      suggestions: [
        "Use dynamic import() instead of require() for ESM modules",
        "Convert the importing code to ESM",
        "Check if a CommonJS-compatible version of the package is available",
        "Add 'type': 'module' to your package.json",
      ],
    };
  }

  const entry = nodeErrorMap[code];
  if (entry) {
    return entry;
  }

  return null;
}
