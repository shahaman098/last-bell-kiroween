# Last Bell

**Kiroween 2026** · Due **4 December at 22:00 GMT**. Registration recorded. [Official rules](https://kiroween.devpost.com/rules)

A haunted station timetable puzzle. Make a boarding call at each of three watches. At 20:00 the correction takes effect, and at 22:00 the official notices have expired. The guard is the correct last choice. The shift score records first attempts.

Complete the first shift to unlock the Fog shift. At 21:00 two current notices disagree, and the guard is the only correct choice. A later clarification makes the final boarding call possible. Each replay starts a new score.

```bash
node --test logic.test.mjs
python3 -m http.server 8784 --bind 127.0.0.1
```

The local preview is `http://127.0.0.1:8784`. Use the card buttons or **Ask the station guard**, then advance when the puzzle confirms your call. A wrong call stays in the same watch and counts against the first-attempt score.

Kiro supplied the original cards and decision module. A second Kiro run supplied the three-watch choice logic and the permutation test for conflicting official records. Codex integrated the code and implemented the game loop, keyboard focus and scoring. Cursor independently reviewed the UX and rule edge cases. The root `.kiro/` folder records the requirements and design.

Kiro also supplied the Fog shift and midnight-boundary regression. The `.kiro/` folder contains steering and a `PostFileSave` hook. The hook ran all seven tests after Kiro CLI V3 saved the new regression in a scratch copy.

[61-second judge demo](last-bell-judge-demo.mp4) · [Devpost description and Kiro write-up](submission-draft.md). The entry still needs a public app URL, a public GitHub repository with an open-source licence, and a public YouTube URL.
