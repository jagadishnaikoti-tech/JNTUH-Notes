import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Timer } from "lucide-react";
import Footer from "../components/Footer.jsx";
import PdfViewer from "../components/PdfViewer.jsx";
import {
  PRACTICE_DURATIONS_MIN,
  catalogSnapshot,
  formatPracticeDuration,
  getCatalogFile,
  listPracticeSessions,
  listPyqPapers,
  startPracticeSession,
  summarizePracticeSessions,
  timestampToDate,
} from "../lib/studentData.js";

const PAPERS = listPyqPapers();

function formatWhen(value) {
  const date = timestampToDate(value);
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

function statusLabel(session) {
  if (session.status === "in-progress") return "In progress";
  if (session.status === "abandoned") return "Abandoned";
  if (session.selfAssessment === "incomplete") return "Not attempted completely";
  if (session.selfAssessment === "partial") return "Partially completed";
  if (session.selfAssessment === "completed") return "Completed";
  return "Completed";
}

export default function Practice() {
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [sessions, setSessions] = useState([]);
  const [yearFilter, setYearFilter] = useState("all");
  const [durationMin, setDurationMin] = useState(60);
  const [startingId, setStartingId] = useState("");
  const [startError, setStartError] = useState("");
  const [preview, setPreview] = useState(null);

  const summary = useMemo(() => summarizePracticeSessions(sessions), [sessions]);
  const papers = useMemo(
    () =>
      yearFilter === "all"
        ? PAPERS
        : PAPERS.filter((paper) => String(paper.yearId) === yearFilter),
    [yearFilter]
  );

  async function reload() {
    setStatus("loading");
    setError("");
    const result = await listPracticeSessions();
    if (!result.ok) {
      setSessions([]);
      setError(result.error || "Could not load your practice history.");
      setStatus("error");
      return;
    }
    setSessions(result.data || []);
    setStatus("ready");
  }

  useEffect(() => {
    reload();
  }, []);

  async function onStart(paper) {
    setStartError("");
    setStartingId(paper.fileId);
    const result = await startPracticeSession({
      fileId: paper.fileId,
      title: paper.title,
      yearId: paper.yearId,
      subject: paper.subject,
      durationMin,
    });
    setStartingId("");
    if (!result.ok) {
      setStartError(result.error || "Could not start that practice session.");
      if (result.code === "session-active" && result.data?.id) {
        await reload();
      }
      return;
    }
    navigate(`/practice/session/${result.data.id}`);
  }

  function openHistoryPaper(session) {
    const file = getCatalogFile(session.fileId);
    if (file) setPreview(file);
  }

  return (
    <main className="page-main practice-page">
      <section className="dash-hero">
        <p className="eyebrow">My learning</p>
        <h1 className="section-title">PYQ Practice Arena</h1>
        <p className="section-sub">
          Practise real previous-year papers from the JNTUH Notes catalog. These
          papers are PDFs, so the arena times your attempt and stores your own
          completion note. It does not mark answers or calculate a score.
        </p>
        <p className="dash-year-link">
          <Link to="/dashboard">Back to my learning dashboard</Link>
        </p>
      </section>

      {summary.inProgress ? (
        <section className="dash-card" aria-labelledby="practice-resume-title">
          <div className="dash-card-head">
            <Timer size={18} aria-hidden="true" />
            <h2 id="practice-resume-title">Practice in progress</h2>
          </div>
          <p className="dash-row-title">{summary.inProgress.title}</p>
          <p className="dash-row-meta">
            {[summary.inProgress.subject, formatWhen(summary.inProgress.startedAt)]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="dash-year-link">
            <Link
              className="btn btn-primary btn-sm"
              to={`/practice/session/${summary.inProgress.id}`}
            >
              Resume practice
            </Link>
          </p>
        </section>
      ) : null}

      <section className="dash-card" aria-labelledby="practice-papers-title">
        <div className="dash-card-head">
          <FileText size={18} aria-hidden="true" />
          <h2 id="practice-papers-title">Available previous-year papers</h2>
        </div>
        <div className="practice-toolbar">
          <label className="notes-field">
            <span>Practice duration</span>
            <select
              value={durationMin}
              onChange={(event) => setDurationMin(Number(event.target.value))}
            >
              {PRACTICE_DURATIONS_MIN.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} minutes
                </option>
              ))}
            </select>
          </label>
          <div className="exam-tabs" role="tablist" aria-label="Filter papers by year">
            {["all", "1", "2", "3", "4"].map((year) => (
              <button
                key={year}
                type="button"
                role="tab"
                aria-selected={yearFilter === year}
                className={`chip${yearFilter === year ? " is-active" : ""}`}
                onClick={() => setYearFilter(year)}
              >
                {year === "all" ? "All years" : `${year}${year === "1" ? "st" : year === "2" ? "nd" : year === "3" ? "rd" : "th"} Year`}
              </button>
            ))}
          </div>
        </div>
        {startError ? (
          <p className="dash-status dash-status-error" role="alert">
            {startError}
          </p>
        ) : null}
        {papers.length === 0 ? (
          <div className="dash-empty">
            <div>
              <h3>No papers in this year</h3>
              <p>Choose another year to see catalogued previous-year papers.</p>
            </div>
          </div>
        ) : (
          <ul className="practice-paper-list">
            {papers.map((paper) => (
              <li
                className="exam-card"
                key={paper.fileId}
                data-doc-id={paper.fileId}
                data-doc-title={paper.title}
                data-doc-subject={paper.subject || ""}
                data-doc-year-id={paper.yearId != null ? String(paper.yearId) : ""}
              >
                <div>
                  <p className="dash-row-title">{paper.title}</p>
                  <p className="dash-row-meta">
                    {[paper.subject, paper.year, paper.ext?.toUpperCase()]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="exam-card-side">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    data-doc-action="view"
                    onClick={() => setPreview(paper)}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={Boolean(startingId) || Boolean(summary.inProgress)}
                    onClick={() => onStart(paper)}
                  >
                    {startingId === paper.fileId ? "Starting…" : "Start Practice"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="dash-card" aria-labelledby="practice-history-title">
        <div className="dash-card-head">
          <Timer size={18} aria-hidden="true" />
          <h2 id="practice-history-title">Practice history</h2>
        </div>
        {status === "loading" ? (
          <p className="dash-status" role="status">
            Loading practice history…
          </p>
        ) : null}
        {status === "error" ? (
          <div className="error-state" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={reload}>
              Try again
            </button>
          </div>
        ) : null}
        {status === "ready" && sessions.length === 0 ? (
          <div className="dash-empty">
            <div>
              <h3>No practice sessions yet</h3>
              <p>Start a previous-year paper above to record your first attempt.</p>
            </div>
          </div>
        ) : null}
        {status === "ready" && sessions.length > 0 ? (
          <ul className="practice-paper-list">
            {sessions.map((session) => {
              const snapshot = catalogSnapshot(session.fileId, session);
              const catalogFile = getCatalogFile(session.fileId);
              return (
                <li
                  className="exam-card"
                  key={session.id}
                  data-doc-id={session.fileId || ""}
                  data-doc-title={snapshot.title || session.title || ""}
                  data-doc-subject={session.subject || snapshot.subject || ""}
                  data-doc-year-id={session.yearId != null ? String(session.yearId) : ""}
                >
                  <div>
                    <p className="dash-row-title">{snapshot.title || session.title}</p>
                    <p className="dash-row-meta">
                      {[
                        session.subject || snapshot.subject,
                        formatWhen(session.startedAt),
                        session.durationSec != null
                          ? formatPracticeDuration(session.durationSec)
                          : "In progress",
                        statusLabel(session),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {!catalogFile ? (
                      <p className="dash-row-missing">
                        This paper is no longer in the catalog.
                      </p>
                    ) : null}
                  </div>
                  <div className="exam-card-side">
                    {session.status === "in-progress" ? (
                      <Link
                        className="btn btn-primary btn-sm"
                        to={`/practice/session/${session.id}`}
                      >
                        Resume
                      </Link>
                    ) : null}
                    {catalogFile ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        data-doc-action="view"
                        onClick={() => openHistoryPaper(session)}
                      >
                        Reopen PDF
                      </button>
                    ) : snapshot.to ? (
                      <Link className="btn btn-ghost btn-sm" to={snapshot.to}>
                        Open subject
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      {preview ? <PdfViewer file={preview} onClose={() => setPreview(null)} /> : null}
      <Footer />
    </main>
  );
}
