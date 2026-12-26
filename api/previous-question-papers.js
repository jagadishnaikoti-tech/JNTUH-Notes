// Public catalog API for previous question papers.
// Browser access is limited to https://jntuhiq.com and https://www.jntuhiq.com.

import {
  catalogGeneratedAt,
  filterCatalogPyqPapers,
  listCatalogPyqPapers,
} from "../src/lib/pyqApiCatalog.js";

const ALLOWED_ORIGINS = new Set([
  "https://jntuhiq.com",
  "https://www.jntuhiq.com",
]);

function requestUrl(req) {
  const host = req.headers?.host || "localhost";
  return new URL(req.url || "/", `http://${host}`);
}

function applyCors(req, res) {
  const origin = String(req.headers?.origin || "");
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "86400");

  if (!origin) return { ok: true, origin: "" };
  if (!ALLOWED_ORIGINS.has(origin)) return { ok: false, origin };
  res.setHeader("Access-Control-Allow-Origin", origin);
  return { ok: true, origin };
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.end(payload);
}

export default function handler(req, res) {
  const cors = applyCors(req, res);
  const method = String(req.method || "GET").toUpperCase();

  if (!cors.ok) {
    sendJson(res, 403, {
      error: "Origin not allowed.",
      allowedOrigin: "https://jntuhiq.com",
    });
    return;
  }

  if (method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (method !== "GET") {
    res.setHeader("Allow", "GET, OPTIONS");
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }

  const url = requestUrl(req);
  const papers = filterCatalogPyqPapers(listCatalogPyqPapers(), {
    yearId: url.searchParams.get("year"),
    subject: url.searchParams.get("subject"),
  });

  sendJson(res, 200, {
    source: "https://jntuh-notes.vercel.app",
    generatedAt: catalogGeneratedAt(),
    count: papers.length,
    papers,
  });
}
