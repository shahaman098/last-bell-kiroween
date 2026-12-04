# Last Bell

**Kiroween 2026 · Costume Contest**

A haunted station timetable puzzle sitting on a real precedence engine. Read three conflicting records, make
the boarding call, and the station guard settles what the paper cannot.

- **Play:** https://shahaman098.github.io/last-bell-kiroween/
- **Record office:** https://shahaman098.github.io/last-bell-kiroween/records.html
- **Video:** https://youtu.be/5WXuv8sXJHQ (61 s judge demo; `last-bell-demo-2026.mp4` in this repo)
- **Licence:** MIT

## The problem the engine solves

Every organisation has records that overlap: a notice, a correction, a clarification, a rumour. They take
effect at different times, they expire at different times, and sometimes two of them are equally new and
disagree. Deciding which one is in force at 21:00 is a real, boring, expensive question. It is also a good
puzzle, because the interesting case is the one where the rules genuinely cannot decide.

Last Bell ships that decision as a small, pure module and puts three surfaces on it:

1. **The game.** Three watches, three records, one correct call. A rumour never wins. A tie is a real tie.
2. **The record office.** Move the hour and watch the engine classify every record and explain its ruling.
3. **The MCP server.** Any agent can ask `resolve_at 21` and get the same answer, with the reason.

## Rules the engine enforces

- A record is in force on `[from, until)`: active at its start, inactive at its expiry.
- Only `notice`, `correction` and `clarification` are official. A `rumour` never controls.
- Recency beats authority. The controlling set is every active official record with the latest start time.
- If the controlling records name different platforms, the ruling is a **conflict**. The guard is the only
  correct answer. Seniority does not break the tie, because in the real world it usually does not either.
- No active official record means the guard decides.

## Run it

No build step, no dependencies, no network calls.

```bash
python3 -m http.server 8784 --bind 127.0.0.1
# game          http://127.0.0.1:8784/
# record office http://127.0.0.1:8784/records.html
```

## Verify it

```bash
node --test                      # 26 tests: examples + 8 properties x 200 seeded cases
node mcp-server.mjs --self-test  # 6 JSON-RPC checks against itself
```

The property tests generate random record decks with a seeded PRNG. On failure they shrink the deck to the
smallest case that still fails and print it, so a failure is reproducible rather than anecdotal. The
properties are the ones a precedence rule must never break: permutation invariance, idempotence, half-open
boundaries, guard-only, rumour inertness, older-record inertness, newer-record dominance, single-answer.

## MCP

`mcp-server.mjs` speaks JSON-RPC 2.0 over stdio, newline-delimited, with no dependencies.

| Tool | Input | Returns |
|---|---|---|
| `resolve_at` | `{ "hour": 21 }` | status, reason, controlling record, explanation |
| `explain_at` | `{ "hour": 21 }` | the ruling plus every record's state |
| `list_records` | `{}` | the station deck |

It is registered for Kiro in `.kiro/settings/mcp.json`, so a Kiro session can ask the engine instead of
guessing:

```bash
kiro-cli chat --agent timetable-keeper "resolve hour 21"
```

## Kiro usage

| Feature | Where |
|---|---|
| Kiro CLI 3.8.1 | Implemented `engine.mjs`, `engine.test.mjs`, `pbt.mjs`, `pbt.test.mjs`, `mcp-server.mjs` and the record office from the spec |
| Specs | `.kiro/specs/haunted-calendar/` and `.kiro/specs/precedence-engine/` (requirements, design, tasks) |
| Steering | `.kiro/steering/timetable.md`, `.kiro/steering/precedence.md` |
| Hooks | `.kiro/hooks/verify-timetable.json`: tests plus MCP self-test on save |
| Custom agent | `.kiro/agents/timetable-keeper.json`, scoped tools, draws the precedence steering and the spec |
| MCP | `.kiro/settings/mcp.json` points Kiro at `mcp-server.mjs`; the agent called `resolve_at` during the build |
| Property-based testing | `pbt.mjs` + `pbt.test.mjs`, seeded, with shrinking |
| Kiro Crew / powers | Not used, and not claimed |

Kiro wrote the engine and its tests from `requirements.md` and `design.md`, then re-ran `node --test` until
all 26 passed. The earlier build produced the station cards, the tied-notice regression and the Fog shift in
the same way.

## Layout

```
index.html  app.mjs  styles.css          the game
records.html  records.mjs  records.css   the record office
engine.mjs                               pure precedence logic, shared by all three
logic.mjs                                thin re-export for the original game imports
engine.test.mjs  logic.test.mjs          example tests
pbt.mjs  pbt.test.mjs                    seeded generators, shrinker, property tests
shifts.mjs                               the Fog shift deck
mcp-server.mjs                           JSON-RPC 2.0 over stdio
.kiro/                                   specs, steering, hooks, agent, MCP config
```
