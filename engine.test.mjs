// engine.test.mjs — example tests for the engine contract.
import test from "node:test";
import assert from "node:assert/strict";

import { CARDS, evaluateChoice, rulingAt, traceAt } from "./engine.mjs";
import { resolveSchedule } from "./logic.mjs";

const lantern = {
  id: "lantern-notice", issuer: "Stationmistress Quill", kind: "notice",
  from: 18, until: 21, slot: "Platform 7 at 18:40",
  body: "Carry a lit lantern behind the brass rail.",
};
const fog = {
  id: "fog-correction", issuer: "Deputy Harrow", kind: "correction",
  from: 20, until: 22, slot: "Platform 3 at 20:15",
  body: "Marsh fog thickens; the northbound call moves to Platform 3.",
};
const ghost = {
  id: "ghost-rumour", issuer: "Porter Fennick", kind: "rumour",
  from: 19, until: 23, slot: "Platform 0 at 21:00",
  body: "Fennick swears the last bell summons the train from the fog itself.",
};
const nightClarification = {
  id: "night-clarification", issuer: "Night Superintendent Brack", kind: "clarification",
  from: 21, until: 24, slot: "Platform 6 at 21:30",
  body: "The Wraithbound Express is confirmed for Platform 6 tonight.",
};

test("a single active official record resolves", () => {
  const ruling = rulingAt(19, [lantern]);
  assert.equal(ruling.status, "resolved");
  assert.equal(ruling.reason, "latest-effective");
  assert.deepEqual(ruling.controlling, [lantern]);
  assert.equal(typeof ruling.explain, "string");
  assert.match(ruling.explain, /Platform 7 at 18:40/);
});

test("same-from official records with different slots conflict regardless of kind", () => {
  const variant = { ...lantern, id: "lantern-variant", slot: "Platform 9 at 18:40" };
  const ruling = rulingAt(18, [lantern, variant]);
  assert.equal(ruling.status, "conflict");
  assert.equal(ruling.reason, "tie-conflict");
  assert.deepEqual(ruling.controlling.map((r) => r.id), ["lantern-notice", "lantern-variant"]);
  assert.match(ruling.explain, /station guard/);

  // Recency dominates authority: a correction and a notice from the same hour clash.
  const correction = { ...fog, id: "evening-correction", from: 18, until: 21 };
  const noticeAt18 = { ...lantern, id: "evening-notice", slot: "Platform 5 at 18:20" };
  const clash = rulingAt(18, [correction, noticeAt18]);
  assert.equal(clash.status, "conflict");
  assert.equal(clash.controlling.length, 2);
});

test("no active official record yields none", () => {
  const ruling = rulingAt(22, [lantern]);
  assert.equal(ruling.status, "none");
  assert.equal(ruling.reason, "no-active-record");
  assert.deepEqual(ruling.controlling, []);
  assert.match(ruling.explain, /station guard/);
  assert.equal(rulingAt(20.9, [lantern]).status, "resolved");
  assert.equal(rulingAt(21, [lantern]).status, "none");
});

test("half-open boundaries: active at from, inactive at until", () => {
  const deck = [fog];
  assert.equal(rulingAt(20, deck).status, "resolved");
  assert.deepEqual(rulingAt(20, deck).controlling, [fog]);
  assert.equal(rulingAt(22, deck).status, "none");
});

test("a clarification is official and can control", () => {
  const deck = [lantern, nightClarification];
  const ruling = rulingAt(21.5, deck);
  assert.equal(ruling.status, "resolved");
  assert.deepEqual(rulingAt(21.5, deck).controlling, [nightClarification]);
});

test("rumours never control and never cause a conflict", () => {
  const deck = [lantern, fog, ghost];
  const withRumour = rulingAt(19, deck);
  assert.equal(withRumour.status, "resolved");
  assert.deepEqual(withRumour.controlling, [lantern]);
  assert.equal(rulingAt(19, [lantern, fog]).status, "resolved");
  assert.deepEqual(rulingAt(19, [lantern, fog]).controlling, [lantern]);
  assert.equal(rulingAt(22, [ghost]).status, "none");
});

test("an older official record cannot change a resolved ruling; a newer one controls", () => {
  const older = { ...fog, id: "older-notice", from: 19, until: 23, slot: "Platform 2 at 20:05" };
  const newer = {
    id: "newer-correction", issuer: "Controller Vane", kind: "correction",
    from: 21, until: 23, slot: "Platform 5 at 21:10",
    body: "The northbound call moves to Platform 5.",
  };
  const base = rulingAt(20, [fog, lantern]);
  assert.deepEqual(base.controlling, [fog]);
  assert.deepEqual(rulingAt(20, [fog, lantern, older]).controlling, [fog]);
  const ruled = rulingAt(21, [fog, lantern, older, newer]);
  assert.equal(ruled.status, "resolved");
  assert.deepEqual(ruled.controlling, [newer]);
});

test("evaluateChoice accepts only a controlling id of a resolved ruling", () => {
  const deck = [lantern, fog, ghost];
  assert.equal(evaluateChoice(20, "fog-correction", deck).correct, true);
  assert.equal(evaluateChoice(20, "fog-correction", deck).status, "correct");
  assert.equal(evaluateChoice(20, "lantern-notice", deck).correct, false);
  assert.equal(evaluateChoice(20, "ghost-rumour", deck).correct, false);
  assert.equal(evaluateChoice(20, "guard", deck).correct, false);
  // Conflict and none hours: only the guard is right.
  const variant = { ...fog, id: "fog-variant", slot: "Platform 9 at 20:15" };
  for (const id of ["fog-correction", "fog-variant", "guard"]) {
    assert.equal(evaluateChoice(20, id, [fog, variant]).correct, id === "guard");
  }
  for (const id of ["lantern-notice", "ghost-rumour", "guard"]) {
    assert.equal(evaluateChoice(22, id, deck).correct, id === "guard");
  }
});

test("rulingAt is permutation invariant and idempotent", () => {
  const variant = { ...lantern, id: "lantern-variant", slot: "Platform 9 at 18:40" };
  const deck = [lantern, variant, fog];
  const base = rulingAt(18, deck);
  const orders = [
    [lantern, variant, fog], [lantern, fog, variant],
    [variant, lantern, fog], [variant, fog, lantern],
    [fog, lantern, variant], [fog, variant, lantern],
  ];
  for (const order of orders) {
    const other = rulingAt(18, order);
    assert.equal(other.status, base.status);
    assert.deepEqual(other.controlling.map((r) => r.id), base.controlling.map((r) => r.id));
    assert.deepEqual(other.controlling.map((r) => r.slot), base.controlling.map((r) => r.slot));
  }
  assert.deepEqual(rulingAt(18, deck), rulingAt(18, deck));
});

test("traceAt classifies every record at the hour", () => {
  const future = { ...nightClarification, id: "late-notice", from: 23, until: 26 };
  const deck = [lantern, fog, ghost, future, nightClarification];
  const states = Object.fromEntries(traceAt(20.5, deck).map((r) => [r.id, r.state]));
  assert.equal(states["lantern-notice"], "active");   // official, active, superseded
  assert.equal(states["fog-correction"], "controlling");
  assert.equal(states["ghost-rumour"], "rumour");
  assert.equal(states["late-notice"], "future");
  assert.equal(states["night-clarification"], "future");
  const lateStates = Object.fromEntries(traceAt(22, deck).map((r) => [r.id, r.state]));
  assert.equal(lateStates["fog-correction"], "expired");
  assert.equal(lateStates["lantern-notice"], "expired");
  assert.equal(lateStates["night-clarification"], "controlling");
});

test("logic.mjs re-exports keep the game API working", () => {
  assert.deepEqual(CARDS.length, 3);
  assert.equal(resolveSchedule(19)?.id, "notice");
  assert.equal(resolveSchedule(20)?.id, "correction");
  assert.equal(resolveSchedule(22), null);
  assert.equal(resolveSchedule(24), null);
  const { watches } = { watches: [18, 20, 22] };
  for (const hour of watches) {
    resolveSchedule(hour);
  }
});
