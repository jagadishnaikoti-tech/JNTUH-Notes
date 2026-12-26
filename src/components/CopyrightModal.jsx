import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { LINKS } from "../data/site.js";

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

/**
 * COPYRIGHTS dialog. Content is preserved verbatim from the reference site;
 * only the visual treatment follows the new design system.
 */
export default function CopyrightModal({ onClose }) {
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const restoreFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.setTimeout(() => {
      const focusables = getFocusableElements(dialogRef.current);
      (focusables[0] || closeRef.current || dialogRef.current)?.focus?.();
    }, 0);

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (e.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = getFocusableElements(dialog);
      if (focusables.length === 0) {
        e.preventDefault();
        dialog.focus?.();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        e.preventDefault();
        first.focus();
      } else if (!dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      const target = restoreFocusRef.current;
      if (target && typeof target.focus === "function" && document.contains(target)) {
        window.setTimeout(() => {
          if (document.contains(target)) target.focus();
        }, 0);
      }
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="copyright-modal-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="modal-header">
          <h2 className="modal-title" id="copyright-modal-title">
            COPYRIGHTS ©
          </h2>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={onClose}
            ref={closeRef}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">
          Hello...👋
          <br /> This is{" "}
          <a
            href={LINKS.authorProfile}
            className="clrn"
            target="_blank"
            rel="noopener noreferrer"
          >
            JASHVA
            <span className="sr-only"> (opens in new tab)</span>
          </a>
          <br /> Currently Pursing B.Tech in St.Mary's Engineering College - Hyd.
          <hr />
          Copyright © 2023 VARUN &amp; HARISH - All Rights Reserved
          <hr /> Helped by Nagaraju &amp; Abhilash
          <hr /> Supported by St.Mary's Engineering College - Deshmukhi, Hyd.
          <hr />
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Close
          </button>
          <a
            className="btn btn-primary btn-sm"
            target="_blank"
            rel="noopener noreferrer"
            href={LINKS.feedback}
          >
            Give us Feedback
            <span className="sr-only"> (opens in new tab)</span>
          </a>
        </div>
      </div>
    </div>
  );
}
