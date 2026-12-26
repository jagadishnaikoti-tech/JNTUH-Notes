// Server-only Firebase ID token verification for admin-protected API routes.
// DO NOT import this module from React/Vite frontend code.

import { getFirebaseAdminAuth } from "./firebaseAdmin.js";

function getHeader(req, name) {
  const headers = req?.headers || {};
  const direct = headers[name];
  if (typeof direct === "string") return direct;
  const lower = headers[name.toLowerCase()];
  if (typeof lower === "string") return lower;
  return "";
}

function unauthorized(message = "Authentication required.") {
  const err = new Error(message);
  err.code = "AUTH_REQUIRED";
  err.status = 401;
  err.expose = true;
  return err;
}

function forbidden(message = "Admin access required.") {
  const err = new Error(message);
  err.code = "ADMIN_REQUIRED";
  err.status = 403;
  err.expose = true;
  return err;
}

export function readBearerToken(req) {
  const header = getHeader(req, "authorization").trim();
  if (!header) {
    throw unauthorized("Missing Authorization bearer token.");
  }

  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    throw unauthorized("Malformed Authorization header. Expected: Bearer <token>.");
  }

  const token = match[1].trim();
  if (!token || token.length < 20 || token.length > 4096) {
    throw unauthorized("Malformed Authorization bearer token.");
  }

  // Basic JWT shape check (three dot-separated segments) without logging token.
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((p) => !p)) {
    throw unauthorized("Malformed Authorization bearer token.");
  }

  return token;
}

export function getAuthErrorResponse(error) {
  const status = Number(error?.status) === 403 ? 403 : 401;
  const code = typeof error?.code === "string" ? error.code : status === 403 ? "ADMIN_REQUIRED" : "AUTH_REQUIRED";
  const message = error?.expose && typeof error?.message === "string"
    ? error.message
    : status === 403
      ? "Admin access required."
      : "Authentication required.";

  return { status, body: { ok: false, error: { code, message } } };
}

export async function verifyFirebaseAdminRequest(req, options = {}) {
  const requireAdmin = options.requireAdmin !== false;
  const token = readBearerToken(req);
  const auth = options.auth || getFirebaseAdminAuth();

  let decoded;
  try {
    decoded = await auth.verifyIdToken(token, true);
  } catch (error) {
    const code = typeof error?.code === "string" ? error.code : "";
    if (code === "auth/id-token-expired") {
      throw unauthorized("Authentication token has expired.");
    }
    if (
      code === "auth/argument-error" ||
      code === "auth/invalid-id-token" ||
      code === "auth/id-token-revoked" ||
      code === "auth/user-disabled" ||
      code === "auth/user-not-found"
    ) {
      throw unauthorized("Invalid authentication token.");
    }
    // Configuration / service errors should not leak details.
    if (code === "FIREBASE_ADMIN_CONFIG_MISSING" || code === "FIREBASE_ADMIN_CONFIG_INVALID" || code === "FIREBASE_ADMIN_INIT_FAILED") {
      const err = new Error("Authentication service is not configured.");
      err.code = "AUTH_SERVICE_UNAVAILABLE";
      err.status = 500;
      err.expose = true;
      throw err;
    }
    throw unauthorized("Invalid authentication token.");
  }

  const isAdmin = decoded?.admin === true;
  if (requireAdmin && !isAdmin) {
    throw forbidden("Admin access required.");
  }

  return {
    uid: typeof decoded.uid === "string" ? decoded.uid : "",
    email: typeof decoded.email === "string" ? decoded.email : null,
    admin: isAdmin,
    claims: {
      admin: isAdmin,
    },
    token: {
      authTime: decoded.auth_time ?? null,
      issuedAt: decoded.iat ?? null,
      expiresAt: decoded.exp ?? null,
    },
  };
}
