import test from "node:test";
import assert from "node:assert/strict";
import { CARDS, checkChoice, evaluateChoice, resolveSchedule } from "./logic.mjs";
import { FOG_SHIFT } from "./shifts.mjs";

test("correction takes over at its effective time", () => {
  assert.equal(resolveSchedule(19).id, "notice");
  assert.equal(resolveSchedule(20).id, "correction");
  assert.match(checkChoice(20, "correction"), /^Correct/);
  assert.doesNotMatch(checkChoice(20, "notice"), /^Correct/);
});

test("rumour cannot override or replace the timetable", () => {
  assert.doesNotMatch(checkChoice(20, "rumour"), /^Correct/);
  assert.equal(resolveSchedule(22), null);
  assert.match(checkChoice(22, "rumour"), /station guard/);
});

test("two same-time official records in conflict require confirmation", () => {
  const [notice] = CARDS;
  const conflict = { ...notice, id: "other", slot: "Platform 9 at 18:40" };
  assert.equal(resolveSchedule(18, [notice, conflict]), null);
});

test("the guard is a correct choice only when the timetable needs confirmation", () => {
  assert.equal(evaluateChoice(18, "guard").correct, false);
  assert.equal(evaluateChoice(20, "guard").correct, false);
  assert.equal(evaluateChoice(22, "guard").status, "guard");
  assert.equal(evaluateChoice(22, "guard").correct, true);
  assert.equal(evaluateChoice(22, "correction").correct, false);
  assert.equal(evaluateChoice(22, "rumour").correct, false);
});

test("a third conflicting notice requires confirmation in all six source orders", () => {
  const [a] = CARDS;
  const b = { ...a, id: "duplicate" };
  const c = { ...a, id: "conflict", slot: "Platform 9 at 18:40" };
  for (const cards of [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]) {
    assert.equal(resolveSchedule(18, cards), null);
    assert.equal(evaluateChoice(18, "guard", cards).correct, true);
  }
  assert.equal(evaluateChoice(18, b.id, [a, b]).correct, true);
});

test("the playable Fog shift switches from a notice to a conflict to a clarification", () => {
  const { watches, cards } = FOG_SHIFT;
  assert.deepEqual(watches, [19, 21, 23]);
  assert.equal(resolveSchedule(19, cards).id, "fog-notice");
  assert.equal(resolveSchedule(21, cards), null);
  assert.equal(resolveSchedule(23, cards).id, "fog-clarification");
  for (const [hour, expected] of [[19, "fog-notice"], [21, "guard"], [23, "fog-clarification"]]) {
    const accepted = [...cards.map(card => card.id), "guard"]
      .filter(id => evaluateChoice(hour, id, cards).correct);
    assert.deepEqual(accepted, [expected]);
  }
  assert.match(evaluateChoice(21, "fog-dispatch-A", cards).feedback, /notices disagree/);
  assert.match(evaluateChoice(22, "rumour").feedback, /No official notice covers/);
});

test("just before midnight the clarification stands, at midnight only the guard is right", () => {
  const { cards } = FOG_SHIFT;
  // 23.999: only fog-clarification (from 23, until 24) is the latest official record.
  assert.equal(resolveSchedule(23.999, cards).id, "fog-clarification");
  assert.equal(evaluateChoice(23.999, "fog-clarification", cards).correct, true);
  assert.equal(evaluateChoice(23.999, "fog-clarification", cards).status, "correct");
  assert.equal(evaluateChoice(23.999, "guard", cards).correct, false);
  assert.equal(evaluateChoice(23.999, "fog-dispatch-B", cards).correct, false);

  // 24: half-open intervals mean no official notice covers midnight itself.
  assert.equal(resolveSchedule(24, cards), null);
  assert.equal(evaluateChoice(24, "fog-clarification", cards).correct, false);
  assert.equal(evaluateChoice(24, "guard", cards).correct, true);
  assert.equal(evaluateChoice(24, "guard", cards).status, "guard");
  assert.match(evaluateChoice(24, "fog-clarification", cards).feedback, /No official notice covers/);
});
