// ---------------------------------------------------------------------------
// Local-only authenticated isolation checks against the Auth + Firestore
// emulators. Uses the seeded Student Experience QA identities.
//
//   node scripts/verify-student-emulator-qa.mjs
//
// Create and update are tested separately. Owner updates must keep the original
// createdAt value; rewriting that immutable field is expected to fail.
// ---------------------------------------------------------------------------

import { initializeApp, deleteApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";

const PROJECT_ID = "demo-jntuh-notes";
const PRODUCTION_PROJECT = "jntuh-notes-6ef74";
const PASSWORD = "EmulatorQa-Only-2026";
const FILE_A = "1KZpMIuNQxNsAPJsmWdv8qM4oPoH67CIf";
const FOLDER_A = "1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY";

const ACCOUNTS = {
  studentA: "student-a@demo-jntuh-notes.test",
  studentB: "student-b@demo-jntuh-notes.test",
  admin: "student-admin@demo-jntuh-notes.test",
};

const results = [];

function record(label, status, detail = "") {
  results.push({ label, status, detail });
}

async function expectOk(label, promise) {
  try {
    await promise;
    record(label, "PASS");
  } catch (err) {
    record(label, "FAIL", err?.code || err?.message || String(err));
  }
}

async function expectDenied(label, promise) {
  try {
    await promise;
    record(label, "FAIL", "unexpectedly allowed");
  } catch (err) {
    const code = err?.code || "";
    if (code === "permission-denied" || /permission/i.test(String(err?.message || err))) {
      record(label, "PASS");
    } else {
      record(label, "FAIL", code || err?.message || String(err));
    }
  }
}

function bookmarkPayload() {
  return {
    fileId: FILE_A,
    title: "PPS.pdf",
    ext: "pdf",
    path: "PPS/PPS.pdf",
    groupId: "year1",
    folderId: FOLDER_A,
    yearId: 1,
    subject: "PPS",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function notePayload() {
  return {
    kind: "note",
    fileId: FILE_A,
    pageNumber: 2,
    title: "Student A private note",
    body: "Emulator QA note body.",
    yearId: 1,
    subject: "PPS",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function examPayload() {
  return {
    title: "PPS mid exam",
    subject: "PPS",
    yearId: 1,
    folderId: FOLDER_A,
    examDate: "2026-12-24",
    examTime: "10:00",
    timeZone: "Asia/Kolkata",
    startsAt: Timestamp.fromDate(new Date("2026-12-24T04:30:00.000Z")),
    notes: "",
    venue: "",
    subjectCode: "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validUpdatePatch(collection) {
  if (collection === "bookmarks") return { title: "PPS.pdf updated" };
  if (collection === "notes") return { body: "Emulator QA note body updated." };
  if (collection === "exams") return { notes: "Bring a calculator." };
  throw new Error(`No update patch for ${collection}`);
}

function restorePatch(collection) {
  if (collection === "bookmarks") return { title: "PPS.pdf" };
  if (collection === "notes") return { body: "Emulator QA note body." };
  if (collection === "exams") return { notes: "" };
  throw new Error(`No restore patch for ${collection}`);
}

async function makeClient(name) {
  const app = initializeApp(
    {
      apiKey: "demo-api-key",
      projectId: PROJECT_ID,
      appId: "1:000000000000:web:0000000000000000000000",
    },
    name
  );
  const auth = getAuth(app);
  const db = getFirestore(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  return { app, auth, db };
}

async function signIn(client, email) {
  const credential = await signInWithEmailAndPassword(client.auth, email, PASSWORD);
  return credential.user;
}

function ownerDoc(db, uid, collection, id) {
  return doc(db, "users", uid, collection, id);
}

async function deleteOwnDocIfPresent(db, uid, collection, id) {
  const ref = ownerDoc(db, uid, collection, id);
  const snap = await getDoc(ref);
  if (snap.exists()) await deleteDoc(ref);
}

async function validOwnerUpdate(db, uid, collection, id) {
  const ref = ownerDoc(db, uid, collection, id);
  const before = await getDoc(ref);
  if (!before.exists()) throw new Error("missing before update");
  const createdAt = before.data().createdAt;
  await updateDoc(ref, {
    ...validUpdatePatch(collection),
    createdAt,
    updatedAt: serverTimestamp(),
  });
  const after = await getDoc(ref);
  if (!after.exists()) throw new Error("missing after update");
  if (after.data().createdAt.toMillis() !== createdAt.toMillis()) {
    throw new Error("valid update changed immutable createdAt");
  }
  await updateDoc(ref, {
    ...restorePatch(collection),
    createdAt,
    updatedAt: serverTimestamp(),
  });
}

async function rewriteCreatedAt(db, uid, collection, id) {
  const ref = ownerDoc(db, uid, collection, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("missing before createdAt rewrite");
  await updateDoc(ref, {
    createdAt: Timestamp.fromMillis(snap.data().createdAt.toMillis() - 60_000),
    updatedAt: serverTimestamp(),
  });
}

async function main() {
  if (PROJECT_ID === PRODUCTION_PROJECT || !PROJECT_ID.startsWith("demo-")) {
    throw new Error("Refusing to verify against a non-demo project.");
  }

  const studentA = await makeClient("qa-student-a");
  const studentB = await makeClient("qa-student-b");
  const admin = await makeClient("qa-admin");
  const guest = await makeClient("qa-guest");

  const userA = await signIn(studentA, ACCOUNTS.studentA);
  const userB = await signIn(studentB, ACCOUNTS.studentB);
  const userAdmin = await signIn(admin, ACCOUNTS.admin);

  if (userA.uid === userB.uid) {
    throw new Error("Student A and Student B resolved to the same UID.");
  }

  const tokenAdmin = await userAdmin.getIdTokenResult(true);
  if (tokenAdmin.claims.admin !== true) {
    throw new Error("Admin test identity is missing the admin claim.");
  }
  const tokenA = await userA.getIdTokenResult(true);
  if (tokenA.claims.admin === true) {
    throw new Error("Student A unexpectedly has the admin claim.");
  }

  const paths = [
    ["bookmarks", FILE_A, bookmarkPayload()],
    ["notes", "noteStudentA01", notePayload()],
    ["exams", "examStudentA01", examPayload()],
  ];

  for (const [collection, id, payload] of paths) {
    await deleteOwnDocIfPresent(studentA.db, userA.uid, collection, id);

    await expectOk(
      `Student A can create own ${collection}`,
      setDoc(ownerDoc(studentA.db, userA.uid, collection, id), payload)
    );
    await expectOk(
      `Student A can read own ${collection}`,
      getDoc(ownerDoc(studentA.db, userA.uid, collection, id)).then((snap) => {
        if (!snap.exists()) throw new Error("missing");
      })
    );
    await expectOk(
      `Student A can update own ${collection}`,
      validOwnerUpdate(studentA.db, userA.uid, collection, id)
    );
    await expectDenied(
      `Student A cannot rewrite own ${collection} createdAt`,
      rewriteCreatedAt(studentA.db, userA.uid, collection, id)
    );
    await expectDenied(
      `Student B cannot read Student A ${collection}`,
      getDoc(ownerDoc(studentB.db, userA.uid, collection, id))
    );
    await expectDenied(
      `Student B cannot write Student A ${collection}`,
      setDoc(ownerDoc(studentB.db, userA.uid, collection, id), payload)
    );
    await expectDenied(
      `Admin cannot read Student A ${collection}`,
      getDoc(ownerDoc(admin.db, userA.uid, collection, id))
    );
    await expectDenied(
      `Guest cannot read Student A ${collection}`,
      getDoc(ownerDoc(guest.db, userA.uid, collection, id))
    );
    await expectDenied(
      `Guest cannot write Student A ${collection}`,
      setDoc(ownerDoc(guest.db, userA.uid, collection, `${id}x`), payload)
    );
  }

  await deleteOwnDocIfPresent(studentB.db, userB.uid, "bookmarks", FILE_A);
  await expectOk(
    "Student B can create own bookmark",
    setDoc(ownerDoc(studentB.db, userB.uid, "bookmarks", FILE_A), bookmarkPayload())
  );
  await expectOk(
    "Student B can update own bookmark",
    validOwnerUpdate(studentB.db, userB.uid, "bookmarks", FILE_A)
  );
  await expectDenied(
    "Student B cannot rewrite own bookmark createdAt",
    rewriteCreatedAt(studentB.db, userB.uid, "bookmarks", FILE_A)
  );
  await expectDenied(
    "Student A cannot read Student B bookmark",
    getDoc(ownerDoc(studentA.db, userB.uid, "bookmarks", FILE_A))
  );

  await signOut(studentA.auth);
  await signOut(studentB.auth);
  await signOut(admin.auth);

  const failed = results.filter((row) => row.status !== "PASS");
  for (const row of results) {
    const extra = row.detail ? ` (${row.detail})` : "";
    console.log(`${row.status}  ${row.label}${extra}`);
  }
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  console.log(
    JSON.stringify({
      projectId: PROJECT_ID,
      studentAUid: userA.uid,
      studentBUid: userB.uid,
      adminUid: userAdmin.uid,
    })
  );

  await Promise.all(
    [studentA.app, studentB.app, admin.app, guest.app].map((app) =>
      deleteApp(app).catch(() => {})
    )
  );
  if (failed.length) process.exit(1);
}

main().catch(async (err) => {
  console.error(err);
  process.exit(1);
});
