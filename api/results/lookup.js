// Mock-only Results Engine API (Phase 3B).
// POST /api/results/lookup
// SECURITY: no live upstream requests, no third-party provider, no hall ticket in logs/URL/storage.

import { getLookupMeta, lookupResults } from "../../src/lib/results/lookup.js";

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(payload);
}

async function readJsonBody(req) {
  // Vercel may provide parsed body; local Node/Vite may provide a stream.
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch { return null; }
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    const size = chunks.reduce((n, c) => n + c.length, 0);
    if (size > 8 * 1024) throw new Error("BODY_TOO_LARGE");
  }
  if (chunks.length === 0) return {};
  const text = Buffer.concat(chunks).toString("utf8");
  try { return JSON.parse(text); } catch { return null; }
}

export default async function handler(req, res) {
  const method = String(req.method || "GET").toUpperCase();

  if (method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end();
    return;
  }

  if (method === "GET") {
    // Safe metadata only. Never accept hall ticket in URL/query.
    return sendJson(res, 200, getLookupMeta());
  }

  if (method !== "POST") {
    return sendJson(res, 405, {
      status: "error",
      error: { code: "METHOD_NOT_ALLOWED", message: "Use POST." },
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const tooLarge = err && err.message === "BODY_TOO_LARGE";
    return sendJson(res, tooLarge ? 413 : 400, {
      status: "invalid_input",
      error: {
        code: tooLarge ? "BODY_TOO_LARGE" : "INVALID_JSON",
        message: tooLarge ? "Request body is too large." : "Invalid JSON body.",
      },
    });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return sendJson(res, 400, {
      status: "invalid_input",
      error: { code: "INVALID_JSON", message: "Request body must be a JSON object." },
    });
  }

  // Only hallTicket is accepted. Do not log body (may contain hall ticket).
  try {
    const result = lookupResults({ hallTicket: body.hallTicket });
    const status = result.status === "invalid_input" ? 400 : result.status === "not_found" ? 404 : 200;
    return sendJson(res, status, result);
  } catch {
    return sendJson(res, 500, {
      status: "error",
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to process the demo result request right now.",
      },
    });
  }
}
