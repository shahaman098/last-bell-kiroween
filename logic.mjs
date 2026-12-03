// Adapted from Kiro's scoped implementation proposal. Validity is half-open.
export const CARDS = [
  { id: "notice", issuer: "Stationmaster Vellacott", kind: "notice", from: 18, until: 21,
    slot: "Platform 7 at 18:40", body: "Passengers must carry a lit lantern on the platform." },
  { id: "correction", issuer: "Deputy Comptroller Halloway", kind: "correction", from: 20, until: 22,
    slot: "Platform 3 at 20:15", body: "Fog on the northern marshes. This correction supersedes the station notice at 20:00." },
  { id: "rumour", issuer: "Ticket-tout Wrenshaw", kind: "rumour", from: 19, until: 23,
    slot: "Platform 0 at 21:00", body: "Wrenshaw says he heard it from the driver's own ghost." },
];

function latestNotices(hour, cards) {
  const active = cards.filter(card => (card.kind === "notice" || card.kind === "correction") &&
    card.from <= hour && hour < card.until);
  const latestStart = Math.max(...active.map(card => card.from));
  return active.filter(card => card.from === latestStart);
}

function disagree(notices) {
  return new Set(notices.map(card => card.slot)).size > 1;
}

export function resolveSchedule(hour, cards = CARDS) {
  const latest = latestNotices(hour, cards);
  return disagree(latest) ? null : latest[0] ?? null;
}

export function evaluateChoice(hour, id, cards = CARDS) {
  const controlling = latestNotices(hour, cards);
  const conflict = disagree(controlling);
  if (conflict || controlling.length === 0) {
    const reason = conflict ? "The latest official notices disagree." : "No official notice covers this time.";
    if (id === "guard") {
      return { correct: true, status: "guard", feedback: `Correct. ${reason} The station guard will confirm the platform.` };
    }
    return { correct: false, status: "retry", feedback: `${reason} Ask the station guard to confirm.` };
  }

  const selected = controlling.find(card => card.id === id);
  if (selected) {
    return { correct: true, status: "correct", feedback: `Correct. Board at ${selected.slot}.` };
  }
  const rumour = cards.some(card => card.id === id && card.kind === "rumour");
  return {
    correct: false,
    status: "retry",
    feedback: rumour
      ? "A rumour cannot change the timetable. Look for an official notice that applies now."
      : "Check the issuer and start time. Use the newest applicable official notice.",
  };
}

export function checkChoice(hour, id, cards = CARDS) {
  return evaluateChoice(hour, id, cards).feedback;
}
