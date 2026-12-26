import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Award,
  Bot,
  ClipboardList,
  Code2,
  FolderOpen,
  GraduationCap,
  Search,
  Target,
  Trophy,
} from "lucide-react";
import {
  CODE_LINKS,
  LINKS,
  SITE,
  YEARS,
  getYearStats,
  resources,
} from "../data/site.js";
import Footer from "../components/Footer.jsx";
import QuestionSetsSection from "../components/QuestionSetsSection.jsx";

const QUICK_LINKS = [
  {
    label: "R22 Syllabus Copy CSE & AIML",
    desc: "The official R22 syllabus for CSE & AIML.",
    href: LINKS.r22Syllabus,
    icon: ClipboardList,
  },
  {
    label: "R18 pdf's",
    desc: "Legacy R18 study material folder.",
    href: LINKS.r18,
    icon: FolderOpen,
  },
  {
    label: "Guaranteed Questions",
    desc: "Guaranteed questions to revise before exams.",
    href: LINKS.guaranteeQns,
    icon: Award,
  },
  {
    label: "CSE Pdfs bot",
    desc: "Get additional PDFs on Telegram.",
    href: LINKS.cseBot,
    icon: Bot,
  },
  {
    label: "Check Results",
    desc: "Official JNTUH results portal and instructions.",
    href: "/results",
    icon: Trophy,
    internal: true,
  },
  {
    label: "Learn Code",
    desc: "Coding notes, roadmaps & placement prep.",
    href: LINKS.learnCode,
    icon: Code2,
    internal: true,
  },
];

function scrollToMaterials() {
  document.getElementById("materials")?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

export default function Home() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const totalSubjects = YEARS.reduce((sum, y) => sum + getYearStats(y).subjects, 0);

  function onSearchSubmit(e) {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  return (
    <main className="page-main">
      <section className="hero hero-eduleb">
        <div className="hero-bg-shape" aria-hidden="true" />
        <div className="hero-row">
          <div className="hero-copy">
            <p className="hero-eyebrow">{SITE.brand}</p>
            <h1 className="hero-title">
              Smart Study for
              <span className="hero-title-line">JNTUH Notes &amp; Success</span>
            </h1>
            <p className="hero-tagline">
              {SITE.tagline} Browse subject notes, important and guaranteed
              questions, short questions and previous question papers, each linked
              to its original document.
            </p>

            <form className="hero-search" role="search" onSubmit={onSearchSubmit}>
              <label className="sr-only" htmlFor="hero-search-input">
                Search subjects, units, topics and PDFs
              </label>
              <input
                id="hero-search-input"
                className="hero-search-input"
                type="search"
                placeholder="Search subjects, units, topics..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
              <button type="submit" className="hero-search-btn">
                Search
              </button>
            </form>

            <div className="hero-actions">
              <Link className="btn btn-primary" to="/years">
                <GraduationCap size={18} aria-hidden="true" />
                Browse Subjects
              </Link>
              <button type="button" className="btn btn-secondary" onClick={scrollToMaterials}>
                Explore Materials
              </button>
            </div>

            <ul className="hero-meta">
              {SITE.meta.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>

          <div className="hero-media" aria-hidden="true">
            <div className="hero-media-frame">
              <img
                src="/images/hero-education.webp"
                alt=""
                className="hero-media-img"
                loading="eager"
                decoding="async"
              />
              <div className="hero-media-badge hero-media-badge-top">
                <span className="hero-media-badge-value">{resources.totals.files}+</span>
                <span className="hero-media-badge-label">Study Documents</span>
              </div>
              <div className="hero-media-note">
                <span className="hero-media-note-dot" />
                <span>Notes • PYQs • Syllabus</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="counter-feature reveal" aria-label="Study material highlights">
        <div className="counter-grid">
          <div className="single-counter">
            <h2 className="counter-num">{YEARS.length}</h2>
            <p className="counter-label">Academic Years</p>
          </div>
          <div className="single-counter">
            <h2 className="counter-num">{totalSubjects}</h2>
            <p className="counter-label">Subjects Covered</p>
          </div>
          <div className="single-counter">
            <h2 className="counter-num">{resources.totals.files}</h2>
            <p className="counter-label">Study Documents</p>
          </div>
          <div className="single-counter">
            <h2 className="counter-num">R22</h2>
            <p className="counter-label">Syllabus Focus</p>
          </div>
        </div>
      </section>

      <section className="section section-intro" id="materials">
        <div className="section-head section-head-center">
          <span className="eyebrow">Find Your Material</span>
          <h2 className="section-title">Start Your Journey With Us</h2>
          <p className="section-sub">
            Search for a subject or browse by year. Open a subject to find its
            units, syllabus copy, notes and more.
          </p>
        </div>
        <div className="search-inline-wrap">
          <form className="hero-search hero-search-inline" role="search" onSubmit={onSearchSubmit}>
            <label className="sr-only" htmlFor="home-search-input">
              Search subjects, units, topics and PDFs
            </label>
            <Search size={20} aria-hidden="true" className="hero-search-icon" />
            <input
              id="home-search-input"
              className="hero-search-input"
              type="search"
              placeholder="Search by subject, topic or PDF name..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
            <button type="submit" className="hero-search-btn">Search</button>
          </form>
        </div>
      </section>

      <section className="section" aria-labelledby="by-year">
        <div className="section-head">
          <span className="eyebrow">Browse By Year</span>
          <h2 className="section-title" id="by-year">
            Select Your Academic Year
          </h2>
          <p className="section-sub">
            Choose your academic year to view all subjects and materials.
          </p>
        </div>

        <div className="year-grid">
          {YEARS.map((year) => {
            const stats = getYearStats(year);
            return (
              <Link key={year.id} to={`/year/${year.id}`} className="year-card">
                <div className="year-card-icon" aria-hidden="true">
                  <GraduationCap size={28} strokeWidth={1.8} />
                </div>
                <h3 className="year-card-title">{year.name}</h3>
                <p className="year-card-meta">
                  {stats.subjects} subjects • {stats.docs} documents
                </p>
                <span className="year-card-cta">Open subjects</span>
              </Link>
            );
          })}
        </div>
      </section>

      <QuestionSetsSection />

      <section className="section" aria-labelledby="quick-links">
        <div className="section-head">
          <span className="eyebrow">Study Material &amp; Tools</span>
          <h2 className="section-title" id="quick-links">
            Quick Links &amp; Resources
          </h2>
          <p className="section-sub">
            Syllabus copies, question sets, result portal and more.
          </p>
        </div>

        <div className="quick-grid">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            const body = (
              <>
                <span className="quick-card-icon" aria-hidden="true">
                  <Icon size={24} strokeWidth={1.8} />
                </span>
                <span>
                  <span className="quick-card-title">{item.label}</span>
                  <span className="quick-card-desc">{item.desc}</span>
                </span>
              </>
            );

            return item.internal ? (
              <Link key={item.label} to={item.href} className="quick-card">
                {body}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="quick-card"
              >
                {body}
                <span className="sr-only"> (opens in new tab)</span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="code-links">
        <div className="section-head">
          <span className="eyebrow">Coding &amp; Placement</span>
          <h2 className="section-title" id="code-links">
            Learn Code &amp; Prepare
          </h2>
          <p className="section-sub">
            Notes and resources for programming and placement preparation.
          </p>
        </div>

        <div className="quick-grid">
          {CODE_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="quick-card"
              >
                <span className="quick-card-icon" aria-hidden="true">
                  <Icon size={24} strokeWidth={1.8} />
                </span>
                <span>
                  <span className="quick-card-title">{item.label}</span>
                  <span className="quick-card-desc">{item.desc}</span>
                </span>
                <span className="sr-only"> (opens in new tab)</span>
              </a>
            );
          })}
        </div>
      </section>

      <Footer />
    </main>
  );
}
