import { explainError, formatTerminal, formatJson, formatCompact, formatMarkdown } from "../src/index.js";

// Example 1: TypeError
console.log("=== Example 1: TypeError ===\n");
try {
  const data: undefined = undefined;
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  data!.map((x: unknown) => x);
} catch (error) {
  const result = explainError(error as Error);
  console.log(formatTerminal(result, { color: false }));
}

// Example 2: Network error (ECONNREFUSED)
console.log("\n=== Example 2: ECONNREFUSED ===\n");
const networkError = new Error("connect ECONNREFUSED 127.0.0.1:5432");
(networkError as Record<string, unknown>).code = "ECONNREFUSED";
const networkResult = explainError(networkError);
console.log(formatTerminal(networkResult, { color: false }));

// Example 3: Module not found
console.log("\n=== Example 3: Module Not Found ===\n");
const moduleError = new Error("Cannot find module 'express'");
(moduleError as Record<string, unknown>).code = "MODULE_NOT_FOUND";
const moduleResult = explainError(moduleError);
console.log(formatCompact(moduleResult));

// Example 4: JSON output
console.log("\n=== Example 4: JSON Output ===\n");
console.log(formatJson(networkResult));

// Example 5: Markdown output
console.log("\n=== Example 5: Markdown Output ===\n");
console.log(formatMarkdown(moduleResult));
