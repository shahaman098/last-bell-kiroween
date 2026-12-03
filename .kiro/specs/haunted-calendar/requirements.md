# Last Bell

A haunted train timetable for Kiroween. The player handles three watches before the station closes. Three cards give a current notice, a future correction and a rumour. The player chooses a notice or asks the station guard to confirm the platform.

## Acceptance

- Use wholly original text, names and fictional times. Keep this project independent from other prototypes.
- Show the fictional station clock, three source cards and result panel. Label cards with issuer, start, expiry and train slot. The watches start at 18:00, 20:00 and 22:00.
- At 18:00 the current issued notice controls. At exactly 20:00 the issued future correction takes over. A rumour with later publication never overrides an official timetable.
- At 22:00, and whenever the newest official notices disagree, the guard is the only correct choice. Additional conflicting notices apply regardless of source order.
- After a correct choice, advance to the next watch. Count the first attempt in each watch and show the score at the end.
- Buttons can be operated from the keyboard and the result should be continuously available to assistive technology. Keep the entire experience local and dependency-free.
- Export decision logic separately from DOM setup so Node can test it. Document local preview and test commands.
- After completing the station shift, offer a Fog shift. At 19:00 the stationmaster's notice controls. At 21:00 two equally recent official notices disagree, so only the guard can confirm. At 23:00 a later clarification takes effect and expires at midnight. Restarting or switching shifts resets the first-attempt score.
