# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository. Since 6.0 it holds only what every change needs.
The rest sits beside the code, in a `CLAUDE.md` per folder, read when you open a file there: **read the one of the folder you are about to change.**

## What this is

Kuzushi (displayed as "Tako" since 2.50.1) is a French-language training-log PWA for combat sports and the gym. It is a static site served from GitHub Pages (`https://nabbou91.github.io/Kuzushi/`), with no build step, no framework, and no server. All user data stays on the device. Everything user-facing (UI text, README, release notes, commit messages, code comments) is written in French. Keep it that way.

The user is not a developer. He judges what he sees and touches, on his iPhone, in the installed app. He wants a **minimalist app that does the work for him**: he never fills anything in after training, so the app decides, says it in one sentence, and everything can be undone. Names, not codes; no drawing or colour that says nothing; secondary actions in a folded « Plus » (`details.fk-plus`), never in extra cards; one full button (`.btn.cta`) per screen. Never remove a function he uses.

## Commands

```sh
npm install && npx playwright install chromium   # once (already there in the cloud sessions)
npm run serve          # python3 -m http.server 8791. The tests expect the app at http://localhost:8791 (BASE=<url> points them elsewhere)
npm test               # every tests/*.test.js, several at once (tests/run-tests.js); checks the server first
npm test -- plancours  # only the tests whose name matches: run this during development (several names allowed)
CS=dark node tests/quiz.test.js      # one test, one theme
node tests/architecture.test.js      # the floors, the names, the buttons: one second, no browser. Run it after every change
node outils/archi/carte.js           # rewrites the file map in ARCHITECTURE.md after adding, renaming or removing a file
node outils/version.js 6.0.1         # the version, everywhere at once
```

CI (`.github/workflows/tests.yml`) runs `npm test` on every push or PR to `main`. It is slower than a desktop machine and has no graphics card: a test waits for the thing itself (`await FL.busy`, a toast, a `waitForFunction`), never for a duration. Details and traps: `tests/CLAUDE.md`.

## Releasing a version

Every shipped change bumps the version with `node outils/version.js X.Y.Z` (`sw.js`, which names the offline cache and makes installed apps offer the update; `app/noyau/outils.js`, which is displayed; every `?v=` in `index.html`, without which the CDN can mix files from two versions). Add an entry at the top of « Notes de version » in `README.md`. Commit messages follow `X.Y.Z : <résumé en français>`. Pushing to `main` deploys; the user has given a standing go-ahead to push once the tests are green. For a big version, change `NEUF_V` and `NEUF()` (`app/pages/profil/apropos.js`) too. Then check the run: `gh api "repos/Nabbou91/Kuzushi/actions/workflows/tests.yml/runs?per_page=2"`.

## Architecture

Read `ARCHITECTURE.md` (in French, short): the floors, how a file plugs itself in, what happens on a tap, navigation, data, offline, and the map of every file. In one breath:

- Plain classic scripts sharing one global scope, loaded in the order of `index.html`: `noyau` → `donnees` → `calculs` → `services` → `interface` → `pages/<domain>` → `depart.js`. A file may use what is below it, never what is above, and a page domain never uses another domain (`tests/architecture.test.js` reads the code and checks).
- The core knows no screen. Files plug themselves in on their last lines: `page`, `agir` (buttons, `data-act`), `champ` (fields), `bloc` (a card on someone else's page), `quand` (a moment), `offre` (what the search can find or do), `tenir` (held finger), `ecoute` (an event of the phone). Nothing may run while the files are still loading: no bare `addEventListener` or timer at the top level of a file, `ecoute(window, "resize", f)` or `quand("pret", f)` instead (a resize during the load called a function that did not exist yet). All in `app/noyau/registre.js`.
- Change data inside `geste("Ce que la personne a fait.", () => { … })`: saved, redrawn, undoable. Otherwise mutate `DB`, then `persist()` and `render()`.
- A page returns HTML; `peindre` touches only what differs from the previous HTML. Give `data-cle` to a repeated element whose identity matters, `data-tenu` to something foreign that must survive.
- To add a file: put it in the right folder, start it with `/* Tako · <path without app/>` and one plain French sentence, add its `<script src="…?v=VERSION" defer>` to `index.html` beside its folder mates (a folder must stay in one piece there: `sw.js` joins its files), run `node outils/archi/carte.js`.

| Where the details are | What is there |
|---|---|
| `app/donnees/CLAUDE.md` | the data model, what each `localStorage` key is, the two weeks, history, old saves |
| `app/calculs/CLAUDE.md` | the strength engine and its bench, recovery, freshness, muscles, progress |
| `app/services/CLAUDE.md` | how a video becomes a course (GitHub, Whisper, Claude, Gemini), the private repo, the library, backups, notifications |
| `app/interface/CLAUDE.md` | drawing, navigation, transitions, sheets, drag, charts, guided sessions, PC layout |
| `app/interface/affiches/CLAUDE.md` | the anime posters: rules about images, the pack, the rendering, the ambience |
| `styles/CLAUDE.md` | the look: what the user wants, tokens, traps, how to check on an iPhone |
| `app/pages/CLAUDE.md`, and `seances/`, `dojo/`, `jeu/` below it | what each page does and what the user decided about it |
| `tests/CLAUDE.md` | how tests are written, the eye, traps that cost a full run |
| `native/CLAUDE.md` | the Capacitor shell: kept, but the web app is what people install |

## Rules that hold everywhere

- **Redrawing.** Never call `render()` straight from a `change` handler of a text field: tapping a button blurs the field, the redraw replaces that button before the tap ends, and the tap is lost. Use `renderSoon()`. What arrives by itself (the library, minutes) uses `renderLibre()`, which waits until nobody touches or types.
- **Non-breaking spaces.** `frTypo` (`app/interface/ecran.js`) puts real ones (written as escapes in the code) before « : ; ? ! » », between a number and its unit. It runs after each render, sheet and message; code that writes text elsewhere calls it itself.
- **Names.** One global scope: a second top-level name silently replaces the first; two screen-covering classes with one name break everything (6.0: a new menu called `.tn`, like the rest timer's number, covered the screen). `architecture.test.js` refuses both. Grep a short class name before using it.
- **Failures.** An error is noted on the device (`erreur`, `panneNote`), shown on its page, and never silent. A write to `localStorage` can fail (full phone): what drives a loop keeps a copy in memory. iOS cuts IndexedDB connections while the app sleeps: every base goes through `idbOuvre`/`idbFait`.
- **Private.** Never write a real token, the code of the private backgrounds, or a transcript (`demandes/`, `resultats/`, `sauvegardes/`, `appareils/` of the private repo) into this public repo. No anime image in clear here, except the logo. Nothing about the user's health.
- **Two apps, two storages.** Safari and the home-screen icon each have their own data. **Never tell anyone to remove the app from the home screen**: their data would go with it.
- The private repo `Nabbou91/kuzushi-fiches` is checked out next to this one at `../kuzushi-fiches`. Its `CLAUDE.md` is the prompt of the Action that writes the fiches, **not** guidance for developing: never rewrite it as dev notes.
