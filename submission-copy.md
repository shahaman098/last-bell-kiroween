# Devpost submission copy

## Project name

Last Bell

## Elevator pitch (≤200 characters)

A haunted station timetable puzzle built on a real precedence engine: conflicting records, one defensible
boarding call, and the same engine answering agents over MCP.

## About the project

### Inspiration

Every organisation runs on records that overlap. A notice, a correction, a clarification, a rumour. They
start at different times, expire at different times, and sometimes two equally recent ones disagree. Asking
"which one is actually in force at 21:00?" is a real, boring, expensive question, and it is exactly the
question a haunted railway station would make beautiful.

Kiroween's Costume Contest asks for an interface that is haunting and polished. We wanted the costume to do
work: the fog and the ticket cards should be the surface of a decision engine, not a wrapper around one.

### What it does

You are the night porter at Velmoor Station. The Wraithbound Express is coming and you have three boarding
calls to make. Each watch gives you a deck of station records with an issuer, a kind, a start, an expiry and a
platform. You either name the record that controls the hour, or ask the station guard.

The rules are the product:

- A record is in force from its start hour up to, but not including, its expiry.
- Only notices, corrections and clarifications are official. A rumour never controls.
- The newest official record wins. Seniority does not break a tie.
- If the newest official records disagree, nobody can resolve it from the paper. The guard is the only correct
  answer, and a wrong call counts against your first-attempt score.
- When no official record covers the hour, the guard decides again.

Finishing the station shift unlocks the Fog shift. At 21:00 two official dispatches take effect at the same
time and name different platforms. The guard is the only correct call until a 23:00 clarification lands. The
puzzle teaches the rule by making you live it.

The **record office** is the second surface: move an hour slider and see the engine's ruling, the reason code,
and every record's state (future, expired, rumour, controlling). It is the "why" behind every answer the game
gives.

The third surface is the **MCP server**. `resolve_at` and `explain_at` expose the same engine to any agent, so
a Kiro session can ask the station which record controls an hour instead of guessing.

### How we built it

The engine is one pure ES module: `engine.mjs`. No DOM, no I/O, no network, no dependencies. The game, the
record office and the MCP server all read it, so there is one answer key, not three.

Kiro CLI 3.8.1 implemented the engine and its tests from a written spec
(`.kiro/specs/precedence-engine/requirements.md`, `design.md`, `tasks.md`), with
`.kiro/steering/precedence.md` pinning the rules that must not drift. It produced `engine.mjs`,
`engine.test.mjs`, `pbt.mjs`, `pbt.test.mjs`, and then `mcp-server.mjs` and the record office. The earlier
build had already produced the fictional station cards, the tied-notice regression and the Fog shift the same
way.

Everything is verified:

```bash
node --test                      # 26 tests: examples plus 8 properties x 200 seeded cases
node mcp-server.mjs --self-test  # 6 JSON-RPC checks against itself
```

The property tests generate random record decks from a seeded PRNG and shrink a failing deck to the smallest
reproducible case. They assert the invariants a precedence rule must never break: permutation invariance,
idempotence, half-open boundaries, guard-only, rumour inertness, older-record inertness, newer-record
dominance, and that a resolved ruling accepts exactly its controlling ids.

### The technology

Plain HTML, CSS and ES modules. No framework, no build step, no third-party runtime, no telemetry. It is
served as static files from GitHub Pages. The MCP server is Node with no dependencies: JSON-RPC 2.0 over
stdio, newline-delimited messages, one resource and three tools.

### Challenges

The hard part was agreeing what a tie means. The first resolver compared only the first two active records
and quietly picked one. Kiro found the case where two equally recent records agreed and a third disagreed, and
supplied a regression covering all six orders of three records. Since then the rule has been explicit: the
controlling set is every active official record with the latest start, and a disagreement inside that set is a
genuine conflict, not something seniority should paper over. The property test that shuffles the deck exists
precisely because input order once leaked into the answer.

The second challenge was keeping three surfaces honest. It is easy to let the game grow its own copy of the
rules; the record office would then disagree with the game under the same conditions. Sharing one pure module
fixed that, and the MCP server became the proof: if it disagrees, the tests fail.

### What we learned

A constraint is a better feature than an effect. The station clock, the issuer, the effective window and the
expiry do the haunting; the fog only makes it visible. Property-based testing was also the wrong thing to
skip: examples confirm what you thought of, properties find the ordering you did not.

### What's next

The same engine generalises past a station: policy versions, rosters, incident logs and compliance rules all
have effective windows and authority that cannot break a tie. The next step is a small CLI that ingests real
record sets and reports every hour where the ruling is a conflict, which is where human review is genuinely
needed.

### Built with

Kiro, JavaScript, ES modules, Node.js, Model Context Protocol, CSS, GitHub Pages, property-based testing

### Try it out links

- https://shahaman098.github.io/last-bell-kiroween/
- https://shahaman098.github.io/last-bell-kiroween/records.html
- https://github.com/shahaman098/last-bell-kiroween

---

## Explain how the project meets the main technology requirement

Last Bell is a Kiro-built project in the way the rules ask for: not autocomplete, but the machinery.

**Kiro surfaces.** This build used Kiro CLI 3.8.1 end to end. The CLI is where specs, steering, hooks, agents
and MCP all live in one session, so the whole loop stayed in the terminal: write the spec, let Kiro implement,
watch the hook run the suite, then hand the same engine to an MCP tool that Kiro itself can call. The IDE
would have given a richer diff view, but the CLI made the agent, hook and MCP loop reproducible in a script.

**Spec-driven development.** `.kiro/specs/precedence-engine/` holds requirements, design and tasks, written
before any code. The requirements are behavioural, not structural: "adding a rumour must not change a ruling",
"a tie is a conflict even when one record outranks the other". Kiro implemented against those statements and
re-ran `node --test` until 26 tests passed. The difference from vibe coding is visible in what did not happen:
no resolver grown inside the DOM, no second copy of the rules in the record office, no silent authority
tie-break. The spec made the boundaries explicit, so the generated code had somewhere to be wrong.

**Steering.** Two steering docs, always included. `timetable.md` fixes the fictional world and the half-open
interval. `precedence.md` is the guard rail: recency dominates authority, never sort to a single winner, never
mutate the caller's records, `engine.mjs` stays pure. That last rule is what stopped a later edit from reading
`Date.now()` inside the resolver.

**Agent hooks.** `.kiro/hooks/verify-timetable.json` runs `node --test` and the MCP self-test on save of the
engine, tests, shifts or server, and a parse check on the view modules. During the build the suite ran after
every engine change, which is how the tied-record regression was caught immediately rather than at the end. A
hook that runs the property tests is worth more than a hook that formats code.

**Custom agent.** `.kiro/agents/timetable-keeper.json` is scoped to read, write, shell, grep and glob, with
the precedence steering and the engine spec attached and only `read` plus the MCP server auto-approved. Its
prompt says the two commands that must pass before anything is called done. Using it felt different from the
default agent: it refused to widen the tie rule, because the steering it loads says not to.

**MCP.** We wrote the server, then pointed Kiro at it in `.kiro/settings/mcp.json`. That closed a loop that is
otherwise hard to demonstrate: Kiro implemented the resolver, and then answered a question by calling the
resolver it had just written. `resolve_at` at 21 returned the Halloway correction with reason
`latest-effective`; at 22 it returned `none`, because the correction expires at 22:00. That is the engine
being used as a tool rather than described in a README.

**Property-based testing.** `pbt.mjs` is a seeded generator, property runner and greedy shrinker with no
dependencies. Eight properties run at 200 cases each. The valuable one is permutation invariance: shuffling
the deck must not change the ruling. That is exactly the bug the original two-record comparison had. Shrinking
matters as much as generation: a failure prints the smallest deck that still fails, so it becomes a regression
test instead of a story.

**Kiro powers and Kiro Crew.** Not used, and not claimed. The engine did not need a bundled power, and a
single-agent build did not need a crew. Saying so is cheaper than pretending.

**Evidence.** `.kiro/` in the repository root, `node --test` (26 passing), `node mcp-server.mjs --self-test`
(6 passing), the record office, and the video's terminal segment showing the MCP call and its JSON reply.
