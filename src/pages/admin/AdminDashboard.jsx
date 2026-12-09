import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  CircleHelp,
  Eye,
  FileDown,
  MousePointerClick,
  PlusCircle,
  RefreshCw,
  Users,
  Globe,
  Download,
  Shield,
  Code2,
  Folder,
  BookOpen,
  Calendar,
  AlertCircle,
} from "lucide-react";
import {
  EmptyState,
  Panel,
  RangeSelector,
  Spinner,
  StatCard,
  TrendPanel,
  formatDateTime,
  formatNumber,
} from "../../components/admin/adminUi.jsx";
import { hasData, rangeForDays } from "../../lib/analyticsQuery.js";
import { useAnalyticsData } from "../../lib/useAnalyticsData.js";

function recentLabel(event) {
  if (event.type === "pdf_click") {
    const title = event.docTitle || event.docId || "document";
    return `${event.action === "download" ? "Download" : event.action === "view" ? "Preview" : "Open"} · ${title}`;
  }
  return event.path || "page";
}

export default function AdminDashboard() {
  const [days, setDays] = useState(30);
  const range = useMemo(() => rangeForDays(days), [days]);
  const { loading, error, stats, reload } = useAnalyticsData(range);

  return (
    <div className="admin-shell">
      {/* Sidebar - handled by AdminLayout, but we maintain the shell */}
      <div className="admin-main">

        {/* ========== TOP HEADER ========== */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <nav className="admin-breadcrumb" aria-label="Breadcrumb">
              <Link className="admin-breadcrumb-item" to="/admin/dashboard">
                Dashboard
              </Link>
              <span className="admin-breadcrumb-separator">/</span>
              <span className="admin-breadcrumb-item">Administration</span>
            </nav>
          </div>
          <h1 className="admin-title">Dashboard</h1>
          <div className="admin-topbar-right">
            <RangeSelector value={days} onChange={setDays} options={[7, 30, 90, 365]} />
            <button
              type="button"
              className="admin-btn-admin admin-btn-refresh"
              onClick={reload}
              disabled={loading}
              aria-label="Refresh dashboard"
            >
              <RefreshCw size={15} className={loading ? "admin-spin" : ""} aria-hidden="true" />
              Refresh
            </button>
          </div>
        </header>

        {/* ========== WELCOME HERO ========== */}
        <section className="admin-hero">
          <div className="admin-hero-bg">
            <div className="admin-hero-pattern">
              <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path
                  fill="var-ed-primary-soft"
                  d="M0,0 C25,80 75,80 100,0 L100,100 L0,100 Z"
                />
              </svg>
            </div>
          </div>
          <div className="admin-hero-content">
            <div className="admin-hero-title">
              <span className="admin-hero-gradient">Welcome Back,</span>
              <strong>Admin</strong>
            </div>
            <p className="admin-hero-sub">
              Manage your academic resources, study materials and examination
              content from one place.
            </p>
            <div className="admin-hero-actions">
              <button
                className="admin-btn-primary admin-btn-lg"
                type="button"
              >
                <Download size={16} aria-hidden="true" /> Add First Subject
              </button>
              <button
                className="admin-btn-secondary admin-btn-lg"
                type="button"
              >
                <Shield size={16} aria-hidden="true" /> View All Resources
              </button>
            </div>
          </div>
        </section>

        {/* ========== STATISTICS CARDS ========== */}
        <section className="admin-stats-section">
          <h2 className="admin-section-title">
            <span className="admin-section-icon">
              <BarChart3 size={16} aria-hidden="true" />
            </span>
            Statistics
          </h2>

          <div className="admin-stats-grid">
            {/* Total Academic Years */}
            <StatCard
              label="Total Academic Years"
              value={formatNumber(stats?.years?.totalYears || 0)}
              hint={`Added in the last 30 days`}
              icon={Calendar}
            />
            {/* Total Branches */}
            <StatCard
              label="Total Branches"
              value={formatNumber(stats?.branches?.totalBranches || 0)}
              hint="Engineering & science streams"
              icon={Globe}
            />
            {/* Total Subjects */}
            <StatCard
              label="Total Subjects"
              value={formatNumber(stats?.subjects?.totalSubjects || 0)}
              hint="All courses and papers"
              icon={BookOpen}
            />
            {/* Total Units */}
            <StatCard
              label="Total Units"
              value={formatNumber(stats?.units?.totalUnits || 0)}
              hint="Course modules and chapters"
              icon={Folder}
            />
            {/* Total Study Materials */}
            <StatCard
              label="Total Study Materials"
              value={formatNumber(stats?.studyMaterials?.totalMaterials || 0)}
              hint="Notes, documents & resources"
              icon={Folder}
            />
            {/* Total Questions */}
            <StatCard
              label="Total Questions"
              value={formatNumber(stats?.questions?.totalQuestions || 0)}
              hint="Guaranteed + short + previous"
              icon={CircleHelp}
            />
          </div>
        </section>

        {/* ========== QUICK ACTIONS ========== */}
        <section className="admin-quick-actions">
          <h2 className="admin-section-title">
            <span className="admin-section-icon">
              <PlusCircle size={16} aria-hidden="true" />
            </span>
            Quick Actions
          </h2>

          <div className="admin-actions-grid">
            <div className="admin-action-card">
              <div className="admin-action-icon">
                <BookOpen size={24} aria-hidden="true" />
                <div className="admin-action-count">247</div>
              </div>
              <h3 className="admin-action-title">Add Subject</h3>
              <p className="admin-action-desc">
                Create a new academic subject for your curriculum
              </p>
              <button
                className="admin-action-btn"
                type="button"
                routerLink="/admin/subjects/create"
              >
                Go
              </button>
            </div>

            <div className="admin-action-card">
              <div className="admin-action-icon">
                <Folder size={24} aria-hidden="true" />
                <div className="admin-action-count">156</div>
              </div>
              <h3 className="admin-action-title">Add Unit</h3>
              <p className="admin-action-desc">
                Organize course content into units and modules
              </p>
              <button
                className="admin-action-btn"
                type="button"
                routerLink="/admin/units/create"
              >
                Go
              </button>
            </div>

            <div className="admin-action-card">
              <div className="admin-action-icon">
                <Download size={24} aria-hidden="true" />
                <div className="admin-action-count">89</div>
              </div>
              <h3 className="admin-action-title">Upload Study Material</h3>
              <p className="admin-action-desc">
                Add notes, PDFs and resources to the repository
              </p>
              <button
                className="admin-action-btn"
                type="button"
                routerLink="/admin/materials/upload"
              >
                Go
              </button>
            </div>

            <div className="admin-action-card">
              <div className="admin-action-icon">
                <CircleHelp size={24} aria-hidden="true" />
                <div className="admin-action-count">1256</div>
              </div>
              <h3 className="admin-action-title">Add Questions</h3>
              <p className="admin-action-desc">
                Add guaranteed and short questions for practice
              </p>
              <button
                className="admin-action-btn"
                type="button"
                routerLink="/admin/questions/create"
              >
                Go
              </button>
            </div>

            <div className="admin-action-card">
              <div className="admin-action-icon">
                <Shield size={24} aria-hidden="true" />
                <div className="admin-action-count">42</div>
              </div>
              <h3 className="admin-action-title">Manage Resources</h3>
              <p className="admin-action-desc">
                Browse, edit and remove study materials
              </p>
              <button
                className="admin-action-btn"
                type="button"
                routerLink="/admin/materials"
              >
                Go
              </button>
            </div>
          </div>
        </section>

        {/* ========== ANALYTICS SECTION ========== */}
        <section className="admin-analytics-section">
          <h2 className="admin-section-title">
            <span className="admin-section-icon">
              <Eye size={16} aria-hidden="true" />
            </span>
            Analytics
          </h2>

          {loading ? (
            <Spinner label="Loading analytics…" />
          ) : error ? (
            <EmptyState title="Could not load analytics">
              <p>
                {error?.code === "permission-denied"
                  ? "Your account is not authorized to read analytics data. Check the Firestore rules and the admin claim."
                  : "The analytics query failed. Confirm Firestore is enabled and the security rules are deployed."}
              </p>
            </EmptyState>
          ) : !hasData(stats) ? (
            <EmptyState title="No analytics data recorded yet" icon={BarChart3}>
              <p>
                Nothing has been recorded in the last {days} days. Data appears
                here once visitors browse the public site{" "}
                {import.meta.env.VITE_REQUIRE_CONSENT === "true" &&
                " and accept the analytics consent prompt"} .
              </p>
            </EmptyState>
          ) : (
            <div className="admin-analytics-content">
              {/* Study materials by subject */}
              <Panel
                title="Study materials by subject"
                subtitle="Distribution across academic programs"
              >
                {stats.subjectDistribution?.length
                  ? (
                    <table className="admin-table admin-table-subject-dist">
                      <thead>
                        <tr>
                          <th scope="col">Subject</th>
                          <th scope="col">Materials</th>
                          <th scope="col">Percentage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.subjectDistribution.map((item) => (
                          <tr key={item.subject}>
                            <td className="admin-mono">{item.subject}</td>
                            <td>{formatNumber(item.count)}</td>
                            <td>
                              <div className="admin-progress-bar">
                                <div
                                  className="admin-progress-fill"
                                  style={{ width: `${item.percent}%` }}
                                />
                              </div>
                              <span className="admin-progress-percent">
                                {item.percent}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="admin-muted">No subject distribution data available.</p>
                  )}
              </Panel>

              {/* Questions by category */}
              <Panel
                title="Questions by category"
                subtitle="Guaranteed, short & previous year breakdown"
              >
                {stats.questionCategoryDistribution?.length
                  ? (
                    <table className="admin-table admin-table-question-dist">
                      <thead>
                        <tr>
                          <th scope="col">Category</th>
                          <th scope="col">Count</th>
                          <th scope="col">Percentage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.questionCategoryDistribution.map((item) => (
                          <tr key={item.category}>
                            <td className="admin-ellipsis">{item.category}</td>
                            <td>{formatNumber(item.count)}</td>
                            <td>
                              <div className="admin-progress-bar-small">
                                <div
                                  className="admin-progress-fill-small"
                                  style={{ width: `${item.percent}%` }}
                                />
                              </div>
                              <span className="admin-progress-percent-small">
                                {item.percent}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="admin-muted">No question distribution data available.</p>
                  )}
              </Panel>
            </div>
          )}
        </section>

        {/* ========== RECENT ACTIVITY ========== */}
        <section className="admin-recent-section">
          <h2 className="admin-section-title">
            <span className="admin-section-icon">
              <MousePointerClick size={16} aria-hidden="true" />
            </span>
            Recent Activity
          </h2>

          {loading ? (
            <Spinner label="Loading recent activity…" />
          ) : error ? (
            <EmptyState title="Could not load recent activity">
              <p>
                {error?.code === "permission-denied"
                  ? "Your account is not authorized to read analytics data."
                  : "The activity query failed. Confirm Firestore is enabled."}
              </p>
            </EmptyState>
          ) : !hasData(stats) ? (
            <EmptyState title="No activity recorded yet" icon={Calendar}>
              <p>No activity recorded in the last {days} days.</p>
            </EmptyState>
          ) : (
            <ul className="admin-activity-list">
              {stats.recent
                .slice(0, 10)
                .map((e) => (
                  <li key={e.id} className="admin-activity-item">
                    <span className="admin-activity-dot"
                      aria-hidden="true"
                    />
                    <span className="admin-activity-label">
                      {recentLabel(e)}
                    </span>
                    <span className="admin-activity-time">
                      {formatDateTime(e.ts?.toMillis?.() ?? e.tsClient)}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </section>

        {/* ========== RECENTLY ADDED CONTENT ========== */}
        <section className="admin-content-section">
          <h2 className="admin-section-title">
            <span className="admin-section-icon">
              <FileDown size={16} aria-hidden="true" />
            </span>
            Recently Added Content
          </h2>

          {loading ? (
            <Spinner label="Loading recent content…" />
          ) : error ? (
            <EmptyState title="Could not load recent content">
              <p>
                {error?.code === "permission-denied"
                  ? "Your account is not authorized to read content data."
                  : "The content query failed. Confirm Firestore is enabled."}
              </p>
            </EmptyState>
          ) : !hasData(stats) ? (
            <EmptyState title="No content recorded yet" icon={Folder}>
              <p>No study materials have been uploaded yet.</p>
            </EmptyState>
          ) : (
            <div className="admin-content-grid">
              {stats.recentMaterials?.map((material) => (
                <article
                  key={material.id}
                  className="admin-content-card"
                >
                  <div className="admin-content-badge">
                    {material.type}
                  </div>
                  <h3 className="admin-content-title">
                    {material.title || "Untitled"}
                  </h3>
                  <p className="admin-content-meta">
                    {material.subject ? `• ${material.subject}` : ""}
                    {material.unit ? ` • Unit ${material.unit}` : ""}
                  </p>
                  <p className="admin-content-desc">
                    {material.description || "No description available."}
                  </p>
                  <div className="admin-content-actions">
                    <Link
                      className="admin-link-text"
                      to="/admin/materials/{material.id}"
                    >
                      View
                    </Link>
                    <button
                      className="admin-btn-admin admin-btn-xs"
                      type="button"
                    >
                      Edit
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="admin-methodology">
          Page views count each recorded <code>page_view</code>. PDF clicks
          count each recorded <code>pdf_click</code> (an open, preview or
          download <em>intent</em>, not proof of a completed download).
          &ldquo;Estimated unique visitors&rdquo; counts distinct anonymous
          browser IDs and sessions use a 30-minute inactivity window. These are
          anonymous estimates, not counts of individual people.
        </p>
      </div>
    </div>
  );
}