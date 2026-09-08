import type { ErrorCategory, RuleExplanation, ErrorContext } from "../types.js";

/**
 * Detect and explain module-related errors:
 * MODULE_NOT_FOUND, ERR_MODULE_NOT_FOUND, ERR_REQUIRE_ESM.
 */
export function detectModuleError(
  error: Error,
  context: ErrorContext,
): RuleExplanation | null {
  const code = context.code;
  const message = error.message || "";
  const name = error.name || "";

  // Check by code
  const moduleCodes = ["MODULE_NOT_FOUND", "ERR_MODULE_NOT_FOUND", "ERR_REQUIRE_ESM"];
  if (code && moduleCodes.includes(code)) {
    return explainModuleError(code, message);
  }

  // Check by message patterns
  if (message) {
    if (/Cannot find module ['"](.+)['"]/.test(message)) {
      return explainModuleError("MODULE_NOT_FOUND", message);
    }
    if (/Cannot find package ['"](.+)['"]/.test(message)) {
      return explainModuleError("ERR_MODULE_NOT_FOUND", message);
    }
    if (/require\(\) of ES Module/i.test(message)) {
      return explainModuleError("ERR_REQUIRE_ESM", message);
    }
    if (/require\(\) of ES modules/i.test(message)) {
      return explainModuleError("ERR_REQUIRE_ESM", message);
    }
    if (/is not defined/i.test(message) && /import/i.test(message)) {
      return explainModuleError("ERR_MODULE_NOT_FOUND", message);
    }
  }

  // Check by name
  if (name === "ModuleNotFoundError" || name === "MODULE_NOT_FOUND") {
    return explainModuleError("MODULE_NOT_FOUND", message);
  }

  return null;
}

function explainModuleError(
  code: string,
  message: string,
): RuleExplanation {
  // Extract the module name from the message
  const moduleMatch = message.match(/(?:Cannot find (?:module|package))\s+['"]([^'"]+)['"]/);
  const moduleName = moduleMatch ? moduleMatch[1] : undefined;

  if (code === "ERR_REQUIRE_ESM") {
    return {
      category: "MODULE_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: "A CommonJS require() was used on an ESM-only module.",
      likelyCause:
        "The module is an ESM-only package but was loaded using require().",
      possibleCauses: [
        "The package only supports ESM imports",
        "The importing code uses CommonJS require()",
        "The package.json has 'type': 'module' set",
        "The package version you are using dropped CommonJS support",
      ],
      suggestions: [
        "Use dynamic import() instead of require() for ESM modules",
        "Convert the importing code to ESM (add 'type': 'module' to package.json)",
        "Check if a CommonJS-compatible version of the package is available",
        "Use a transpiler like esbuild or tsx for CommonJS compatibility",
      ],
    };
  }

  if (code === "ERR_MODULE_NOT_FOUND") {
    return {
      category: "MODULE_ERROR" as ErrorCategory,
      severity: "high",
      confidence: "high",
      summary: moduleName
        ? `The module '${moduleName}' could not be found.`
        : "A module could not be found.",
      likelyCause:
        "The specified module is not installed or the import path is incorrect.",
      possibleCauses: [
        "The dependency is not installed (run npm install)",
        "The import path is incorrect",
        "The package name is misspelled",
        "The module is not exported by the package",
        "Node.js module resolution failed",
        "The package.json 'exports' field does not include this path",
      ],
      suggestions: [
        "Run npm install to ensure all dependencies are installed",
        "Verify the import path is correct",
        "Check the package name in package.json",
        "Verify the module is exported from the package",
        "Check the package.json 'exports' field",
        "Ensure node_modules is not corrupted (try rm -rf node_modules && npm install)",
      ],
    };
  }

  // MODULE_NOT_FOUND
  return {
    category: "MODULE_ERROR" as ErrorCategory,
    severity: "high",
    confidence: "high",
    summary: moduleName
      ? `The module '${moduleName}' could not be found.`
      : "A module could not be found.",
    likelyCause:
      "The specified module is not installed or the path is incorrect.",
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
      "If it's a local module, verify the relative path",
    ],
  };
}
