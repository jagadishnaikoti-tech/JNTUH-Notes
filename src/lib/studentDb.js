// ---------------------------------------------------------------------------
// Shared Firestore access for student-owned records.
//
// Every helper resolves the signed-in Firebase Auth uid itself. Callers never
// pass a uid, so a UI bug cannot write into another student's path. Rules still
// enforce ownership; this module only prevents unauthenticated client writes
// and keeps loading / error results consistent for later screens.
// ---------------------------------------------------------------------------

import { getFirebaseApp, loadAuth, loadFirestore, isFirebaseConfigured } from "./firebase.js";

export const USERS_COLLECTION = "users";

export function studentOk(data) {
  return { ok: true, data, error: null, code: null };
}

export function studentFail(code, error) {
  return { ok: false, data: null, error, code };
}

export function clipText(value, maxLen) {
  return String(value ?? "").trim().slice(0, maxLen);
}

export function optionalYearId(value) {
  if (value == null || value === "") return null;
  const year = Number(value);
  return Number.isInteger(year) && year >= 1 && year <= 4 ? year : null;
}

export function isResourceId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{20,64}$/.test(value);
}

export function isSafeDocId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,128}$/.test(value);
}

function mapFirestoreError(err, fallback) {
  const code = err?.code || "unknown";
  if (code === "permission-denied") {
    return studentFail("permission-denied", "You do not have access to that record.");
  }
  if (code === "unauthenticated") {
    return studentFail("unauthenticated", "Sign in to manage your study data.");
  }
  return studentFail(code, fallback);
}

/** Resolve the current student session and Firestore handle. */
export async function getStudentContext() {
  if (!isFirebaseConfigured) {
    return studentFail("unconfigured", "Student data is unavailable right now.");
  }

  try {
    const app = await getFirebaseApp();
    if (!app) {
      return studentFail("unconfigured", "Student data is unavailable right now.");
    }

    const { getAuth } = await loadAuth();
    const user = getAuth(app).currentUser;
    if (!user?.uid) {
      return studentFail("unauthenticated", "Sign in to manage your study data.");
    }

    const { getFirestore } = await loadFirestore();
    return studentOk({
      uid: user.uid,
      db: getFirestore(app),
    });
  } catch (err) {
    return mapFirestoreError(err, "Could not reach your study data.");
  }
}

export async function studentCollection(name) {
  const ctx = await getStudentContext();
  if (!ctx.ok) return ctx;
  const { collection } = await loadFirestore();
  return studentOk({
    uid: ctx.data.uid,
    db: ctx.data.db,
    ref: collection(ctx.data.db, USERS_COLLECTION, ctx.data.uid, name),
  });
}

export async function studentDoc(name, id) {
  const ctx = await getStudentContext();
  if (!ctx.ok) return ctx;
  const { doc } = await loadFirestore();
  return studentOk({
    uid: ctx.data.uid,
    db: ctx.data.db,
    ref: doc(ctx.data.db, USERS_COLLECTION, ctx.data.uid, name, id),
  });
}

export async function readStudentDoc(name, id) {
  const target = await studentDoc(name, id);
  if (!target.ok) return target;
  try {
    const { getDoc } = await loadFirestore();
    const snapshot = await getDoc(target.data.ref);
    return studentOk(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null);
  } catch (err) {
    return mapFirestoreError(err, "Could not load that record.");
  }
}

export async function listStudentDocs(name, sortFn) {
  const target = await studentCollection(name);
  if (!target.ok) return target;
  try {
    const { getDocs } = await loadFirestore();
    const snapshot = await getDocs(target.data.ref);
    const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    return studentOk(typeof sortFn === "function" ? rows.sort(sortFn) : rows);
  } catch (err) {
    return mapFirestoreError(err, "Could not load your records.");
  }
}

export async function writeStudentDoc(name, id, data, { merge = false } = {}) {
  const target = await studentDoc(name, id);
  if (!target.ok) return target;
  try {
    const { setDoc } = await loadFirestore();
    await setDoc(target.data.ref, data, merge ? { merge: true } : undefined);
    return studentOk({ id, ...data });
  } catch (err) {
    return mapFirestoreError(err, "Could not save that record.");
  }
}

export async function updateStudentDoc(name, id, data) {
  const target = await studentDoc(name, id);
  if (!target.ok) return target;
  try {
    const { updateDoc } = await loadFirestore();
    await updateDoc(target.data.ref, data);
    return studentOk({ id, ...data });
  } catch (err) {
    return mapFirestoreError(err, "Could not update that record.");
  }
}

export async function deleteStudentDoc(name, id) {
  const target = await studentDoc(name, id);
  if (!target.ok) return target;
  try {
    const { deleteDoc } = await loadFirestore();
    await deleteDoc(target.data.ref);
    return studentOk({ id });
  } catch (err) {
    return mapFirestoreError(err, "Could not delete that record.");
  }
}

export async function serverTimestamp() {
  const { serverTimestamp: stamp } = await loadFirestore();
  return stamp();
}
