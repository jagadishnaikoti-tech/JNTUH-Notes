import { useCallback, useEffect, useState } from "react";
import {
  listActivity,
  listBookmarks,
  listExams,
  listPracticeSessions,
  listProgress,
  loadAcademicPreferences,
} from "./studentData.js";

const EMPTY = {
  preferences: { yearId: null, semester: null },
  activity: [],
  bookmarks: [],
  exams: [],
  progress: [],
  practiceSessions: [],
};

export default function useStudentDashboard(enabled) {
  const [status, setStatus] = useState(enabled ? "loading" : "idle");
  const [error, setError] = useState("");
  const [data, setData] = useState(EMPTY);

  const reload = useCallback(async () => {
    if (!enabled) {
      setStatus("idle");
      setData(EMPTY);
      setError("");
      return;
    }

    setStatus("loading");
    setError("");

    const [preferences, activity, bookmarks, exams, progress, practiceSessions] =
      await Promise.all([
        loadAcademicPreferences(),
        listActivity(),
        listBookmarks(),
        listExams(),
        listProgress(),
        listPracticeSessions(),
      ]);

    const failed = [
      preferences,
      activity,
      bookmarks,
      exams,
      progress,
      practiceSessions,
    ].find((result) => !result.ok);
    if (failed) {
      setData(EMPTY);
      setError(failed.error || "Could not load your dashboard.");
      setStatus("error");
      return;
    }

    setData({
      preferences: preferences.data || EMPTY.preferences,
      activity: activity.data || [],
      bookmarks: bookmarks.data || [],
      exams: exams.data || [],
      progress: progress.data || [],
      practiceSessions: practiceSessions.data || [],
    });
    setStatus("ready");
  }, [enabled]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { status, error, data, reload, setData };
}
