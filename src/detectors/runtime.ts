import type { ErrorCategory, RuleExplanation, ErrorContext } from "../types.js";

/**
 * Detect and explain JavaScript runtime errors:
 * TypeError, ReferenceError, SyntaxError, RangeError, URIError, EvalError, AggregateError.
 */
export function detectRuntimeError(
  error: Error,
  _context: ErrorContext,
): RuleExplanation | null {
  const name = error.name;

  switch (name) {
    case "TypeError": {
      return {
        category: "TYPE_ERROR" as ErrorCategory,
        severity: "high",
        confidence: "high",
        summary: summarizeTypeError(error.message),
        likelyCause: "A value was used in an incompatible way.",
        possibleCauses: [
          "A variable was undefined or null when a property was accessed",
          "A function was called on a non-function value",
          "An operation was performed on an incompatible type",
          "An expected value was not initialized",
        ],
        suggestions: [
          "Check where the variable is assigned",
          "Add null/undefined guards before property access",
          "Verify the data structure matches expectations",
          "Use optional chaining (?.) for safe property access",
        ],
      };
    }

    case "ReferenceError": {
      return {
        category: "REFERENCE_ERROR" as ErrorCategory,
        severity: "high",
        confidence: "high",
        summary: summarizeReferenceError(error.message),
        likelyCause: "A variable or function was referenced before it was defined.",
        possibleCauses: [
          "The variable was never declared",
          "The variable name is misspelled",
          "The variable is out of scope",
          "The import is missing or incorrect",
        ],
        suggestions: [
          "Check the variable name for typos",
          "Verify the variable is declared in the current scope",
          "Ensure the import statement is correct",
          "Check for circular dependencies",
        ],
      };
    }

    case "SyntaxError": {
      return {
        category: "SYNTAX_ERROR" as ErrorCategory,
        severity: "high",
        confidence: "high",
        summary: "The code contains a syntax error.",
        likelyCause: "The JavaScript/TypeScript parser encountered invalid syntax.",
        possibleCauses: [
          "A missing or mismatched bracket, brace, or parenthesis",
          "An invalid token or character",
          "An incomplete statement",
          "An invalid JSON string was parsed",
        ],
        suggestions: [
          "Check for matching brackets, braces, and parentheses",
          "Verify the syntax is valid for the target JavaScript version",
          "If parsing JSON, validate the JSON string with a linter",
          "Review the line and column indicated in the error",
        ],
      };
    }

    case "RangeError": {
      return {
        category: "RUNTIME_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "A value is outside the allowed range.",
        likelyCause: "A function was called with a value outside its valid range.",
        possibleCauses: [
          "An array index is out of bounds",
          "A string or array length is negative or too large",
          "A number is outside the representable range",
          "A recursion depth limit was exceeded",
        ],
        suggestions: [
          "Validate input ranges before calling the function",
          "Check array bounds before accessing elements",
          "Verify the input values are within expected limits",
          "Review recursive functions for infinite recursion",
        ],
      };
    }

    case "URIError": {
      return {
        category: "RUNTIME_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "high",
        summary: "A URI encoding or decoding operation failed.",
        likelyCause: "An invalid URI was passed to encodeURI() or decodeURI().",
        possibleCauses: [
          "The URI contains invalid escape sequences",
          "The URI is malformed",
          "An invalid percent-encoding was encountered",
        ],
        suggestions: [
          "Validate the URI before encoding or decoding",
          "Check for malformed percent-encoding (%XX)",
          "Use encodeURIComponent/decodeURIComponent for components",
        ],
      };
    }

    case "EvalError": {
      return {
        category: "RUNTIME_ERROR" as ErrorCategory,
        severity: "medium",
        confidence: "medium",
        summary: "An error occurred during eval().",
        likelyCause: "The eval() function encountered an error.",
        possibleCauses: [
          "The evaluated code contains a syntax error",
          "The evaluated code threw a runtime error",
          "The eval argument is not a valid string",
        ],
        suggestions: [
          "Avoid using eval() when possible",
          "Validate the input to eval() before executing",
          "Use Function constructor or JSON.parse for safer alternatives",
        ],
      };
    }

    case "AggregateError": {
      return {
        category: "RUNTIME_ERROR" as ErrorCategory,
        severity: "high",
        confidence: "high",
        summary: "Multiple errors occurred and were aggregated.",
        likelyCause: "Multiple asynchronous operations failed simultaneously.",
        possibleCauses: [
          "One or more Promise.all() operations failed",
          "Multiple errors were collected and thrown together",
          "A batch operation had multiple failures",
        ],
        suggestions: [
          "Inspect the individual errors in the AggregateError.errors array",
          "Handle each error case individually",
          "Add error handling for each promise in the batch",
        ],
      };
    }

    default:
      return null;
  }
}

function summarizeTypeError(message: string): string {
  if (!message) {
    return "A type error occurred.";
  }

  // Common patterns
  if (message.includes("Cannot read properties of undefined")) {
    const match = message.match(/reading '(.+)'/);
    const prop = match ? match[1] : "a property";
    return `You tried to access '.${prop}' on a value that is undefined.`;
  }
  if (message.includes("Cannot read properties of null")) {
    const match = message.match(/reading '(.+)'/);
    const prop = match ? match[1] : "a property";
    return `You tried to access '.${prop}' on a value that is null.`;
  }
  if (message.includes("is not a function")) {
    return "A value was called as a function, but it is not a function.";
  }
  if (message.includes("is not iterable")) {
    return "A value was used in a for...of loop or spread, but it is not iterable.";
  }
  if (message.includes("Cannot set properties of")) {
    return "An attempt was made to set a property on an invalid value.";
  }
  if (message.includes("Converting circular structure to JSON")) {
    return "An object with a circular reference was passed to JSON.stringify().";
  }

  return `A type error occurred: ${message}`;
}

function summarizeReferenceError(message: string): string {
  if (!message) {
    return "A reference error occurred.";
  }

  const match = message.match(/^(.+?) is not defined$/);
  if (match) {
    return `The variable or function '${match[1]}' was used but not defined.`;
  }

  return `A reference error occurred: ${message}`;
}
