// pbt.test.mjs — the eight properties from the design, 200 cases each,
// seeded so a failure reproduces, shrunk so the smallest case is reported.
import test from "node:test";
import assert from "node:assert/strict";

import { evaluateChoice, rulingAt, traceAt } from "./engine.mjs";
import { makeRng, runProperty, shuffleDeck } from "./pbt.mjs";

const CASES = 200;

const idsOf = (ruling) => ruling.controlling.map((r) => r.id).sort().join("|");
const slotsOf = (ruling) => ruling.controlling.map((r) => r.slot).sort().join("|");
const signature = (hour, deck) => {
  const ruling = rulingAt(hour, deck);
  return JSON.stringify({ status: ruling.status, ids: idsOf(ruling) });
};

const extraRecord = (id, kind, from, until, slot) => ({
  id,
  issuer: "Generated Clerk",
  kind,
  from,
  until,
  slot,
  body: "Generated extra record.",
});

function assertProperty(name, seed, property) {
  const result = runProperty({ name, cases: CASES, seed, property });
  assert.ok(
    result.ok,
    `${name} failed on case ${result.caseIndex ?? "?"} with smallest case: ${JSON.stringify(result.case)}`,
  );
}

test("property: permutation invariance", () => {
  assertProperty("permutation", 101, ({ deck, hour }) => {
    const base = rulingAt(hour, deck);
    for (let s = 0; s < 8; s += 1) {
      const shuffled = shuffleDeck(makeRng(9001 + s * 37), deck);
      const other = rulingAt(hour, shuffled);
      if (other.status !== base.status) return false;
      if (slotsOf(other) !== slotsOf(base)) return false;
      if (idsOf(other) !== idsOf(base)) return false;
    }
    return true;
  });
});

test("property: idempotence", () => {
  assertProperty("idempotence", 202, ({ deck, hour }) => {
    const first = rulingAt(hour, deck);
    const second = rulingAt(hour, deck);
    return JSON.stringify({
      status: first.status, reason: first.reason, ids: idsOf(first), explain: first.explain,
    }) === JSON.stringify({
      status: second.status, reason: second.reason, ids: idsOf(second), explain: second.explain,
    });
  });
});

test("property: half-open boundaries", () => {
  assertProperty("half-open", 303, ({ deck }) => deck.every((record) => {
    if (record.kind === "rumour") return true;
    const atFrom = traceAt(record.from, deck).find((r) => r.id === record.id);
    const atUntil = traceAt(record.until, deck).find((r) => r.id === record.id);
    const activeAtFrom = atFrom?.state === "active" || atFrom?.state === "controlling";
    return activeAtFrom && atUntil?.state === "expired";
  }));
});

test("property: guard is correct exactly when the ruling is not resolved", () => {
  assertProperty("guard-only", 404, ({ deck, hour }) => {
    const ruling = rulingAt(hour, deck);
    return evaluateChoice(hour, "guard", deck).correct === (ruling.status !== "resolved");
  });
});

test("property: appending a rumour changes nothing", () => {
  assertProperty("rumour-inert", 505, ({ deck, hour }) => {
    const rumour = extraRecord("extra-rumour", "rumour", 17, 30, "Platform 5 at 12:12");
    return signature(hour, deck) === signature(hour, [...deck, rumour]);
  });
});

test("property: an older official record cannot change a resolved ruling", () => {
  assertProperty("older-inert", 606, ({ deck, hour }) => {
    const base = rulingAt(hour, deck);
    if (base.status !== "resolved") return true;
    const latest = Math.max(...base.controlling.map((r) => r.from));
    if (latest <= 17) return true;
    const older = extraRecord("older-record", "notice", latest - 1, hour + 2, "Platform 9 at 09:09");
    return signature(hour, deck) === signature(hour, [...deck, older]);
  });
});

test("property: a newer official record becomes controlling", () => {
  assertProperty("newer-dominates", 707, ({ deck, hour }) => {
    const base = rulingAt(hour, deck);
    if (base.status !== "resolved") return true;
    const latest = Math.max(...base.controlling.map((r) => r.from));
    if (latest >= hour) return true; // no room for a newer active from
    const newer = extraRecord("newer-record", "notice", latest + 1, hour + 2, "Platform 8 at 08:08");
    const next = rulingAt(hour, [...deck, newer]);
    return next.status === "resolved" && idsOf(next) === "newer-record";
  });
});

test("property: a resolved ruling accepts exactly the controlling record ids", () => {
  assertProperty("single-answer", 808, ({ deck, hour }) => {
    const ruling = rulingAt(hour, deck);
    if (ruling.status !== "resolved") return true;
    const accepted = deck
      .filter((record) => evaluateChoice(hour, record.id, deck).correct)
      .map((record) => record.id)
      .sort()
      .join("|");
    if (accepted !== idsOf(ruling)) return false;
    return !evaluateChoice(hour, "guard", deck).correct;
  });
});
