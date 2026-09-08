import type { ErrorCategory, RuleExplanation, ErrorContext } from "../types.js";

/**
 * Detect and explain filesystem errors.
 * These are typically Node.js system errors with E* codes related to file operations.
 */
export function detectFilesystemError(
  error: Error,
  context: ErrorContext,
): RuleExplanation | null {
  const code = context.code;
  const message = error.message || "";

  const fsCodes = [
    "ENOENT",
    "EACCES",
    "EPERM",
    "ENOSPC",
    "EMFILE",
    "EISDIR",
    "ENOTDIR",
    "EEXIST",
    "ELOOP",
    "ENAMETOOLONG",
    "EROFS",
    "EBADF",
  ];

  if (!code || !fsCodes.includes(code)) {
    return null;
  }

  switch (code) {
    case "ENOENT":
      return {
        category: "FILESYSTEM_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "A file or directory was not found.",
        likelyCause: "The specified path does not exist.",
        possibleCauses: [
          "The file or directory was deleted",
          "The path is incorrect or misspelled",
          "The working directory changed",
          "The file was never created",
        ],
        suggestions: [
          "Verify the file path is correct",
          "Check if the file exists: ls -la <path>",
          "Verify the current working directory",
          "Ensure the file is created before it is accessed",
        ],
      };

    case "EACCES":
      return {
        category: "PERMISSION_ERROR" as ErrorCategory,
        severity: "high",
        confidence: "high",
        summary: "Permission was denied on a file or directory.",
        likelyCause: "The process does not have permission to access the resource.",
        possibleCauses: [
          "Insufficient file permissions",
          "The process is running as the wrong user",
          "The file or directory has restrictive permissions",
        ],
        suggestions: [
          "Check file permissions: ls -la <path>",
          "Verify the process user has access",
          "Adjust permissions: chmod or chown",
          "Ensure the resource is accessible by the current user",
        ],
      };

    case "EPERM":
      return {
        category: "PERMISSION_ERROR" as ErrorCategory,
        severity: "high",
        confidence: "high",
        summary: "Filesystem operation not permitted.",
        likelyCause: "The operation requires elevated privileges.",
        possibleCauses: [
          "The file is locked",
          "Insufficient privileges",
          "The resource is protected by the system",
        ],
        suggestions: [
          "Check if the file is locked",
          "Verify the process has the required permissions",
          "Check for system-level protections",
        ],
      };

    case "ENOSPC":
      return {
        category: "FILESYSTEM_ERROR" as ErrorCategory,
        severity: "critical",
        confidence: "high",
        summary: "No space left on the device.",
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
      };

    case "EMFILE":
      return {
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
          "Use a connection pool or stream",
        ],
      };

    case "EISDIR":
      return {
        category: "FILESYSTEM_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "Expected a file but found a directory.",
        likelyCause: "The operation expected a file but encountered a directory.",
        possibleCauses: [
          "A directory path was provided where a file was expected",
          "Incorrect path construction",
        ],
        suggestions: [
          "Verify the path points to a file, not a directory",
          "Check the path construction logic",
          "Use fs.stat() to check the file type before operating",
        ],
      };

    case "ENOTDIR":
      return {
        category: "FILESYSTEM_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "Expected a directory but found a file.",
        likelyCause: "The operation expected a directory but encountered a file.",
        possibleCauses: [
          "A file path was provided where a directory was expected",
          "A path component is a file instead of a directory",
        ],
        suggestions: [
          "Verify the path points to a directory, not a file",
          "Check the path construction logic",
          "Use fs.stat() to check the type before operating",
        ],
      };

    case "EEXIST":
      return {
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
          "Check if the file or directory already exists before creating",
          "Use a different path or overwrite the existing one",
          "Handle the case where the resource already exists",
        ],
      };

    case "ELOOP":
      return {
        category: "FILESYSTEM_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "Too many symbolic links were encountered.",
        likelyCause: "A circular symlink loop was detected.",
        possibleCauses: [
          "Circular symbolic links",
          "Deeply nested symlinks",
        ],
        suggestions: [
          "Check for circular symbolic links",
          "Resolve symlinks before processing",
          "Use fs.realpath() to resolve the actual path",
        ],
      };

    case "ENAMETOOLONG":
      return {
        category: "FILESYSTEM_ERROR" as ErrorCategory,
        severity: "low",
        confidence: "high",
        summary: "The file name is too long.",
        likelyCause: "The path exceeds the maximum allowed length.",
        possibleCauses: [
          "The file name exceeds the OS limit",
          "The full path is too long",
        ],
        suggestions: [
          "Shorten the file name",
          "Use shorter directory paths",
          "Check the OS file name length limits",
        ],
      };

    case "EROFS":
      return {
        category: "FILESYSTEM_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "The filesystem is read-only.",
        likelyCause: "A write was attempted on a read-only filesystem.",
        possibleCauses: [
          "The filesystem is mounted as read-only",
          "The file is on a read-only partition",
        ],
        suggestions: [
          "Check if the filesystem is mounted as read-only",
          "Verify write permissions",
          "Use a writable location for the operation",
        ],
      };

    case "EBADF":
      return {
        category: "FILESYSTEM_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "A bad file descriptor was used.",
        likelyCause: "The file descriptor is not valid or has been closed.",
        possibleCauses: [
          "The file descriptor was already closed",
          "The file descriptor was never opened",
          "The descriptor is invalid",
        ],
        suggestions: [
          "Verify the file descriptor is valid",
          "Ensure the file was opened before use",
          "Check that the file was not closed prematurely",
        ],
      };

    default:
      return {
        category: "FILESYSTEM_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "medium",
        summary: `A filesystem error occurred: ${code}`,
        likelyCause: "The filesystem operation failed.",
        possibleCauses: ["File or directory access issue", "Permission problem"],
        suggestions: [
          "Verify the file path is correct",
          "Check file and directory permissions",
          "Review the filesystem operation",
        ],
      };
  }
}
