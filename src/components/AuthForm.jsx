import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import Footer from "./Footer.jsx";
import { SITE } from "../data/site.js";
import "../styles/auth.css";

/**
 * Shared building blocks for the public authentication pages
 * (Sign in / Create account / Forgot password / Account).
 *
 * They keep the forms accessible and consistent: real <label> elements, visible
 * focus states, aria-invalid + aria-describedby on invalid fields, a polite
 * status region for confirmations and an assertive one for errors.
 */

/** Page shell: branded card + the standard site footer. */
export function AuthPage({ title, subtitle, children, wide = false }) {
  return (
    <main className="page-main">
      <div className="auth-layout">
        <div className={`auth-card${wide ? " auth-card-wide" : ""}`}>
          <Link className="auth-brand" to="/" title={`${SITE.heading} · Home`}>
            <span className="auth-brand-mark" aria-hidden="true">
              <BookOpen size={20} />
            </span>
            <span className="auth-brand-text">
              <strong>{SITE.heading}</strong>
              <em>{SITE.brand}</em>
            </span>
          </Link>

          <h1 className="auth-title">{title}</h1>
          {subtitle ? <p className="auth-sub">{subtitle}</p> : null}

          {children}
        </div>
      </div>
      <Footer />
    </main>
  );
}

/** Inline message. `error` is assertive; `success`/`info` are polite. */
export function AuthMessage({ tone = "error", children }) {
  const Icon =
    tone === "error" ? ShieldAlert : tone === "success" ? ShieldCheck : ShieldCheck;
  return (
    <p
      className={`auth-message auth-message-${tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon size={16} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/**
 * Labelled input with optional icon, hint, inline error and password reveal.
 */
export function AuthInput({
  id,
  label,
  icon: Icon,
  type = "text",
  value,
  onChange,
  autoComplete,
  placeholder,
  required = false,
  disabled = false,
  hint,
  error,
  reveal = false,
  autoFocus = false,
}) {
  const [show, setShow] = useState(false);
  const describedBy =
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined;
  const inputType = reveal ? (show ? "text" : "password") : type;

  return (
    <div className={`auth-field${error ? " has-error" : ""}`}>
      <label className="auth-label" htmlFor={id}>
        {Icon ? <Icon size={14} aria-hidden="true" /> : null}
        {label}
      </label>

      <span className={`auth-input-wrap${reveal ? " has-reveal" : ""}`}>
        <input
          id={id}
          name={id}
          className="auth-input"
          type={inputType}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
        />
        {reveal ? (
          <button
            type="button"
            className="auth-reveal"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            disabled={disabled}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : null}
      </span>

      {hint && !error ? (
        <p className="auth-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="auth-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Primary submit button with a built-in loading state. */
export function AuthSubmit({
  children,
  loadingChildren,
  submitting = false,
  icon: Icon,
  disabled = false,
}) {
  return (
    <button
      type="submit"
      className="auth-submit"
      disabled={disabled || submitting}
    >
      {submitting ? (
        <>
          <Loader2 size={16} className="auth-spin" aria-hidden="true" />
          {loadingChildren || "Please wait…"}
        </>
      ) : (
        <>
          {Icon ? <Icon size={16} aria-hidden="true" /> : null}
          {children}
        </>
      )}
    </button>
  );
}

/** Small "or" separator used between the form and its alternative links. */
export function AuthAlt({ children }) {
  return <div className="auth-alt">{children}</div>;
}

/** Centred loading placeholder for the protected-route guard. */
export function AuthLoading({ label = "Loading…" }) {
  return (
    <div className="auth-loading" role="status">
      <Loader2 size={20} className="auth-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

export function GoogleIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true" focusable="false">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92a8.78 8.78 0 0 0 2.68-6.62Z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.95v2.33A9 9 0 0 0 9 18Z"/>
      <path fill="#FBBC05" d="M3.97 10.71A5.41 5.41 0 0 1 3.69 9c0-.59.1-1.16.28-1.71V4.96H.95A9 9 0 0 0 0 9c0 1.45.35 2.82.95 4.04l3.02-2.33Z"/>
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.9 11.42 0 9 0A9 9 0 0 0 .95 4.96l3.02 2.33c.71-2.13 2.69-3.71 5.03-3.71Z"/>
    </svg>
  );
}

export function GoogleButton({ onClick, loading, disabled, children = "Continue with Google" }) {
  return (
    <button
      type="button"
      className="auth-google-btn"
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading ? <Loader2 size={18} className="auth-spin" aria-hidden="true" /> : <GoogleIcon />}
      <span>{children}</span>
    </button>
  );
}

export function AuthDivider({ label = "OR" }) {
  return (
    <div className="auth-divider" role="separator" aria-label={label}>
      <span>{label}</span>
    </div>
  );
}
