# Precedence engine tasks

- [x] 1. `engine.mjs`: implement `rulingAt`, `traceAt`, `evaluateChoice` per the algorithm and boundary rules.
- [x] 2. `logic.mjs`: re-export from `engine.mjs` so `app.mjs` and `logic.test.mjs` keep their current imports.
- [x] 3. `engine.test.mjs`: example tests for resolved, conflict, none, boundary at `from` and `until`, and
      `evaluateChoice` accepting only a controlling id.
- [x] 4. `pbt.mjs`: seeded PRNG, record-deck generator, property runner, greedy shrinker. No dependencies.
- [x] 5. `pbt.test.mjs`: the eight properties in the design, 200 cases each, shrinking on failure.
- [ ] 6. `mcp-server.mjs`: newline-delimited JSON-RPC 2.0 over stdio, the three tools, one resource, and a
      `--self-test` flag that exercises initialize, tools/list, resolve_at and resources/read and exits non-zero
      on failure so CI can run it without a client.
- [ ] 7. `records.html` + `records.mjs`: record office with an hour control, ruling panel, record table, and
      a link back to the game.
- [ ] 8. `.kiro/hooks/verify-timetable.json`: run both test files on save of engine, logic, shifts, pbt or MCP
      files.
- [ ] 9. `.kiro/steering/precedence.md`: the precedence doctrine, so future Kiro sessions do not silently add
      authority tie-breaks or make a rumour official.
- [ ] 10. `.kiro/agents/timetable-keeper.json`: a custom agent limited to the engine, tests and records page,
      with the precedence steering attached.
- [ ] 11. `README.md`: a short engine section with the run, test and MCP commands.
