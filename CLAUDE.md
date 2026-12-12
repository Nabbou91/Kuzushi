# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Kuzushi (displayed as "Tako" since 2.50.1) is a French-language training-log PWA for combat sports and the gym. It is a static site served from GitHub Pages (`https://nabbou91.github.io/Kuzushi/`), with no build step, no framework, and no server. All user data stays on the device. Everything user-facing (UI text, README, release notes, commit messages, code comments) is written in French. Keep it that way.

## Commands

```sh
npm install && npx playwright install chromium   # once
npm run serve          # python3 -m http.server 8791. The tests expect the app at http://localhost:8791
npm test               # every tests/*.test.js, in light then dark mode (bash loop; stops at the first failure)
```

Run a single test (with the server running): `CS=light node tests/quiz.test.js` (or `CS=dark`). `BASE=<url>` points tests at another server. Screenshots go to `tests/shots/` (gitignored). CI (`.github/workflows/tests.yml`) runs the same thing on every push or PR to `main` and uploads the screenshots.

On Windows, `npm test` needs a POSIX shell (Git Bash), because the script is a bash `for` loop.

## Releasing a version

Every shipped change bumps the version in `sw.js` (`VERSION`, which names the offline cache and makes installed apps offer "Recharger"), `core.js` (`VERSION`, which is displayed) **and every `?v=` in `index.html`** (scripts and stylesheet, since 2.67.3: without it the CDN or the native app's HTTP cache can mix files from two versions). All must match; `tests/version.test.js` checks it. Add a release-notes entry at the top of the "Notes de version" list in `README.md`. Commit messages follow `X.Y.Z : <résumé en français>`. Pushing to `main` deploys.

If you add a new top-level script or asset, add it to `ASSETS` in `sw.js` **and** to a `<script src="x.js?v=VERSION" defer>` tag in `index.html`. Otherwise it won't work offline.

## Architecture

**Plain global scripts, loaded in order.** `index.html` loads about 18 `defer` scripts that share one global scope (no modules, no bundler). Load order matters: `catalog.js` → `lexique.js` → `core.js` → … → `screens.js` → `app.js` → `native.js`. Later files call functions and constants from earlier ones freely (`$`, `I` icons, `DB`, `state`, `P()`, `S()`, `today()`, `addDays()`, `esc()`, `toast()`…). Each file starts with `"use strict"`.

**Data.** `core.js` holds the whole persisted model in the global `DB`, loaded from `localStorage["kuzushi.v1"]` through `load()` → `normalize()` → `upgrade()` (old v1 data goes through `migrate1`). Mutate `DB`, then call `persist()` (debounced save) and `render()`. `P()` is `DB.prof`, the profile and most settings. `normalize()` drops unknown top-level keys, so a new top-level field must be added there or it vanishes on reload. Since 2.64, `P().courses` is still an array in memory but is persisted to IndexedDB `kuzushi-cours` (`CDB`, `CS` in `core.js`): `flush()` strips it from localStorage only once the IndexedDB copy is confirmed, and falls back to localStorage if IndexedDB fails. Large binaries live in IndexedDB `kuzushi-videos`, not in `DB`. It has three stores: `v` (videos), `cap` (fiche images) and `raw` (raw transcripts), accessed through `VDB` in `videos.js`. Any change to the data shape must keep older saved data loading (see `upgrade`/`normalize`).

Some keys sit in `localStorage` outside `DB`, are deliberately **left out of backups**, and stay on the phone only:
- `kuzushi.ghclaude`: `{repo, token}` for the fiches repo.
- `kuzushi.gemjob`: the running analysis (name kept from the Gemini era so older jobs are picked up).
- `kuzushi.gemq`: the analysis queue.
- `kuzushi.gemerr`: the log of lines the checks removed, sent to Claude with each request.
- `kuzushi.club`: `{repo, code}` of another library, or `{off:1}` after « Quitter » (2.66; absent means the built-in `BIB_DEF`).
- `kuzushi.ghmin`: cache of this month's billed Actions minutes per finished run.

**UI loop.** The UI state is the global `state` (`tab`, `sub`, `sel`, `mode`, …) in `core.js`. `render()` in `screens.js` dispatches on `state.tab` to `renderJour`/`renderSeances`/`renderEcole`/`renderNutrition`/`renderProgres`/`renderProfil` and rewrites `#view` as an HTML string. Interaction goes through **one delegated click handler**, `onClick` in `app.js`: elements declare `data-act="…"` (plus `data-v`, `data-k`, `data-f`…) and `onClick` branches on the action name. To add a button, emit `data-act` in the markup and handle it in `onClick` (or in the module's own handler, where one exists). Sheets/modals use `openSheet(html)`/`closeSheet()`. Pages scroll inside `#scroller`, not the document. Navigate with `go(tab, sub)`. The tabs are Aujourd'hui (`jour`), Entraînement (`seances`), École (`ecole`) and Corps (`nutrition`); Profil sits behind the octopus avatar. Back navigation uses `history.pushState` (`navBackSync`/`navFx` in `screens.js`). In Safari the back gesture belongs to the browser. In the installed app, the app has its own left-edge swipe (a 34 px zone) and a floating back button.

**Feature modules** (README has the full table): `yagura.js` (the fatigue/recovery "tower" that adjusts the plan), `bg.js` (the Yagura tower painting `TOUR`; the backgrounds: `BGS` holds public-domain Japanese prints from `fonds/`, each animated by its own WebGL fragment shader over the print texture, or the user's own image; `sw.js` keeps `fonds/` in a separate `tako-fonds` cache that survives updates, so the prints are not in `ASSETS`), `videos.js`/`etude.js`/`revision.js`/`quiz.js`/`cours.js`/`edition.js` (the "École": video courses split into "fiches", with spaced repetition and quizzes), `analyse.js` (the course-analysis pipeline below), `biblio.js` (the shared library: a public GitHub repo, e.g. `Nabbou91/tako-biblio`, holding `club.json` (salt + check, plain), `index.bin`, `c/<id>.bin` and `c/<id>/<n>.bin`, all AES-GCM encrypted in the browser with a PBKDF2 key from the invitation code; readers fetch `raw.githubusercontent.com` with no account, writers use the « Claude pour les fiches » token through the git data API, one commit per share; since 2.67 there is one shared library built into the app (`BIB_DEF`, so its code is public), joined by default; `bibSweep` shares every course made on the phone (`v.local && !v.bib`) and re-shares it when `bibSig` changes, except those switched off (`P().bibNo`); invitation links `#club=<owner/repo>:<code>` still work for another library; a taken course carries `bib:{id, ver, from}`), `progres.js` (2.68, the fighter's loop: sparring express stored in a mat log as `sp:{ok, ko, sub, subd, lvl}`, chantiers in `P().chant` measured from `sp.ko` over 4 weeks, the course being worked in `P().focus`, positional drills built from both (`KO`, `POSD`, `drills()`), technique evidence `tEv` (2 successes in 6 weeks = proven, auto-promotes the status) and the A-game screen `renderAgame`, which replaces `renderTechs`; a technique made from a fiche carries `src:{v, c, n}`), `lexique.js` (a grappling glossary used by Whisper and Claude), `native.js` (iPhone-only features).

**Course-analysis pipeline (`analyse.js`).** Gemini was removed in 2.58: there is one path only. It turns a **video file** into a course of "fiches", with the principle "la parole fait foi": every fiche line must cite the IDs of transcript sentences actually spoken. YouTube links cannot be analysed (YouTube blocks GitHub's runners); the user downloads the video first. Everything runs in the user's private repo `kuzushi-fiches`, through the GitHub API with the user's fine-grained token. The live private repo is checked out next to this one at `../kuzushi-fiches` (`Nabbou91/kuzushi-fiches`). Its contents:
- `CLAUDE.md`: the prompt the Action's Claude follows. It is **not** guidance for developing either repo, so never rewrite it as dev notes.
- `comprendre.md`: how to read a course (roles, sides, misheard words).
- `carte.md` and `lexique.md`: generated from this repo's `lexique.js` ("ne le modifie pas à la main"). When `lexique.js` changes, regenerate them there and copy `lexique.js` itself (used by `ecoute.js`).
- `ecoute.js` and `.github/workflows/ecoute.yml`: the Whisper listening.
- `verifie.js`: the validator.
- `illustre.py`: fiche images (2.65). The `images` job of `ecoute.yml` extracts one frame every 2 s (artifact `images-<jid>`); after the fiches, `fiches.yml` builds a 3-candidate contact sheet per fiche, `claude --model sonnet` picks one into `planches/choix.json`, and the chosen frames land in `resultats/<jid>/<n>.jpg` + `images.json` (keyed by fiche index, with the fiche title `n`). Only when Fiches follows Écoute in the same run; failures never block the fiches. The app (`ghIllus` in `analyse.js`) stores them in the `cap` store, replacing its own frame; `P().illus === false` turns it off (`images:false` in the demande), `P().ill[id]` marks a course as fetched.
- `.github/workflows/fiches.yml`: runs `claude --model opus --max-turns 200` with only `node verifie.js` allowed in Bash.
- `demandes/` and `resultats/`: hold real user transcripts. They are private and must never be copied into this public repo.

`outils/tako.py` is the yt-dlp script behind the « Pour Tako » iPhone shortcut (a-Shell); it names files `Titre [id].mp4`, and `gNewFile` reads the YouTube/Bilibili id back from that name.

`outils/depot-fiches-claude/` here is a backup of that repo, without `demandes/` and `resultats/`, and with the workflows stored at its root so they don't run in this public repo. `../kuzushi-fiches` is the source of truth: after changing it, copy the changed files back into the backup. The fiche format is shared by both sides: the rubrics in `verifie.js` (`etape vu idee pos ctrl grip appui err react next instr pourquoi test`) and the re-checks that `analyse.js` runs on fetched results (`GRUB`, `gFrom3` → `gAssemble` → `gCite`) must stay in step.

How an analysis runs (`gNewFile`/`gRedo` → `gAdd` → `gRun` → `gGh`; every job has `gh:1`):
1. `gGhSend` uploads the video as git blobs: 12 MB parts (`window.GHPART` in tests), resumable through `J.up.sha`. Only this step needs the app open: iOS pauses JS and network in the background.
2. It then creates the branch `envoi/<jid>` and files `demandes/<jid>.json` with `v:3`, `envoi`, `cours`, `langue` and no `lignes`.
3. In the fiches repo, `ecoute.yml` runs `ecoute.js` (sentences, LEX_OUIE, `lexFor`). Whisper `large-v3-turbo` runs on up to 16 parallel jobs. The workflow writes `lignes` into the demande, deletes the branch, and calls `fiches.yml` (`workflow_call`). `fiches.yml` skips demandes without `lignes`.
4. `gClaudeStep` polls `resultats/<jid>.json` every 15 s and watches the Actions runs; it gives up after 3 h. The app then reads the lines back from the demande (no `fr`; `gCite` accepts untranslated lines by checking lexicon technique names), assembles (`gAssemble`: lines that cite nothing spoken are removed into `retire`; teaching passages with no fiche go to `rel.holes`), and publishes (`gPublish`, `rel.ecoute = "whisper"`, `by:"claude"`, the course keeps its `jid`).

If Claude isn't connected (`clnone`), the key is refused (`ghkey`) or the Action fails (`clfail`), the analysis **stops and says so**, with "Brancher Claude", "Vérifier la clé GitHub" or "Redemander à Claude". "Redemander à Claude" (`g-clretry` → `gGhAgain`) reuses the old demande's lines or `envoi` branch under a new jid, without re-uploading. `clList`/`clImport` (Profil › Claude pour les fiches) import any `resultats/<jid>.json`; an imported course replaces the course with the same video (found by `cours`, YouTube id or duration) unless that one is much richer. On load, `gMigrate` converts a pre-2.58 Gemini job: a file job restarts on GitHub, a YouTube job is dropped with a toast, `chk` flags are cleared and the Gemini keys removed.

Whisper fiche lines also carry `cite`, the instructor's exact English words: `verifie.js` and `gCite` require them to appear in the cited sentences and reject a « gauche »/« droite » that contradicts the instructor's left/right. The full backup (`exportFull`, a `.tako` file: `TAKOSAV1`, header length, JSON header, then raw blobs) carries the `v`/`cap`/`raw` stores; `importData` accepts it and the plain JSON backup.

Errors whose code is in `GTRANS` (`net`, `ghnet`, `slow`) are not failures. `gRun` sets `gState.wait` and resumes by itself through `gResume`: with a growing delay, on `online`, and when the app becomes visible again. After 8 resumptions without progress (`gState.rn`), the error is shown. A new error that only means "the connection dropped" must use one of these codes, and its message must not tell the user to tap "Réessayer". "Refaire l'analyse" (`gRedo` → `gPublish`) never overwrites a course that has at least 30 % more fiches. It publishes the new version under a new id, and `P().valias[newId] = oldId` lets `vBlob` find the original video. `vSame(id)` lists every course that shares a video. Courses made by Gemini before 2.58 keep loading and displaying (`rel.by === "gemini"`, raw sources in the `raw` store).

**Native iPhone shell (`native/`).** A Capacitor 8 shell that loads the **live** GitHub Pages site (`server.url` in `native/capacitor.config.json`), so web changes reach the iPhone app without a rebuild. `native.js` checks `NATIVE` (from `app.js`) and the presence of each plugin before acting, and fails silently in the browser. It covers haptics, local notifications, keep-awake, HealthKit, screen orientation, Files backups, the share sheet, and the custom `native/plugins/tako-transcribe` plugin (on-device Swift transcription, unused by the web side since 2.58). `.github/workflows/ios.yml` builds an unsigned `.ipa` on macOS (only when `native/**` changes) and publishes it to the `ios` release for sideloading with AltStore/SideStore. Changing `native/` therefore means a new app build for users; prefer web-side changes.

**Two separate apps on the phone.** The Safari home-screen web app and the AltStore native app (bundle `fr.nabbou.kuzushi`) each have **their own storage**. Data moves between them only through backup export and import. Profil › Installer l'app › À propos shows which one is open. Users must install a new `.ipa` over the old one, **never delete the app first**: deleting it wipes all their data. A free Apple ID limits how many app IDs can be used per 7 days, and the signature must be renewed.

## Tests

Each `tests/*.test.js` is a standalone Node script, with no test runner. It launches Chromium through Playwright with an iPhone 13 viewport (390×844), `colorScheme` from `CS`, service workers blocked, a frozen clock (`ctx.clock.setSystemTime`) and the `Europe/Paris` timezone. It seeds `localStorage["kuzushi.v1"]` with an init script, then drives the UI by clicking `[data-act=…]` selectors and/or calling app globals inside `page.evaluate` (`DB`, `render()`, `ygState()`…). Failures are pushed to an `errs` array, together with page errors, console errors and horizontal overflow (`scrollWidth > 390`). The script sets `process.exitCode` from that array. Network calls to GitHub and YouTube are mocked with `ctx.route(...)`; `tests/github.test.js` and `tests/claudegh.test.js` hold a fake GitHub API (blobs, refs, contents, Actions runs) for the analysis pipeline.
