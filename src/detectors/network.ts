import type { ErrorCategory, RuleExplanation, ErrorContext, Severity, Confidence } from "../types.js";

/**
 * Detect and explain network errors based on error codes and message patterns.
 * This detector handles network errors that may not have a standard E* code.
 */
export function detectNetworkError(
  error: Error,
  context: ErrorContext,
): RuleExplanation | null {
  const code = context.code;
  const message = error.message || "";

  // Network-related codes
  const networkCodes = [
    "ECONNREFUSED",
    "ECONNRESET",
    "ETIMEDOUT",
    "ENOTFOUND",
    "EHOSTUNREACH",
    "EPIPE",
    "EAI_AGAIN",
    "ECONNABORTED",
    "ENETUNREACH",
    "EHOSTDOWN",
    "ENETDOWN",
    "ESHUTDOWN",
  ];

  if (code && networkCodes.includes(code)) {
    // These are handled by the node detector, but if we reach here,
    // provide a generic network error explanation
    return {
      category: "NETWORK_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: `A network error occurred: ${code}`,
      likelyCause: "A network connection could not be established or was lost.",
      possibleCauses: [
        "The target service is not running",
        "Network connectivity issue",
        "Incorrect host or port configuration",
        "Firewall or security group blocking access",
      ],
      suggestions: [
        "Check if the target service is running",
        "Verify host and port configuration",
        "Check network connectivity",
        "Review firewall and security settings",
      ],
    };
  }

  // Check message patterns for network errors without codes
  const networkPatterns: Array<{
    pattern: RegExp;
    explanation: {
      category: ErrorCategory;
      severity: Severity;
      confidence: Confidence;
      summary: string;
      likelyCause: string;
      possibleCauses: string[];
      suggestions: string[];
    };
  }> = [
    {
      pattern: /connect\s+ETIMEDOUT/i,
      explanation: {
        category: "NETWORK_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "A network connection timed out.",
        likelyCause: "The target service did not respond within the timeout period.",
        possibleCauses: [
          "The service is slow or overloaded",
          "Network latency is too high",
          "The timeout value is too low",
        ],
        suggestions: [
          "Increase the connection timeout",
          "Check network connectivity",
          "Verify the target service is healthy",
        ],
      },
    },
    {
      pattern: /fetch\s+failed/i,
      explanation: {
        category: "NETWORK_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "medium",
        summary: "A network fetch operation failed.",
        likelyCause: "The network request could not be completed.",
        possibleCauses: [
          "The target server is unreachable",
          "DNS resolution failed",
          "Network connectivity issue",
          "The server returned an invalid response",
        ],
        suggestions: [
          "Verify the URL is correct",
          "Check network connectivity",
          "Verify the target server is running",
          "Check for proxy or firewall issues",
        ],
      },
    },
    {
      pattern: /socket\s+hang\s+up/i,
      explanation: {
        category: "NETWORK_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "The remote server closed the connection unexpectedly.",
        likelyCause: "The server terminated the connection without sending a response.",
        possibleCauses: [
          "The server crashed or restarted",
          "The server has a keep-alive timeout",
          "The server rejected the request",
        ],
        suggestions: [
          "Implement retry logic",
          "Check server stability",
          "Review connection timeout settings",
        ],
      },
    },
    {
      pattern: /getaddrinfo\s+ENOTFOUND/i,
      explanation: {
        category: "NETWORK_ERROR" as ErrorCategory,
        severity: "high",
        confidence: "high",
        summary: "The hostname could not be resolved.",
        likelyCause: "DNS resolution failed for the specified hostname.",
        possibleCauses: [
          "Incorrect hostname",
          "DNS server is unavailable",
          "The domain does not exist",
        ],
        suggestions: [
          "Verify the hostname is correct",
          "Check DNS settings",
          "Verify environment configuration",
        ],
      },
    },
  ];

  for (const { pattern, explanation } of networkPatterns) {
    if (pattern.test(message)) {
      return explanation;
    }
  }

  return null;
}
