# Precedence engine requirements

Last Bell ships a small, dependency-free precedence engine that decides which official record controls a
station clock hour. The game and the record office are two surfaces over the same engine, and an MCP server
exposes it to other agents.

## Terms

- **Record**: an official station document with `id`, `issuer`, `kind`, `from`, `until`, `slot`, `body`.
- **Official kinds**: `notice`, `correction`, `clarification`. `rumour` is never official.
- **Active**: a record is effective on the half-open interval `[from, until)`, so it is active at `from`
  and inactive at `until`.
- **Controlling set**: the active official records whose `from` equals the latest `from` among active
  official records.
- **Ruling**: `resolved` when the controlling set is non-empty and every member names the same `slot`;
  `conflict` when the set has more than one distinct `slot`; `none` when no official record is active.

## Acceptance

1. `rulingAt(hour, records)` returns `{ status, controlling, reason, explain }` where `status` is
   `resolved`, `conflict` or `none`, and `controlling` is the full controlling set, not just a winner.
2. `reason` is one of `latest-effective`, `tie-conflict`, `no-active-record`. `explain` is one sentence a
   passenger can read.
3. Recency dominates authority. Two official records that share the latest `from` and disagree are a
   conflict even when one is a correction and the other is a notice. A tie is genuinely undecidable and
   the guard is the only correct action.
4. Rumours never control and never cause a conflict. Adding or removing a rumour must not change a ruling.
5. Adding an official record with an older `from` must not change a resolved ruling. Adding an official
   record newer than the controlling set must make it controlling.
6. `rulingAt` must be invariant under permutation of `records`, and idempotent.
7. `evaluateChoice(hour, id, records)` keeps its current public behaviour for the game: it is correct when
   `id` names a controlling record of a `resolved` ruling, and `guard` is correct exactly when the ruling
   is `conflict` or `none`.
8. `traceAt(hour, records)` returns every record with a `state` of `future`, `expired`, `rumour`,
   `active` or `controlling`, so a record office can show why a ruling came out the way it did.
9. Property-based tests must cover permutation invariance, idempotence, half-open boundaries, the
   guard-only invariant, rumour inertness, older-record inertness and newer-record dominance. The
   generators must be seeded so a failure is reproducible, and shrinking must report the smallest failing
   case.
10. The MCP server must speak JSON-RPC 2.0 over stdio with newline-delimited messages, answer `initialize`,
    `tools/list`, `tools/call` and `resources/read`, and expose `resolve_at`, `explain_at` and
    `list_records` without third-party dependencies.
11. The record office page must let a reader choose an hour, show the ruling and each record's state, and
    read on a 390 px viewport without horizontal overflow.
12. Everything stays dependency-free and local: no network calls at runtime, no build step, no telemetry.
