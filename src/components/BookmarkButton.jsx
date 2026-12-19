import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useBookmarks } from "../context/BookmarksContext.jsx";
import { useToast } from "./ToastContext.jsx";
import { isResourceId } from "../lib/studentDb.js";

export default function BookmarkButton({
  resource,
  className = "btn btn-ghost btn-sm",
}) {
  const { status: authStatus, isAuthenticated } = useAuth();
  const { status, isSaved, save, remove } = useBookmarks();
  const showToast = useToast();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  const fileId = resource?.fileId || "";
  if (!isResourceId(fileId)) return null;

  const saved = isAuthenticated && isSaved(fileId);
  const next = encodeURIComponent(location.pathname + location.search);

  if (authStatus === "loading") {
    return (
      <button type="button" className={className} disabled aria-busy="true">
        <Bookmark size={15} aria-hidden="true" />
        Save PDF
      </button>
    );
  }

  if (!isAuthenticated) {
    return (
      <Link
        className={className}
        to={`/signin?next=${next}`}
        aria-label={`Sign in to save ${resource.title || "this PDF"}`}
      >
        <Bookmark size={15} aria-hidden="true" />
        Save PDF
      </Link>
    );
  }

  async function onToggle() {
    if (busy || status === "loading") return;
    setBusy(true);
    const result = saved ? await remove(fileId) : await save(resource);
    setBusy(false);
    if (!result.ok) {
      showToast(result.error || "Could not update that saved PDF.");
      return;
    }
    showToast(saved ? "Removed from saved PDFs." : "PDF saved.");
  }

  return (
    <button
      type="button"
      className={`${className}${saved ? " is-saved" : ""}`}
      aria-pressed={saved}
      aria-label={saved ? `Remove saved PDF ${resource.title || ""}`.trim() : `Save PDF ${resource.title || ""}`.trim()}
      disabled={busy || status === "loading"}
      onClick={onToggle}
    >
      {saved ? (
        <BookmarkCheck size={15} aria-hidden="true" />
      ) : (
        <Bookmark size={15} aria-hidden="true" />
      )}
      {saved ? "Saved" : "Save PDF"}
    </button>
  );
}
