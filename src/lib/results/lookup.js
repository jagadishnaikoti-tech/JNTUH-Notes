import { lookupMockResult, listDemoHallTickets } from "./mockProvider.js";
import { LOOKUP_STATUS, OFFICIAL_RESULTS_PORTAL, makeResponseBase } from "./schema.js";

const HALL_TICKET_RE = /^[A-Z0-9]{6,16}$/;

export function normalizeHallTicket(input) {
  return String(input || "").trim().toUpperCase();
}

export function validateHallTicket(input) {
  const hallTicket = normalizeHallTicket(input);
  if (!hallTicket) {
    return { ok: false, hallTicket, error: { code: "HALL_TICKET_REQUIRED", message: "Enter a hall ticket number." } };
  }
  if (hallTicket.length < 6 || hallTicket.length > 16) {
    return { ok: false, hallTicket, error: { code: "HALL_TICKET_INVALID_LENGTH", message: "Hall ticket number must be 6 to 16 characters." } };
  }
  if (!HALL_TICKET_RE.test(hallTicket)) {
    return { ok: false, hallTicket, error: { code: "HALL_TICKET_INVALID_FORMAT", message: "Hall ticket number can contain only letters and numbers." } };
  }
  return { ok: true, hallTicket };
}

function makeRequestId() {
  // No hall ticket in id. Random enough for diagnostics.
  return `demo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function lookupResults(input, options = {}) {
  const requestId = options.requestId || makeRequestId();
  const validation = validateHallTicket(input?.hallTicket ?? input);
  if (!validation.ok) {
    return {
      ...makeResponseBase({ status: LOOKUP_STATUS.ERROR, requestId, hallTicket: validation.hallTicket, mode: "mock" }),
      status: "invalid_input",
      error: validation.error,
      availableDemoHallTickets: listDemoHallTickets(),
    };
  }

  // Mock-only lookup. No network calls, no persistence.
  return lookupMockResult(validation.hallTicket, { requestId });
}

export function getLookupMeta() {
  return {
    status: "ok",
    provider: "mock",
    mode: "mock",
    liveLookupEnabled: false,
    officialPortal: OFFICIAL_RESULTS_PORTAL,
    availableDemoHallTickets: listDemoHallTickets(),
    disclaimer:
      "DEMONSTRATION DATA: Mock provider only. No live JNTUH requests, no real student data.",
  };
}
