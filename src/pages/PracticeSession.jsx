import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Timer } from "lucide-react";
import AuthDownloadLink from "../components/AuthDownloadLink.jsx";
import Footer from "../components/Footer.jsx";
import PdfViewer from "../components/PdfViewer.jsx";
import {
  catalogSnapshot,
  elapsedPracticeSec,
  finishPracticeSession,
  formatPracticeClock,
  formatPracticeDuration,
  getCatalogFile,
  getPracticeSession,
  remainingPracticeSec,
} from "../lib/studentData.js";

const ASSESSMENTS = [
  { id: "incomplete", label: "Not attempted completely" },
  { id: "partial", label: "Partially completed" },
  { id: "completed", label: "Completed" },
];

function statusLabel(session) {
  if (session.status === "abandoned") return "Abandoned";
  if (session.selfAssessment === "incomplete") return "Not attempted completely";
  if (session.selfAssessment === "partial") return "Partially completed";
  if (session.selfAssessment === "completed") return "Completed";
  return session.status === "completed" ? "Completed" : "In progress";
}

export default function PracticeSession() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [session, setSession] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [assessment, setAssessment] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [preview, setPreview] = useState(null);

  const catalogFile = session ? getCatalogFile(session.fileId) : null;
  const snapshot = session ? catalogSnapshot(session.fileId, session) : null;
  const elapsed = session ? elapsedPracticeSec(session, now) : 0;
  const remaining = session ? remainingPracticeSec(session, now) : null;
  const inProgress = session?.status === "in-progress";
  const timeUp = inProgress && remaining === 0;

  const previewFile = useMemo(() => {
    if (catalogFile) return catalogFile;
    if (!session) return null;
    return {
      fileId: session.fileId,
      title: session.title,
      subject: session.subject,
    };
  }, [catalogFile, session]);

  async function reload() {
    setStatus("loading");
    setError("");
    const result = await getPracticeSession(sessionId);
    if (!result.ok) {
      setSession(null);
      setError(result.error || "Could not load that practice session.");
      setStatus("error");
      return;
    }
    if (!result.data) {
      setSession(null);
      setError("That practice session was not found.");
      setStatus("error");
      return;
    }
    setSession(result.data);
    setStatus("ready");
  }

  useEffect(() => {
    reload();
  }, [sessionId]);

  useEffect(() => {
    if (!inProgress) return undefined;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [inProgress]);

  async function finish(nextStatus) {
    if (!session || saving) return;
    setSaving(true);
    setActionError("");
    const result = await finishPracticeSession(session.id, {
      status: nextStatus,
      selfAssessment: nextStatus === "completed" ? assessment || null : null,
    });
    setSaving(false);
    if (!result.ok) {
      setActionError(result.error || "Could not save that practice session.");
      return;
    }
    setSession(result.data);
    setConfirmFinish(false);
    setConfirmAbandon(false);
  }

  return (
    <main className="page-main practice-workspace">
      <section className="dash-hero">
        <p className="eyebrow">Practice workspace</p>
        <h1 className="section-title">{session?.title || "Practice session"}</h1>
        <p className="section-sub">
          Attempt the paper yourself from the PDF. JNTUH Notes does not read
          your answers and does not calculate marks.
        </p>
        <p className="dash-year-link">
          <Link to="/practice">Back to Practice Arena</Link>
        </p>
      </section>

      {status === "loading" ? (
        <p className="dash-status" role="status">
          Loading practice session…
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

      {status === "ready" && session ? (
        <>
          <section className="dash-card practice-timer-card" aria-labelledby="practice-timer-title">
            <div className="dash-card-head">
              <Timer size={18} aria-hidden="true" />
              <h2 id="practice-timer-title">Timer</h2>
            </div>
            <p className="practice-clock" aria-live="polite">
              {remaining != null && inProgress
                ? formatPracticeClock(remaining)
                : formatPracticeClock(elapsed)}
            </p>
            <p className="dash-row-meta">
              {[
                session.subject || snapshot?.subject,
                snapshot?.yearName,
                session.plannedDurationSec
                  ? `Planned ${formatPracticeDuration(session.plannedDurationSec)}`
                  : "",
                `Elapsed ${formatPracticeDuration(elapsed)}`,
                statusLabel(session),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {timeUp ? (
              <p className="dash-status" role="status">
                The planned practice time is up. Finish when you are ready. This
                session stays in progress until you finish or abandon it.
              </p>
            ) : null}
            <p className="dash-status">
              Answers are attempted independently on the PDF. There is no
              automatic scoring for these papers.
            </p>
          </section>

          <section
            className="dash-card"
            aria-labelledby="practice-paper-title"
            data-doc-id={session.fileId || ""}
            data-doc-title={session.title || ""}
            data-doc-subject={session.subject || snapshot?.subject || ""}
            data-doc-year-id={session.yearId != null ? String(session.yearId) : ""}
          >
            <div className="dash-card-head">
              <h2 id="practice-paper-title">Question paper</h2>
            </div>
            {previewFile?.fileId ? (
              <>
                <div className="practice-paper-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    data-doc-action="view"
                    onClick={() => setPreview(previewFile)}
                  >
                    Open preview
                  </button>
                  {catalogFile?.url ? (
                    <a
                      className="btn btn-ghost btn-sm"
                      href={catalogFile.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-doc-action="open"
                    >
                      Open PDF
                      <span className="sr-only"> (opens in new tab)</span>
                    </a>
                  ) : null}
                  {catalogFile?.downloadUrl || catalogFile?.url ? (
                    <AuthDownloadLink
                      href={catalogFile.downloadUrl || catalogFile.url}
                      fileId={catalogFile.fileId}
                      title={catalogFile.title}
                      className="btn btn-primary btn-sm"
                    />
                  ) : null}
                </div>
                <iframe
                  className="practice-frame"
                  src={`https://drive.google.com/file/d/${previewFile.fileId}/preview`}
                  title={`Practice paper: ${session.title}`}
                />
              </>
            ) : (
              <p className="dash-row-missing">
                This paper is no longer in the catalog, so the PDF cannot be
                reopened here.
              </p>
            )}
          </section>

          {inProgress ? (
            <section className="dash-card" aria-labelledby="practice-finish-title">
              <div className="dash-card-head">
                <h2 id="practice-finish-title">Finish practice</h2>
              </div>
              {actionError ? (
                <p className="dash-status dash-status-error" role="alert">
                  {actionError}
                </p>
              ) : null}
              {!confirmFinish && !confirmAbandon ? (
                <div className="notes-form-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setConfirmFinish(true)}
                  >
                    Finish Practice
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setConfirmAbandon(true)}
                  >
                    Abandon session
                  </button>
                </div>
              ) : null}
              {confirmFinish ? (
                <div className="practice-finish-panel">
                  <p>Finish this practice session and save the elapsed time?</p>
                  <fieldset className="practice-assess">
                    <legend>Self-assessment (optional)</legend>
                    {ASSESSMENTS.map((item) => (
                      <label key={item.id}>
                        <input
                          type="radio"
                          name="self-assessment"
                          value={item.id}
                          checked={assessment === item.id}
                          onChange={() => setAssessment(item.id)}
                        />
                        {item.label}
                      </label>
                    ))}
                  </fieldset>
                  <div className="notes-form-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={saving}
                      onClick={() => finish("completed")}
                    >
                      {saving ? "Saving…" : "Confirm finish"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={saving}
                      onClick={() => setConfirmFinish(false)}
                    >
                      Keep practising
                    </button>
                  </div>
                </div>
              ) : null}
              {confirmAbandon ? (
                <div className="practice-finish-panel">
                  <p>
                    Abandon this session? It will stay in your history as
                    abandoned, not completed.
                  </p>
                  <div className="notes-form-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={saving}
                      onClick={() => finish("abandoned")}
                    >
                      {saving ? "Saving…" : "Confirm abandon"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={saving}
                      onClick={() => setConfirmAbandon(false)}
                    >
                      Keep practising
                    </button>
                  </div>
                </div>
              ) : null}
            </section>
          ) : (
            <section className="dash-card" aria-labelledby="practice-summary-title">
              <div className="dash-card-head">
                <h2 id="practice-summary-title">Session summary</h2>
              </div>
              <p className="dash-row-title">{session.title}</p>
              <p className="dash-row-meta">
                {[
                  session.subject,
                  statusLabel(session),
                  session.durationSec != null
                    ? formatPracticeDuration(session.durationSec)
                    : formatPracticeDuration(elapsed),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="dash-status">
                This summary records your attempt only. No marks were calculated.
              </p>
              <div className="notes-form-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate("/practice")}
                >
                  Back to history
                </button>
              </div>
            </section>
          )}
        </>
      ) : null}

      {preview ? <PdfViewer file={preview} onClose={() => setPreview(null)} /> : null}
      <Footer />
    </main>
  );
}
