import { createErrora, formatTerminal } from "../src/index.js";
import type { ErroraRule } from "../src/index.js";

// Define a custom rule for Redis connection errors
const redisConnectionRule: ErroraRule = {
  name: "RedisConnectionError",
  priority: 100, // Higher priority runs first
  match(error) {
    return (
      error.message.includes("Redis connection") ||
      (error.message.includes("redis") && error.message.includes("ECONNREFUSED"))
    );
  },
  explain() {
    return {
      category: "DATABASE_ERROR",
      severity: "high",
      confidence: "high",
      summary: "Redis connection failed.",
      likelyCause: "Redis is unavailable.",
      possibleCauses: [
        "Redis is not running",
        "Incorrect REDIS_URL",
        "Redis is behind a firewall",
      ],
      suggestions: [
        "Check Redis status: redis-cli ping",
        "Verify REDIS_URL environment variable",
        "Check network connectivity to Redis host",
      ],
    };
  },
};

// Create a custom Errora instance with the rule
const errora = createErrora({
  rules: [redisConnectionRule],
});

// Simulate a Redis connection error
const redisError = new Error("Redis connection to 127.0.0.1:6379 failed - connect ECONNREFUSED");
const result = errora.analyze(redisError);

console.log(formatTerminal(result, { color: false }));

// The custom rule takes priority over built-in detectors
console.log("\n--- Custom rule applied! ---");
console.log(`Summary: ${result.summary}`);
console.log(`Category: ${result.category}`);
console.log(`Suggestions: ${result.suggestions.length} items`);
