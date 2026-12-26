// Server-only Firebase Admin initialization for Vercel/serverless API routes.
// DO NOT import this module from React/Vite frontend code.

import { applicationDefault, cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const REQUIRED_ENV_KEYS = Object.freeze([
  "FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
]);

function safeEnv(name) {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

export function normalizePrivateKey(value) {
  // Vercel/env UIs commonly store newlines as escaped "\n".
  return String(value || "").replace(/\\n/g, "\n").trim();
}

export function getFirebaseAdminConfig() {
  const projectId = safeEnv("FIREBASE_PROJECT_ID");
  const clientEmail = safeEnv("FIREBASE_CLIENT_EMAIL");
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;
  const privateKey = normalizePrivateKey(rawPrivateKey);

  const missing = [];
  if (!projectId) missing.push("FIREBASE_PROJECT_ID");
  if (!clientEmail) missing.push("FIREBASE_CLIENT_EMAIL");
  if (!privateKey) missing.push("FIREBASE_PRIVATE_KEY");

  if (missing.length > 0) {
    const err = new Error(
      `Firebase Admin is not configured. Missing server environment variable(s): ${missing.join(", ")}.`
    );
    err.code = "FIREBASE_ADMIN_CONFIG_MISSING";
    err.status = 500;
    err.expose = true;
    err.missing = missing;
    throw err;
  }

  // Minimal shape validation without exposing secret values.
  if (!privateKey.includes("BEGIN PRIVATE KEY")) {
    const err = new Error(
      "Firebase Admin configuration is invalid. FIREBASE_PRIVATE_KEY must be a valid PEM private key."
    );
    err.code = "FIREBASE_ADMIN_CONFIG_INVALID";
    err.status = 500;
    err.expose = true;
    throw err;
  }

  return { projectId, clientEmail, privateKey };
}

export function getFirebaseAdminApp() {
  if (getApps().length > 0) {
    return getApp();
  }

  const config = getFirebaseAdminConfig();

  try {
    return initializeApp({
      credential: cert({
        projectId: config.projectId,
        clientEmail: config.clientEmail,
        privateKey: config.privateKey,
      }),
      projectId: config.projectId,
    });
  } catch (error) {
    // Never include credential material in surfaced errors.
    const err = new Error("Firebase Admin initialization failed due to invalid server configuration.");
    err.code = "FIREBASE_ADMIN_INIT_FAILED";
    err.status = 500;
    err.expose = true;
    err.cause = error instanceof Error ? { name: error.name, message: "redacted" } : undefined;
    throw err;
  }
}

// Optional fallback for controlled local/server environments that intentionally use ADC.
// Not used by default; Vercel deployment should provide explicit service-account env vars.
export function getFirebaseAdminAppWithADC() {
  if (getApps().length > 0) return getApp();
  return initializeApp({ credential: applicationDefault() });
}

export function getFirebaseAdminAuth() {
  return getAuth(getFirebaseAdminApp());
}

export function getFirebaseAdminFirestore() {
  return getFirestore(getFirebaseAdminApp());
}

export function getFirebaseAdminConfigSummary() {
  // Safe diagnostics only; never returns secrets.
  return {
    configured: REQUIRED_ENV_KEYS.every((key) => safeEnv(key).length > 0 || (key === "FIREBASE_PRIVATE_KEY" && normalizePrivateKey(process.env[key]).length > 0)),
    requiredEnvKeys: [...REQUIRED_ENV_KEYS],
    usesApplicationDefaultCredentials: false,
  };
}
