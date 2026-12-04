// logic.mjs — thin re-export. The engine (engine.mjs) owns the precedence
// rules; this module keeps the original game's public API unchanged so
// app.mjs and logic.test.mjs keep working.

import { CARDS, evaluateChoice, rulingAt } from "./engine.mjs";

export { CARDS, evaluateChoice, rulingAt, traceAt, OFFICIAL_KINDS } from "./engine.mjs";

export function resolveSchedule(hour, cards = CARDS) {
  const ruling = rulingAt(hour, cards);
  return ruling.status === "resolved" ? ruling.controlling[0] : null;
}

export function checkChoice(hour, id, cards = CARDS) {
  return evaluateChoice(hour, id, cards).feedback;
}
