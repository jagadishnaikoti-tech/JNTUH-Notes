// ---------------------------------------------------------------------------
// Emulator rules tests for Student Experience 2.0 personal collections.
//
// Runs only against the local Firestore emulator and a demo-* project id.
// Never talks to production.
//
//   firebase emulators:exec --config firebase.e2e.json --only firestore --project demo-jntuh-notes "node scripts/test-student-data-rules.mjs"
// ---------------------------------------------------------------------------

import { strict as assert } from "node:assert";
import { initializeApp, deleteApp } from "firebase/app";
import {
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  collection,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "demo-jntuh-notes";
if (!PROJECT_ID.startsWith("demo-")) {
  throw new Error(`Refusing to run rules tests against non-demo project ${PROJECT_ID}`);
}

const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080";
const [host, portRaw] = EMULATOR_HOST.split(":");
const port = Number(portRaw);

const FILE_A = "1KZpMIuNQxNsAPJsmWdv8qM4oPoH67CIf";
const FOLDER_A = "1MSTFxfF1nUJ3V38BEma61qkuWqEulPaY";

let seq = 0;
const apps = [];

function makeDb({ uid = null, claims = {} } = {}) {
  const app = initializeApp(
    { apiKey: "fake-api-key", projectId: PROJECT_ID },
    `student-rules-${++seq}`
  );
  apps.push(app);
  const db = getFirestore(app);
  const mockUserToken = uid ? { sub: uid, user_id: uid, ...claims } : undefined;
  connectFirestoreEmulator(db, host, port, mockUserToken ? { mockUserToken } : undefined);
  return db;
}

async function clearEmulator() {
  const url = `http://${host}:${port}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
  const res = await fetch(url, { method: "DELETE" });
  if (!res.ok) {
    throw new Error(`Could not clear emulator data: HTTP ${res.status}`);
  }
}

async function expectOk(label, promise) {
  try {
    await promise;
    results.push({ label, status: "PASS" });
  } catch (err) {
    results.push({ label, status: "FAIL", detail: err?.code || err?.message || String(err) });
  }
}

async function expectDenied(label, promise) {
  try {
    await promise;
    results.push({ label, status: "FAIL", detail: "unexpectedly allowed" });
  } catch (err) {
    const code = err?.code || "";
    if (code === "permission-denied" || /permission/i.test(String(err?.message || err))) {
      results.push({ label, status: "PASS" });
    } else {
      results.push({ label, status: "FAIL", detail: code || err?.message || String(err) });
    }
  }
}

const results = [];

function bookmarkPayload(fileId = FILE_A) {
  return {
    fileId,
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
    pageNumber: null,
    title: "Unit 2 reminder",
    body: "Revise arrays before the exam.",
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

function progressPayload() {
  return {
    fileId: FILE_A,
    status: "opened",
    yearId: 1,
    subject: "PPS",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function sessionPayload() {
  return {
    mode: "pdf",
    fileId: FILE_A,
    title: "PPS.pdf",
    yearId: 1,
    subject: "PPS",
    startedAt: Timestamp.now(),
    endedAt: null,
    durationSec: null,
    plannedDurationSec: 3600,
    selfScore: null,
    selfScoreMax: null,
    selfAssessment: null,
    status: "in-progress",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function preferencesPayload() {
  return {
    yearId: 1,
    semester: 2,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function activityPayload() {
  return {
    fileId: FILE_A,
    title: "PPS.pdf",
    action: "view",
    groupId: "year1",
    folderId: FOLDER_A,
    yearId: 1,
    subject: "PPS",
    viewedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

async function seedAdminFixtures(adminDb) {
  await setDoc(doc(adminDb, "channels", "chan-1"), {
    name: "Telegram",
    url: "https://t.me/example",
    icon: "send",
    active: true,
    order: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await setDoc(doc(adminDb, "settings", "public"), { notice: "ok" });
}

async function main() {
  await clearEmulator();

  const anon = makeDb();
  const studentA = makeDb({ uid: "student-a", claims: { admin: false } });
  const studentB = makeDb({ uid: "student-b", claims: { admin: false } });
  const admin = makeDb({
    uid: "admin-1",
    claims: { admin: true, email: "admin@jntuh.example" },
  });

  await seedAdminFixtures(admin);

  const collections = [
    ["bookmarks", FILE_A, bookmarkPayload()],
    ["notes", "noteStudentA01", notePayload()],
    ["exams", "examStudentA01", examPayload()],
    ["progress", FILE_A, progressPayload()],
    ["practiceSessions", "sessStudentA01", sessionPayload()],
    ["activity", FILE_A, activityPayload()],
    ["preferences", "academic", preferencesPayload()],
  ];

  for (const [name, id, payload] of collections) {
    await expectOk(
      `Student A can create own ${name}`,
      setDoc(doc(studentA, "users", "student-a", name, id), payload)
    );
    await expectOk(
      `Student A can read own ${name}`,
      getDoc(doc(studentA, "users", "student-a", name, id)).then((snap) => {
        assert.equal(snap.exists(), true);
      })
    );
    await expectDenied(
      `Student B cannot read Student A ${name}`,
      getDoc(doc(studentB, "users", "student-a", name, id))
    );
    await expectDenied(
      `Student B cannot write Student A ${name}`,
      setDoc(doc(studentB, "users", "student-a", name, id), payload)
    );
    await expectDenied(
      `Unauthenticated cannot read Student A ${name}`,
      getDoc(doc(anon, "users", "student-a", name, id))
    );
    await expectDenied(
      `Unauthenticated cannot write Student A ${name}`,
      setDoc(doc(anon, "users", "student-a", name, `${id}x`), payload)
    );
    await expectDenied(
      `Admin cannot read Student A ${name}`,
      getDoc(doc(admin, "users", "student-a", name, id))
    );
  }

  await expectOk(
    "Student A can list own notes",
    getDocs(collection(studentA, "users", "student-a", "notes"))
  );
  await expectOk(
    "Student A can list own exams",
    getDocs(collection(studentA, "users", "student-a", "exams"))
  );
  await expectOk(
    "Student A can list own practice sessions",
    getDocs(collection(studentA, "users", "student-a", "practiceSessions"))
  );
  await expectDenied(
    "Student B cannot list Student A notes",
    getDocs(collection(studentB, "users", "student-a", "notes"))
  );
  await expectDenied(
    "Student B cannot list Student A exams",
    getDocs(collection(studentB, "users", "student-a", "exams"))
  );
  await expectDenied(
    "Unauthenticated cannot list Student A exams",
    getDocs(collection(anon, "users", "student-a", "exams"))
  );
  await expectDenied(
    "Student B cannot list Student A practice sessions",
    getDocs(collection(studentB, "users", "student-a", "practiceSessions"))
  );
  await expectDenied(
    "Unauthenticated cannot list Student A practice sessions",
    getDocs(collection(anon, "users", "student-a", "practiceSessions"))
  );
  await expectOk(
    "Student A can list own bookmarks",
    getDocs(collection(studentA, "users", "student-a", "bookmarks"))
  );
  await expectDenied(
    "Student B cannot list Student A bookmarks",
    getDocs(collection(studentB, "users", "student-a", "bookmarks"))
  );
  await expectDenied(
    "Unauthenticated cannot list Student A bookmarks",
    getDocs(collection(anon, "users", "student-a", "bookmarks"))
  );
  await expectDenied(
    "Unauthenticated cannot list Student A notes",
    getDocs(collection(anon, "users", "student-a", "notes"))
  );

  await expectOk(
    "Student A can update own note",
    updateDoc(doc(studentA, "users", "student-a", "notes", "noteStudentA01"), {
      body: "Updated private note.",
      updatedAt: serverTimestamp(),
    })
  );
  await expectDenied(
    "Student B cannot update Student A note",
    updateDoc(doc(studentB, "users", "student-a", "notes", "noteStudentA01"), {
      body: "Hijacked",
      updatedAt: serverTimestamp(),
    })
  );

  await expectOk(
    "Student A can delete own bookmark",
    deleteDoc(doc(studentA, "users", "student-a", "bookmarks", FILE_A))
  );
  await expectOk(
    "Student A can recreate bookmark after delete",
    setDoc(doc(studentA, "users", "student-a", "bookmarks", FILE_A), bookmarkPayload())
  );
  await expectDenied(
    "Student B cannot delete Student A bookmark",
    deleteDoc(doc(studentB, "users", "student-a", "bookmarks", FILE_A))
  );

  await expectDenied(
    "Reject bookmark with extra URL field",
    setDoc(doc(studentA, "users", "student-a", "bookmarks", "1Ng98SIAxFNtIQ3dBy_l9LtvcBpTdHeyy"), {
      ...bookmarkPayload("1Ng98SIAxFNtIQ3dBy_l9LtvcBpTdHeyy"),
      downloadUrl: "https://drive.google.com/uc?export=download&id=1Ng98SIAxFNtIQ3dBy_l9LtvcBpTdHeyy",
    })
  );
  await expectDenied(
    "Reject note page number 0",
    setDoc(doc(studentA, "users", "student-a", "notes", "noteBadPage0001"), {
      ...notePayload(),
      kind: "page-ref",
      pageNumber: 0,
    })
  );
  await expectDenied(
    "Reject note body over 4000 characters",
    setDoc(doc(studentA, "users", "student-a", "notes", "noteTooLong001"), {
      ...notePayload(),
      body: "x".repeat(4001),
    })
  );
  await expectDenied(
    "Reject exam with a non-Kolkata timezone",
    setDoc(doc(studentA, "users", "student-a", "exams", "examBadZone001"), {
      ...examPayload(),
      timeZone: "UTC",
    })
  );
  await expectDenied(
    "Reject exam with an empty subject",
    setDoc(doc(studentA, "users", "student-a", "exams", "examNoSubject01"), {
      ...examPayload(),
      subject: "",
    })
  );
  await expectDenied(
    "Reject exam with an empty start time",
    setDoc(doc(studentA, "users", "student-a", "exams", "examNoTime0001"), {
      ...examPayload(),
      examTime: "",
    })
  );
  await expectDenied(
    "Reject exam venue over 120 characters",
    setDoc(doc(studentA, "users", "student-a", "exams", "examVenueLong1"), {
      ...examPayload(),
      venue: "x".repeat(121),
    })
  );
  await expectOk(
    "Student A can save exam venue and subject code",
    setDoc(doc(studentA, "users", "student-a", "exams", "examVenueOk001"), {
      ...examPayload(),
      venue: "Block A",
      subjectCode: "CS101",
    })
  );
  await expectDenied(
    "Reject academic preferences with an invalid year",
    setDoc(doc(studentA, "users", "student-a", "preferences", "academic"), {
      ...preferencesPayload(),
      yearId: 9,
    })
  );
  await expectDenied(
    "Reject practice session that stores answers",
    setDoc(doc(studentA, "users", "student-a", "practiceSessions", "sessAnswers0001"), {
      ...sessionPayload(),
      answers: { q1: "A" },
    })
  );
  await expectDenied(
    "Reject practice session with an invalid self-assessment",
    setDoc(doc(studentA, "users", "student-a", "practiceSessions", "sessBadAssess01"), {
      ...sessionPayload(),
      selfAssessment: "scored",
    })
  );
  await expectOk(
    "Student A can save practice duration and self-assessment",
    setDoc(doc(studentA, "users", "student-a", "practiceSessions", "sessAssessOk01"), {
      ...sessionPayload(),
      plannedDurationSec: 1800,
      selfAssessment: "partial",
      status: "completed",
      endedAt: Timestamp.now(),
      durationSec: 1200,
    })
  );
  await expectDenied(
    "Student A cannot reopen a completed practice session",
    updateDoc(doc(studentA, "users", "student-a", "practiceSessions", "sessAssessOk01"), {
      status: "in-progress",
      updatedAt: serverTimestamp(),
    })
  );

  await expectDenied(
    "Student A cannot write channels",
    setDoc(doc(studentA, "channels", "chan-hack"), {
      name: "Hack",
      url: "https://example.com",
      icon: "x",
      active: true,
      order: 2,
    })
  );
  await expectDenied(
    "Student A cannot write settings/public",
    setDoc(doc(studentA, "settings", "public"), { notice: "nope" })
  );
  await expectDenied(
    "Student A cannot write analyticsDaily",
    setDoc(doc(studentA, "analyticsDaily", "2026-12-19"), { views: 1 })
  );
  // Live production lets a student create and update only their own profile.
  // The Student Experience candidate preserves that contract.
  await expectOk(
    "Student A can create own profile",
    setDoc(doc(studentA, "users", "student-a"), {
      displayName: "A",
      email: "a@example.com",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await expectOk(
    "Student A can update own display name",
    updateDoc(doc(studentA, "users", "student-a"), {
      displayName: "A Updated",
      updatedAt: serverTimestamp(),
    })
  );
  await expectDenied(
    "Student A cannot write an admin role field on own profile",
    updateDoc(doc(studentA, "users", "student-a"), { admin: true })
  );
  await expectDenied(
    "Student A cannot delete own profile",
    deleteDoc(doc(studentA, "users", "student-a"))
  );
  await expectDenied(
    "Student A cannot write Student B profile",
    setDoc(doc(studentA, "users", "student-b"), { displayName: "B" })
  );

  await expectOk("Admin can still read settings/public", getDoc(doc(admin, "settings", "public")));
  await expectOk(
    "Admin can still update channels",
    updateDoc(doc(admin, "channels", "chan-1"), {
      name: "Telegram",
      url: "https://t.me/example",
      icon: "send",
      active: true,
      order: 1,
      updatedAt: serverTimestamp(),
    })
  );
  await expectOk(
    "Anonymous visitor can still read an active channel",
    getDoc(doc(anon, "channels", "chan-1"))
  );
  await expectOk(
    "Admin can still write a student profile document",
    setDoc(doc(admin, "users", "student-a"), {
      displayName: "Student A",
      email: "a@example.com",
    })
  );
  await expectOk(
    "Student A can still read own profile document",
    getDoc(doc(studentA, "users", "student-a"))
  );
  await expectDenied(
    "Student B cannot read Student A profile document",
    getDoc(doc(studentB, "users", "student-a"))
  );

  const failed = results.filter((row) => row.status !== "PASS");
  for (const row of results) {
    const extra = row.detail ? ` (${row.detail})` : "";
    console.log(`${row.status}  ${row.label}${extra}`);
  }
  console.log(`\n${results.length - failed.length}/${results.length} passed`);

  await Promise.all(apps.map((app) => deleteApp(app).catch(() => {})));
  if (failed.length) process.exit(1);
}

main().catch(async (err) => {
  console.error(err);
  await Promise.all(apps.map((app) => deleteApp(app).catch(() => {})));
  process.exit(1);
});
