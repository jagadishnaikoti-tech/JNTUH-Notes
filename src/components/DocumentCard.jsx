import { ExternalLink, Eye, FileText } from "lucide-react";
import { extLabel } from "../data/site.js";
import AuthDownloadLink from "./AuthDownloadLink.jsx";
import BookmarkButton from "./BookmarkButton.jsx";

function formatBytes(bytes) {
  if (!bytes) return "";
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}

export default function DocumentCard({
  file,
  onPreview,
  showSubject = false,
  subject = "",
  yearName = "",
  yearId = "",
  groupId = "",
  folderId = "",
}) {
  const canPreview = typeof onPreview === "function";

  return (
    <article
      className="doc-card"
      data-doc-id={file.fileId}
      data-doc-title={file.title}
      // Context (subject/year) comes from the page for analytics; fall back to
      // whatever the crawled node carries.
      data-doc-subject={subject || file.subject || ""}
      data-doc-year={yearName || ""}
      data-doc-year-id={yearId || ""}
    >
      <div className="doc-card-head">
        <span className="doc-icon" aria-hidden="true">
          <FileText size={18} />
        </span>
        <span className="doc-badge">{extLabel(file.ext)}</span>
        {showSubject && file.subject ? (
          <span className="doc-badge">{file.subject}</span>
        ) : null}
      </div>

      <h3 className="doc-title">{file.title}</h3>
      <p className="doc-path">
        {file.path}
        {file.bytes ? ` • ${formatBytes(file.bytes)}` : ""}
      </p>

      <div className="doc-actions">
        {canPreview ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            data-doc-action="view"
            onClick={() => onPreview(file)}
          >
            <Eye size={15} aria-hidden="true" />
            Preview
          </button>
        ) : null}
        <a
          className="btn btn-ghost btn-sm"
          href={file.url}
          data-doc-action="open"
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={15} aria-hidden="true" />
          Open
          <span className="sr-only"> (opens in new tab)</span>
        </a>
        <AuthDownloadLink
          className="btn btn-ghost btn-sm"
          href={file.downloadUrl}
          fileId={file.fileId}
          title={file.title}
        />
        <BookmarkButton
          resource={{
            ...file,
            subject: subject || file.subject || "",
            yearId: yearId || file.yearId || "",
            groupId: groupId || file.groupId || "",
            folderId: folderId || file.folderId || "",
          }}
        />
      </div>
    </article>
  );
}
