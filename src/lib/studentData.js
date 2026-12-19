// Barrel for Student Experience 2.0 data services. UI screens should import
// from here rather than talking to Firestore directly.

export {
  STUDENT_TIME_ZONE,
  todayInKolkata,
  daysUntilExam,
  formatExamInKolkata,
  kolkataDateTimeToUtcDate,
  examStartInstant,
  isPastExam,
  isUpcomingExam,
  examCountdownLabel,
  sortExamsChronologically,
} from "./studentTime.js";

export { getStudentContext } from "./studentDb.js";

export {
  listBookmarks,
  getBookmark,
  saveBookmark,
  removeBookmark,
} from "./studentBookmarks.js";

export {
  listNotes,
  getNote,
  createNote,
  updateNote,
  removeNote,
} from "./studentNotes.js";

export {
  listExams,
  getExam,
  createExam,
  updateExam,
  removeExam,
} from "./studentExams.js";

export {
  listProgress,
  getProgress,
  saveProgress,
  removeProgress,
} from "./studentProgress.js";

export {
  listPracticeSessions,
  getPracticeSession,
  getActivePracticeSession,
  startPracticeSession,
  finishPracticeSession,
  removePracticeSession,
} from "./studentPractice.js";

export {
  PRACTICE_DURATIONS_MIN,
  elapsedPracticeSec,
  remainingPracticeSec,
  formatPracticeDuration,
  formatPracticeClock,
  plannedDurationFromMinutes,
  summarizePracticeSessions,
  timestampToDate,
} from "./practiceTimer.js";

export { listPyqPapers, getPyqPaper, isPyqRecord } from "./pyqCatalog.js";

export {
  listActivity,
  recordActivity,
  removeActivity,
} from "./studentActivity.js";

export {
  loadAcademicPreferences,
  saveAcademicPreferences,
} from "./studentPreferences.js";

export {
  getCatalogFile,
  subjectRouteForFile,
  catalogSnapshot,
  bookmarkInputFromResource,
  searchCatalogFiles,
} from "./studentCatalog.js";
