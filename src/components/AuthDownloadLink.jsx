import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Download } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";

const PENDING_DOWNLOAD_KEY = "jntuh_pending_download";

/**
 * UX-only download gate. Public Google Drive URLs remain reachable outside the
 * app; this control only steers guests to the existing /signin?next= flow.
 */

function currentPath(location) {
  return `${location.pathname}${location.search || ""}`;
}

function storePendingDownload(intent) {
  try {
    sessionStorage.setItem(PENDING_DOWNLOAD_KEY, JSON.stringify(intent));
  } catch {
    // sessionStorage may be unavailable; sign-in redirect still works.
  }
}

function consumePendingDownload() {
  try {
    const raw = sessionStorage.getItem(PENDING_DOWNLOAD_KEY);
    sessionStorage.removeItem(PENDING_DOWNLOAD_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Shared gated Download control.
 *
 * Authenticated: normal Drive download anchor (same URLs as before).
 * Guest: same visual control, navigates to /signin?next=<current page>.
 * Auth loading: inert control (avoids briefly exposing the Drive href).
 */
export default function AuthDownloadLink({
  href,
  fileId = "",
  title = "",
  className = "btn btn-ghost btn-sm",
  children,
}) {
  const { isAuthenticated, status } = useAuth();
  const location = useLocation();
  const showToast = useToast();
  const path = currentPath(location);
  const loading = status === "loading";

  // After return from sign-in: remind once, never auto-download.
  useEffect(() => {
    if (!isAuthenticated) return;
    const intent = consumePendingDownload();
    if (!intent) return;
    if (intent.path === path) {
      showToast("You’re signed in. Tap Download again to save the file.");
    }
  }, [isAuthenticated, path, showToast]);

  const label = children ?? (
    <>
      <Download size={15} aria-hidden="true" />
      Download
    </>
  );

  if (loading) {
    return (
      <button
        type="button"
        className={className}
        disabled
        aria-busy="true"
        aria-label="Checking sign-in before download"
      >
        {label}
      </button>
    );
  }

  if (isAuthenticated) {
    return (
      <a
        className={className}
        href={href}
        data-doc-action="download"
        target="_blank"
        rel="noopener noreferrer"
      >
        {label}
        <span className="sr-only"> (opens in new tab)</span>
      </a>
    );
  }

  const next = encodeURIComponent(path);
  const signInHref = `/signin?next=${next}`;

  return (
    <a
      className={className}
      href={signInHref}
      title="Sign in required to download"
      aria-label="Sign in to download"
      onClick={() => {
        storePendingDownload({
          path,
          fileId: fileId || "",
          title: title || "",
        });
      }}
    >
      {label}
    </a>
  );
}
