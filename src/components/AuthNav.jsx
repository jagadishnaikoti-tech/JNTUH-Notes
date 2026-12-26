import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookMarked, CalendarDays, LayoutDashboard, LogIn, LogOut, Timer, User, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "../styles/auth.css";

/**
 * Authentication controls shown in the site chrome.
 *
 *  - variant="header"  : compact control for the top bar
 *  - variant="sidebar" : full-width block in the sidebar / mobile drawer
 *
 * While Firebase resolves the session nothing is shown, so a signed-in visitor
 * never briefly sees "Sign in" (and vice-versa). Rendering the sign-out control
 * updates automatically when auth state changes.
 */
const MENUITEM_SELECTOR = '[role="menuitem"]:not([aria-disabled="true"]):not([disabled])';

function getMenuItems(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(MENUITEM_SELECTOR)).filter((el) => {
    if (!(el instanceof HTMLElement)) return false;
    if (el.hidden || el.closest("[hidden]")) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    return el.getClientRects().length > 0;
  });
}

export default function AuthNav({ variant = "header" }) {
  const { status, isAuthenticated, displayName, initial, user, signOut } =
    useAuth();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const menuListRef = useRef(null);
  const navigate = useNavigate();

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      window.setTimeout(() => {
        if (triggerRef.current && document.contains(triggerRef.current)) {
          triggerRef.current.focus();
        }
      }, 0);
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const items = getMenuItems(menuListRef.current);
    const index = items.length > 0 ? 0 : -1;
    setActiveIndex(index);
    if (index >= 0) {
      window.setTimeout(() => items[index]?.focus(), 0);
    }
  }, [open]);

  const focusMenuItem = (index) => {
    const items = getMenuItems(menuListRef.current);
    if (!items.length) return;
    const next = ((index % items.length) + items.length) % items.length;
    setActiveIndex(next);
    items[next]?.focus();
  };

  const handleMenuKeyDown = (event) => {
    const items = getMenuItems(menuListRef.current);
    if (!items.length) return;
    const currentIndex = Math.max(0, items.indexOf(document.activeElement));
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusMenuItem(currentIndex + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        focusMenuItem(currentIndex - 1);
        break;
      case "Home":
        event.preventDefault();
        focusMenuItem(0);
        break;
      case "End":
        event.preventDefault();
        focusMenuItem(items.length - 1);
        break;
      case "Tab":
        // Sensible disclosure/menu behavior: allow Tab to move naturally, but close menu.
        setOpen(false);
        break;
      default:
        break;
    }
  };

  async function handleSignOut() {
    setOpen(false);
    try {
      await signOut();
    } finally {
      // Return to a public page; the auth listener updates the chrome.
      navigate("/", { replace: true });
    }
  }

  // --- Loading: render a neutral placeholder to avoid layout shift ---------
  if (status === "loading") {
    return (
      <span
        className={`auth-nav auth-nav-${variant} auth-nav-loading`}
        aria-hidden="true"
      />
    );
  }

  // --- Signed out (or Firebase not configured) -----------------------------
  if (!isAuthenticated) {
    if (variant === "sidebar") {
      return (
        <div className="auth-side-block">
          <p className="auth-side-label">Your account</p>
          <Link className="auth-side-link" to="/signin">
            <LogIn size={16} aria-hidden="true" />
            <span>Sign in</span>
          </Link>
          <Link className="auth-side-link auth-side-link-cta" to="/signup">
            <UserPlus size={16} aria-hidden="true" />
            <span>Create account</span>
          </Link>
        </div>
      );
    }

    return (
      <div className="auth-nav auth-nav-header">
        <Link className="auth-nav-link" to="/signin">
          <LogIn size={16} aria-hidden="true" />
          <span className="auth-nav-label">Sign in</span>
        </Link>
        <Link className="auth-nav-cta" to="/signup">
          Create account
        </Link>
      </div>
    );
  }

  // --- Signed in -----------------------------------------------------------
  if (variant === "sidebar") {
    return (
      <div className="auth-side-block auth-side-user">
        <p className="auth-side-label">Signed in</p>
        <span className="auth-side-identity">
          <span className="auth-avatar" aria-hidden="true">
            {initial}
          </span>
          <span className="auth-side-id">
            <strong>{displayName}</strong>
            <span>{user?.email}</span>
          </span>
        </span>
        <Link className="auth-side-link" to="/account">
          <User size={16} aria-hidden="true" />
          <span>My account</span>
        </Link>
        <button
          type="button"
          className="auth-side-link"
          onClick={handleSignOut}
        >
          <LogOut size={16} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    );
  }

  const menuItems = [
    { type: "link", to: "/dashboard", label: "My learning", icon: LayoutDashboard },
    { type: "link", to: "/notes", label: "Personal notes", icon: BookMarked },
    { type: "link", to: "/exams", label: "Exam timetable", icon: CalendarDays },
    { type: "link", to: "/practice", label: "Practice Arena", icon: Timer },
    { type: "link", to: "/account", label: "My account", icon: User },
    { type: "button", label: "Sign out", icon: LogOut, onClick: handleSignOut },
  ];

  return (
    <div className="auth-nav auth-nav-header" ref={menuRef}>
      <button
        type="button"
        className="auth-account"
        ref={triggerRef}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${displayName}`}
      >
        <span className="auth-avatar" aria-hidden="true">
          {initial}
        </span>
        <span className="auth-account-name">{displayName}</span>
      </button>

      {open ? (
        <div className="auth-dropdown" role="menu" aria-label="Account" ref={menuListRef} onKeyDown={handleMenuKeyDown}>
          <div className="auth-dropdown-head">
            <span className="auth-avatar auth-avatar-lg" aria-hidden="true">
              {initial}
            </span>
            <span className="auth-dropdown-id">
              <strong>{displayName}</strong>
              <span>{user?.email}</span>
            </span>
          </div>
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            const commonProps = {
              role: "menuitem",
              className: "auth-dropdown-item",
              tabIndex: index === activeIndex ? 0 : -1,
              onClick: () => {
                if (item.onClick) item.onClick();
                else setOpen(false);
              },
            };
            if (item.type === "link") {
              return (
                <Link key={item.label} to={item.to} {...commonProps}>
                  <Icon size={15} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            }
            return (
              <button key={item.label} type="button" {...commonProps}>
                <Icon size={15} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
