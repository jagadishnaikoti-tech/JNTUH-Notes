import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  BookOpenCheck,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Landmark,
  LoaderCircle,
  ShieldCheck,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import Footer from "../components/Footer.jsx";
import { LINKS } from "../data/site.js";

const PROGRAMMES = [
  "B.Tech",
  "B.Pharmacy",
  "MBA",
  "MCA",
  "M.Tech",
  "M.Pharmacy",
  "B.Tech (CCC)",
  "Other Courses (Pre-PhD / M.Sc / Coursework)",
];

const OFFICIAL_LINKS = [
  {
    label: "Official Login",
    href: LINKS.results,
    description: "Sign in on the official JNTUH results portal.",
    icon: ExternalLink,
    primary: true,
  },
  {
    label: "New Student Registration",
    href: LINKS.resultsRegister,
    description: "Create your official portal account before checking results.",
    icon: UserRound,
  },
  {
    label: "Forgot Password",
    href: LINKS.resultsForgotPassword,
    description: "Recover access on the official JNTUH portal.",
    icon: KeyRound,
  },
];

const STEPS = [
  {
    title: "Choose your programme",
    text: "Select the degree programme that matches your JNTUH record.",
  },
  {
    title: "Register once if needed",
    text: "New students should create an account on the official JNTUH results portal before signing in.",
  },
  {
    title: "Check results on JNTUH",
    text: "Use your hall ticket number and official portal password on results3.jntuh.ac.in.",
  },
];

const DEMO_HALL_TICKETS = ["DEMO21CSE001", "DEMO22ECE007"];
const DEMO_NOT_FOUND = "DEMO00NONE00";

function formatMaybe(value, suffix = "") {
  if (value === null || value === undefined || value === "") return "—";
  return `${value}${suffix}`;
}

function statusLabel(status) {
  const map = {
    ok: "Loaded",
    partial: "Partial",
    not_found: "Not found",
    invalid_input: "Invalid input",
    error: "Error",
    pending: "Pending",
  };
  return map[status] || "Status";
}

function resultTone(result) {
  const v = String(result || "").toLowerCase();
  if (v === "pass") return "is-pass";
  if (v === "fail" || v === "absent") return "is-fail";
  return "is-neutral";
}

const GRADE_LEGEND = [
  { grade: "O", points: "10" },
  { grade: "A+", points: "9" },
  { grade: "A", points: "8" },
  { grade: "B+", points: "7" },
  { grade: "B", points: "6" },
  { grade: "C", points: "5" },
  { grade: "F", points: "0" },
  { grade: "Ab/AB", points: "0" },
];

function getClearedAfterReexamMap(attempts) {
  const bySubject = new Map();
  for (const a of attempts || []) {
    const code = String(a?.subjectCode || "").trim();
    if (!code) continue;
    const list = bySubject.get(code) || [];
    list.push(a);
    bySubject.set(code, list);
  }
  const cleared = new Map();
  for (const [code, list] of bySubject.entries()) {
    const ordered = [...list].sort((a, b) => (a.attemptNumber || 0) - (b.attemptNumber || 0));
    const hadFailOrAbsent = ordered.some((a) => ["fail", "absent"].includes(String(a.result || "").toLowerCase()));
    const passedAttempt = ordered.find((a) => String(a.result || "").toLowerCase() === "pass");
    if (hadFailOrAbsent && passedAttempt) {
      const firstFail = ordered.find((a) => ["fail", "absent"].includes(String(a.result || "").toLowerCase()));
      if ((passedAttempt.attemptNumber || 0) > (firstFail?.attemptNumber || 0)) {
        cleared.set(code, {
          subjectCode: code,
          subjectName: passedAttempt.subjectName || code,
          passedAttemptNumber: passedAttempt.attemptNumber || null,
          passedExamType: passedAttempt.examType || "",
        });
      }
    }
  }
  return cleared;
}

export default function ResultsPage() {
  const [programme, setProgramme] = useState(PROGRAMMES[0]);
  const [hallTicket, setHallTicket] = useState("");
  const [loading, setLoading] = useState(false);
  const [lookupState, setLookupState] = useState({ status: "idle", data: null, error: "" });
  const [selectedSemesterKey, setSelectedSemesterKey] = useState("");
  const resultHeadingRef = useRef(null);
  const errorHeadingRef = useRef(null);
  const activeLookupRef = useRef({ id: 0, controller: null });

  const result = lookupState.data;
  const semesters = result?.semesters || [];
  const selectedSemester = useMemo(() => {
    if (!semesters.length) return null;
    return semesters.find((s) => s.semesterKey === selectedSemesterKey) || semesters[0];
  }, [semesters, selectedSemesterKey]);
  const clearedAfterReexam = useMemo(() => getClearedAfterReexamMap(result?.attempts || []), [result]);
  const activeBacklogCodes = useMemo(() => {
    const set = new Set();
    for (const sem of result?.backlogs?.semesters || []) {
      for (const sub of sem.subjects || []) set.add(String(sub.subjectCode || ""));
    }
    return set;
  }, [result]);

  useEffect(() => {
    if (lookupState.status === "ok" || lookupState.status === "partial") {
      resultHeadingRef.current?.focus();
    } else if (["invalid_input", "not_found", "error"].includes(lookupState.status)) {
      errorHeadingRef.current?.focus();
    }
  }, [lookupState.status]);

  async function runLookup(value) {
    const normalized = String(value || "").trim().toUpperCase();
    setHallTicket(normalized);
    const requestId = activeLookupRef.current.id + 1;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    activeLookupRef.current.controller?.abort();
    activeLookupRef.current = { id: requestId, controller };
    setLoading(true);
    setLookupState({ status: "loading", data: null, error: "" });
    try {
      const res = await fetch("/api/results/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hallTicket: normalized }),
        signal: controller?.signal,
      });
      const data = await res.json().catch(() => null);
      if (activeLookupRef.current.id !== requestId) return;
      if (!res.ok) {
        const status = data?.status || (res.status === 404 ? "not_found" : "error");
        setLookupState({
          status,
          data,
          error: data?.error?.message || "Could not load demo results.",
        });
        setSelectedSemesterKey("");
        return;
      }
      setLookupState({ status: data?.status || "ok", data, error: "" });
      setSelectedSemesterKey(data?.semesters?.[0]?.semesterKey || "");
    } catch (err) {
      if (err?.name === "AbortError" || activeLookupRef.current.id !== requestId) return;
      setLookupState({
        status: "error",
        data: null,
        error: "Network error while contacting the demo results service.",
      });
      setSelectedSemesterKey("");
    } finally {
      if (activeLookupRef.current.id === requestId) {
        setLoading(false);
      }
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    if (!hallTicket.trim() || loading) return;
    runLookup(hallTicket);
  }

  function useDemo(value) {
    setHallTicket(value);
    runLookup(value);
  }

  const showDashboard = lookupState.status === "ok" || lookupState.status === "partial";

  return (
    <main className="resources-page results-page">
      <section className="resources-hero">
        <div className="container">
          <span className="eyebrow">
            <Landmark size={14} aria-hidden="true" focusable="false" /> Official JNTUH Results
          </span>
          <div className="results-hero">
            <div className="results-hero-copy">
              <h1 className="section-title results-title">
                Check your JNTUH <span className="brand-text">results safely</span>
              </h1>
              <p className="results-lead">
                JNTUH Notes helps you reach the official JNTUH results portal. Real results are checked on
                JNTUH&apos;s website with your official hall ticket and portal password.
              </p>
              <div className="results-trust">
                <span className="results-trust-pill">
                  <ShieldCheck size={15} aria-hidden="true" focusable="false" /> Official JNTUH links only
                </span>
                <span className="results-trust-pill">
                  <BadgeCheck size={15} aria-hidden="true" focusable="false" /> No JNTUH password collected
                </span>
                <span className="results-trust-pill">
                  <BookOpenCheck size={15} aria-hidden="true" focusable="false" /> Demo engine uses fictional data
                </span>
              </div>
            </div>

            <div className="results-form-card" aria-labelledby="results-form-title">
              <div className="results-form-head">
                <p className="home-section-eyebrow">Official portal access</p>
                <h2 id="results-form-title" className="results-form-title">
                  Open the official JNTUH results portal
                </h2>
                <p className="results-form-sub">
                  Select your programme for guidance. For real results, continue on the official JNTUH site.
                </p>
              </div>

              <label className="results-field">
                <span className="field-label">Degree / Programme</span>
                <select
                  className="input"
                  value={programme}
                  onChange={(e) => setProgramme(e.target.value)}
                  aria-label="Degree or programme"
                >
                  {PROGRAMMES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <p className="results-field-note">
                Real result checks require your official JNTUH portal password. JNTUH Notes never asks for it.
              </p>

              <a
                className="results-cta"
                href={LINKS.results}
                target="_blank"
                rel="noopener noreferrer"
              >
                Continue to Official JNTUH Results
                <span className="sr-only"> (opens in new tab)</span>
                <ArrowUpRight size={18} aria-hidden="true" focusable="false" />
              </a>
              <p className="results-cta-note">
                Official site: <span className="results-domain">results3.jntuh.ac.in</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="demo-results-title">
        <div className="container">
          <div className="section-header">
            <p className="home-section-eyebrow">Phase 3B demo (non-live)</p>
            <h2 id="demo-results-title" className="section-title">
              Results Engine <span className="brand-text">demonstration</span>
            </h2>
            <p className="section-desc">
              Hall-ticket-only lookup preview using <strong>fictional mock data</strong>. No live JNTUH request,
              no third-party provider, and no real student data.
            </p>
          </div>

          <div className="results-demo-shell" aria-busy={loading}>
            <div className="results-demo-banner" role="status">
              <TriangleAlert size={18} aria-hidden="true" focusable="false" />
              <div>
                <strong>DEMONSTRATION DATA ONLY.</strong> This dashboard shows fictional records for product testing.
                It is not an official JNTUH result. For real results, use the official portal above.
              </div>
            </div>

            <form className="results-demo-form" onSubmit={onSubmit} noValidate>
              <label className="results-field results-demo-field" htmlFor="demo-hall-ticket">
                <span className="field-label">Hall Ticket Number (demo)</span>
                <input
                  id="demo-hall-ticket"
                  className="input"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Enter demo hall ticket (e.g. DEMO21CSE001)"
                  value={hallTicket}
                  onChange={(e) => setHallTicket(e.target.value.toUpperCase())}
                  aria-label="Demo hall ticket number"
                  aria-invalid={lookupState.status === "invalid_input"}
                  aria-describedby={lookupState.status === "invalid_input" ? "demo-hall-ticket-help demo-hall-ticket-error" : "demo-hall-ticket-help"}
                  maxLength={16}
                />
              </label>
              <div className="results-demo-actions">
                <button className="results-demo-submit" type="submit" disabled={loading || !hallTicket.trim()}>
                  {loading ? <LoaderCircle size={16} className="results-spin" aria-hidden="true" focusable="false" /> : <ExternalLink size={16} aria-hidden="true" focusable="false" />}
                  {loading ? "Checking demo..." : "Check demo result"}
                </button>
                <button
                  type="button"
                  className="results-demo-secondary"
                  onClick={() => { setHallTicket(""); setLookupState({ status: "idle", data: null, error: "" }); setSelectedSemesterKey(""); }}
                  disabled={loading}
                >
                  Clear
                </button>
              </div>
            </form>

            <div className="results-demo-chips" aria-label="Demo hall ticket examples">
              <span className="results-demo-chips-label">Try demo hall tickets:</span>
              {DEMO_HALL_TICKETS.map((ht) => (
                <button key={ht} type="button" className="results-demo-chip" onClick={() => useDemo(ht)} disabled={loading}>
                  {ht}
                </button>
              ))}
              <button type="button" className="results-demo-chip is-muted" onClick={() => useDemo(DEMO_NOT_FOUND)} disabled={loading}>
                {DEMO_NOT_FOUND} (not found)
              </button>
            </div>

            <p id="demo-hall-ticket-help" className="results-demo-privacy">
              Privacy: hall ticket is sent only to this app&apos;s mock API for this demo lookup. It is not stored, not put in the URL, and not logged. Use a demo hall ticket (for example DEMO21CSE001). Real hall tickets are not supported because a genuine JNTUH source is not integrated.
            </p>

            {lookupState.status === "loading" && (
              <div className="results-state-card" role="status" aria-live="polite" aria-atomic="true">
                <LoaderCircle size={20} className="results-spin" aria-hidden="true" focusable="false" />
                <div>
                  <p className="results-state-title">Loading demonstration result...</p>
                  <p className="results-state-text">Using local mock data only. No live JNTUH request.</p>
                </div>
              </div>
            )}

            {lookupState.status === "not_found" && (
              <div className="results-state-card is-warn" role="alert" aria-atomic="true">
                <TriangleAlert size={20} aria-hidden="true" focusable="false" />
                <div>
                  <p className="results-state-title results-focus-target" tabIndex={-1} ref={errorHeadingRef}>Result not available</p>
                  <p className="results-state-text">
                    {lookupState.error || "No demonstration result found for the entered hall ticket."}{" "}
                    {String(lookupState.error || "").includes("Genuine JNTUH result source is not integrated")
                      ? "Genuine JNTUH lookup is unavailable (not integrated)."
                      : "Try a demo hall ticket above."}
                  </p>
                </div>
              </div>
            )}

            {(lookupState.status === "invalid_input" || lookupState.status === "error") && (
              <div className="results-state-card is-error" role="alert" aria-atomic="true">
                <TriangleAlert size={20} aria-hidden="true" focusable="false" />
                <div>
                  <p className="results-state-title results-focus-target" tabIndex={-1} ref={errorHeadingRef}>
                    {lookupState.status === "invalid_input" ? "Check the hall ticket" : "Something went wrong"}
                  </p>
                  <p id="demo-hall-ticket-error" className="results-state-text">
                    {lookupState.error || "Please try again."} {lookupState.status === "invalid_input" ? "Use a demo hall ticket such as DEMO21CSE001." : ""}
                  </p>
                </div>
              </div>
            )}

            {showDashboard && result && (
              <div className="results-dashboard" aria-live="polite">
                <div className="results-dashboard-head">
                  <div>
                    <p className="home-section-eyebrow">Demo result</p>
                    <h3 className="results-dashboard-title results-focus-target" tabIndex={-1} ref={resultHeadingRef}>
                      {result.student?.name || "Demo Student"} <span className="results-demo-tag">DEMO</span>
                    </h3>
                    <p className="results-dashboard-meta">
                      Hall ticket: {result.input?.hallTicketMasked || "—"} · {result.student?.degree || "—"} · {result.student?.branch || "—"} · Regulation {result.student?.regulation || result.meta?.regulation || "—"}
                    </p>
                  </div>
                  <div className={`results-status-pill ${result.summary?.overallStatus === "pass" ? "is-pass" : "is-fail"}`}>
                    {statusLabel(result.status)} / {String(result.summary?.overallStatus || "unknown").toUpperCase()}
                  </div>
                </div>

                {Array.isArray(result.warnings) && result.warnings.length > 0 && (
                  <div className="results-inline-warning">
                    <strong>Demo notice:</strong> {result.warnings[0]}
                  </div>
                )}

                <div className="results-summary-grid">
                  <div className="results-stat"><span className="results-stat-label">CGPA</span><span className="results-stat-value">{formatMaybe(result.summary?.cgpa)}</span></div>
                  <div className="results-stat"><span className="results-stat-label">Credits earned</span><span className="results-stat-value">{formatMaybe(result.summary?.creditsEarned)}{result.summary?.creditsRequired ? ` / ${result.summary.creditsRequired}` : ""}</span></div>
                  <div className="results-stat"><span className="results-stat-label">Backlogs</span><span className="results-stat-value">{formatMaybe(result.summary?.backlogCount)}</span></div>
                  <div className="results-stat"><span className="results-stat-label">Subjects passed</span><span className="results-stat-value">{formatMaybe(result.summary?.passedSubjects)}{result.summary?.totalSubjects ? ` / ${result.summary.totalSubjects}` : ""}</span></div>
                </div>

                <div className="results-dashboard-grid">
                  <div className="results-panel">
                    <div className="results-panel-head">
                      <h4 className="results-panel-title">Academic results (semester-wise)</h4>
                      <label className="results-sem-select">
                        <span>Semester</span>
                        <select className="input" value={selectedSemester?.semesterKey || ""} onChange={(e) => setSelectedSemesterKey(e.target.value)}>
                          {semesters.map((sem) => (
                            <option key={sem.semesterKey} value={sem.semesterKey}>{sem.semesterName}</option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {selectedSemester && (
                      <>
                        <div className="results-sem-summary">
                          <span><strong>SGPA:</strong> {formatMaybe(selectedSemester.sgpa)}</span>
                          <span><strong>Credits:</strong> {formatMaybe(selectedSemester.creditsEarned)}</span>
                          <span><strong>Backlogs:</strong> {formatMaybe(selectedSemester.backlogs)}</span>
                          <span className={`results-mini-status ${resultTone(selectedSemester.semesterStatus === "pass" ? "pass" : "fail")}`}>{selectedSemester.semesterStatus || "—"}</span>
                        </div>
                        <div className="results-table-wrap" tabIndex={0} role="region" aria-label="Semester subjects table, scroll horizontally">
                          <table className="results-table">
                            <caption className="sr-only">Semester subject results for the selected semester</caption>
                            <thead>
                              <tr>
                                <th scope="col">Subject</th>
                                <th scope="col">Code</th>
                                <th scope="col">Credits</th>
                                <th scope="col">Grade</th>
                                <th scope="col">Total</th>
                                <th scope="col">Result</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(selectedSemester.exams || []).flatMap((exam) =>
                                (exam.subjects || []).map((sub, idx) => (
                                  <tr key={`${exam.examId}-${sub.subjectCode}-${idx}`}>
                                    <td>{sub.subjectName}</td>
                                    <td><code>{sub.subjectCode}</code></td>
                                    <td>{formatMaybe(sub.credits)}</td>
                                    <td>{formatMaybe(sub.grade)}</td>
                                    <td>{formatMaybe(sub.totalMarks)}</td>
                                    <td><span className={`results-result-pill ${resultTone(sub.result)}`}>{sub.result || "—"}</span></td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="results-panel">
                    <div className="results-panel-head">
                      <h4 className="results-panel-title">SGPA / CGPA &amp; credits</h4>
                    </div>
                    <div className="results-kv-list">
                      <div className="results-kv"><span>CGPA (computed)</span><strong>{formatMaybe(result.summary?.cgpa)}</strong></div>
                      <div className="results-kv"><span>Semesters in this demo record</span><strong>{formatMaybe(result.summary?.totalSemestersAvailable)}</strong></div>
                      <div className="results-kv"><span>Credits earned (available semesters)</span><strong>{formatMaybe(result.credits?.earnedCredits)}</strong></div>
                      <div className="results-kv"><span>Full-program credits required (demo config)</span><strong>{formatMaybe(result.credits?.requiredCredits)}</strong></div>
                      <div className="results-kv"><span>Remaining to full-program target</span><strong>{formatMaybe(result.credits?.remainingCredits)}</strong></div>
                      <div className="results-kv"><span>Progress toward full-program target</span><strong>{formatMaybe(result.credits?.percentComplete, "%")}</strong></div>
                    </div>
                    <p className="results-panel-note">
                      <strong>SGPA:</strong> Semester Grade Point Average — the weighted grade-point average for one semester.
                    </p>
                    <p className="results-panel-note">
                      <strong>CGPA:</strong> Cumulative Grade Point Average — the weighted grade-point average across the available semesters in this displayed record ({formatMaybe(result.summary?.totalSemestersAvailable)} semester{Number(result.summary?.totalSemestersAvailable) === 1 ? "" : "s"}).
                    </p>
                    <p className="results-panel-note">
                      Demo calculation ({result.meta?.regulation || "R18"}): best passing attempt is used for SGPA/CGPA. The {formatMaybe(result.credits?.requiredCredits)} credits value is the configured full-program requirement in this demo record, not proof that the full programme has been completed or attempted. Official rules may differ.
                    </p>
                  </div>
                </div>

                <div className="results-panel results-panel-spaced">
                  <div className="results-panel-head">
                    <h4 className="results-panel-title">Grade legend (demo mapping)</h4>
                  </div>
                  <p className="results-panel-note">
                    Grade points shown below are the mappings implemented in this demonstration mode ({result.meta?.regulation || "R18"}). Official JNTUH regulation mappings have not been verified and may differ.
                  </p>
                  <div className="results-grade-legend" aria-label="Grade legend">
                    {GRADE_LEGEND.map((item) => (
                      <div key={item.grade} className="results-grade-item">
                        <span className="results-grade-code">{item.grade}</span>
                        <span className="results-grade-points">{item.points}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="results-dashboard-grid">
                  <div className="results-panel">
                    <div className="results-panel-head">
                      <h4 className="results-panel-title">All attempts</h4>
                    </div>
                    {clearedAfterReexam.size > 0 && (
                      <p className="results-panel-note">
                        <strong>Cleared after supplementary/re-exam:</strong> {Array.from(clearedAfterReexam.values()).map((s) => s.subjectName).join(", ")}.
                      </p>
                    )}
                    <div className="results-table-wrap" tabIndex={0} role="region" aria-label="All attempts table, scroll horizontally">
                      <table className="results-table">
                        <caption className="sr-only">All subject attempts across semesters</caption>
                        <thead>
                          <tr>
                            <th scope="col">Semester</th>
                            <th scope="col">Subject</th>
                            <th scope="col">Type</th>
                            <th scope="col">Attempt</th>
                            <th scope="col">Grade</th>
                            <th scope="col">Total</th>
                            <th scope="col">Result</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(result.attempts || []).map((a, idx) => {
                            const cleared = clearedAfterReexam.get(String(a.subjectCode || ""));
                            const isClearingPass = cleared && String(a.result || "").toLowerCase() === "pass" && (a.attemptNumber || 0) === (cleared.passedAttemptNumber || 0);
                            const isEarlierFailed = cleared && ["fail", "absent"].includes(String(a.result || "").toLowerCase());
                            return (
                              <tr key={`${a.sourceExamId || a.examCode}-${a.subjectCode}-${idx}`}>
                                <td>{a.semesterKey}</td>
                                <td>
                                  {a.subjectName}
                                  {isClearingPass && <span className="results-inline-badge is-pass"> Cleared after supplementary/re-exam</span>}
                                  {isEarlierFailed && <span className="results-inline-badge is-muted"> Earlier attempt (later cleared)</span>}
                                </td>
                                <td>{a.examType}</td>
                                <td>{formatMaybe(a.attemptNumber)}</td>
                                <td>{formatMaybe(a.grade)}</td>
                                <td>{formatMaybe(a.totalMarks)}</td>
                                <td><span className={`results-result-pill ${resultTone(a.result)}`}>{a.result || "-"}</span></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="results-panel">
                    <div className="results-panel-head">
                      <h4 className="results-panel-title">Backlog report</h4>
                    </div>
                    <div className="results-kv-list">
                      <div className="results-kv"><span>Total active backlogs</span><strong>{formatMaybe(result.backlogs?.totalBacklogs)}</strong></div>
                    </div>
                    {(result.backlogs?.semesters || []).filter((s) => s.backlogCount > 0).length === 0 ? (
                      <p className="results-panel-note">No active backlogs in this demo record.</p>
                    ) : (
                      <div className="results-backlog-list">
                        {(result.backlogs?.semesters || []).filter((s) => s.backlogCount > 0).map((sem) => (
                          <div key={sem.semesterKey} className="results-backlog-sem">
                            <p className="results-backlog-sem-title">{sem.semesterName} ({sem.backlogCount})</p>
                            <ul className="results-backlog-items">
                              {sem.subjects.map((sub) => (
                                <li key={`${sem.semesterKey}-${sub.subjectCode}`}>
                                  <code>{sub.subjectCode}</code> {sub.subjectName} — {sub.lastAttempt?.grade || "—"} ({sub.attempts} attempt{sub.attempts === 1 ? "" : "s"})
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                    {clearedAfterReexam.size > 0 && (
                      <p className="results-panel-note">
                        <strong>Cleared after supplementary/re-exam (not active backlogs):</strong> {Array.from(clearedAfterReexam.values()).map((s) => `${s.subjectName} (${s.subjectCode})`).join(", ")}.
                      </p>
                    )}
                    <p className="results-panel-note">
                      Active backlog means no passing attempt found for the subject in the available demo record. Cleared-after-supplementary subjects are shown in attempts but are not counted as active backlogs.
                    </p>
                  </div>
                </div>

                <div className="results-panel">
                  <div className="results-panel-head">
                    <h4 className="results-panel-title">Credits checker (semester-wise)</h4>
                  </div>
                  <div className="results-table-wrap" tabIndex={0} role="region" aria-label="Credits by semester table, scroll horizontally">
                    <table className="results-table">
                      <caption className="sr-only">Semester-wise credits earned and required</caption>
                      <thead>
                        <tr>
                          <th scope="col">Semester</th>
                          <th scope="col">Credits earned (demo)</th>
                          <th scope="col">Credits required</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(result.credits?.bySemester || []).map((row) => (
                          <tr key={row.semesterKey}>
                            <td>{row.semesterName}</td>
                            <td>{formatMaybe(row.earnedCredits)}</td>
                            <td>{formatMaybe(row.requiredCredits)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <p className="results-demo-footnote">
                  {result.source?.disclaimer || "DEMONSTRATION DATA. Not an official JNTUH result."}{" "}
                  <a href={LINKS.results} target="_blank" rel="noopener noreferrer">
                    Open official JNTUH results portal<span className="sr-only"> (opens in new tab)</span>
                  </a>.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="official-results-links-title">
        <div className="container">
          <div className="section-header">
            <p className="home-section-eyebrow">Official portal</p>
            <h2 id="official-results-links-title" className="section-title">
              Use the official JNTUH links
            </h2>
            <p className="section-desc">
              These links go directly to JNTUH&apos;s results portal. JNTUH Notes does not replace or automate the
              official result system.
            </p>
          </div>

          <div className="results-links-grid">
            {OFFICIAL_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  className={`results-link-card${item.primary ? " is-primary" : ""}`}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="results-link-icon" aria-hidden="true">
                    <Icon size={22} aria-hidden="true" focusable="false" />
                  </span>
                  <span className="results-link-copy">
                    <span className="results-link-label">
                      {item.label}
                      <span className="sr-only"> (opens in new tab)</span>
                    </span>
                    <span className="results-link-desc">{item.description}</span>
                  </span>
                  <ArrowUpRight size={18} className="results-link-arrow" aria-hidden="true" focusable="false" />
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-muted" aria-labelledby="results-how-title">
        <div className="container">
          <div className="section-header">
            <p className="home-section-eyebrow">How it works</p>
            <h2 id="results-how-title" className="section-title">
              Simple, official, and safe
            </h2>
          </div>

          <div className="results-steps">
            {STEPS.map((step, index) => (
              <article key={step.title} className="results-step">
                <span className="results-step-num" aria-hidden="true">
                  {index + 1}
                </span>
                <h3 className="results-step-title">{step.title}</h3>
                <p className="results-step-text">{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="results-safety-title">
        <div className="container">
          <div className="section-header">
            <p className="home-section-eyebrow">Privacy and safety</p>
            <h2 id="results-safety-title" className="section-title">
              Your credentials stay with JNTUH
            </h2>
          </div>
          <div className="results-note-grid">
            <article className="results-note">
              <h3 className="results-note-title">No password collection</h3>
              <p className="results-note-text">
                JNTUH Notes does not ask for your JNTUH portal password, DOB, or security answer.
              </p>
            </article>
            <article className="results-note">
              <h3 className="results-note-title">Official source of truth</h3>
              <p className="results-note-text">
                Real results, registration, and password recovery happen only on{" "}
                <a href={LINKS.resultsHome} target="_blank" rel="noopener noreferrer">
                  results3.jntuh.ac.in<span className="sr-only"> (opens in new tab)</span>
                </a>
                .
              </p>
            </article>
            <article className="results-note">
              <h3 className="results-note-title">Independent student help</h3>
              <p className="results-note-text">
                JNTUH Notes is an independent student resource and is not affiliated with or endorsed by JNTUH.
              </p>
            </article>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
