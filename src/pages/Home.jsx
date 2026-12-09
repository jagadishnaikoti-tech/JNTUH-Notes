import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Code2,
  ExternalLink,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers,
  ListChecks,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Wallet,
  Zap,
} from "lucide-react";
import {
  CODE_LINKS,
  SITE,
  YEARS,
  getResourceByFolderId,
  getYear,
  getYearStats,
  resources,
} from "../data/site.js";
import { QUESTION_CATEGORIES, countQuestionSets } from "../data/questions.js";
import SearchBar from "../components/SearchBar.jsx";
import Footer from "../components/Footer.jsx";
import LatestAlerts from "../components/LatestAlerts.jsx";
import QuestionSetsSection from "../components/QuestionSetsSection.jsx";

/* ------------------------------------------------------------------ data */
const TOTAL_SUBJECTS = YEARS.reduce((sum, year) => sum + getYearStats(year).subjects, 0);
const TOTAL_FILES = resources.totals.files;
const TOTAL_QUESTION_SETS = QUESTION_CATEGORIES.reduce(
  (sum, category) => sum + countQuestionSets(category.id),
  0
);

const YEAR_ICONS = [GraduationCap, BookOpen, Layers, Trophy];

const FEATURES = [
  {
    icon: Wallet,
    title: "Free Study Materials",
    text: "Every note, question set and paper is free to open. No paywall and no sign-up required.",
  },
  {
    icon: Layers,
    title: "Unit-wise Notes",
    text: "Subject folders are organised exactly as the syllabus runs, so revision stays focused.",
  },
  {
    icon: ClipboardCheck,
    title: "Exam Preparation",
    text: "Guaranteed questions, short questions and previous papers collected in one place.",
  },
  {
    icon: Zap,
    title: "Easy Navigation",
    text: "Move from year to subject to document in a few clicks, on any screen size.",
  },
];

const POPULAR_SUBJECTS = [
  { yearId: 2, label: "DBMS" },
  { yearId: 2, label: "JAVA" },
  { yearId: 2, label: "OS" },
  { yearId: 3, label: "ML" },
  { yearId: 3, label: "CN" },
  { yearId: 3, label: "DAA" },
]
  .map(({ yearId, label }) => {
    const year = getYear(yearId);
    const subject = year?.subjects.find((s) => s.label === label && s.folderId);
    if (!year || !subject) return null;
    const resource = getResourceByFolderId(subject.folderId);
    return {
      label,
      yearName: year.name,
      to: `/subject/year${year.id}/${subject.folderId}`,
      files: resource?.stats.files || 0,
    };
  })
  .filter(Boolean);

function flattenFiles(nodes, acc = []) {
  for (const node of nodes || []) {
    if (node.type === "folder") flattenFiles(node.children, acc);
    else if (node.url) acc.push(node);
  }
  return acc;
}

function pickReadableFile(item) {
  const files = flattenFiles(item.files || []);
  if (!files.length) return null;
  const readable = files.find((file) => {
    const base = String(file.title || "").replace(/\.[a-z0-9]+$/i, "").trim();
    return base.length > 3 && !/^\d+$/.test(base);
  });
  return readable || files[0];
}

const LATEST_RESOURCES = (() => {
  const picks = [];
  for (const [groupKey, list] of Object.entries(resources.groups)) {
    if (!/^year[1-4]$/.test(groupKey)) continue;
    const yearId = groupKey.replace("year", "");
    const yearName = getYear(yearId)?.name || "";
    for (const item of list) {
      if (picks.length >= 6) break;
      const file = pickReadableFile(item);
      if (!file) continue;
      picks.push({
        ...file,
        subject: item.label,
        yearName,
        subjectTo: `/subject/${groupKey}/${item.folderId}`,
      });
    }
    if (picks.length >= 6) break;
  }
  return picks;
})();

const GUARANTEED = QUESTION_CATEGORIES.find((category) => category.id === "guaranteed");
const SHORT = QUESTION_CATEGORIES.find((category) => category.id === "short");

const PREVIOUS_PAPERS = YEARS.flatMap((year) =>
  (year.extras || [])
    .filter((extra) => /previous/i.test(extra.label))
    .map((extra) => ({
      label: extra.label,
      yearName: year.name,
      to: `/subject/year${year.id}/${extra.folderId}`,
    }))
)[0];

const IMPORTANT_FOLDER = YEARS.flatMap((year) =>
  (year.extras || [])
    .filter((extra) => /important/i.test(extra.label))
    .map((extra) => ({
      label: extra.label,
      yearName: year.name,
      to: `/subject/year${year.id}/${extra.folderId}`,
    }))
)[0];

const EXAM_CARDS = [
  {
    icon: Target,
    title: "Guaranteed Questions",
    text: "The questions that show up again and again, grouped by year for fast revision.",
    to: "/questions/guaranteed",
    meta: `${countQuestionSets("guaranteed")} set${
      countQuestionSets("guaranteed") === 1 ? "" : "s"
    }`,
  },
  {
    icon: ListChecks,
    title: "Short Questions",
    text: "Two-mark answers and quick definitions to lock in the easy marks.",
    to: "/questions/short",
    meta: `${countQuestionSets("short")} set${
      countQuestionSets("short") === 1 ? "" : "s"
    }`,
  },
  PREVIOUS_PAPERS
    ? {
        icon: FileText,
        title: "Previous Question Papers",
        text: "Past papers from the original folders so you can rehearse the real pattern.",
        to: PREVIOUS_PAPERS.to,
        meta: PREVIOUS_PAPERS.yearName,
      }
    : null,
  IMPORTANT_FOLDER
    ? {
        icon: Sparkles,
        title: "Important Study Material",
        text: "Year-level important questions and revision folders on Google Drive.",
        to: IMPORTANT_FOLDER.to,
        meta: IMPORTANT_FOLDER.yearName,
      }
    : null,
].filter(Boolean);

/* ------------------------------------------------------------------ page */
export default function Home() {
  return (
    <main className="page-main page-home">
      {/* Hero ------------------------------------------------------------ */}
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <p className="hero-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              JNTUH · R22 · CSE &amp; AIML
            </p>
            <h1 className="hero-title">
              Smart study for <span className="accent">JNTUH</span> engineering.
            </h1>
            <p className="hero-tagline">
              {SITE.tagline}{" "}
              <span className="hero-tagline-highlight">Prepare smarter, score better.</span>
            </p>

            <div className="hero-search">
              <SearchBar id="home-search" />
            </div>

            <ul className="hero-meta">
              {SITE.meta.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <div className="hero-actions">
              <Link className="btn btn-primary" to="/years">
                <GraduationCap size={18} aria-hidden="true" />
                Explore Subjects
              </Link>
              <Link className="btn btn-ghost" to="/questions/guaranteed">
                <Target size={18} aria-hidden="true" />
                Browse Questions
              </Link>
            </div>

            <p className="hero-note">{SITE.navNote}</p>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <span className="hero-float is-top">
              <ShieldCheck size={15} aria-hidden="true" />
              Hand-checked notices
            </span>

            <div className="hero-stack">
              <div className="hero-card is-lead">
                <span className="hero-card-icon">
                  <BookOpen size={24} />
                </span>
                <span className="hero-card-body">
                  <span className="hero-card-title">JNTUH Notes library</span>
                  <span className="hero-card-sub">CSE &amp; AIML · Regulation R22</span>
                  <span className="hero-progress">
                    <span />
                  </span>
                </span>
                <span className="hero-card-tag">Free</span>
              </div>

              <div className="hero-card is-offset">
                <span className="hero-card-icon">
                  <FolderOpen size={20} />
                </span>
                <span className="hero-card-body">
                  <span className="hero-card-title">{TOTAL_FILES} documents</span>
                  <span className="hero-card-sub">Across {TOTAL_SUBJECTS} subject folders</span>
                </span>
              </div>

              <div className="hero-card is-offset-2">
                <span className="hero-card-icon">
                  <Trophy size={20} />
                </span>
                <span className="hero-card-body">
                  <span className="hero-card-title">{YEARS.length} academic years</span>
                  <span className="hero-card-sub">Notes, questions and papers</span>
                </span>
              </div>
            </div>

            <span className="hero-float is-bottom">
              <Target size={15} aria-hidden="true" />
              {TOTAL_QUESTION_SETS} question sets
            </span>
          </div>
        </div>
      </section>

      {/* Stats ----------------------------------------------------------- */}
      <div className="container stat-band">
        <div className="stat-band-inner">
          <div className="stat">
            <span className="stat-value">{TOTAL_FILES}</span>
            <span className="stat-label">Study documents</span>
          </div>
          <div className="stat">
            <span className="stat-value">{TOTAL_SUBJECTS}</span>
            <span className="stat-label">Subject folders</span>
          </div>
          <div className="stat">
            <span className="stat-value">{TOTAL_QUESTION_SETS}</span>
            <span className="stat-label">Question sets</span>
          </div>
          <div className="stat">
            <span className="stat-value">{YEARS.length}</span>
            <span className="stat-label">Academic years</span>
          </div>
        </div>
      </div>

      {/* Why choose ------------------------------------------------------ */}
      <section className="section">
        <div className="container">
          <div className="section-head center">
            <p className="eyebrow">Why JNTUH Notes</p>
            <h2 className="section-title">
              Built around the way <b>JNTUH students revise.</b>
            </h2>
            <p className="section-sub">
              A clean index of the material students actually need, linked straight to the
              original documents.
            </p>
          </div>

          <div className="feature-grid">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <article className="feature-card" key={feature.title}>
                  <span className="feature-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="feature-icon" aria-hidden="true">
                    <Icon size={26} />
                  </span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Browse by year -------------------------------------------------- */}
      <section className="section" style={{ background: "var(--ed-soft)" }}>
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Browse by category</p>
              <h2 className="section-title">Find your academic year</h2>
              <p className="section-sub">
                Every year lists its linked subjects with the exact number of documents
                inside each folder.
              </p>
            </div>
            <Link className="btn btn-ghost btn-sm" to="/years">
              All years <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="year-grid">
            {YEARS.map((year, index) => {
              const stats = getYearStats(year);
              const Icon = YEAR_ICONS[index % YEAR_ICONS.length];
              return (
                <Link className="year-card" to={`/year/${year.id}`} key={year.id}>
                  <span className="year-card-icon" aria-hidden="true">
                    <Icon size={24} />
                  </span>
                  <h3 className="year-card-title">{year.name}</h3>
                  <p className="year-card-meta">
                    {stats.subjects} subjects · {stats.files} documents
                  </p>
                  <span className="year-card-cta">Open subjects</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Popular subjects ------------------------------------------------ */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Popular subjects</p>
              <h2 className="section-title">Start with the essentials</h2>
              <p className="section-sub">
                Frequently opened CSE &amp; AIML subjects, each linking to its full folder.
              </p>
            </div>
            <Link className="btn btn-ghost btn-sm" to="/years">
              Browse everything <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="subject-grid">
            {POPULAR_SUBJECTS.map((subject) => (
              <Link className="subject-card" to={subject.to} key={`${subject.yearName}-${subject.label}`}>
                <span className="subject-card-icon" aria-hidden="true">
                  <BookOpen size={18} />
                </span>
                <span className="subject-card-body">
                  <span className="subject-name">{subject.label}</span>
                  <span className="subject-count">
                    {subject.yearName} · {subject.files} documents
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Exam preparation ---------------------------------------------- */}
      <section className="section" style={{ background: "var(--ed-primary-softer)" }}>
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Exam preparation</p>
              <h2 className="section-title">Revise with a plan</h2>
              <p className="section-sub">
                Question sets and paper archives pulled from the real subject folders.
              </p>
            </div>
          </div>

          <div className="feature-grid">
            {EXAM_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Link className="feature-card" to={card.to} key={card.title} style={{ color: "inherit" }}>
                  <span className="feature-index">{card.meta}</span>
                  <span className="feature-icon" aria-hidden="true">
                    <Icon size={25} />
                  </span>
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                  <span className="year-card-cta">Open material</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Coding & placement --------------------------------------------- */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Coding &amp; placement</p>
              <h2 className="section-title">Prepare beyond the semester</h2>
              <p className="section-sub">
                Roadmaps, interview questions, projects and placement material, all from the
                Learn Code section.
              </p>
            </div>
            <Link className="btn btn-ghost btn-sm" to="/code">
              <Code2 size={15} aria-hidden="true" /> Learn Code
            </Link>
          </div>

          <div className="code-grid">
            {CODE_LINKS.map((link) => {
              const Icon = link.icon || Code2;
              return (
                <a
                  className="code-card"
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="code-card-icon" aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <span className="code-card-title">{link.label}</span>
                  <span className="code-card-sub">Opens in a new tab</span>
                  <span className="code-card-arrow">
                    Explore <ArrowRight size={13} aria-hidden="true" />
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Question sets (existing component, restyled) ------------------- */}
      <div className="container">
        <QuestionSetsSection />
      </div>

      {/* Study resources ------------------------------------------------- */}
      <section className="section" style={{ background: "var(--ed-soft)" }}>
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Latest study resources</p>
              <h2 className="section-title">Documents ready to open</h2>
              <p className="section-sub">
                Direct links to documents already published in the subject folders.
              </p>
            </div>
            <Link className="btn btn-ghost btn-sm" to="/search">
              <Search size={15} aria-hidden="true" /> Search all documents
            </Link>
          </div>

          <div className="doc-grid">
            {LATEST_RESOURCES.map((file) => (
              <article className="doc-card" key={file.fileId || `${file.subject}-${file.title}`}>
                <div className="doc-card-head">
                  <span className="doc-icon" aria-hidden="true">
                    <FileText size={18} />
                  </span>
                  <span className="doc-badge">{String(file.ext || "file").toUpperCase()}</span>
                  <span className="doc-badge">{file.yearName}</span>
                </div>
                <h3 className="doc-title">{file.title}</h3>
                <p className="doc-path">{file.subject}</p>
                <div className="doc-actions">
                  <a
                    className="btn btn-primary btn-sm"
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink size={14} aria-hidden="true" /> Open
                  </a>
                  <Link className="btn btn-ghost btn-sm" to={file.subjectTo}>
                    <BookOpen size={14} aria-hidden="true" /> Subject
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Latest notices (existing component, restyled) ------------------ */}
      <div className="container">
        <LatestAlerts />
      </div>

      {/* CTA ------------------------------------------------------------- */}
      <section className="section">
        <div className="container">
          <div className="cta-band">
            <h2>Everything you need for the next exam, one click away.</h2>
            <p>
              Pick your year, open the subject folder and start revising. No account, no
              paywall, no noise.
            </p>
            <div className="cta-actions">
              <Link className="btn btn-primary" to="/years">
                <GraduationCap size={18} aria-hidden="true" />
                Explore Subjects
              </Link>
              <Link className="btn btn-ghost" to="/search">
                <Search size={18} aria-hidden="true" />
                Search Study Material
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
