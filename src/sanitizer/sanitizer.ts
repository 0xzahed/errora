import type { Sanitizer, SanitizerOptions } from "../types.js";
import {
  SENSITIVE_KEY_PATTERNS,
  CREDENTIAL_URL_PATTERNS,
  BEARER_TOKEN_PATTERNS,
  PRIVATE_KEY_PATTERNS,
} from "./patterns.js";

/**
 * Default redact placeholder.
 */
const DEFAULT_PLACEHOLDER = "[REDACTED]";

/**
 * Create a sanitizer instance.
 *
 * Sanitization is enabled by default. Pass `enabled: false` to disable.
 *
 * @example
 * ```ts
 * const sanitizer = createSanitizer({
 *   additionalPatterns: [/my-private-secret/gi],
 * });
 * const clean = sanitizer.sanitize("password=hunter2");
 * // "password=[REDACTED]"
 * ```
 */
export function createSanitizer(options?: SanitizerOptions): Sanitizer {
  const enabled = options?.enabled ?? true;
  const placeholder = options?.redactPlaceholder || DEFAULT_PLACEHOLDER;
  const additionalPatterns = options?.additionalPatterns || [];

  const allPatterns = [
    ...SENSITIVE_KEY_PATTERNS,
    ...CREDENTIAL_URL_PATTERNS,
    ...BEARER_TOKEN_PATTERNS,
    ...PRIVATE_KEY_PATTERNS,
    ...additionalPatterns,
  ];

  return {
    sanitize(text: string): string {
      if (!enabled || !text) {
        return text;
      }

      let result = text;

      // Handle credential URLs: scheme://user:password@host -> scheme://user:[REDACTED]@host
      result = redactCredentialUrls(result, placeholder);

      // Handle key-value patterns
      result = redactKeyValues(result, placeholder);

      // Handle Bearer tokens
      result = redactBearerTokens(result, placeholder);

      // Handle JWT tokens
      result = redactJWTs(result, placeholder);

      // Handle private keys
      result = redactPrivateKeys(result, placeholder);

      // Handle additional custom patterns
      for (const pattern of additionalPatterns) {
        result = applyPattern(result, pattern, placeholder);
      }

      return result;
    },

    sanitizeError(error: Error): Error {
      if (!enabled) {
        return error;
      }

      // Create a new error with sanitized message — never modify the original
      const sanitizedMessage = this.sanitize(error.message);
      const sanitized = new Error(sanitizedMessage, {
        cause: error.cause,
      });
      sanitized.name = error.name;

      // Copy non-standard properties with sanitization
      copySanitizedProperties(error, sanitized, this);

      // Sanitize the stack trace
      if (error.stack) {
        sanitized.stack = this.sanitize(error.stack);
      }

      return sanitized;
    },
  };
}

/**
 * Default sanitizer instance (enabled).
 */
export const defaultSanitizer = createSanitizer();

/**
 * Sanitize a string using the default sanitizer.
 */
export function sanitizeString(text: string, sanitizer?: Sanitizer): string {
  return (sanitizer || defaultSanitizer).sanitize(text);
}

// --- Internal helpers ---

function redactCredentialUrls(text: string, placeholder: string): string {
  // Match scheme://user:password@ and replace password
  return text.replace(
    /\b([a-z][a-z0-9+.-]*):\/\/([^:/\s@]+):([^@/\s]+)@/gi,
    (_match, scheme, user, _password) => {
      return `${scheme}://${user}:${placeholder}@`;
    },
  );
}

function redactKeyValues(text: string, placeholder: string): string {
  let result = text;

  // Pattern 1: key=value or key:value (non-JSON)
  result = result.replace(
    /\b(password|passwd|pwd|token|access_token|refresh_token|api_key|apikey|api[-_]?secret|secret|authorization|auth|bearer|jwt|private[-_]?key|client[-_]?secret|session[-_]?id|database[-_]?url|connection[-_]?string)\b\s*[:=]\s*([^\s'"&,;)]+)/gi,
    (_match, key, _value) => {
      const sep = _match.includes(":") ? ":" : "=";
      return `${key}${sep}${placeholder}`;
    },
  );

  // Pattern 2: key="value" or key='value'
  result = result.replace(
    /\b(password|passwd|pwd|token|access_token|refresh_token|api_key|apikey|api[-_]?secret|secret|authorization|auth|bearer|jwt|private[-_]?key|client[-_]?secret|session[-_]?id|database[-_]?url|connection[-_]?string)\b\s*[:=]\s*(['"])([^'"]*)\2/gi,
    (_match, key, quote, _value) => {
      const sep = _match.includes(":") ? ":" : "=";
      return `${key}${sep}${quote}${placeholder}${quote}`;
    },
  );

  // Pattern 3: JSON "key": "value"
  result = result.replace(
    /"(password|passwd|pwd|token|access_token|refresh_token|api_key|apikey|api[-_]?secret|secret|authorization|bearer|jwt|private[-_]?key|client[-_]?secret|session[-_]?id|database[-_]?url|connection[-_]?string)"\s*:\s*"([^"]*)"/gi,
    (_match, key, _value) => {
      return `"${key}":"${placeholder}"`;
    },
  );

  // Pattern 4: JSON "key": number/boolean
  result = result.replace(
    /"(password|passwd|pwd|token|access_token|refresh_token|api_key|apikey|api[-_]?secret|secret|authorization|bearer|jwt|private[-_]?key|client[-_]?secret|session[-_]?id|database[-_]?url|connection[-_]?string)"\s*:\s*([0-9]+)/gi,
    (_match, key, _value) => {
      return `"${key}":"${placeholder}"`;
    },
  );

  // Pattern 5: Environment variable style KEY=value
  result = result.replace(
    /^(password|passwd|pwd|token|access_token|refresh_token|api_key|apikey|api[-_]?secret|secret|authorization|bearer|jwt|private[-_]?key|client[-_]?secret|database[-_]?url|connection[-_]?string)\s*=\s*(.+)$/gim,
    (_match, key, _value) => {
      return `${key}=${placeholder}`;
    },
  );

  return result;
}

function redactBearerTokens(text: string, placeholder: string): string {
  return text.replace(
    /\b(bearer)\s+([a-z0-9._~+/=-]+)/gi,
    (_match, prefix, _token) => {
      return `${prefix} ${placeholder}`;
    },
  );
}

function redactJWTs(text: string, placeholder: string): string {
  return text.replace(
    /\beyJ[a-zA-Z0-9_-]+\.eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g,
    placeholder,
  );
}

function redactPrivateKeys(text: string, placeholder: string): string {
  return text.replace(
    /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
    placeholder,
  );
}

function applyPattern(text: string, pattern: RegExp, placeholder: string): string {
  return text.replace(pattern, placeholder);
}

/**
 * Copy enumerable properties from source to target, sanitizing string values.
 */
function copySanitizedProperties(
  source: Error,
  target: Error,
  sanitizer: Sanitizer,
): void {
  const keys = Object.keys(source).filter(
    (k) => k !== "name" && k !== "message" && k !== "stack" && k !== "cause",
  );
  for (const key of keys) {
    const value = (source as Record<string, unknown>)[key];
    if (typeof value === "string") {
      (target as Record<string, unknown>)[key] = sanitizer.sanitize(value);
    } else {
      (target as Record<string, unknown>)[key] = value;
    }
  }
}
