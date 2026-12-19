import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { NotebookPen, Search } from "lucide-react";
import Footer from "../components/Footer.jsx";
import {
  catalogSnapshot,
  createNote,
  listNotes,
  removeNote,
  searchCatalogFiles,
  updateNote,
} from "../lib/studentData.js";

const EMPTY_FORM = {
  title: "",
  body: "",
  fileId: "",
  pageNumber: "",
  query: "",
};

function formatWhen(value) {
  const date = value?.toDate?.();
  if (!date) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function Notes() {
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [notes, setNotes] = useState([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingDelete, setPendingDelete] = useState("");

  const catalogMatches = useMemo(
    () => searchCatalogFiles(form.query, 8),
    [form.query]
  );
  const selectedFile = form.fileId ? catalogSnapshot(form.fileId) : null;

  const visibleNotes = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return notes;
    return notes.filter((note) =>
      [note.title, note.body, note.subject, note.fileId]
        .some((value) => String(value || "").toLowerCase().includes(needle))
    );
  }, [notes, filter]);

  async function reload() {
    setStatus("loading");
    setError("");
    const result = await listNotes();
    if (!result.ok) {
      setNotes([]);
      setError(result.error || "Could not load your notes.");
      setStatus("error");
      return;
    }
    setNotes(result.data || []);
    setStatus("ready");
  }

  useEffect(() => {
    reload();
  }, []);

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId("");
    setFormError("");
  }

  function startEdit(note) {
    setEditingId(note.id);
    setForm({
      title: note.title || "",
      body: note.body || "",
      fileId: note.fileId || "",
      pageNumber: note.pageNumber ? String(note.pageNumber) : "",
      query: "",
    });
    setFormError("");
    setNotice("");
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    setNotice("");
    const snapshot = form.fileId ? catalogSnapshot(form.fileId) : null;
    const payload = {
      title: form.title,
      body: form.body,
      fileId: form.fileId,
      pageNumber: form.pageNumber,
      yearId: snapshot?.yearId ?? null,
      subject: snapshot?.subject || "",
    };
    const result = editingId
      ? await updateNote(editingId, payload)
      : await createNote(payload);
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error || "Could not save that note.");
      return;
    }
    resetForm();
    setNotice(editingId ? "Note updated." : "Note saved.");
    await reload();
  }

  async function confirmDelete(noteId) {
    setFormError("");
    setNotice("");
    const result = await removeNote(noteId);
    if (!result.ok) {
      setFormError(result.error || "Could not delete that note.");
      return;
    }
    if (editingId === noteId) resetForm();
    setPendingDelete("");
    setNotice("Note deleted.");
    await reload();
  }

  return (
    <main className="page-main notes-page">
      <section className="dash-hero">
        <p className="eyebrow">My learning</p>
        <h1 className="section-title">Personal notes</h1>
        <p className="section-sub">
          Keep private study notes, optionally linked to a PDF. Page numbers are
          entered by you; the Drive preview cannot report the current page.
        </p>
        <p className="dash-year-link">
          <Link to="/dashboard">Back to my learning dashboard</Link>
        </p>
      </section>

      <section className="dash-card" aria-labelledby="notes-form-title">
        <div className="dash-card-head">
          <NotebookPen size={18} aria-hidden="true" />
          <h2 id="notes-form-title">{editingId ? "Edit note" : "Create a note"}</h2>
        </div>
        <form className="notes-form" onSubmit={onSubmit}>
          <label className="notes-field">
            <span>Title</span>
            <input
              type="text"
              value={form.title}
              maxLength={200}
              required
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            />
          </label>
          <label className="notes-field">
            <span>Note</span>
            <textarea
              value={form.body}
              maxLength={4000}
              rows={6}
              onChange={(e) => setForm((prev) => ({ ...prev, body: e.target.value }))}
            />
          </label>
          <label className="notes-field">
            <span>Link a PDF (optional)</span>
            <input
              type="search"
              value={form.query}
              placeholder="Search by title, subject or year"
              onChange={(e) => setForm((prev) => ({ ...prev, query: e.target.value }))}
            />
          </label>
          {form.query ? (
            <ul className="notes-file-picks">
              {catalogMatches.map((record) => (
                <li key={record.fileId}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        fileId: record.fileId,
                        query: "",
                      }))
                    }
                  >
                    {record.title}
                    {record.subject ? ` · ${record.subject}` : ""}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {selectedFile?.fileId ? (
            <p className="dash-status">
              Linked PDF: {selectedFile.title}
              {selectedFile.subject ? ` · ${selectedFile.subject}` : ""}{" "}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  setForm((prev) => ({ ...prev, fileId: "", pageNumber: "" }))
                }
              >
                Remove link
              </button>
            </p>
          ) : null}
          <label className="notes-field">
            <span>PDF page number (optional)</span>
            <input
              type="number"
              min="1"
              max="5000"
              step="1"
              inputMode="numeric"
              value={form.pageNumber}
              disabled={!form.fileId}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, pageNumber: e.target.value }))
              }
            />
          </label>
          {formError ? (
            <p className="dash-status dash-status-error" role="alert">
              {formError}
            </p>
          ) : null}
          {notice ? (
            <p className="dash-status" role="status">
              {notice}
            </p>
          ) : null}
          <div className="notes-form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Update note" : "Save note"}
            </button>
            {editingId ? (
              <button type="button" className="btn btn-ghost" onClick={resetForm}>
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="dash-card" aria-labelledby="notes-list-title">
        <div className="dash-card-head">
          <Search size={18} aria-hidden="true" />
          <h2 id="notes-list-title">Your notes</h2>
        </div>
        <label className="notes-field">
          <span>Search your notes</span>
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>

        {status === "loading" ? (
          <p className="dash-status" role="status">
            Loading notes…
          </p>
        ) : null}
        {status === "error" ? (
          <div className="error-state" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={reload}>
              Try again
            </button>
          </div>
        ) : null}
        {status === "ready" && visibleNotes.length === 0 ? (
          <div className="dash-empty">
            <div>
              <h3>{notes.length === 0 ? "No notes yet" : "No matching notes"}</h3>
              <p>
                {notes.length === 0
                  ? "Create a note above. You can keep it general or attach it to a PDF."
                  : "Try a different search term."}
              </p>
            </div>
          </div>
        ) : null}
        {status === "ready" && visibleNotes.length > 0 ? (
          <ul className="dash-list">
            {visibleNotes.map((note) => {
              const linked = note.fileId ? catalogSnapshot(note.fileId, note) : null;
              return (
                <li className="notes-item" key={note.id}>
                  <div>
                    <p className="dash-row-title">{note.title}</p>
                    <p className="dash-row-meta">
                      {[
                        linked?.subject || note.subject,
                        linked?.yearName,
                        note.pageNumber ? `Page ${note.pageNumber}` : "",
                        formatWhen(note.updatedAt),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {note.body ? <p className="notes-body">{note.body}</p> : null}
                    {linked?.to ? (
                      <p className="dash-row-meta">
                        <Link to={linked.to}>Open {linked.title}</Link>
                      </p>
                    ) : note.fileId ? (
                      <p className="dash-row-missing">
                        Linked PDF is no longer in the catalog.
                      </p>
                    ) : null}
                  </div>
                  <div className="notes-item-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => startEdit(note)}
                    >
                      Edit
                    </button>
                    {pendingDelete === note.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => confirmDelete(note.id)}
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setPendingDelete("")}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setPendingDelete(note.id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      <Footer />
    </main>
  );
}
