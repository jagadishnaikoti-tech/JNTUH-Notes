// Resolve saved/recent fileIds against the existing local catalog.
// Never invents Drive URLs: links use the same subject routes as the rest of the site.

import { FILE_RECORDS } from "./search.js";
import { getResourceByFolderId } from "../data/site.js";

const FILES_BY_ID = new Map(FILE_RECORDS.map((record) => [record.fileId, record]));

export function getCatalogFile(fileId) {
  if (!fileId) return null;
  return FILES_BY_ID.get(fileId) || null;
}

export function subjectRouteForFile(fileId, fallback = {}) {
  const record = getCatalogFile(fileId);
  const groupId = record?.groupId || fallback.groupId || "";
  const folderId = record?.folderId || fallback.folderId || "";
  if (!groupId || !folderId || !getResourceByFolderId(folderId)) return null;
  return `/subject/${groupId}/${folderId}`;
}

export function bookmarkInputFromResource(resource = {}) {
  const snapshot = catalogSnapshot(resource.fileId, resource);
  return {
    fileId: snapshot.fileId,
    title: snapshot.title,
    ext: snapshot.ext || resource.ext || "",
    path: snapshot.path || resource.path || "",
    groupId: snapshot.groupId || resource.groupId || "",
    folderId: snapshot.folderId || resource.folderId || resource.subjectFolderId || "",
    yearId: snapshot.yearId ?? resource.yearId ?? null,
    subject: snapshot.subject || resource.subject || "",
  };
}

export function searchCatalogFiles(query, limit = 12) {
  const needle = String(query || "").trim().toLowerCase();
  const rows = needle
    ? FILE_RECORDS.filter((record) =>
        [record.title, record.subject, record.path, record.year]
          .some((value) => String(value || "").toLowerCase().includes(needle))
      )
    : FILE_RECORDS;
  return rows.slice(0, limit);
}

export function catalogSnapshot(fileId, fallback = {}) {
  const record = getCatalogFile(fileId);
  return {
    fileId: fileId || record?.fileId || "",
    title: record?.title || fallback.title || "Study document",
    subject: record?.subject || fallback.subject || "",
    yearId: record?.yearId ?? fallback.yearId ?? null,
    yearName: record?.year || fallback.yearName || "",
    groupId: record?.groupId || fallback.groupId || "",
    folderId: record?.folderId || fallback.folderId || "",
    path: record?.path || fallback.path || "",
    ext: record?.ext || fallback.ext || "",
    to: subjectRouteForFile(fileId, fallback),
  };
}
