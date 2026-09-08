/**
 * Default patterns for sensitive data that should be redacted.
 * These are used to detect common secret patterns in error messages.
 */

/**
 * Key patterns: matches key names like "password", "api_key", "token", etc.
 * Used in patterns like `password=secret` or `password: secret` or `"password": "secret"`.
 */
export const SENSITIVE_KEY_PATTERNS: RegExp[] = [
  // key=value or key:value patterns
  /\b(password|passwd|pwd|token|access_token|refresh_token|api_key|apikey|api[-_]?secret|secret|authorization|auth|bearer|jwt|private[-_]?key|client[-_]?secret|session[-_]?id|database[-_]?url|connection[-_]?string)\b\s*[:=]\s*['"]?([^\s'"&,;)]+)['"]?/gi,
  // JSON key-value: "key": "value"
  /"(password|passwd|pwd|token|access_token|refresh_token|api_key|apikey|api[-_]?secret|secret|authorization|bearer|jwt|private[-_]?key|client[-_]?secret|session[-_]?id|database[-_]?url|connection[-_]?string)"\s*:\s*"([^"]*)"/gi,
  // Environment variable style: PASSWORD=secret, TOKEN=secret
  /^(password|passwd|pwd|token|access_token|refresh_token|api_key|apikey|api[-_]?secret|secret|authorization|bearer|jwt|private[-_]?key|client[-_]?secret|database[-_]?url|connection[-_]?string)\s*=\s*(.+)$/gim,
];

/**
 * Credential URL patterns: matches credentials embedded in URLs.
 * e.g. postgres://user:password@host/db, mongodb://user:password@host, redis://user:password@host
 */
export const CREDENTIAL_URL_PATTERNS: RegExp[] = [
  // Scheme://user:password@host...
  /\b([a-z][a-z0-9+.-]*):\/\/([^:/\s@]+):([^@/\s]+)@/gi,
];

/**
 * Bearer token patterns.
 */
export const BEARER_TOKEN_PATTERNS: RegExp[] = [
  /\b(bearer)\s+([a-z0-9._~+/=-]+)/gi,
  // JWT pattern: header.payload.signature (base64url)
  /\beyJ[a-zA-Z0-9_-]+\.eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g,
];

/**
 * Private key patterns (PEM format).
 */
export const PRIVATE_KEY_PATTERNS: RegExp[] = [
  /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
];

/**
 * All default patterns combined.
 */
export const ALL_DEFAULT_PATTERNS: RegExp[] = [
  ...SENSITIVE_KEY_PATTERNS,
  ...CREDENTIAL_URL_PATTERNS,
  ...BEARER_TOKEN_PATTERNS,
  ...PRIVATE_KEY_PATTERNS,
];
