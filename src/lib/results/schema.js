// Normalized JNTUH Results Engine schema (clean-room, Phase 3B mock foundation).
// No real upstream/provider integration. No PII persistence.

export const LOOKUP_STATUS = Object.freeze({
  OK: "ok",
  PARTIAL: "partial",
  NOT_FOUND: "not_found",
  PENDING: "pending",
  RATE_LIMITED: "rate_limited",
  UPSTREAM_UNAVAILABLE: "upstream_unavailable",
  ERROR: "error",
});

export const EXAM_TYPES = Object.freeze([
  "regular",
  "supplementary",
  "revaluation",
  "challenge",
  "grace",
  "unknown",
]);

export const RESULT_VALUES = Object.freeze(["pass", "fail", "absent", "withheld", "unknown"]);

export const OFFICIAL_RESULTS_PORTAL = "https://results3.jntuh.ac.in/login";

export const DEMO_DISCLAIMER =
  "DEMONSTRATION DATA: This result is generated from fictional mock records for product testing only. It is not an official JNTUH result. Verify real results on the official JNTUH portal.";

export function maskHallTicket(value) {
  const ht = String(value || "").trim().toUpperCase();
  if (!ht) return "";
  if (ht.length <= 4) return "*".repeat(ht.length);
  return `${ht.slice(0, 4)}${"*".repeat(Math.max(2, ht.length - 6))}${ht.slice(-2)}`;
}

export function makeResponseBase({ status, requestId, hallTicket, mode = "mock" }) {
  return {
    status,
    requestId,
    source: {
      provider: "mock",
      mode,
      fetchedAt: new Date().toISOString(),
      dataFreshness: "mock",
      officialPortal: OFFICIAL_RESULTS_PORTAL,
      disclaimer: DEMO_DISCLAIMER,
      isDemo: true,
      genuineSourceIntegrated: false,
      verificationStatus: "demo_fixture",
    },
    input: {
      hallTicketMasked: maskHallTicket(hallTicket),
    },
  };
}
