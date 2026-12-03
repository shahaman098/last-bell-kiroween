# Last Bell

**Category** Costume Contest

It's 18:00 at Velmoor Station. The Wraithbound Express is coming, and you have three boarding calls to make before the station closes. Read who issued each notice, check when it takes effect, and decide whether to send passengers to a platform or ask the guard. The station master's notice works at first. A correction changes the platform at 20:00. At 22:00 both official notices have expired and the rumour is still circulating.

Last Bell is a short browser game. Each watch gives immediate feedback. The closing score counts correct first picks, and the shift can be replayed with a pointer or keyboard. It uses fictional notices and runs locally without a back end or player accounts.

The first completion unlocks the Fog shift. At 21:00, two official station notices take effect together and direct the same train to different platforms. The guard is the only correct response until a later official clarification takes effect at 23:00. This puts the uncertainty rule into the game itself.

## How Kiro was used

Kiro CLI produced the original fictional notices and a separate timetable decision module from the written rules in `.kiro/specs/haunted-calendar/`. In a second scoped session, Kiro spotted where our tied-notice rule compared only the first two results. It supplied choice-evaluation code with a separate guard outcome and a regression test covering all six orders of three equally recent notices. Codex integrated the proposal, added an acceptance case for agreeing notices, and built the round progression, scoring and browser UI. Cursor reviewed the interaction and highlighted how explicitly labelling expiry and making the guard a separate control would help players.

Seven logic tests cover correction timing, rejected rumours, tied official records and the midnight expiry. Kiro CLI supplied the Fog shift and the midnight regression. The `.kiro/steering/` rules keep fictional data and time semantics consistent. Kiro CLI V3 ran the suite automatically through the `.kiro/hooks/` file-save hook when it added the regression. Browser playthroughs verified both shifts, keyboard replay and score reset.

## Submission links

The local `last-bell-judge-demo.mp4` combines the recorded station-shift playthrough with a 22-second Fog shift walkthrough from four real browser states. It runs for 61 seconds and includes English captions. The organiser requires a functional app URL, a public GitHub repository with the root `.kiro/` directory and an open-source licence, and a public YouTube link. [Official rules](https://kiroween.devpost.com/rules)
