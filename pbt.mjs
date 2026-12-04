// pbt.mjs — a tiny seeded property-based testing kit. No dependencies.
//
// Exports a PRNG, a record-deck generator, a property runner (200 cases by
// default, one seed per case so failures reproduce) and a greedy shrinker
// that reports the smallest failing case.

export function makeRng(seed) {
  // mulberry32
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick(rng, items) {
  return items[randInt(rng, 0, items.length - 1)];
}

export const OFFICIAL_KIND_POOL = ["notice", "correction", "clarification"];
const PLATFORMS = ["Platform 2", "Platform 4", "Platform 7"];

/**
 * A case is { deck, hour }: 1–6 records with an id, an official or rumour
 * kind, an integer `from` in 17–24, a duration of 1–6 hours, and a slot drawn
 * from three platforms; the hour is in 17–29 so expiry boundaries get hit.
 */
export function generateCase(rng) {
  const count = randInt(rng, 1, 6);
  const deck = [];
  for (let i = 1; i <= count; i += 1) {
    const kind = rng() < 0.25 ? "rumour" : pick(rng, OFFICIAL_KIND_POOL);
    const from = randInt(rng, 17, 24);
    const duration = randInt(rng, 1, 6);
    deck.push({
      id: `card-${i}`,
      issuer: `Generated Clerk ${i}`,
      kind,
      from,
      until: from + duration,
      slot: `${pick(rng, PLATFORMS)} at ${randInt(rng, 10, 59)}`,
      body: "Generated record body for the property run.",
    });
  }
  return { deck, hour: randInt(rng, 17, 29) };
}

export function shuffleDeck(rng, deck) {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, 0, i);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function passes(property, testCase) {
  try {
    return property(testCase) === true;
  } catch {
    return false;
  }
}

/**
 * Run `cases` generated cases. On the first failure, greedily shrink the case
 * and return { ok: false, name, caseIndex, case } — `case` is the smallest
 * failing case, ready to be printed as JSON.
 */
export function runProperty({ name, cases = 200, seed = 1, generate = generateCase, property }) {
  for (let i = 0; i < cases; i += 1) {
    const rng = makeRng((seed + i * 7919) >>> 0);
    const generated = generate(rng);
    if (!passes(property, generated)) {
      const minimal = shrinkCase(generated, property);
      return { ok: false, name, caseIndex: i, case: minimal };
    }
  }
  return { ok: true, name, cases };
}

/**
 * Greedy shrinker: drop records, then narrow hours (pull each `from` toward
 * 17, pull each `until` toward `from + 1`, pull the hour toward 17), keeping
 * every change only while the property still fails.
 */
export function shrinkCase(original, property) {
  let current = { hour: original.hour, deck: original.deck.map((r) => ({ ...r })) };
  const fails = (testCase) => !passes(property, testCase);
  if (!fails(current)) return original;

  let progress = true;
  while (progress) {
    progress = false;

    // Drop records, highest index first.
    for (let i = current.deck.length - 1; i >= 1; i -= 1) {
      const candidate = { hour: current.hour, deck: current.deck.filter((_, j) => j !== i) };
      if (fails(candidate)) {
        current = candidate;
        progress = true;
      }
    }

    // Narrow each record's start toward 17.
    for (let i = 0; i < current.deck.length; i += 1) {
      while (current.deck[i].from > 17) {
        const candidate = {
          hour: current.hour,
          deck: current.deck.map((r, j) => (j === i ? { ...r, from: r.from - 1 } : r)),
        };
        if (fails(candidate)) {
          current = candidate;
          progress = true;
        } else {
          break;
        }
      }
    }

    // Shorten each record's span toward duration 1.
    for (let i = 0; i < current.deck.length; i += 1) {
      while (current.deck[i].until > current.deck[i].from + 1) {
        const candidate = {
          hour: current.hour,
          deck: current.deck.map((r, j) => (j === i ? { ...r, until: r.until - 1 } : r)),
        };
        if (fails(candidate)) {
          current = candidate;
          progress = true;
        } else {
          break;
        }
      }
    }

    // Lower the questioned hour toward 17.
    while (current.hour > 17) {
      const candidate = { hour: current.hour - 1, deck: current.deck };
      if (fails(candidate)) {
        current = candidate;
        progress = true;
      } else {
        break;
      }
    }
  }

  return current;
}
