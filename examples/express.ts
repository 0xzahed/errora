import express from "express";
import { erroraMiddleware } from "../src/index.js";

const app = express();

app.get("/", (_req, res) => {
  res.json({ ok: true });
});

app.get("/error", () => {
  throw new TypeError("Cannot read properties of undefined (reading 'map')");
});

app.get("/db", () => {
  const error = new Error("connect ECONNREFUSED 127.0.0.1:5432");
  (error as Record<string, unknown>).code = "ECONNREFUSED";
  throw error;
});

// Errora middleware — set environment to "production" for safe client responses
app.use(
  erroraMiddleware({
    environment: "development",
    requestId: true,
    log: true,
  }),
);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Example server running on http://localhost:${PORT}`);
  console.log("Try: http://localhost:3000/error");
  console.log("Try: http://localhost:3000/db");
});
