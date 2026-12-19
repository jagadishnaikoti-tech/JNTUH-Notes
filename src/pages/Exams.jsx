import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Plus } from "lucide-react";
import Footer from "../components/Footer.jsx";
import { YEARS } from "../data/site.js";
import {
  createExam,
  examCountdownLabel,
  formatExamInKolkata,
  isPastExam,
  isUpcomingExam,
  listExams,
  removeExam,
  sortExamsChronologically,
  todayInKolkata,
  updateExam,
} from "../lib/studentData.js";

const EMPTY_FORM = {
  title: "",
  subject: "",
  subjectCode: "",
  examDate: "",
  examTime: "",
  venue: "",
  notes: "",
  folderId: "",
  yearId: "",
};

const SUBJECT_OPTIONS = YEARS.flatMap((year) =>
  year.subjects.map((subject) => ({
    label: subject.label,
    folderId: subject.folderId,
    yearId: year.id,
  }))
);

function matchSubject(label) {
  const needle = String(label || "").trim().toLowerCase();
  if (!needle) return null;
  return (
    SUBJECT_OPTIONS.find((item) => item.label.toLowerCase() === needle) || null
  );
}

export default function Exams() {
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [exams, setExams] = useState([]);
  const [tab, setTab] = useState("upcoming");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingDelete, setPendingDelete] = useState("");
  const [now, setNow] = useState(() => new Date());

  const today = todayInKolkata(now);
  const pastDate = Boolean(form.examDate && form.examDate < today);

  const upcoming = useMemo(
    () => sortExamsChronologically(exams.filter((exam) => isUpcomingExam(exam, now))),
    [exams, now]
  );
  const past = useMemo(
    () =>
      sortExamsChronologically(
        exams.filter((exam) => isPastExam(exam, now)),
        "desc"
      ),
    [exams, now]
  );
  const visible = tab === "past" ? past : upcoming;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  async function reload() {
    setStatus("loading");
    setError("");
    const result = await listExams();
    if (!result.ok) {
      setExams([]);
      setError(result.error || "Could not load your exams.");
      setStatus("error");
      return;
    }
    setExams(result.data || []);
    setStatus("ready");
  }

  useEffect(() => {
    reload();
  }, []);

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId("");
    setFormError("");
  }

  function startEdit(exam) {
    setEditingId(exam.id);
    setForm({
      title: exam.title || "",
      subject: exam.subject || "",
      subjectCode: exam.subjectCode || "",
      examDate: exam.examDate || "",
      examTime: exam.examTime || "",
      venue: exam.venue || "",
      notes: exam.notes || "",
      folderId: exam.folderId || "",
      yearId: exam.yearId || "",
    });
    setFormError("");
    setNotice("");
  }

  function onSubjectChange(value) {
    const matched = matchSubject(value);
    setForm((prev) => ({
      ...prev,
      subject: value,
      folderId: matched?.folderId || "",
      yearId: matched?.yearId || "",
    }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    setNotice("");
    const matched = matchSubject(form.subject);
    const payload = {
      title: form.title,
      subject: form.subject,
      subjectCode: form.subjectCode,
      examDate: form.examDate,
      examTime: form.examTime,
      venue: form.venue,
      notes: form.notes,
      folderId: matched?.folderId || form.folderId || "",
      yearId: matched?.yearId || form.yearId || null,
    };
    const result = editingId
      ? await updateExam(editingId, payload)
      : await createExam(payload);
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error || "Could not save that exam.");
      return;
    }
    const savedPast = isPastExam(payload, new Date());
    resetForm();
    setTab(savedPast ? "past" : "upcoming");
    setNotice(editingId ? "Exam updated." : "Exam saved.");
    await reload();
  }

  async function confirmDelete(examId) {
    setFormError("");
    setNotice("");
    const result = await removeExam(examId);
    if (!result.ok) {
      setFormError(result.error || "Could not delete that exam.");
      return;
    }
    if (editingId === examId) resetForm();
    setPendingDelete("");
    setNotice("Exam deleted.");
    await reload();
  }

  return (
    <main className="page-main exams-page">
      <section className="dash-hero">
        <p className="eyebrow">My learning</p>
        <h1 className="section-title">Exam timetable</h1>
        <p className="section-sub">
          Add your own examination dates. Countdowns use Asia/Kolkata and the
          saved start time. This is your personal timetable, not an official
          JNTUH schedule.
        </p>
        <p className="dash-year-link">
          <Link to="/dashboard">Back to my learning dashboard</Link>
        </p>
      </section>

      <section className="dash-card" aria-labelledby="exam-form-title">
        <div className="dash-card-head">
          <Plus size={18} aria-hidden="true" />
          <h2 id="exam-form-title">{editingId ? "Edit examination" : "Add an examination"}</h2>
        </div>
        <form className="notes-form" onSubmit={onSubmit}>
          <label className="notes-field">
            <span>Exam title</span>
            <input
              type="text"
              value={form.title}
              maxLength={160}
              required
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            />
          </label>
          <label className="notes-field">
            <span>Subject</span>
            <input
              type="text"
              list="exam-subject-options"
              value={form.subject}
              maxLength={80}
              required
              onChange={(e) => onSubjectChange(e.target.value)}
            />
            <datalist id="exam-subject-options">
              {SUBJECT_OPTIONS.map((item) => (
                <option key={`${item.yearId}-${item.folderId}`} value={item.label} />
              ))}
            </datalist>
          </label>
          <label className="notes-field">
            <span>Subject code (optional)</span>
            <input
              type="text"
              value={form.subjectCode}
              maxLength={40}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, subjectCode: e.target.value }))
              }
            />
          </label>
          <div className="exam-datetime">
            <label className="notes-field">
              <span>Examination date</span>
              <input
                type="date"
                value={form.examDate}
                required
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, examDate: e.target.value }))
                }
              />
            </label>
            <label className="notes-field">
              <span>Start time</span>
              <input
                type="time"
                value={form.examTime}
                required
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, examTime: e.target.value }))
                }
              />
            </label>
          </div>
          <label className="notes-field">
            <span>Venue (optional)</span>
            <input
              type="text"
              value={form.venue}
              maxLength={120}
              onChange={(e) => setForm((prev) => ({ ...prev, venue: e.target.value }))}
            />
          </label>
          <label className="notes-field">
            <span>Additional instructions (optional)</span>
            <textarea
              value={form.notes}
              maxLength={500}
              rows={4}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </label>
          {pastDate ? (
            <p className="dash-status" role="status">
              This examination date is in the past. You can still save it for
              your records.
            </p>
          ) : null}
          {formError ? (
            <p className="dash-status dash-status-error" role="alert">
              {formError}
            </p>
          ) : null}
          {notice ? (
            <p className="dash-status" role="status">
              {notice}
            </p>
          ) : null}
          <div className="notes-form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Update exam" : "Save exam"}
            </button>
            {editingId ? (
              <button type="button" className="btn btn-ghost" onClick={resetForm}>
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="dash-card" aria-labelledby="exam-list-title">
        <div className="dash-card-head">
          <CalendarDays size={18} aria-hidden="true" />
          <h2 id="exam-list-title">Your examinations</h2>
        </div>
        <div className="exam-tabs" role="tablist" aria-label="Exam lists">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "upcoming"}
            className={`chip${tab === "upcoming" ? " is-active" : ""}`}
            onClick={() => setTab("upcoming")}
          >
            Upcoming
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "past"}
            className={`chip${tab === "past" ? " is-active" : ""}`}
            onClick={() => setTab("past")}
          >
            Past
          </button>
        </div>

        {status === "loading" ? (
          <p className="dash-status" role="status">
            Loading exams…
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
        {status === "ready" && visible.length === 0 ? (
          <div className="dash-empty">
            <div>
              <h3>{tab === "past" ? "No past exams" : "No upcoming exams"}</h3>
              <p>
                {tab === "past"
                  ? "Completed examinations will move here after their Kolkata date has passed."
                  : "Add an examination above to start the countdown."}
              </p>
            </div>
          </div>
        ) : null}
        {status === "ready" && visible.length > 0 ? (
          <ul className="exam-list">
            {visible.map((exam) => {
              const countdown = examCountdownLabel(exam, now);
              const pastExam = isPastExam(exam, now);
              return (
                <li className="exam-card" key={exam.id}>
                  <div>
                    <p className="dash-row-title">{exam.title}</p>
                    <p className="dash-row-meta">
                      {[
                        exam.subject,
                        exam.subjectCode,
                        formatExamInKolkata(exam.examDate, exam.examTime),
                        exam.venue,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {exam.notes ? <p className="notes-body">{exam.notes}</p> : null}
                    {pastExam ? (
                      <p className="dash-row-missing">This examination is in the past.</p>
                    ) : null}
                  </div>
                  <div className="exam-card-side">
                    <span className={`exam-countdown${pastExam ? " is-past" : ""}`}>
                      {countdown}
                    </span>
                    <div className="notes-item-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => startEdit(exam)}
                      >
                        Edit
                      </button>
                      {pendingDelete === exam.id ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => confirmDelete(exam.id)}
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setPendingDelete("")}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setPendingDelete(exam.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      <Footer />
    </main>
  );
}
