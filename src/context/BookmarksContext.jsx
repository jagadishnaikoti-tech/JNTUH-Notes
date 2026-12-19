import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./AuthContext.jsx";
import {
  bookmarkInputFromResource,
  listBookmarks,
  removeBookmark,
  saveBookmark,
} from "../lib/studentData.js";

const BookmarksContext = createContext(null);

export function BookmarksProvider({ children }) {
  const { status: authStatus, isAuthenticated } = useAuth();
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [ids, setIds] = useState(() => new Set());

  const reload = useCallback(async () => {
    if (authStatus === "loading") {
      setStatus("loading");
      return;
    }
    if (!isAuthenticated) {
      setIds(new Set());
      setError("");
      setStatus("idle");
      return;
    }

    setStatus("loading");
    setError("");
    const result = await listBookmarks();
    if (!result.ok) {
      setIds(new Set());
      setError(result.error || "Could not load saved PDFs.");
      setStatus("error");
      return;
    }
    setIds(new Set((result.data || []).map((row) => row.fileId || row.id)));
    setStatus("ready");
  }, [authStatus, isAuthenticated]);

  useEffect(() => {
    reload();
  }, [reload]);

  const save = useCallback(async (resource) => {
    const payload = bookmarkInputFromResource(resource);
    const result = await saveBookmark(payload);
    if (result.ok) {
      setIds((prev) => new Set(prev).add(payload.fileId));
    }
    return result;
  }, []);

  const remove = useCallback(async (fileId) => {
    const result = await removeBookmark(fileId);
    if (result.ok) {
      setIds((prev) => {
        const next = new Set(prev);
        next.delete(fileId);
        return next;
      });
    }
    return result;
  }, []);

  const value = useMemo(
    () => ({
      status,
      error,
      ids,
      isSaved: (fileId) => ids.has(fileId),
      save,
      remove,
      reload,
    }),
    [status, error, ids, save, remove, reload]
  );

  return (
    <BookmarksContext.Provider value={value}>{children}</BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  const ctx = useContext(BookmarksContext);
  if (!ctx) throw new Error("useBookmarks must be used inside BookmarksProvider");
  return ctx;
}
