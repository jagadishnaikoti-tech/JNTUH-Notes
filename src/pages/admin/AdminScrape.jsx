import { useEffect, useState } from "react";
import { ExternalLink, PlayCircle, RefreshCw, ShieldAlert, Info, Copy, CheckCircle2 } from "lucide-react";
import { Panel, Spinner, EmptyState, StatCard, formatNumber } from "../../components/admin/adminUi.jsx";
import { fetchIngestRuns, fetchSourceHealth } from "../../lib/ingest.js";

const WORKFLOW_URL = "https://github.com/jagadishnaikoti-tech/JNTUH-Notes/actions/workflows/collect-alerts.yml";

const SOURCES = [
  {
    id: "notifications",
    name: "JNTUH Notifications",
    url: "https://jntuh.ac.in/notifications",
    supported: true,
    note: "Supported by the Node collector (HTML notifications listing). New items are staged into ingestItems for review; duplicates are skipped automatically by canonical URL/content hash.",
  },
  {
    id: "exams",
    name: "JNTUH Examinations Portal",
    url: "https://studentservices.jntuh.ac.in/oss/index.html",
    supported: true,
    note: "Supported by the Node collector (exam portal listings). New items are staged for review; duplicates are skipped automatically.",
  },
  {
    id: "results-form",
    name: "JNTUH Results Search (provided URL)",
    url: "http://results.jntuh.ac.in/jsp/SearchResult.jsp?degree=mba&examCode=466&grad=pg&etype=r16&result=gradercrv&type=rcrvintgrade",
    supported: false,
    note: "Not scrapeable as a notifications listing. This page is a result search form (requires Hall Ticket/DOB/captcha) and does not expose a public list of notification links. Provide a listing URL that contains result/notification links to add collector support.",
  },
];

function formatInstant(value) {
  if (!value) return "—";
  const ms = typeof value?.toMillis === "function" ? value.toMillis() : new Date(value).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  return new Date(ms).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function outcomePillClass(value) {
  if (value === "ok" || value === "success") return "admin-pill admin-pill-on";
  if (value === "failed" || value === "broken") return "admin-pill admin-pill-off";
  if (value === "degraded" || value === "partial") return "admin-pill admin-pill-unverified";
  return "admin-pill admin-pill-muted";
}

export default function AdminScrape() {
  const [health, setHealth] = useState([]);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [h, r] = await Promise.all([fetchSourceHealth(), fetchIngestRuns({ pageSize: 5 })]);
      setHealth(Array.isArray(h) ? h : []);
      setRuns(r?.runs || []);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function copyCommand() {
    const cmd = "npm run collector";
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard failures
    }
  }

  const healthById = new Map(health.map((h) => [h.sourceId || h.id, h]));
  const supportedCount = SOURCES.filter((s) => s.supported).length;

  return (
    <div className="admin-page">
      <Panel
        title="Scrape / Collect Notices"
        subtitle="Scraping runs through the Node collector (Admin SDK) into staging ingestItems. Duplicates are skipped automatically. Nothing is auto-published."
        actions={
          <button type="button" className="admin-btn ghost" onClick={load} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" /> Refresh
          </button>
        }
      >
        <div className="admin-note" style={{ marginBottom: 16, display: "flex", gap: 8, alignItems: "flex-start" }}>
          <Info size={15} aria-hidden="true" style={{ marginTop: 2, flexShrink: 0 }} />
          <span>
            Browser-side scraping is blocked by CORS/mixed-content and the browser cannot write staging <code>ingestItems</code> (client writes are denied by rules). Use the collector to scrape safely. It dedupes existing notices and stages only new ones for review in Ingestion.
          </span>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
          <a className="admin-primary" href={WORKFLOW_URL} target="_blank" rel="noopener noreferrer">
            <PlayCircle size={15} aria-hidden="true" /> Open GitHub Actions (manual run)
          </a>
          <button type="button" className="admin-ghost" onClick={copyCommand}>
            {copied ? <CheckCircle2 size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied ? "Copied" : "Copy local command"}
          </button>
          <span className="admin-subtext">
            Local dry-run: <code>npm run collector</code>. Manual staging write is gated by workflow/collector config.
          </span>
        </div>

        {loading ? (
          <Spinner label="Loading collector status..." />
        ) : error ? (
          <EmptyState title="Could not load collector status" icon={ShieldAlert}>
            <p>{error?.message || "Check staging auth and try again."}</p>
          </EmptyState>
        ) : (
          <>
            <div className="admin-stats" style={{ marginBottom: 16 }}>
              <StatCard label="Supported sources" value={formatNumber(supportedCount)} />
              <StatCard label="Health records" value={formatNumber(health.length)} />
              <StatCard label="Recent runs" value={formatNumber(runs.length)} />
            </div>

            <ul className="admin-alerts" style={{ marginBottom: 16 }}>
              {SOURCES.map((s) => {
                const h = healthById.get(s.id);
                const outcome = h?.lastOutcome || h?.status;
                return (
                  <li key={s.id} className="admin-alert-row">
                    <span className="admin-alert-main">
                      <span className="admin-strong">{s.name}</span>
                      <span className="admin-alert-meta">
                        <span className={`admin-pill ${s.supported ? "admin-pill-on" : "admin-pill-off"}`}>
                          {s.supported ? "Collector supported" : "Not scrapeable"}
                        </span>
                        {h ? <span className={outcomePillClass(outcome)}>Last outcome: {outcome || "—"}</span> : null}
                        {h?.lastRunAt ? <span>Last run: {formatInstant(h.lastRunAt)}</span> : null}
                        {typeof h?.consecutiveFailures === "number" && h.consecutiveFailures > 0 ? (
                          <span>Consecutive failures: {h.consecutiveFailures}</span>
                        ) : null}
                      </span>
                      <span className="admin-alert-sub">{s.note}</span>
                      <span className="admin-alert-sub">
                        <a href={s.url} target="_blank" rel="noopener noreferrer">
                          {s.url}
                        </a>
                      </span>
                    </span>
                    <span className="admin-alert-actions">
                      <a className="admin-ghost" href={s.url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={15} aria-hidden="true" /> Open source
                      </a>
                    </span>
                  </li>
                );
              })}
            </ul>

            <Panel title="Recent collector runs" subtitle="From staging ingestRuns (read-only)">
              {!runs.length ? (
                <EmptyState title="No runs found" icon={Info}>
                  <p>Run the collector to see run reports here.</p>
                </EmptyState>
              ) : (
                <ul className="admin-alerts">
                  {runs.map((run) => (
                    <li key={run.id} className="admin-alert-row">
                      <span className="admin-alert-main">
                        <span className="admin-strong">{run.id}</span>
                        <span className="admin-alert-meta">
                          <span className={outcomePillClass(run.status)}>{run.status || "—"}</span>
                          <span>{formatInstant(run.startedAt)}</span>
                          {run.counts?.notices != null ? <span>Notices: {run.counts.notices}</span> : null}
                          {run.counts?.newItems != null ? <span>New: {run.counts.newItems}</span> : null}
                          {run.counts?.duplicates != null ? <span>Duplicates: {run.counts.duplicates}</span> : null}
                        </span>
                        {run.error ? <span className="admin-alert-sub">Error: {run.error}</span> : null}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}
      </Panel>
    </div>
  );
}
