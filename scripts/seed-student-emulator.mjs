// ---------------------------------------------------------------------------
// Local-only Auth emulator seed for Student Experience QA.
//
// Creates two student identities and one admin identity in the Auth emulator.
// Talks exclusively to 127.0.0.1 emulators and the demo project. Never reads a
// service-account key and never contacts production Firebase.
//
//   node scripts/seed-student-emulator.mjs
// ---------------------------------------------------------------------------

import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const PROJECT_ID = "demo-jntuh-notes";
const PRODUCTION_PROJECT = "jntuh-notes-6ef74";
const FIRESTORE_HOST = "127.0.0.1:8080";
const AUTH_HOST = "127.0.0.1:9099";

process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_HOST;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_HOST;
process.env.GCLOUD_PROJECT = PROJECT_ID;
process.env.GOOGLE_CLOUD_PROJECT = PROJECT_ID;

const PASSWORD = "EmulatorQa-Only-2026";

const ACCOUNTS = [
  {
    key: "studentA",
    email: "student-a@demo-jntuh-notes.test",
    displayName: "Student A",
    admin: false,
  },
  {
    key: "studentB",
    email: "student-b@demo-jntuh-notes.test",
    displayName: "Student B",
    admin: false,
  },
  {
    key: "admin",
    email: "student-admin@demo-jntuh-notes.test",
    displayName: "Student QA Admin",
    admin: true,
  },
];

async function assertEmulator(url, label) {
  try {
    const res = await fetch(url);
    if (!res.ok && res.status !== 404) {
      throw new Error(`HTTP ${res.status}`);
    }
  } catch (err) {
    throw new Error(
      `${label} emulator is not reachable at ${url}. Start it first. (${err.message})`
    );
  }
}

async function ensureUser(auth, account) {
  let user;
  try {
    user = await auth.getUserByEmail(account.email);
    await auth.updateUser(user.uid, {
      password: PASSWORD,
      displayName: account.displayName,
      emailVerified: true,
      disabled: false,
    });
  } catch {
    user = await auth.createUser({
      email: account.email,
      password: PASSWORD,
      displayName: account.displayName,
      emailVerified: true,
    });
  }

  await auth.setCustomUserClaims(user.uid, account.admin ? { admin: true } : {});
  const refreshed = await auth.getUser(user.uid);
  return {
    key: account.key,
    uid: refreshed.uid,
    email: refreshed.email,
    admin: refreshed.customClaims?.admin === true,
  };
}

async function main() {
  if (PROJECT_ID === PRODUCTION_PROJECT || !PROJECT_ID.startsWith("demo-")) {
    throw new Error("Refusing to seed a non-demo project.");
  }

  await assertEmulator(`http://${FIRESTORE_HOST}/`, "Firestore");
  await assertEmulator(`http://${AUTH_HOST}/`, "Auth");

  const app = initializeApp({ projectId: PROJECT_ID }, "student-emulator-seed");
  try {
    const auth = getAuth(app);
    const users = [];
    for (const account of ACCOUNTS) {
      users.push(await ensureUser(auth, account));
    }

    const studentA = users.find((row) => row.key === "studentA");
    const studentB = users.find((row) => row.key === "studentB");
    const admin = users.find((row) => row.key === "admin");
    if (studentA.admin || studentB.admin || !admin.admin) {
      throw new Error("Seeded claims did not match the expected roles.");
    }
    if (studentA.uid === studentB.uid) {
      throw new Error("Student A and Student B must have distinct UIDs.");
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          projectId: PROJECT_ID,
          password: PASSWORD,
          users,
        },
        null,
        2
      )
    );
  } finally {
    await deleteApp(app);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
