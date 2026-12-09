import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Code2,
  GraduationCap,
  ListChecks,
  Menu,
  Search,
  Target,
  X,
} from "lucide-react";
import { LINKS, SITE, YEARS, getYearStats } from "../data/site.js";
import { useSidebar } from "./SidebarContext.jsx";
import Breadcrumbs from "./Breadcrumbs.jsx";
import SearchBar from "./SearchBar.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import SoundToggle from "./SoundToggle.jsx";
import AuthNav from "./AuthNav.jsx";
import SocialChannels from "./SocialChannels.jsx";

const isPath = (pathname, to) =>
  to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

const YEAR_LINKS = YEARS.map((year) => {
  const stats = getYearStats(year);
  return {
    to: `/year/${year.id}`,
    label: year.name,
    meta: `${stats.subjects} subjects`,
  };
});

const QUESTION_LINKS = [
  { to: "/questions/guaranteed", label: "Guaranteed Questions", meta: "Exam essentials" },
  { to: "/questions/short", label: "Short Questions", meta: "2-mark revision" },
  { to: "/sitemaps", label: "All study material", meta: "Full index" },
];

const RESOURCE_LINKS = [
  { to: "/code", label: "Learn Code", meta: "Roadmaps & placement" },
  { to: "/search", label: "Search material", meta: "821 documents" },
  { to: "/alerts", label: "Alert Radar", meta: "Verified JNTUH notices" },
  { to: "/sitemaps", label: "Site Map", meta: "Every page, one list" },
];

const EXTERNAL_LINKS = [
  { href: LINKS.results, label: "Check Results" },
  { href: LINKS.r22Syllabus, label: "R22 Syllabus" },
  { href: LINKS.r18, label: "R18 PDFs" },
];

export default function Header() {
  const { pathname } = useLocation();
  const { mobileOpen, toggleMobile, closeMobile, isDesktop } = useSidebar();
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileGroup, setMobileGroup] = useState(null);
  const navRef = useRef(null);
  const closeRef = useRef(null);
  const drawerRef = useRef(null);
  const mobileDialogOpen = !isDesktop && mobileOpen;

  useEffect(() => {
    setOpenMenu(null);
    closeMobile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return undefined;
    const onPointerDown = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) setOpenMenu(null);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    if (!mobileDialogOpen) return undefined;
    const previous = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMobile();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = drawerRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const focusables = nodes
        ? [...nodes].filter((el) => el.getClientRects().length > 0)
        : [];
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [mobileDialogOpen, closeMobile]);

  const toggleMenu = (name) => setOpenMenu((current) => (current === name ? null : name));
  const hoverProps = (name) => ({
    onMouseEnter: () => {
      if (isDesktop) setOpenMenu(name);
    },
    onMouseLeave: () => {
      if (isDesktop) setOpenMenu((current) => (current === name ? null : current));
    },
  });
  const toggleMobileGroup = (name) =>
    setMobileGroup((current) => (current === name ? null : name));

  return (
    <>
      <header className="site-header" ref={navRef}>
        <div className="nav-shell">
          <Link className="brand" to="/" title={`${SITE.heading} · Home`} onClick={closeMobile}>
            <span className="brand-mark" aria-hidden="true">
              <BookOpen size={22} strokeWidth={2.2} />
            </span>
            <span className="brand-text">
              <strong>{SITE.heading}</strong>
              <small>{SITE.brand}</small>
            </span>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            <Link className={"nav-link" + (isPath(pathname, "/") ? " is-active" : "")} to="/">
              Home
            </Link>

            <div
              className={"nav-drop" + (openMenu === "subjects" ? " is-open" : "")}
              {...hoverProps("subjects")}
            >
              <button
                type="button"
                className={"nav-drop-toggle" + (isPath(pathname, "/year") ? " is-active" : "")}
                aria-expanded={openMenu === "subjects"}
                aria-haspopup="true"
                onClick={() => toggleMenu("subjects")}
              >
                Browse Subjects
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              <div className="nav-menu-panel" role="menu">
                <p className="nav-menu-label">Academic years</p>
                {YEAR_LINKS.map((item) => (
                  <Link key={item.to} to={item.to} role="menuitem">
                    {item.label}
                    <span>{item.meta}</span>
                  </Link>
                ))}
                <Link className="nav-menu-all" to="/years" role="menuitem">
                  All subject folders
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div
              className={"nav-drop" + (openMenu === "questions" ? " is-open" : "")}
              {...hoverProps("questions")}
            >
              <button
                type="button"
                className={
                  "nav-drop-toggle" +
                  (isPath(pathname, "/questions") ? " is-active" : "")
                }
                aria-expanded={openMenu === "questions"}
                aria-haspopup="true"
                onClick={() => toggleMenu("questions")}
              >
                Questions
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              <div className="nav-menu-panel" role="menu">
                <p className="nav-menu-label">Exam preparation</p>
                {QUESTION_LINKS.map((item) => (
                  <Link key={item.to} to={item.to} role="menuitem">
                    {item.label}
                    <span>{item.meta}</span>
                  </Link>
                ))}
                <a
                  className="nav-menu-all"
                  href={LINKS.guaranteeQns}
                  target="_blank"
                  rel="noopener noreferrer"
                  role="menuitem"
                >
                  Open JNTUH-IQ tool
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div
              className={"nav-drop" + (openMenu === "resources" ? " is-open" : "")}
              {...hoverProps("resources")}
            >
              <button
                type="button"
                className={
                  "nav-drop-toggle" +
                  (isPath(pathname, "/code") || isPath(pathname, "/search") || isPath(pathname, "/sitemaps")
                    ? " is-active"
                    : "")
                }
                aria-expanded={openMenu === "resources"}
                aria-haspopup="true"
                onClick={() => toggleMenu("resources")}
              >
                Resources
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              <div className="nav-menu-panel" role="menu">
                <p className="nav-menu-label">Study &amp; placement</p>
                {RESOURCE_LINKS.map((item) => (
                  <Link key={item.to} to={item.to} role="menuitem">
                    {item.label}
                    <span>{item.meta}</span>
                  </Link>
                ))}
                <p className="nav-menu-label" style={{ marginTop: 10 }}>
                  Official links
                </p>
                {EXTERNAL_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                  >
                    {item.label}
                    <span>New tab</span>
                  </a>
                ))}
              </div>
            </div>

            <Link
              className={"nav-link" + (isPath(pathname, "/alerts") ? " is-active" : "")}
              to="/alerts"
            >
              Notices
            </Link>
            <Link
              className={"nav-link" + (isPath(pathname, "/code") ? " is-active" : "")}
              to="/code"
            >
              Coding
            </Link>
          </nav>

          <div className="nav-actions">
            <Link className="nav-icon-btn" to="/search" aria-label="Search study material" title="Search">
              <Search size={18} aria-hidden="true" />
            </Link>
            <AuthNav />
            <ThemeToggle />
            <SoundToggle />
            <button
              type="button"
              className="nav-icon-btn nav-burger"
              onClick={toggleMobile}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              aria-controls="site-mobile-nav"
            >
              {mobileOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {pathname !== "/" && !pathname.startsWith("/admin") ? (
          <div className="page-crumbs">
            <Breadcrumbs />
          </div>
        ) : null}
      </header>

      <div
        className={"mobile-nav-overlay" + (mobileOpen ? " is-open" : "")}
        role="presentation"
        onClick={closeMobile}
      />

      <aside
        id="site-mobile-nav"
        ref={drawerRef}
        className={"mobile-nav" + (mobileOpen ? " is-open" : "")}
        aria-label="Mobile navigation"
        aria-hidden={!mobileOpen ? true : undefined}
        inert={!mobileOpen ? "" : undefined}
      >
        <div className="mobile-nav-head">
          <Link className="brand" to="/" onClick={closeMobile}>
            <span className="brand-mark" aria-hidden="true">
              <BookOpen size={20} strokeWidth={2.2} />
            </span>
            <span className="brand-text">
              <strong>{SITE.heading}</strong>
              <small>{SITE.brand}</small>
            </span>
          </Link>
          <button
            type="button"
            className="nav-icon-btn"
            onClick={closeMobile}
            aria-label="Close navigation menu"
            ref={closeRef}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="mobile-nav-body">
          <SearchBar id="mobile-search" compact onSubmitted={closeMobile} />

          <Link className="mobile-link" to="/" onClick={closeMobile}>
            <BookOpen size={16} aria-hidden="true" /> Home
          </Link>

          <div className="mobile-group">
            <button
              type="button"
              className="mobile-group-toggle"
              aria-expanded={mobileGroup === "subjects"}
              onClick={() => toggleMobileGroup("subjects")}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                <GraduationCap size={16} aria-hidden="true" style={{ color: "var(--ed-primary)" }} />
                Browse Subjects
              </span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>
            {mobileGroup === "subjects" ? (
              <div className="mobile-group-panel">
                {YEAR_LINKS.map((item) => (
                  <Link key={item.to} to={item.to} onClick={closeMobile}>
                    {item.label}
                    <span>{item.meta}</span>
                  </Link>
                ))}
                <Link to="/years" onClick={closeMobile}>
                  All subject folders
                </Link>
              </div>
            ) : null}
          </div>

          <div className="mobile-group">
            <button
              type="button"
              className="mobile-group-toggle"
              aria-expanded={mobileGroup === "questions"}
              onClick={() => toggleMobileGroup("questions")}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                <Target size={16} aria-hidden="true" style={{ color: "var(--ed-primary)" }} />
                Questions
              </span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>
            {mobileGroup === "questions" ? (
              <div className="mobile-group-panel">
                <Link to="/questions/guaranteed" onClick={closeMobile}>
                  Guaranteed Questions <span>Exam essentials</span>
                </Link>
                <Link to="/questions/short" onClick={closeMobile}>
                  Short Questions <span>2-mark revision</span>
                </Link>
                <Link to="/sitemaps" onClick={closeMobile}>
                  All study material
                </Link>
              </div>
            ) : null}
          </div>

          <div className="mobile-group">
            <button
              type="button"
              className="mobile-group-toggle"
              aria-expanded={mobileGroup === "resources"}
              onClick={() => toggleMobileGroup("resources")}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                <ListChecks size={16} aria-hidden="true" style={{ color: "var(--ed-primary)" }} />
                Resources
              </span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>
            {mobileGroup === "resources" ? (
              <div className="mobile-group-panel">
                {RESOURCE_LINKS.map((item) => (
                  <Link key={item.to} to={item.to} onClick={closeMobile}>
                    {item.label}
                    <span>{item.meta}</span>
                  </Link>
                ))}
                {EXTERNAL_LINKS.map((item) => (
                  <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer">
                    {item.label}
                    <span>New tab</span>
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <Link className="mobile-link" to="/alerts" onClick={closeMobile}>
            <Target size={16} aria-hidden="true" /> JNTUH Notices
          </Link>
          <Link className="mobile-link" to="/code" onClick={closeMobile}>
            <Code2 size={16} aria-hidden="true" /> Coding &amp; Placement
          </Link>

          <div className="mobile-nav-foot">
            <div className="mobile-prefs">
              <span className="mobile-prefs-label">Interface sound</span>
              <SoundToggle />
            </div>
            <AuthNav variant="sidebar" />
            <SocialChannels variant="sidebar" />
          </div>
        </div>
      </aside>
    </>
  );
}
