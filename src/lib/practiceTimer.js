// Practice timers derive elapsed time from persisted timestamps.
// The interval only refreshes the display; it is not the source of duration.

export const PRACTICE_DURATIONS_MIN = [30, 45, 60, 90, 120, 180];
export const MAX_PRACTICE_SEC = 86400;

export function timestampToDate(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value.seconds === "number") return new Date(value.seconds * 1000);
  return null;
}

export function clampDurationSec(value) {
  const duration = Number(value);
  if (!Number.isFinite(duration)) return 0;
  return Math.max(0, Math.min(MAX_PRACTICE_SEC, Math.round(duration)));
}

export function elapsedPracticeSec(session, now = new Date()) {
  const start = timestampToDate(session?.startedAt);
  if (!start) return 0;
  const end = timestampToDate(session?.endedAt) || now;
  return clampDurationSec((end.getTime() - start.getTime()) / 1000);
}

export function remainingPracticeSec(session, now = new Date()) {
  const planned = Number(session?.plannedDurationSec);
  if (!Number.isFinite(planned) || planned <= 0) return null;
  if (session?.status && session.status !== "in-progress") return 0;
  return Math.max(0, planned - elapsedPracticeSec(session, now));
}

export function formatPracticeDuration(totalSec) {
  const seconds = clampDurationSec(totalSec);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(rest).padStart(2, "0")}s`;
  }
  return `${rest}s`;
}

export function formatPracticeClock(totalSec) {
  const seconds = clampDurationSec(totalSec);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

export function plannedDurationFromMinutes(minutes) {
  const value = Number(minutes);
  if (!PRACTICE_DURATIONS_MIN.includes(value)) return null;
  return value * 60;
}

export function summarizePracticeSessions(sessions = []) {
  const rows = Array.isArray(sessions) ? sessions : [];
  const finished = rows.filter(
    (session) => session.status === "completed" || session.status === "abandoned"
  );
  const totalPracticeSec = finished.reduce(
    (sum, session) => sum + clampDurationSec(session.durationSec || 0),
    0
  );
  return {
    sessionCount: rows.length,
    finishedCount: finished.length,
    inProgress: rows.find((session) => session.status === "in-progress") || null,
    latest: rows[0] || null,
    totalPracticeSec,
  };
}
