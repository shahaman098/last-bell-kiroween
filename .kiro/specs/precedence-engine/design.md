# Precedence engine design

## Modules

| File | Role |
|---|---|
| `engine.mjs` | Pure precedence logic. No DOM, no I/O. Exports `rulingAt`, `traceAt`, `evaluateChoice`. |
| `logic.mjs` | Kept as a thin re-export so the original game and its tests keep working unchanged. |
| `pbt.mjs` | A tiny seeded generator, property runner and shrinker. No dependencies. |
| `pbt.test.mjs` | Property tests over random record decks. |
| `engine.test.mjs` | Example tests for the engine contract and the MCP framing helpers. |
| `mcp-server.mjs` | JSON-RPC 2.0 over stdio, newline-delimited. Newline framing only, no LSP headers. |
| `records.html` / `records.mjs` | Record office: hour slider, ruling, per-record state. |

## Algorithm

```
active  = records where kind != rumour and from <= hour < until
if active is empty: status = none, reason = no-active-record
latest  = max(from) over active
control = [r in active where r.from == latest]
if distinct(slot for r in control) > 1: status = conflict, reason = tie-conflict
else: status = resolved, reason = latest-effective
```

Sorting is never used to break ties. The set is compared by distinct `slot`, so input order cannot change
the outcome. `controlling` is returned sorted by `id` only for a stable presentation.

## Boundaries

`from <= hour < until`. A record that expires at 22:00 is inactive at 22:00. A correction that takes effect
at 20:00 is active at 20:00. This is the rule the Fog shift's 23:00 clarification depends on.

## Explainability

`traceAt` classifies each record at the requested hour. The record office renders that classification, so a
judge can see the engine's reasoning rather than trusting the game's feedback string.

## Property tests

A record deck is generated from a seeded PRNG: 1–6 records, each with an id, an official or rumour kind, an
integer `from` in 17–24, a duration of 1–6 hours, and a slot drawn from three platforms. The runner tries
200 cases per property. On failure it greedily shrinks the deck (drop records, then narrow hours) while the
property still fails, and prints the smallest deck as JSON.

Properties:

1. `permutation`: any shuffle of a deck yields the same `status` and the same controlling slot set.
2. `idempotence`: two consecutive calls agree.
3. `half-open`: for every record, it is active at `from` and inactive at `until`.
4. `guard-only`: `evaluateChoice(hour, "guard")` is correct exactly when the ruling is not resolved.
5. `rumour-inert`: appending a rumour leaves `status` and `controlling` unchanged.
6. `older-inert`: appending an official record with `from` below the controlling latest leaves the ruling
   unchanged when the original ruling was resolved.
7. `newer-dominates`: appending an active official record with `from` above the controlling latest makes the
   new record controlling.
8. `single-answer`: a resolved ruling with a unique controlling record accepts exactly that record id.

## MCP

Transport: one JSON object per line on stdin, one response per line on stdout. Methods: `initialize`,
`notifications/initialized` (no response), `tools/list`, `tools/call`, `resources/list`, `resources/read`.
Unknown methods return JSON-RPC error `-32601`. A tool error returns `isError: true` in the result rather
than a protocol error, so a client can read the message.

Tools:

- `resolve_at` `{ hour: integer }` → ruling summary.
- `explain_at` `{ hour: integer }` → ruling plus the per-record trace.
- `list_records` `{}` → the current station deck.

## Accessibility

The record office uses a real range input with a text hour label, a table with row headers, and a live
region for the ruling. The game keeps its existing focus management. Both respect `prefers-reduced-motion`.
