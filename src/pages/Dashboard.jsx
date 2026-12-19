import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookMarked,
  Bookmark,
  CalendarDays,
  Clock3,
  GraduationCap,
  Inbox,
  NotebookPen,
  PlayCircle,
  Timer,
} from "lucide-react";
import Footer from "../components/Footer.jsx";
import PdfViewer from "../components/PdfViewer.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useBookmarks } from "../context/BookmarksContext.jsx";
import { YEARS, getYear } from "../data/site.js";
import {
  catalogSnapshot,
  examCountdownLabel,
  formatExamInKolkata,
  formatPracticeDuration,
  getCatalogFile,
  isUpcomingExam,
  listBookmarks,
  saveAcademicPreferences,
  sortExamsChronologically,
  summarizePracticeSessions,
} from "../lib/studentData.js";
import useStudentDashboard from "../lib/useStudentDashboard.js";

function formatWhen(value) {
  const date = value?.toDate?.();
  if (!date) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function SectionState({ loading, error, empty, emptyTitle, emptyText, children }) {
  if (loading) {
    return (
      <p className="dash-status" role="status">
        Loading…
      </p>
    );
  }
  if (error) {
    return (
      <p className="dash-status dash-status-error" role="alert">
        {error}
      </p>
    );
  }
  if (empty) {
    return (
      <div className="dash-empty">
        <Inbox size={20} aria-hidden="true" />
        <div>
          <h3>{emptyTitle}</h3>
          <p>{emptyText}</p>
        </div>
      </div>
    );
  }
  return children;
}

function ResourceRow({ item, meta }) {
  const snapshot = catalogSnapshot(item.fileId, item);
  const to = snapshot.to;
  return (
    <li className="dash-row">
      <div>
        <p className="dash-row-title">{snapshot.title}</p>
        <p className="dash-row-meta">
          {[snapshot.subject, snapshot.yearName, meta].filter(Boolean).join(" · ")}
        </p>
      </div>
      {to ? (
        <Link className="btn btn-ghost btn-sm" to={to}>
          Open subject
        </Link>
      ) : (
        <span className="dash-row-missing">Subject link unavailable</span>
      )}
    </li>
  );
}

function SavedPdfRow({ item, onPreview, onRemove, removing }) {
  const snapshot = catalogSnapshot(item.fileId, item);
  const catalogFile = getCatalogFile(item.fileId);
  const savedOn = formatWhen(item.createdAt);
  return (
    <li
      className="dash-row"
      data-doc-id={item.fileId || item.id || ""}
      data-doc-title={snapshot.title}
      data-doc-subject={snapshot.subject || ""}
      data-doc-year-id={snapshot.yearId != null ? String(snapshot.yearId) : ""}
    >
      <div>
        <p className="dash-row-title">{snapshot.title}</p>
        <p className="dash-row-meta">
          {[
            snapshot.subject,
            snapshot.yearName,
            savedOn ? `Saved ${savedOn}` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {!catalogFile ? (
          <p className="dash-row-missing">
            This PDF is no longer in the catalog. You can still remove the saved
            item.
          </p>
        ) : null}
      </div>
      <div className="dash-row-actions">
        {catalogFile ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            data-doc-action="view"
            onClick={() => onPreview(catalogFile)}
          >
            Preview
          </button>
        ) : null}
        {snapshot.to ? (
          <Link className="btn btn-ghost btn-sm" to={snapshot.to}>
            Open subject
          </Link>
        ) : (
          <span className="dash-row-missing">Subject link unavailable</span>
        )}
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={removing}
          onClick={() => onRemove(item.fileId || item.id)}
        >
          Remove
        </button>
      </div>
    </li>
  );
}

export default function Dashboard() {
  const { displayName, isAuthenticated } = useAuth();
  const { status, error, data, reload, setData } = useStudentDashboard(isAuthenticated);
  const { remove } = useBookmarks();
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefError, setPrefError] = useState("");
  const [prefNotice, setPrefNotice] = useState("");
  const [preview, setPreview] = useState(null);
  const [savedError, setSavedError] = useState("");
  const [removingId, setRemovingId] = useState("");

  const loading = status === "loading";
  const year = data.preferences.yearId ? getYear(data.preferences.yearId) : null;
  const semester = data.preferences.semester;

  const continueItems = data.activity.slice(0, 4);
  const upcomingExams = useMemo(
    () =>
      sortExamsChronologically(
        data.exams.filter((exam) => isUpcomingExam(exam))
      ),
    [data.exams]
  );
  const nextExam = upcomingExams[0] || null;
  const practiceSummary = useMemo(
    () => summarizePracticeSessions(data.practiceSessions || []),
    [data.practiceSessions]
  );

  const openedCount = data.progress.filter((row) => row.status === "opened").length;
  const doneCount = data.progress.filter((row) => row.status === "done").length;

  async function onSavePreferences(next) {
    setSavingPrefs(true);
    setPrefError("");
    setPrefNotice("");
    const result = await saveAcademicPreferences(next);
    setSavingPrefs(false);
    if (!result.ok) {
      setPrefError(result.error || "Could not save your academic preferences.");
      return;
    }
    setData((prev) => ({
      ...prev,
      preferences: {
        yearId: result.data.yearId ?? next.yearId ?? null,
        semester: result.data.semester ?? next.semester ?? null,
      },
    }));
    setPrefNotice("Academic preferences saved.");
  }

  async function onRemoveBookmark(fileId) {
    setSavedError("");
    setRemovingId(fileId);
    const result = await remove(fileId);
    setRemovingId("");
    if (!result.ok) {
      setSavedError(result.error || "Could not remove that saved PDF.");
      return;
    }
    setData((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((row) => (row.fileId || row.id) !== fileId),
    }));
  }

  const closePreview = useCallback(async () => {
    setPreview(null);
    const result = await listBookmarks();
    if (!result.ok) return;
    setData((prev) => ({
      ...prev,
      bookmarks: result.data || [],
    }));
  }, [setData]);

  return (
    <main className="page-main dash-page">
      <section className="dash-hero">
        <p className="eyebrow">My learning</p>
        <h1 className="section-title">Welcome back, {displayName || "student"}</h1>
        <p className="section-sub">
          Continue from your recent study activity, keep your year and semester
          up to date, and jump back into saved material.
        </p>
      </section>

      {status === "error" ? (
        <div className="error-state" role="alert">
          <h2>Dashboard unavailable</h2>
          <p>{error}</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={reload}>
            Try again
          </button>
        </div>
      ) : (
        <>
      <section className="dash-card" aria-labelledby="dash-profile">
        <div className="dash-card-head">
          <GraduationCap size={18} aria-hidden="true" />
          <h2 id="dash-profile">Academic profile</h2>
        </div>
        <SectionState
          loading={loading}
          error=""
          empty={false}
        >
          <p className="dash-profile-summary">
            {year ? year.name : "Year not selected"}
            {" · "}
            {semester ? `Semester ${semester}` : "Semester not selected"}
          </p>
          <div className="dash-pref-grid">
            <fieldset>
              <legend>Academic year</legend>
              <div className="chip-row">
                {YEARS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`chip${data.preferences.yearId === item.id ? " is-active" : ""}`}
                    aria-pressed={data.preferences.yearId === item.id}
                    disabled={savingPrefs || loading}
                    onClick={() =>
                      onSavePreferences({
                        yearId: item.id,
                        semester: data.preferences.semester,
                      })
                    }
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Semester</legend>
              <div className="chip-row">
                {[1, 2].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`chip${semester === value ? " is-active" : ""}`}
                    aria-pressed={semester === value}
                    disabled={savingPrefs || loading}
                    onClick={() =>
                      onSavePreferences({
                        yearId: data.preferences.yearId,
                        semester: value,
                      })
                    }
                  >
                    Semester {value}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          {year ? (
            <p className="dash-year-link">
              <Link to={`/year/${year.id}`}>Browse {year.name} subjects</Link>
            </p>
          ) : (
            <p className="muted">Choose your year to personalise this dashboard.</p>
          )}
          {prefError ? (
            <p className="dash-status dash-status-error" role="alert">
              {prefError}
            </p>
          ) : null}
          {prefNotice ? (
            <p className="dash-status" role="status">
              {prefNotice}
            </p>
          ) : null}
        </SectionState>
      </section>

      <div className="dash-grid">
        <section className="dash-card" aria-labelledby="dash-continue">
          <div className="dash-card-head">
            <PlayCircle size={18} aria-hidden="true" />
            <h2 id="dash-continue">Continue studying</h2>
          </div>
          <SectionState
            loading={loading}
            error=""
            empty={!loading && continueItems.length === 0}
            emptyTitle="Nothing to continue yet"
            emptyText="Preview or open a subject PDF while signed in, then return here to pick up where you left off."
          >
            <ul className="dash-list">
              {continueItems.map((item) => (
                <ResourceRow
                  key={item.fileId || item.id}
                  item={item}
                  meta={item.action ? `Last action: ${item.action}` : ""}
                />
              ))}
            </ul>
          </SectionState>
        </section>

        <section className="dash-card" aria-labelledby="dash-exams">
          <div className="dash-card-head">
            <CalendarDays size={18} aria-hidden="true" />
            <h2 id="dash-exams">Upcoming exams</h2>
          </div>
          <SectionState
            loading={loading}
            error=""
            empty={!loading && !nextExam}
            emptyTitle="No upcoming exams saved"
            emptyText="Add an examination to see the next subject, start time and countdown. Dates use Asia/Kolkata."
          >
            {nextExam ? (
              <div className="exam-next">
                <p className="dash-row-title">{nextExam.title}</p>
                <p className="dash-row-meta">
                  {[
                    nextExam.subject,
                    nextExam.subjectCode,
                    formatExamInKolkata(nextExam.examDate, nextExam.examTime),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="exam-countdown">{examCountdownLabel(nextExam)}</p>
                {upcomingExams.length > 1 ? (
                  <p className="dash-row-meta">
                    {upcomingExams.length - 1} more upcoming{" "}
                    {upcomingExams.length - 1 === 1 ? "exam" : "exams"}
                  </p>
                ) : null}
              </div>
            ) : null}
          </SectionState>
          {!loading ? (
            <p className="dash-year-link">
              <Link className="btn btn-secondary btn-sm" to="/exams">
                {nextExam ? "View complete timetable" : "Add exam"}
              </Link>
            </p>
          ) : null}
        </section>

        <section className="dash-card" aria-labelledby="dash-recent">
          <div className="dash-card-head">
            <Clock3 size={18} aria-hidden="true" />
            <h2 id="dash-recent">Recently viewed</h2>
          </div>
          <SectionState
            loading={loading}
            error=""
            empty={!loading && data.activity.length === 0}
            emptyTitle="No recent activity"
            emptyText="Your latest signed-in PDF previews, opens and downloads will show here with subject and time."
          >
            <ul className="dash-list">
              {data.activity.slice(0, 8).map((item) => (
                <ResourceRow
                  key={`recent-${item.fileId || item.id}`}
                  item={item}
                  meta={formatWhen(item.viewedAt)}
                />
              ))}
            </ul>
          </SectionState>
        </section>

        <section className="dash-card" aria-labelledby="dash-progress">
          <div className="dash-card-head">
            <BookMarked size={18} aria-hidden="true" />
            <h2 id="dash-progress">Study progress</h2>
          </div>
          <SectionState
            loading={loading}
            error=""
            empty={!loading && data.progress.length === 0}
            emptyTitle="No progress recorded yet"
            emptyText="Progress is counted only from saved study records. Opening a PDF does not mark it complete. Opened and done counts will appear here when that data exists."
          >
            <div className="dash-progress-stats">
              <p>
                <strong>{openedCount}</strong>
                <span>Opened</span>
              </p>
              <p>
                <strong>{doneCount}</strong>
                <span>Marked done</span>
              </p>
            </div>
            <ul className="dash-list">
              {data.progress.slice(0, 6).map((item) => (
                <ResourceRow
                  key={`progress-${item.fileId || item.id}`}
                  item={item}
                  meta={item.status === "done" ? "Marked done" : "Opened"}
                />
              ))}
            </ul>
          </SectionState>
        </section>

        <section className="dash-card dash-card-wide" aria-labelledby="dash-saved">
          <div className="dash-card-head">
            <Bookmark size={18} aria-hidden="true" />
            <h2 id="dash-saved">Saved PDFs</h2>
          </div>
          {savedError ? (
            <p className="dash-status dash-status-error" role="alert">
              {savedError}
            </p>
          ) : null}
          <SectionState
            loading={loading}
            error=""
            empty={!loading && data.bookmarks.length === 0}
            emptyTitle="No saved PDFs yet"
            emptyText="Use Save PDF on a subject, search result, question set or preview, then return here to reopen it."
          >
            <ul className="dash-list">
              {data.bookmarks.map((item) => (
                <SavedPdfRow
                  key={`saved-${item.fileId || item.id}`}
                  item={item}
                  onPreview={setPreview}
                  onRemove={onRemoveBookmark}
                  removing={removingId === (item.fileId || item.id)}
                />
              ))}
            </ul>
          </SectionState>
        </section>

        <section className="dash-card" aria-labelledby="dash-practice">
          <div className="dash-card-head">
            <Timer size={18} aria-hidden="true" />
            <h2 id="dash-practice">Practice Arena</h2>
          </div>
          <SectionState
            loading={loading}
            error=""
            empty={!loading && practiceSummary.sessionCount === 0}
            emptyTitle="No practice sessions yet"
            emptyText="Start a previous-year paper to record time spent. Scores are not calculated for PDF papers."
          >
            {practiceSummary.latest ? (
              <div className="exam-next">
                <p className="dash-row-title">{practiceSummary.latest.title}</p>
                <p className="dash-row-meta">
                  {[
                    practiceSummary.latest.subject,
                    practiceSummary.latest.status === "in-progress"
                      ? "In progress"
                      : practiceSummary.latest.status === "abandoned"
                        ? "Abandoned"
                        : "Completed",
                    practiceSummary.latest.durationSec != null
                      ? formatPracticeDuration(practiceSummary.latest.durationSec)
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="dash-row-meta">
                  {practiceSummary.sessionCount}{" "}
                  {practiceSummary.sessionCount === 1 ? "session" : "sessions"}
                  {" · "}
                  {formatPracticeDuration(practiceSummary.totalPracticeSec)} total
                  practice time
                </p>
              </div>
            ) : null}
          </SectionState>
          {!loading ? (
            <p className="dash-year-link">
              <Link className="btn btn-secondary btn-sm" to="/practice">
                {practiceSummary.inProgress
                  ? "Resume Practice Arena"
                  : "Open Practice Arena"}
              </Link>
            </p>
          ) : null}
        </section>

        <section className="dash-card dash-card-wide" aria-labelledby="dash-notes">
          <div className="dash-card-head">
            <NotebookPen size={18} aria-hidden="true" />
            <h2 id="dash-notes">Personal notes</h2>
          </div>
          <p className="dash-status">
            Create, edit and search private notes. You can attach a note to a PDF
            and enter a page number yourself.
          </p>
          <p className="dash-year-link">
            <Link className="btn btn-secondary btn-sm" to="/notes">
              Open personal notes
            </Link>
          </p>
        </section>
      </div>
        </>
      )}

      {preview ? (
        <PdfViewer file={preview} onClose={closePreview} />
      ) : null}

      <Footer />
    </main>
  );
}
