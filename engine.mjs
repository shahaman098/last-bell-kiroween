// engine.mjs — pure precedence logic for Last Bell. No DOM, no I/O, no dependencies.
// engine.mjs — pure precedence logic for Last Bell. No DOM, no I/O, no dependencies.
//
// A record is effective on the half-open interval [from, until): active at
// `from`, inactive at `until`. Only official kinds (notice, correction,
// clarification) can control. Recency dominates authority: the controlling set
// is the active official records sharing the latest `from`, and ties are
// resolved by nobody but the station guard.

export const OFFICIAL_KINDS = new Set(["notice", "correction", "clarification"]);

// The station's own deck, kept here so every surface shares one engine.
export const CARDS = [
  { id: "notice", issuer: "Stationmaster Vellacott", kind: "notice", from: 18, until: 21,
    slot: "Platform 7 at 18:40", body: "Passengers must carry a lit lantern on the platform." },
  { id: "correction", issuer: "Deputy Comptroller Halloway", kind: "correction", from: 20, until: 22,
    slot: "Platform 3 at 20:15", body: "Fog on the northern marshes. This correction supersedes the station notice at 20:00." },
  { id: "rumour", issuer: "Ticket-tout Wrenshaw", kind: "rumour", from: 19, until: 23,
    slot: "Platform 0 at 21:00", body: "Wrenshaw says he heard it from the driver's own ghost." },
];

const isOfficial = (record) => OFFICIAL_KINDS.has(record.kind);
const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

function activeOfficials(records, hour) {
  return records.filter((r) => isOfficial(r) && r.from <= hour && hour < r.until);
}

function fmtHour(value) {
  return Number.isInteger(value) ? `${value}:00` : `${value}`;
}

/**
 * Decide which official records control the station clock at `hour`.
 * Returns { status, reason, controlling, explain }. `controlling` is the full
 * controlling set (every active official record with the latest `from`),
 * sorted by id for a stable presentation — never a single winner.
 */
export function rulingAt(hour, records = CARDS) {
  const active = activeOfficials(records, hour);

  if (active.length === 0) {
    return {
      status: "none",
      reason: "no-active-record",
      controlling: [],
      explain: "No official record covers this hour, so the station guard decides.",
    };
  }

  const latest = Math.max(...active.map((r) => r.from));
  const controlling = active.filter((r) => r.from === latest).sort(byId);
  const slots = new Set(controlling.map((r) => r.slot));

  if (slots.size > 1) {
    return {
      status: "conflict",
      reason: "tie-conflict",
      controlling,
      explain: `The official records taking effect at ${fmtHour(latest)} name different platforms, so the station guard decides.`,
    };
  }

  return {
    status: "resolved",
    reason: "latest-effective",
    controlling,
    explain: `The newest official record takes effect at ${fmtHour(latest)} and boards at ${controlling[0].slot}.`,
  };
}

/**
 * Classify every record at `hour`: future, expired, rumour, active or
 * controlling. This is the record office's view of the engine's reasoning.
 */
export function traceAt(hour, records = CARDS) {
  const { controlling } = rulingAt(hour, records);
  const controllingIds = new Set(controlling.map((r) => r.id));

  return records.map((record) => {
    let state;
    if (!isOfficial(record)) state = "rumour";
    else if (hour < record.from) state = "future";
    else if (hour >= record.until) state = "expired";
    else if (controllingIds.has(record.id)) state = "controlling";
    else state = "active";
    return { ...record, state };
  });
}

/**
 * The game's answer key. A record id is correct exactly when it names a
 * controlling record of a resolved ruling; "guard" is correct exactly when
 * the ruling is a conflict or none.
 */
export function evaluateChoice(hour, id, records = CARDS) {
  const { status, controlling } = rulingAt(hour, records);

  if (status !== "resolved") {
    const reason = status === "conflict"
      ? "The latest official notices disagree."
      : "No official notice covers this time.";
    if (id === "guard") {
      return {
        correct: true,
        status: "guard",
        feedback: `Correct. ${reason} The station guard will confirm the platform.`,
      };
    }
    return {
      correct: false,
      status: "retry",
      feedback: `${reason} Ask the station guard to confirm.`,
    };
  }

  const selected = controlling.find((r) => r.id === id);
  if (selected) {
    return { correct: true, status: "correct", feedback: `Correct. Board at ${selected.slot}.` };
  }

  const rumour = records.some((r) => r.id === id && !isOfficial(r));
  return {
    correct: false,
    status: "retry",
    feedback: rumour
      ? "A rumour cannot change the timetable. Look for an official notice that applies now."
      : "Check the issuer and start time. Use the newest applicable official notice.",
  };
}
