// ---------------------------------------------------------------------------
// Firestore security-rules tests for the PRODUCTION project's `(default)`
// database (firestore.rules).
//
// `(default)` holds alerts, analyticsEvents, channels, settings and users.
// Live production still grants the ingest matches as well. The candidate
// preserves that live contract. Collector writes remain isolated to the
// staging project by IAM and application wiring; this suite checks the live
// production client permissions rather than the later default-deny design.
//
// These run against the Firebase Emulator Suite, never against production. The
// project id is a `demo-` id on purpose: firebase-tools refuses to talk to a
// real project for `demo-*` ids, so this suite can never touch live data.
//
// Run with:
//   npm run test:rules
// which wraps this file in `firebase emulators:exec --only firestore`.
// ---------------------------------------------------------------------------

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, beforeEach, describe, it } from "node:test";

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const RULES_PATH = process.env.FIRESTORE_RULES_FILE
  ? path.resolve(process.env.FIRESTORE_RULES_FILE)
  : path.join(ROOT, "firestore.rules");
const RULES = readFileSync(RULES_PATH, "utf8");

const PROJECT_ID = "demo-jntuh-notes";

/** Firestore emulator host/port, taken from the environment firebase-tools sets. */
const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080";
const [host, portRaw] = EMULATOR_HOST.split(":");
const port = Number(portRaw);

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: RULES, host, port },
  });
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

/** An anonymous visitor. */
function anon() {
  return testEnv.unauthenticatedContext().firestore();
}

/** A signed-in user WITHOUT the admin claim. */
function nonAdmin() {
  return testEnv.authenticatedContext("student-1", { admin: false }).firestore();
}

/** A signed-in administrator (custom claim `admin == true`). */
function admin() {
  return testEnv.authenticatedContext("admin-1", {
    admin: true,
    email: "admin@jntuh.example",
  }).firestore();
}

/** Seed a document bypassing the rules (this is what the collector does). */
async function seed(pathSegments, data) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), ...pathSegments), data);
  });
}

const ITEM_PATH = ["ingestItems", "item-1"];
const ITEM_DOC = {
  itemId: "item-1",
  sourceId: "notifications",
  sourceName: "JNTUH Notifications",
  title: "Fee notification",
  category: "general",
  canonicalUrl: "https://jntuh.ac.in/uploads/notifications/a.pdf",
  documentUrl: "https://jntuh.ac.in/uploads/notifications/a.pdf",
  sourceUrl: "https://jntuh.ac.in/uploads/notifications/a.pdf",
  sourceUrlFallback: false,
  noticeDate: null,
  attachments: [],
  pane: null,
  contentHash: "abc123",
  firstSeenAt: new Date("2026-10-17T00:00:00Z"),
  lastSeenAt: new Date("2026-10-17T00:00:00Z"),
  lastRunId: "run-1",
  seenCount: 1,
  reviewState: "new",
};

const RUN_PATH = ["ingestRuns", "run-1"];
const RUN_DOC = { runId: "run-1", status: "ok", dryRun: false, startedAt: new Date() };

const HEALTH_PATH = ["ingestSourceHealth", "notifications"];
const HEALTH_DOC = { sourceId: "notifications", status: "ok", consecutiveFailures: 0 };

// ---------------------------------------------------------------------------
// Live production currently still grants the ingest matches below. The
// Student Experience candidate preserves that live contract. Later Git work
// moved collector writes to the staging project; this suite does not drop the
// live production permissions as part of that frontend change.
// ---------------------------------------------------------------------------

describe("live production ingest contract is preserved", () => {
  it("denies guests and students access to ingestItems, and allows admin review only", async () => {
    await seed(ITEM_PATH, ITEM_DOC);

    await assertFails(getDoc(doc(anon(), ...ITEM_PATH)));
    await assertFails(getDoc(doc(nonAdmin(), ...ITEM_PATH)));
    await assertSucceeds(getDoc(doc(admin(), ...ITEM_PATH)));

    await assertFails(setDoc(doc(admin(), "ingestItems", "brand-new"), ITEM_DOC));
    await assertSucceeds(updateDoc(doc(admin(), ...ITEM_PATH), { reviewState: "ignored" }));
    await assertFails(updateDoc(doc(admin(), ...ITEM_PATH), { title: "rewritten" }));
    await assertFails(deleteDoc(doc(admin(), ...ITEM_PATH)));
  });

  it("lets an admin read ingestRuns and ingestSourceHealth, and denies client writes", async () => {
    await seed(RUN_PATH, RUN_DOC);
    await seed(HEALTH_PATH, HEALTH_DOC);

    await assertFails(getDoc(doc(anon(), ...RUN_PATH)));
    await assertFails(getDoc(doc(nonAdmin(), ...RUN_PATH)));
    await assertSucceeds(getDoc(doc(admin(), ...RUN_PATH)));
    await assertFails(setDoc(doc(admin(), ...RUN_PATH), RUN_DOC));

    await assertFails(getDoc(doc(anon(), ...HEALTH_PATH)));
    await assertFails(getDoc(doc(nonAdmin(), ...HEALTH_PATH)));
    await assertSucceeds(getDoc(doc(admin(), ...HEALTH_PATH)));
    await assertFails(setDoc(doc(admin(), ...HEALTH_PATH), HEALTH_DOC));
  });
});

// ---------------------------------------------------------------------------
// Existing alert behaviour must be untouched by the staging rules.
// ---------------------------------------------------------------------------

const PUBLISHED_ALERT = {
  title: "B.Tech II-I Regular Examinations",
  summary: "Timetable released.",
  category: "exams",
  sourceName: "JNTUH",
  sourceUrl: "https://jntuh.ac.in/uploads/notifications/a.pdf",
  status: "published",
  pinned: false,
  verifiedAt: new Date("2026-10-01T00:00:00Z"),
  verifiedBy: "admin@jntuh.example",
  createdBy: "admin@jntuh.example",
  updatedBy: "admin@jntuh.example",
  createdAt: new Date("2026-10-01T00:00:00Z"),
  updatedAt: new Date("2026-10-01T00:00:00Z"),
  schemaVersion: 1,
};

const DRAFT_ALERT = { ...PUBLISHED_ALERT, status: "draft", verifiedAt: null, verifiedBy: "" };

describe("alert publication follows the live validAlert contract", () => {
  it("published alerts remain publicly readable", async () => {
    await seed(["alerts", "pub-1"], PUBLISHED_ALERT);
    await assertSucceeds(getDoc(doc(anon(), "alerts", "pub-1")));
  });

  it("draft alerts remain restricted", async () => {
    await seed(["alerts", "draft-1"], DRAFT_ALERT);
    await assertFails(getDoc(doc(anon(), "alerts", "draft-1")));
    await assertFails(getDoc(doc(nonAdmin(), "alerts", "draft-1")));
  });

  it("denies guest and student alert writes", async () => {
    await assertFails(setDoc(doc(anon(), "alerts", "guest-create"), DRAFT_ALERT));
    await assertFails(setDoc(doc(nonAdmin(), "alerts", "student-create"), DRAFT_ALERT));
  });

  it("allows an admin to create a valid draft", async () => {
    await assertSucceeds(setDoc(doc(admin(), "alerts", "draft-create"), DRAFT_ALERT));
  });

  it("allows an admin to create a published alert that already carries verification metadata", async () => {
    await assertSucceeds(setDoc(doc(admin(), "alerts", "published-create"), PUBLISHED_ALERT));
  });

  it("denies publishing an unverified draft", async () => {
    await assertSucceeds(setDoc(doc(admin(), "alerts", "unverified-publish"), DRAFT_ALERT));
    await assertFails(updateDoc(doc(admin(), "alerts", "unverified-publish"), {
      status: "published",
      updatedBy: "admin@jntuh.example",
      updatedAt: serverTimestamp(),
    }));
  });

  it("denies client delete of an alert", async () => {
    await seed(["alerts", "draft-delete"], DRAFT_ALERT);
    await assertFails(deleteDoc(doc(admin(), "alerts", "draft-delete")));
  });

  it("allows an admin to verify a draft, then publish without altering verification", async () => {
    const ref = doc(admin(), "alerts", "verify-then-publish");
    await assertSucceeds(setDoc(ref, DRAFT_ALERT));

    await assertSucceeds(updateDoc(ref, {
      verifiedAt: serverTimestamp(),
      verifiedBy: "admin@jntuh.example",
      updatedBy: "admin@jntuh.example",
      updatedAt: serverTimestamp(),
    }));
    const verified = await getDoc(ref);
    const verifiedAt = verified.data().verifiedAt;
    assert.ok(verifiedAt, "verification timestamp was recorded");
    assert.equal(verified.data().verifiedBy, "admin@jntuh.example");
    assert.equal(verified.data().status, "draft");

    await assertSucceeds(updateDoc(ref, {
      status: "published",
      updatedBy: "admin@jntuh.example",
      updatedAt: serverTimestamp(),
    }));
    const published = await getDoc(ref);
    assert.equal(published.data().status, "published");
    assert.ok(published.data().verifiedAt.isEqual(verifiedAt));
    assert.equal(published.data().verifiedBy, "admin@jntuh.example");
    await assertSucceeds(getDoc(doc(anon(), "alerts", "verify-then-publish")));
  });
});

describe("unrelated collections stay closed", () => {
  it("anonymous users cannot write an unrelated collection", async () => {
    await assertFails(setDoc(doc(anon(), "someoneElsesData", "x"), { hello: "world" }));
  });

  it("admins cannot write an unrelated, unruled collection", async () => {
    await assertFails(setDoc(doc(admin(), "someoneElsesData", "x"), { hello: "world" }));
  });
});
