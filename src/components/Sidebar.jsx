import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BookMarked,
  BookOpen,
  ChevronsLeft,
  ChevronsRight,
  GraduationCap,
  Home,
  X,
} from "lucide-react";
import { SITE, YEARS } from "../data/site.js";
import { useSidebar } from "./SidebarContext.jsx";
import SidebarItem from "./SidebarItem.jsx";
import AuthNav from "./AuthNav.jsx";

const SUBJECT_PATH = /^\/subject\/([^/]+)\/([^/]+)/;

/** Structured navigation model derived from the site data (single source). */
const NAV = {
  home: { to: "/", label: "Home", icon: Home },
  years: { to: "/years", label: "Select Year", icon: GraduationCap },
};

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    if (!(el instanceof HTMLElement)) return false;
    if (el.hasAttribute("disabled") || el.getAttribute("aria-hidden") === "true") return false;
    if (el.hidden || el.closest("[hidden]")) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    return el.getClientRects().length > 0;
  });
}

export default function Sidebar() {
  const { pathname } = useLocation();
  const {
    collapsed,
    hoverRail,
    mobileOpen,
    closeMobile,
    toggleCollapsed,
    expand,
    openRail,
    closeRail,
  } = useSidebar();
  const closeTimer = useRef(0);
  const sidebarRef = useRef(null);
  const mobileCloseBtnRef = useRef(null);
  const restoreFocusRef = useRef(null);
  const wasMobileOpenRef = useRef(false);

  const subjectMatch = SUBJECT_PATH.exec(pathname);
  const activeFolderId = subjectMatch ? subjectMatch[2] : null;
  const activeGroupId = subjectMatch ? subjectMatch[1] : null;

  const yearActive = (id) =>
    pathname === `/year/${id}` || activeGroupId === `year${id}`;

  const [openYears, setOpenYears] = useState(() => {
    const initial = {};
    for (const y of YEARS) if (yearActive(y.id)) initial[y.id] = true;
    return initial;
  });

  // Keep the group that owns the current route expanded, and collapse the
  // drawer whenever the destination changes (mobile friendly).
  useEffect(() => {
    for (const y of YEARS) {
      if (yearActive(y.id)) {
        setOpenYears((prev) => (prev[y.id] ? prev : { ...prev, [y.id]: true }));
      }
    }
    closeMobile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Lock body scroll while the mobile drawer is open.
  useEffect(() => {
    if (!mobileOpen) {
      if (wasMobileOpenRef.current) {
        wasMobileOpenRef.current = false;
        const shouldRestore = restoreFocusRef.current?.restoreOnClose;
        const target = restoreFocusRef.current?.el;
        restoreFocusRef.current = null;
        if (shouldRestore && target && typeof target.focus === "function" && document.contains(target)) {
          window.setTimeout(() => {
            if (document.contains(target)) target.focus();
          }, 0);
        }
      }
      return undefined;
    }

    wasMobileOpenRef.current = true;
    const active = document.activeElement;
    if (active instanceof HTMLElement) {
      restoreFocusRef.current = { el: active, restoreOnClose: false };
    }

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const focusables = getFocusableElements(sidebarRef.current);
      (focusables[0] || mobileCloseBtnRef.current || sidebarRef.current)?.focus?.();
    }, 0);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (restoreFocusRef.current) restoreFocusRef.current.restoreOnClose = true;
        closeMobile();
        return;
      }
      if (e.key !== "Tab") return;

      const container = sidebarRef.current;
      if (!container) return;
      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        e.preventDefault();
        container.focus?.();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement;
      if (e.shiftKey) {
        if (current === first || !container.contains(current)) {
          e.preventDefault();
          last.focus();
        }
      } else if (current === last) {
        e.preventDefault();
        first.focus();
      } else if (!container.contains(current)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prev;
    };
  }, [mobileOpen, closeMobile]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const cancelRailClose = () => {
    window.clearTimeout(closeTimer.current);
  };

  const handleRailEnter = () => {
    if (!hoverRail) return;
    cancelRailClose();
    openRail();
  };

  const handleRailLeave = (event) => {
    if (!hoverRail) return;
    // A mouse click leaves focus on the control, but the rail should still
    // close when the pointer leaves. Keyboard focus keeps it open.
    if (event.currentTarget.querySelector(":focus-visible")) return;
    cancelRailClose();
    closeTimer.current = window.setTimeout(() => closeRail(), 160);
  };

  const handleRailBlur = (event) => {
    if (!hoverRail) return;
    if (event.currentTarget.contains(event.relatedTarget)) return;
    if (event.currentTarget.matches(":hover")) return;
    closeRail();
  };
  const toggleYear = (id) => {
    if (collapsed) {
      expand();
      setOpenYears((prev) => ({ ...prev, [id]: true }));
      return;
    }
    setOpenYears((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const subjectCount = (year) =>
    year.subjects.filter((s) => !s.disabled && s.folderId).length;

  const requestCloseMobile = (restoreFocus = false) => {
    if (restoreFocus && restoreFocusRef.current) {
      restoreFocusRef.current.restoreOnClose = true;
    }
    closeMobile();
  };

  return (
    <>
      {mobileOpen ? (
        <div
          className="sidebar-overlay"
          role="presentation"
          onClick={() => requestCloseMobile(true)}
        />
      ) : null}

      <aside
        id="primary-sidebar"
        className={
          "sidebar" +
          (collapsed ? " is-collapsed" : "") +
          (hoverRail ? " is-hover-rail" : "")
        }
        aria-label="Main navigation"
        ref={sidebarRef}
        tabIndex={-1}
        onMouseEnter={handleRailEnter}
        onMouseLeave={handleRailLeave}
        onFocusCapture={handleRailEnter}
        onBlurCapture={handleRailBlur}
      >
        <div className="sidebar-brand">
          <Link className="sidebar-brand-inner" to="/" title={`${SITE.heading} - Home`}>
            <span className="sidebar-brand-mark" aria-hidden="true">
              <BookOpen size={22} strokeWidth={2} />
            </span>
            <span className="sidebar-brand-text">
              <span className="sidebar-brand-title">{SITE.heading}</span>
              <span className="sidebar-brand-sub">{SITE.brand}</span>
            </span>
          </Link>
          <button
            type="button"
            className="sidebar-close"
            aria-label="Close navigation"
            onClick={() => requestCloseMobile(true)}
            ref={mobileCloseBtnRef}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          <p className="sidebar-section-label">Main menu</p>
          <SidebarItem
            to={NAV.home.to}
            label={NAV.home.label}
            icon={NAV.home.icon}
            active={pathname === "/"}
            collapsed={collapsed}
          />
          <SidebarItem
            to={NAV.years.to}
            label={NAV.years.label}
            icon={NAV.years.icon}
            active={pathname === "/years"}
            collapsed={collapsed}
          />

          <div className="sidebar-section-divider" aria-hidden="true" />
          <p className="sidebar-section-label">Subjects by year</p>

          {YEARS.map((year) => {
            const open = !!openYears[year.id];
            const panelId = `sidebar-year-${year.id}`;
            return (
              <div className="sb-group" key={year.id}>
                <button
                  type="button"
                  className={
                    "sb-group-toggle" + (yearActive(year.id) ? " is-current" : "")
                  }
                  aria-expanded={collapsed ? undefined : open}
                  aria-controls={panelId}
                  onClick={() => toggleYear(year.id)}
                  title={collapsed ? year.name : undefined}
                >
                  <span className="sb-item-icon" aria-hidden="true">
                    <BookMarked size={18} strokeWidth={2} />
                  </span>
                  <span className="sb-item-label sb-group-label">
                    {year.name}
                  </span>
                  <span className="sb-item-badge">{subjectCount(year)}</span>
                  <ChevronsRight
                    className={"sb-group-arrow" + (open ? " is-open" : "")}
                    size={16}
                    aria-hidden="true"
                  />
                </button>

                {open ? (
                  <div className="sb-group-panel" id={panelId}>
                    {year.subjects.map((subject) => {
                      const isActive = activeFolderId === subject.folderId;
                      return (
                        <SidebarItem
                          key={subject.label}
                          className="sb-sub"
                          to={
                            subject.disabled || !subject.folderId
                              ? undefined
                              : `/subject/year${year.id}/${subject.folderId}`
                          }
                          label={subject.label}
                          active={isActive}
                          disabled={subject.disabled || !subject.folderId}
                        />
                      );
                    })}
                    {(year.extras || []).map((extra) => (
                      <SidebarItem
                        key={extra.label}
                        className="sb-sub"
                        to={`/subject/year${year.id}/${extra.folderId}`}
                        label={extra.label}
                        active={activeFolderId === extra.folderId}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-profile-slot">
            <AuthNav variant="sidebar" />
          </div>
          <button
            type="button"
            className="sidebar-collapse"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            hidden={hoverRail}
          >
            {collapsed ? (
              <ChevronsRight size={18} aria-hidden="true" />
            ) : (
              <ChevronsLeft size={18} aria-hidden="true" />
            )}
            <span className="sidebar-collapse-label">Collapse</span>
          </button>
        </div>
      </aside>
    </>
  );
}
