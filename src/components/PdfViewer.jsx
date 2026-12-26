import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Loader2, TriangleAlert, X } from "lucide-react";
import AuthDownloadLink from "./AuthDownloadLink.jsx";
import BookmarkButton from "./BookmarkButton.jsx";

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
 * In-app PDF/document preview as a centered modal. Files live on Google Drive
 * (`/file/d/<id>/preview` embed). Open/Download keep the original Drive URLs.
 * Shared by SubjectPage, SearchPage, and QuestionsPage — do not fork per year.
 */
export default function PdfViewer({ file, onClose }) {
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const restoreFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const [frameState, setFrameState] = useState("loading"); // loading | ready | error

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!file) return undefined;
    if (!restoreFocusRef.current) {
      restoreFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    return () => {
      const target = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (target && typeof target.focus === "function" && document.contains(target)) {
        window.setTimeout(() => {
          if (document.contains(target)) target.focus();
        }, 0);
      }
    };
  }, [file]);

  useEffect(() => {
    if (!file) return undefined;

    setFrameState(file.fileId ? "loading" : "error");

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Defer focus so the portal node is attached.
    const focusTimer = window.setTimeout(() => {
      const dialog = dialogRef.current;
      const active = document.activeElement;
      if (dialog && active && dialog.contains(active)) return;
      const focusables = getFocusableElements(dialog);
      (focusables[0] || closeRef.current || dialog)?.focus?.();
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
      document.body.style.overflow = prevOverflow;
    };
  }, [file]);

  if (!file) return null;

  const hasId = Boolean(file.fileId);
  const embedUrl = hasId
    ? `https://drive.google.com/file/d/${file.fileId}/preview`
    : "";
  const openUrl = file.url || embedUrl || file.downloadUrl || "#";
  const downloadUrl = file.downloadUrl || file.url || "#";
  const title = file.title || "Document preview";
  const showError = frameState === "error" || !hasId;

  const modal = (
    <div
      className="viewer-wrap"
      data-doc-id={file.fileId || ""}
      data-doc-title={title}
      role="presentation"
      onMouseDown={(e) => {
        // Prefer mousedown so backdrop dismiss works even if iframe steals click.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="viewer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={frameState === "loading"}
        onMouseDown={(e) => e.stopPropagation()}
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="viewer-head">
          <span className="viewer-title" id={titleId} title={title}>
            {title}
          </span>
          <div className="viewer-tools">
            <a
              href={openUrl}
              data-doc-action="open"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-sm"
            >
              <ExternalLink size={15} aria-hidden="true" />
              Open PDF
              <span className="sr-only"> (opens in new tab)</span>
            </a>
            <AuthDownloadLink
              href={downloadUrl}
              fileId={file.fileId}
              title={title}
              className="btn btn-primary btn-sm"
            />
            <BookmarkButton resource={file} />
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-icon"
              onClick={onClose}
              ref={closeRef}
              aria-label="Close preview"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="viewer-body">
          {frameState === "loading" && hasId ? (
            <div className="viewer-status" role="status" aria-live="polite">
              <Loader2 size={22} className="viewer-spin" aria-hidden="true" />
              <span>Loading preview…</span>
            </div>
          ) : null}

          {showError ? (
            <div className="viewer-status viewer-status-error" role="alert">
              <TriangleAlert size={22} aria-hidden="true" />
              <p>
                Preview is unavailable for this document.
                {openUrl && openUrl !== "#" ? (
                  <>
                    {" "}
                    <a
                      href={openUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-doc-action="open"
                    >
                      Open PDF
                      <span className="sr-only"> (opens in new tab)</span>
                    </a>{" "}
                    instead.
                  </>
                ) : null}
              </p>
            </div>
          ) : (
            <iframe
              className={
                "viewer-frame" +
                (frameState === "loading" ? " is-loading" : "")
              }
              src={embedUrl}
              title={`Preview of ${title}`}
              allow="autoplay"
              onLoad={() => setFrameState("ready")}
              onError={() => setFrameState("error")}
            />
          )}

          <noscript>
            <p className="viewer-fallback">
              Preview requires JavaScript.{" "}
              <a href={openUrl} target="_blank" rel="noopener noreferrer">
                Open PDF
                <span className="sr-only"> (opens in new tab)</span>
              </a>
              .
            </p>
          </noscript>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modal, document.body);
}
