# MyDiploma Compass

Gamified diploma discovery for Open Day: four challenges, then a personal Future Passport, in a choice of eight looks.

## Run

Needs Node.js 22.13 or newer. It has no npm dependencies; SQLite comes from Node's built-in `node:sqlite`.

```powershell
$env:ADMIN_KEY = "choose-a-long-secret"; node server.js
```

- Game: http://localhost:3000
- Admin dashboard: http://localhost:3000/admin.html (enter the `ADMIN_KEY` value)
- Report link: http://localhost:3000/report.html?id=MDC-XXXXXX
- Engine self-check: `node test.js`
- QR self-check: `npm i --no-save jsqr@1.4.0`, then `node test-qr.js` (jsQR is used only for this test)

**Passport QR code:** each saved passport shows a QR code that links to its report page, so students can keep it on their phone. The link uses the address the kiosk browser opened. So open the game at the server's network address (for example `http://192.168.1.20:3000`) or its domain, not `localhost`. If the kiosk is on `localhost`, the passport shows a warning for staff. The phones must be on a network that can reach the server.

**Where the data is:** `data/compass.db`, a normal SQLite file that you can open in DB Browser for SQLite or copy at any time.
- A visit is saved only when the student ticks the consent box on the start screen. Without it the game still works, but nothing is stored.
- A visit is saved only when the game is opened through the server (`http://…:3000`), not by double-clicking `index.html`.

If `ADMIN_KEY` is not set, the server makes a random key at startup and prints it. The database file is `data/compass.db`; set `DB_FILE` to change it. Delete the file to start a fresh Open Day.

## Files

| File | What it holds |
|------|---------------|
| `public/engine.js` | All items, the Quick (30-item: one easy, one medium and one hard question per skill, plus 4 interest pairs) and Full (69-item) selection, scoring, 8-discipline matching, profiles and suggestions. The browser and the server both use this file. |
| `public/app.js` | The game flow: welcome screen, challenge map, questions, badges and kiosk idle reset (3 minutes). |
| `public/theme.js` | The eight looks: which stylesheet loads, icons, and wording that differs by look. |
| `public/theme-*.css` | One stylesheet per look: `tropical` (warm tropical flat illustration), `boarding` (vintage boarding pass), `board` (board game), `blueprint` (engineering blueprint), `y2k` (Y2K retro web and stickers), `rpg` (8-bit RPG), `journal` (scrapbook) and `islands` (sky islands). |
| `public/pixel.js`, `public/doodles.js` | Pixel-art sprites for the RPG look and pen doodles for the journal look. |
| `public/report.js` | The Future Passport, sections A to F, with an SVG radar chart. |
| `public/admin.html` | Open Day metrics and CSV export. |
| `server.js` | Static files, the JSON API and the SQLite schema. |

## Languages

The game and the Future Passport are available in English, Bahasa Melayu and Simplified Chinese. Switch with the buttons at the top right of every screen. The choice is remembered on that device. The passport QR link opens in the language the student used.

- All translations live in `public/i18n.js`. Any missing text falls back to English.
- `node test.js` checks that every screen label, question, option and passport text exists in all three languages.
- Each attempt records its language. It appears in the CSV, and the admin question analysis can be filtered by language. This shows whether a translation makes a question harder.
- The admin dashboard stays in English.
- Have language teachers review the translated questions before Open Day. A small wording change can change a logic question's answer.

## Looks

Every page, including the admin dashboard, has eight style buttons at the top: Tropical (the default), Boarding pass, Board game, Blueprint, Y2K, 8-bit RPG, Journal and Sky islands. The choice switches instantly, even mid-game, and is remembered on that device. Add `?theme=boarding`, `?theme=board`, `?theme=blueprint`, `?theme=y2k`, `?theme=rpg`, `?theme=journal` or `?theme=islands` to a link to open it in that look.

On a shared kiosk, the next visitor sees the look the last visitor picked; the 3-minute idle reset does not change it. In the Tropical look the compass needle swings and settles each time the page changes; it stays still for visitors whose device asks for reduced motion.

In the Boarding pass look, the passport adds a check-in counter: a visitor may enter expected SPM grades for Bahasa Melayu, English, Mathematics and Science plus a count of other credits. Each recommended diploma then shows as a boarding pass from SPM to the college, stamped ELIGIBLE when the grades meet its entry rules, and a departures board lists all eight with an eligible-only filter. Grades stay in the browser: they are never sent to the server or saved, and the next visitor starts empty.

In the Board game look, each subject area has its own colour, and the passport opens with the study path drawn as a winding board: START at SPM, the top diploma, a rest stop, a choice between degree first or work first, and the finish. It is meant to make the path feel less daunting; it gives no durations or entry promises.

In the Blueprint look, each recommended diploma card carries an engineering drawing: dimension lines for programme duration and tuition fee, a callout with the entry rules, and the matching formula worked through with the student's own numbers. Duration and fee come from `PROGRAMME` in `public/engine.js`, which is empty, so they show "TBC by admissions" until someone fills in real figures (`years` and `fee` in RM per diploma).

In the Y2K look, the passport opens with a 9:16 story card for students to screenshot and post: persona, avatar and top three matches. It deliberately leaves out the visitor ID and QR code, because either one opens the full report. It is hidden when the passport is printed.

**Before Open Day, replace the entry rules.** `ENTRY` in `public/engine.js` holds placeholder requirements (3 credits and a pass in BM for all; a Maths credit for technical diplomas; a Science pass for engineering and science; an English pass for business and design). They are not the college's real requirements; the passport says so in a note, but admissions must confirm or replace them.

## Visual questions

`public/visuals.js` draws pictures for these questions:

- Q3: the shape sequence.
- Q9 and Q29: a cube.
- Q31: the rotation question.
- Q10, Q17, Q30 and Q31: picture answer options.

Every picture keeps its text label, so it still works with screen readers and in all three languages.

**Q37, the robot puzzle**, replaces the spec's Q4. Students tap three instruction blocks in order, then press Run, and the robot acts out their program on a grid. The robot picks up only what is directly in front of it, so students have to work out the order rather than read it from the question. Only Move forward → Turn right → Pick up reaches the star, and `node test.js` checks this. The blocks always start in a shuffled, unsolved order.

Q37 has a new id, so answers saved for the old Q4 are ignored rather than misread.

## Question bank qb-1.4.0

- Q5 and Q20 tested whether a student already knew code (reading `console.log`, operator precedence). They are retired: never asked, but kept in the bank so reports saved earlier still score the same. Q38 (robot directions) and Q39 (repeat steps) replace them.
- Seven new hard (level 3) questions, so every skill now has easy, medium and hard items: Q40 (fewest swaps), Q41 (discount then service charge), Q42 (machines and hours), Q43 (painted 3 × 3 × 3 cube), Q44 (who stands where), Q45 (app testers stuck, scenario) and Q46 (two suppliers, scenario).
- The BM and Chinese wording of Q38–Q46 is a first draft: have language teachers check it, and academic staff check the Q45/Q46 credits.

## Changing questions or weights

Edit `public/engine.js`, then bump `VERSION`. Every attempt stores the version that scored it. Then run `node test.js`, which checks that each weight column adds up to 100, the item counts, and the answer keys.

## Checking question quality

The admin dashboard's **Question analysis** table covers the current question-bank version only:

- **Facility:** the average credit students earned on a question.
- **Separation:** how much better the top half of students did than the bottom half.
- **Suggested level:** a difficulty level worked out from facility.
- **Median time** and **Rushed:** the typical seconds to answer, and the share of answers given in under 3 seconds.

Questions marked too easy, too hard or weak separation need rewriting.

Every answer stores how long it took (from showing the question to answering it). Times never change a score. A visitor who answered 3 or more puzzles in under 3 seconds is marked ⚠ in **Recent visitors**, the CSV has a `rushed_answers` column, and their passport gently says the scores may understate them. Wait for about 30 answers per question before judging.

The 10 creative and analytical questions are scenarios where every option is plausible. Each option earns a credit of 1, 0.5, 0.25 or 0. Academic staff should review those credits.

## Interest pairs (qb-1.5.0)

Some visitors rate every interest statement "Very interested", which makes every diploma look equally interesting. The Discover Yourself stage now also asks "Which would you rather do?" pairs (P1–P8). Each offers two concrete activities from two diploma areas. Quick mode asks P1–P4, which show every area once. Full mode asks all eight, which show every area twice against different partners.

An area's interest score is now 70% its ratings and 30% the share of its pairs it won. When no pairs were answered (older attempts), interest is ratings only, as before. The overall profile's interest part still uses ratings only. Language teachers should check the BM and Chinese wording of P1–P8.

## After Open Day

**Question review.** The dashboard's *After Open Day: question review* lists every question with 30 or more answers that needs attention, with what to do: check the answer key, change the level, rewrite the wrong options, shorten rushed questions, or ask a language teacher when one language scores 20 points lower. *Download question review (CSV)* gives the same numbers for a staff meeting. After changing questions, bump `VERSION` so the next event's numbers start fresh.

**Do the matches predict enrolment?** When admissions knows which diploma a visitor enrolled in, paste lines of `visitor ID, diploma` (D1–D8 or the diploma's name) into that card. Students show their visitor ID on the Future Passport, so enrolment staff can note it with the student's agreement. The card shows how often the enrolled diploma was the top match or in the top 3 under the live weights, under some alternative weightings, and by random guessing. Wait for at least 30 matched students before acting. If an alternative clearly wins, discuss it with academic staff, then change `MIX` (or the per-diploma weights) in `engine.js` and bump `VERSION`.

## Scoring (as specified)

- Aptitude per dimension: percent correct, weighted by difficulty level (1 to 3).
- Interest and readiness: sum of ratings ÷ (5 × items) × 100. Interest per diploma area then blends in the interest pairs (see above).
- Overall: A×0.5 + I×0.3 + R×0.2.
- Match per discipline: A_d×0.6 + I_d×0.3 + R×0.1. A_d uses the spec's weight matrix.
- When a part has no answers, it is left out and the remaining weights are rescaled. In Quick mode this happens to unanswered interest items.

The server scores the answers again itself, so a browser cannot submit its own numbers. Reports never include the answer key.

All weights are the spec's initial hypotheses. Results are for discovery only, not for admission decisions.
