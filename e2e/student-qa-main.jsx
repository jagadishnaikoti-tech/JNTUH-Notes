// ---------------------------------------------------------------------------
// LOCAL STUDENT QA ENTRY. Not part of the production bundle.
//
// Mounts the real app after the shared Firebase bootstrap connects Auth +
// Firestore to the local emulator suite.
//
// Required:
//   npx vite --mode e2e --port 5175 --strictPort
//   http://127.0.0.1:5175/e2e/student-qa.html?path=/signin
//
// Safety:
//   * Vite mode must be `e2e` (loads git-ignored `.env.e2e.local`)
//   * Project id must be exactly `demo-jntuh-notes`
//   * Production project `jntuh-notes-6ef74` is refused
//   * `vite build` does not include this HTML entry
// ---------------------------------------------------------------------------

import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import {
  firebaseConfig,
  getFirebaseApp,
  loadAuth,
  loadFirestore,
  shouldUseLocalFirebaseEmulators,
} from "../src/lib/firebase.js";
import "../src/styles/tokens.css";
import "../src/styles/global.css";
import "../src/styles/student.css";

const DEMO_PROJECT = "demo-jntuh-notes";
const PRODUCTION_PROJECT = "jntuh-notes-6ef74";
const FIRESTORE_HOST = "127.0.0.1";
const FIRESTORE_PORT = 8080;
const AUTH_EMULATOR_URL = "http://127.0.0.1:9099";

function refuse(message) {
  throw new Error(`[student-qa] ${message}`);
}

if (!import.meta.env.DEV) {
  refuse("emulator QA entry can run only in the Vite dev server.");
}
if (import.meta.env.MODE !== "e2e") {
  refuse(
    `refusing Vite mode "${import.meta.env.MODE}". Start with: npx vite --mode e2e`
  );
}
if (firebaseConfig.projectId === PRODUCTION_PROJECT) {
  refuse("refusing production Firebase project jntuh-notes-6ef74.");
}
if (firebaseConfig.projectId !== DEMO_PROJECT) {
  refuse(
    `refusing project "${firebaseConfig.projectId}"; expected "${DEMO_PROJECT}".`
  );
}
if (!shouldUseLocalFirebaseEmulators()) {
  refuse("shared Firebase bootstrap did not enable the local emulator gates.");
}

const target =
  new URLSearchParams(window.location.search).get("path") || "/signin";
window.history.replaceState(null, "", target);

const app = await getFirebaseApp();
if (!app) {
  refuse("Firebase did not initialise. Check .env.e2e.local.");
}

await loadFirestore();
await loadAuth();

window.__studentEmulatorQa = {
  projectId: firebaseConfig.projectId,
  firestore: `${FIRESTORE_HOST}:${FIRESTORE_PORT}`,
  auth: AUTH_EMULATOR_URL,
  path: target,
  mode: import.meta.env.MODE,
};

const { default: App } = await import("../src/App.jsx");

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
