// ---------------------------------------------------------------------------
// Asia/Kolkata calendar helpers for student examination schedules.
//
// India Standard Time is UTC+05:30 with no daylight-saving changes. Exam dates
// are stored as calendar values in that zone (`YYYY-MM-DD` + optional `HH:mm`)
// and converted to a UTC instant (`startsAt`) without using the browser's local
// timezone. Never parse `YYYY-MM-DD` with `new Date('YYYY-MM-DD')` — that is
// treated as UTC midnight and shifts the Indian calendar day.
// ---------------------------------------------------------------------------

export const STUDENT_TIME_ZONE = "Asia/Kolkata";
export const KOLKATA_OFFSET_MINUTES = 5 * 60 + 30;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})$/;

function pad(value) {
  return String(value).padStart(2, "0");
}

function kolkataParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: STUDENT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type) => parts.find((part) => part.type === type)?.value || "";
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
  };
}

/** Today's calendar date in Asia/Kolkata as `YYYY-MM-DD`. */
export function todayInKolkata(now = new Date()) {
  const parts = kolkataParts(now);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function isExamDate(value) {
  const match = DATE_RE.exec(String(value || ""));
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

export function isExamTime(value) {
  if (value == null || value === "") return true;
  const match = TIME_RE.exec(String(value));
  if (!match) return false;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

/**
 * Convert an Asia/Kolkata calendar date/time into a UTC Date.
 * Missing time defaults to 00:00 IST so date-only exams still have a stable instant.
 */
export function kolkataDateTimeToUtcDate(examDate, examTime = "") {
  if (!isExamDate(examDate) || !isExamTime(examTime)) return null;
  const [, year, month, day] = DATE_RE.exec(examDate);
  const timeMatch = examTime ? TIME_RE.exec(examTime) : null;
  const hour = timeMatch ? Number(timeMatch[1]) : 0;
  const minute = timeMatch ? Number(timeMatch[2]) : 0;
  const utcMs =
    Date.UTC(Number(year), Number(month) - 1, Number(day), hour, minute) -
    KOLKATA_OFFSET_MINUTES * 60 * 1000;
  return new Date(utcMs);
}

/** Whole calendar days from today (Kolkata) until `examDate`. Negative if past. */
export function daysUntilExam(examDate, now = new Date()) {
  if (!isExamDate(examDate)) return null;
  const today = todayInKolkata(now);
  const start = kolkataDateTimeToUtcDate(today, "00:00");
  const target = kolkataDateTimeToUtcDate(examDate, "00:00");
  if (!start || !target) return null;
  return Math.round((target.getTime() - start.getTime()) / 86400000);
}

export function formatExamInKolkata(examDate, examTime = "") {
  const instant = kolkataDateTimeToUtcDate(examDate, examTime || "00:00");
  if (!instant) return "";
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: STUDENT_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(instant);
  if (!examTime) return dateLabel;
  const timeLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: STUDENT_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(instant);
  return `${dateLabel}, ${timeLabel}`;
}

export function normalizeExamTime(value) {
  if (value == null) return "";
  const raw = String(value).trim();
  if (!raw) return "";
  const match = TIME_RE.exec(raw);
  if (!match) return raw;
  return `${pad(match[1])}:${pad(match[2])}`;
}

/** UTC instant for an exam, preferring the stored `startsAt` timestamp. */
export function examStartInstant(exam) {
  if (exam?.startsAt?.toDate) return exam.startsAt.toDate();
  if (exam?.startsAt instanceof Date) return exam.startsAt;
  if (typeof exam?.startsAt?.seconds === "number") {
    return new Date(exam.startsAt.seconds * 1000);
  }
  return kolkataDateTimeToUtcDate(exam?.examDate, exam?.examTime || "");
}

/** Past once the Asia/Kolkata calendar date is before today. */
export function isPastExam(exam, now = new Date()) {
  if (!isExamDate(exam?.examDate)) return false;
  return exam.examDate < todayInKolkata(now);
}

export function isUpcomingExam(exam, now = new Date()) {
  return isExamDate(exam?.examDate) && !isPastExam(exam, now);
}

/**
 * Countdown label in Asia/Kolkata.
 * Calendar-day labels use the stored exam date. "Exam started" uses the UTC
 * `startsAt` instant so a 10:00 IST exam does not stay "Today" after it begins.
 */
export function examCountdownLabel(exam, now = new Date()) {
  const start = examStartInstant(exam);
  if (!start || !isExamDate(exam?.examDate)) return "";
  if (isPastExam(exam, now)) return "Exam completed";
  if (now.getTime() >= start.getTime()) return "Exam started";
  const days = daysUntilExam(exam.examDate, now);
  if (days == null) return "";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days > 1) return `${days} days remaining`;
  return "Exam completed";
}

export function sortExamsChronologically(exams, direction = "asc") {
  const sign = direction === "desc" ? -1 : 1;
  return [...(exams || [])].sort((a, b) => {
    const dateCmp = String(a.examDate || "").localeCompare(String(b.examDate || ""));
    if (dateCmp) return dateCmp * sign;
    return String(a.examTime || "").localeCompare(String(b.examTime || "")) * sign;
  });
}
