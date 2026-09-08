/**
 * Safely get a property from an Error object.
 * Error objects don't have an index signature, so we cast through unknown.
 */
export function getErrorProperty(error: Error, key: string): unknown {
  return (error as unknown as Record<string, unknown>)[key];
}

/**
 * Safely get the code from an Error object.
 */
export function getErrorCode(error: Error): string | undefined {
  const code = getErrorProperty(error, "code");
  return typeof code === "string" ? code : undefined;
}

/**
 * Safely get the cause from an Error object.
 */
export function getErrorCause(error: Error): unknown {
  return getErrorProperty(error, "cause");
}
