import { useEffect } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { catalogSnapshot, recordActivity } from "../lib/studentData.js";

/**
 * Records signed-in preview/open/download activity for the learning dashboard.
 * Guests are ignored. Failures never interrupt browsing.
 */
export default function StudentActivityTracker() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    function onClick(event) {
      const el = event.target?.closest?.("a, button");
      if (!el) return;

      const host = el.closest?.("[data-doc-id]");
      const fileId =
        el.getAttribute("data-doc-id") || host?.getAttribute("data-doc-id") || "";
      const action = el.getAttribute("data-doc-action") || "";
      if (!fileId || !["view", "open", "download"].includes(action)) return;

      const snapshot = catalogSnapshot(fileId, {
        title:
          el.getAttribute("data-doc-title") ||
          host?.getAttribute("data-doc-title") ||
          "",
        subject: host?.getAttribute("data-doc-subject") || "",
        yearId: host?.getAttribute("data-doc-year-id") || "",
        groupId: "",
        folderId: "",
      });

      recordActivity({
        fileId,
        title: snapshot.title,
        action,
        groupId: snapshot.groupId,
        folderId: snapshot.folderId,
        yearId: snapshot.yearId,
        subject: snapshot.subject,
      }).catch(() => {});
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [isAuthenticated]);

  return null;
}
