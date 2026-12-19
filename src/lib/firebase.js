// ---------------------------------------------------------------------------
// Firebase client bootstrap.
//
// Every value comes from Vite env vars (VITE_*). The Firebase *web* config is
// public by design - it ships in the browser bundle and is not a secret. It is
// still read from env so deployments can point at different projects and so
// that no credentials ever live in source control.
//
// Performance: the Firebase SDK is imported dynamically, on demand. Public
// visitors who never trigger an analytics write (or an admin route) never
// download any Firebase code, and the heavy Firestore/Auth/Analytics SDKs are
// additionally split into their own chunks by the bundler.
// ---------------------------------------------------------------------------

const env = import.meta.env || {};

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
};

/** Whether a usable Firebase project is configured for this deployment. */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let appPromise = null;

/**
 * Initialised Firebase app, or null when unconfigured/unavailable. Cached as a
 * promise so concurrent callers share one initializeApp() call.
 */
export function getFirebaseApp() {
  if (!isFirebaseConfigured) return Promise.resolve(null);
  if (!appPromise) {
    appPromise = import("firebase/app")
      .then(({ initializeApp, getApp, getApps }) =>
        getApps().length ? getApp() : initializeApp(firebaseConfig)
      )
      .catch((err) => {
        // Never let a bad config take the whole site down.
        console.warn("[firebase] initialisation failed:", err);
        return null;
      });
  }
  return appPromise;
}

// --- Local emulator connection (E2E development only) -----------------------
// Production builds and the default Vite dev server never take this path.
// Gates use import.meta.env.DEV / MODE directly so `vite build` can drop the
// emulator hosts from the production bundle. Connection is idempotent so the
// dedicated harness entries can share this bootstrap without connecting twice.

export function shouldUseLocalFirebaseEmulators() {
  if (!import.meta.env.DEV) return false;
  if (import.meta.env.MODE !== "e2e") return false;
  return (
    firebaseConfig.projectId === "demo-jntuh-notes" &&
    firebaseConfig.projectId !== "jntuh-notes-6ef74"
  );
}

let emulatorConnectPromise = null;

async function connectLocalEmulatorsIfNeeded() {
  if (!import.meta.env.DEV) return;
  if (import.meta.env.MODE !== "e2e") return;
  if (!shouldUseLocalFirebaseEmulators()) return;
  if (!emulatorConnectPromise) {
    emulatorConnectPromise = (async () => {
      const AUTH_EMULATOR_URL = "http://127.0.0.1:9099";
      const FIRESTORE_EMULATOR_HOST = "127.0.0.1";
      const FIRESTORE_EMULATOR_PORT = 8080;
      const app = await getFirebaseApp();
      if (!app) return;

      if (!authSdk) authSdk = import("firebase/auth");
      if (!firestoreSdk) firestoreSdk = import("firebase/firestore");
      const [authMod, firestoreMod] = await Promise.all([authSdk, firestoreSdk]);

      const auth = authMod.getAuth(app);
      if (!auth.emulatorConfig) {
        authMod.connectAuthEmulator(auth, AUTH_EMULATOR_URL, {
          disableWarnings: true,
        });
      }

      const db = firestoreMod.getFirestore(app);
      try {
        firestoreMod.connectFirestoreEmulator(
          db,
          FIRESTORE_EMULATOR_HOST,
          FIRESTORE_EMULATOR_PORT
        );
      } catch (err) {
        // Vite HMR can re-evaluate this module after Firestore is already bound.
        if (!/already/i.test(String(err?.message || err))) throw err;
      }

      if (typeof window !== "undefined") {
        window.__jntuhFirebaseEmulators = {
          projectId: firebaseConfig.projectId,
          auth: AUTH_EMULATOR_URL,
          firestore: `${FIRESTORE_EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}`,
          mode: import.meta.env.MODE,
        };
      }
    })().catch((err) => {
      emulatorConnectPromise = null;
      throw err;
    });
  }
  await emulatorConnectPromise;
}

// --- Lazy SDK loaders -------------------------------------------------------
// Each heavy SDK is imported the first time it is needed and cached by the
// browser module loader afterwards.

let firestoreSdk = null;
export async function loadFirestore() {
  if (!firestoreSdk) firestoreSdk = import("firebase/firestore");
  const mod = await firestoreSdk;
  await connectLocalEmulatorsIfNeeded();
  return mod;
}

let authSdk = null;
export async function loadAuth() {
  if (!authSdk) authSdk = import("firebase/auth");
  const mod = await authSdk;
  await connectLocalEmulatorsIfNeeded();
  return mod;
}

let analyticsSdk = null;
let analyticsInstance = null;
export async function loadAnalytics() {
  if (!isFirebaseConfigured || !firebaseConfig.measurementId) return null;
  const app = await getFirebaseApp();
  if (!app) return null;
  try {
    if (!analyticsSdk) analyticsSdk = import("firebase/analytics");
    const mod = await analyticsSdk;
    if (!analyticsInstance) {
      // getAnalytics may throw in unsupported environments (e.g. webviews).
      analyticsInstance = mod.getAnalytics(app);
    }
    return { ...mod, analytics: analyticsInstance };
  } catch (err) {
    console.warn("[firebase] analytics unavailable:", err);
    return null;
  }
}

/** Convenience: an initialised Firestore instance, or null. */
export async function getFirestoreDb() {
  const app = await getFirebaseApp();
  if (!app) return null;
  try {
    const { getFirestore } = await loadFirestore();
    return getFirestore(app);
  } catch (err) {
    console.warn("[firebase] firestore unavailable:", err);
    return null;
  }
}
