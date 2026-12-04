---
inclusion: always
---

# Precedence doctrine

These rules are the whole engine. Do not add exceptions without updating
`.kiro/specs/precedence-engine/requirements.md` and a property in `pbt.test.mjs`.

1. A record is effective on the half-open interval `[from, until)`. Active at `from`, inactive at `until`.
2. Only `notice`, `correction` and `clarification` are official. `rumour` never controls and never causes a
   conflict.
3. Recency dominates authority. The controlling set is every active official record sharing the latest
   `from`. Do not sort by issuer, kind or seniority to produce a single winner.
4. Two controlling records that name different slots are a conflict. The station guard is the only correct
   answer to a conflict, and to an hour with no active official record.
5. Never mutate the caller's records. Return new objects from `traceAt`.
6. `engine.mjs` is pure: no DOM, no `fetch`, no `Date.now`. The game, the record office and the MCP server
   all read from it.

When changing the engine, run `node --test` and `node mcp-server.mjs --self-test`. Both must pass before a
change is described as done.
