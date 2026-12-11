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

Every shipped change bumps the version in **both** `sw.js` (`VERSION`, which names the offline cache and makes installed apps offer "Recharger") and `core.js` (`VERSION`, which is displayed). The two must match. Add a release-notes entry at the top of the "Notes de version" list in `README.md`. Commit messages follow `X.Y.Z : <résumé en français>`. Pushing to `main` deploys.

If you add a new top-level script or asset, add it to `ASSETS` in `sw.js` **and** to a `<script defer>` tag in `index.html`. Otherwise it won't work offline.

## Architecture

**Plain global scripts, loaded in order.** `index.html` loads about 18 `defer` scripts that share one global scope (no modules, no bundler). Load order matters: `catalog.js` → `lexique.js` → `core.js` → … → `screens.js` → `app.js` → `native.js`. Later files call functions and constants from earlier ones freely (`$`, `I` icons, `DB`, `state`, `P()`, `S()`, `today()`, `addDays()`, `esc()`, `toast()`…). Each file starts with `"use strict"`.

**Data.** `core.js` holds the whole persisted model in the global `DB`, loaded from `localStorage["kuzushi.v1"]` through `load()` → `normalize()` → `upgrade()` (old v1 data goes through `migrate1`). Mutate `DB`, then call `persist()` (debounced save) and `render()`. `P()` is `DB.prof`, the profile and most settings. `normalize()` drops unknown top-level keys, so a new top-level field must be added there or it vanishes on reload. Large binaries live in IndexedDB `kuzushi-videos`, not in `DB`. It has three stores: `v` (videos), `cap` (fiche images) and `raw` (raw transcripts), accessed through `VDB` in `videos.js`. Any change to the data shape must keep older saved data loading (see `upgrade`/`normalize`).

Some keys sit in `localStorage` outside `DB`, are deliberately **left out of backups**, and stay on the phone only:
- `kuzushi.gemini`: the Gemini API key.
- `kuzushi.ghclaude`: `{repo, token}` for the fiches repo.
- `kuzushi.gemjob`: the running analysis.
- `kuzushi.gemq`: the analysis queue.
- `kuzushi.gemex`: models that have used up today's quota.

**UI loop.** The UI state is the global `state` (`tab`, `sub`, `sel`, `mode`, …) in `core.js`. `render()` in `screens.js` dispatches on `state.tab` to `renderJour`/`renderSeances`/`renderEcole`/`renderNutrition`/`renderProgres`/`renderProfil` and rewrites `#view` as an HTML string. Interaction goes through **one delegated click handler**, `onClick` in `app.js`: elements declare `data-act="…"` (plus `data-v`, `data-k`, `data-f`…) and `onClick` branches on the action name. To add a button, emit `data-act` in the markup and handle it in `onClick` (or in the module's own handler, where one exists). Sheets/modals use `openSheet(html)`/`closeSheet()`. Pages scroll inside `#scroller`, not the document. Navigate with `go(tab, sub)`. The tabs are Aujourd'hui (`jour`), Entraînement (`seances`), École (`ecole`) and Corps (`nutrition`); Profil sits behind the octopus avatar. Back navigation uses `history.pushState` (`navBackSync`/`navFx` in `screens.js`). In Safari the back gesture belongs to the browser. In the installed app, the app has its own left-edge swipe (a 34 px zone) and a floating back button.

**Feature modules** (README has the full table): `yagura.js` (the fatigue/recovery "tower" that adjusts the plan), `bg.js` (animated backgrounds), `videos.js`/`etude.js`/`revision.js`/`quiz.js`/`cours.js`/`edition.js` (the "École": video courses split into "fiches", with spaced repetition and quizzes), `gemini.js` (the AI pipeline below), `lexique.js` (a grappling glossary fed to the AIs), `native.js` (iPhone-only features).

**Course-analysis pipeline (`gemini.js`).** It turns a YouTube link or video file into a course of "fiches", with the principle "la parole fait foi": every fiche line must cite the IDs of transcript sentences actually spoken. It uses the user's own free Gemini API key (it calls `generativelanguage.googleapis.com` directly from the browser), with relays between models per daily quota. The transcription is done twice (or on-device by the iPhone app, iOS 26), the two passes are cross-checked, then translated and sorted. The fiches themselves are written by **Claude Code running in a GitHub Action in the user's private repo** (`kuzushi-fiches`): the app files `demandes/<id>.json` there through the GitHub API and polls for `resultats/<id>.json`. The live private repo is checked out next to this one at `../kuzushi-fiches` (`Nabbou91/kuzushi-fiches`). Its contents:
- `CLAUDE.md`: the prompt the Action's Claude follows. It is **not** guidance for developing either repo, so never rewrite it as dev notes.
- `comprendre.md`: how to read a course (roles, sides, misheard words).
- `carte.md` and `lexique.md`: generated from this repo's `lexique.js` ("ne le modifie pas à la main"). When `lexique.js` changes, regenerate them there.
- `verifie.js`: the validator.
- `.github/workflows/fiches.yml`: runs `claude --model opus --max-turns 200` with only `node verifie.js` allowed in Bash.
- `demandes/` and `resultats/`: hold real user transcripts. They are private and must never be copied into this public repo.

`outils/depot-fiches-claude/` here is a backup of that repo, without `demandes/` and `resultats/`, and with the workflow stored as `fiches.yml` so it doesn't run in this public repo. `../kuzushi-fiches` is the source of truth: after changing it, copy the changed files back into the backup. The fiche format is shared by both sides: the rubrics in `verifie.js` (`etape vu idee pos ctrl grip appui err react next instr pourquoi test`) and the re-checks that `gemini.js` runs on fetched results must stay in step. Gemini writing the fiches is a fallback only when the user explicitly picks it. The pipeline is resumable and queued: its state persists, and an analysis continues after the app reopens.

**File videos when Claude is connected (2.57, `J.gh`).** `gNewFile`/`gRedo` create a job with `gh:1`, and `gRun` hands it to `gGh` before anything else. No Gemini call and no Gemini key are involved.
1. `gGhSend` uploads the video as git blobs: 12 MB parts (`window.GHPART` in tests), resumable through `J.up.sha`.
2. It then creates the branch `envoi/<jid>` and files `demandes/<jid>.json` with `v:3`, `envoi`, `cours`, `langue` and no `lignes`.
3. In the fiches repo, `.github/workflows/ecoute.yml` runs `ecoute.js` (sentences, LEX_OUIE, `lexFor`, using its copy of `lexique.js`). Whisper `large-v3-turbo` runs on up to 16 parallel jobs. The workflow then writes `lignes` into the demande, deletes the branch, and calls `fiches.yml` (`workflow_call`). `fiches.yml` skips demandes without `lignes`.
4. The app polls as usual, reads the lines back from the demande (no `fr`; `gCite` accepts untranslated lines), assembles, publishes with `skip` (no Gemini check), and sets `rel.ecoute = "whisper"`.

"Redemander à Claude" (`gGhAgain`) reuses the old demande's lines or `envoi` branch under a new jid. `clList`/`clImport` (Profil › Claude pour les fiches) import any `resultats/<jid>.json`. An imported course sits beside the course with the same video, found by `cours`, YouTube id or duration, through `valias`. Courses store their `jid`. When `lexique.js` changes, also copy it to the fiches repo.

How `gRun` works, step by step (Gemini path: YouTube links, or Claude not connected) (the letters are the job/request codes used in the code):
1. **Video.** A YouTube link, or a file uploaded to Google in resumable 8 MB chunks. The reference duration is the one Google reads (`videoMetadata`), never one Gemini estimates.
2. **First listen.** The iPhone transcribes the video when it can (native app, iOS 26, plugin `Transcribe`); otherwise Gemini does the first listen.
3. **Listening, in 5-minute passages.**
   - Verbatim only (`gPromptR`), done twice: `ta` on the main model, `tb` on the light model. The two are merged with `gUnion`.
   - A third listen, `x`, covers silences over 90 s, contradicting left/right, runs of 3 or more sentences only one listen heard, and nearly empty passages.
   - Images are noted separately (`o`, per 20 min). Translation and sorting run on the text (`y`, per 20 min).
4. **Fiches.** Claude, through the fiches repo. The app polls `resultats/<id>.json` every 15 s, re-checks it (`gFrom3` → `gAssemble`), and gives up after 3 h. If Claude isn't connected or fails, the analysis **stops and asks** ("Brancher Claude", "Redemander à Claude", "Gemini cette fois"); it must never fall back to Gemini silently. Gemini's own path runs two extractions, `fa`/`fb`, and keeps the more complete one. Each line must cite a spoken sentence (`gCite`). A passage that teaches but got no fiche is redone once, then flagged (`rel.holes`).
5. **Publish.** Then a blind check of details only seen in the image (`q`/`v`/`w`/`j`), then a critical reread (`c`).

Quota: the free tier allows about 20 requests per day **per model**. Six models take turns (`gExh`), and the analysis waits until the next day (9:05, Paris time) only when all six are used up. A job from an older pipeline version restarts (`pv:5`) and keeps the video upload and the iPhone transcript. Analyses only advance while the app is open: iOS pauses JS and network in the background. Requests already sent keep running at Google and on GitHub.

Errors whose code is in `GTRANS` (`net`, `ghnet`, `slow`) are not failures. `gRun` sets `gState.wait` and resumes by itself through `gResume`: with a growing delay, on `online`, and when the app becomes visible again. After 8 resumptions without progress (`gState.rn`), the error is shown. A new error that only means "the connection dropped" must use one of these codes, and its message must not tell the user to tap "Réessayer". "Refaire l'analyse" (`gRedo` → `gPublish`) never overwrites a course that has at least 30 % more fiches. It publishes the new version under a new id, and `P().valias[newId] = oldId` lets `vBlob` find the original video. `vSame(id)` lists every course that shares a video.

**Native iPhone shell (`native/`).** A Capacitor 8 shell that loads the **live** GitHub Pages site (`server.url` in `native/capacitor.config.json`), so web changes reach the iPhone app without a rebuild. `native.js` checks `NATIVE` (from `app.js`) and the presence of each plugin before acting, and fails silently in the browser. It covers haptics, local notifications, keep-awake, HealthKit, screen orientation, Files backups, the share sheet, and the custom `native/plugins/tako-transcribe` plugin (on-device Swift transcription). `.github/workflows/ios.yml` builds an unsigned `.ipa` on macOS (only when `native/**` changes) and publishes it to the `ios` release for sideloading with AltStore/SideStore. Changing `native/` therefore means a new app build for users; prefer web-side changes.

**Two separate apps on the phone.** The Safari home-screen web app and the AltStore native app (bundle `fr.nabbou.kuzushi`) each have **their own storage**. Data moves between them only through backup export and import. Profil › Installer l'app › À propos shows which one is open and whether the transcription plugin is present. Users must install a new `.ipa` over the old one, **never delete the app first**: deleting it wipes all their data. A free Apple ID limits how many app IDs can be used per 7 days, and the signature must be renewed. For transcription, `native.js` copies a video file into the plugin's cache in 3 MB base64 chunks (Filesystem). The plugin then extracts the audio (AVAssetExportSession) and runs `SpeechAnalyzer`/`SpeechTranscriber`, with lexicon terms as vocabulary. This needs `NSSpeechRecognitionUsageDescription`.

## Tests

Each `tests/*.test.js` is a standalone Node script, with no test runner. It launches Chromium through Playwright with an iPhone 13 viewport (390×844), `colorScheme` from `CS`, service workers blocked, a frozen clock (`ctx.clock.setSystemTime`) and the `Europe/Paris` timezone. It seeds `localStorage["kuzushi.v1"]` with an init script, then drives the UI by clicking `[data-act=…]` selectors and/or calling app globals inside `page.evaluate` (`DB`, `render()`, `ygState()`…). Failures are pushed to an `errs` array, together with page errors, console errors and horizontal overflow (`scrollWidth > 390`). The script sets `process.exitCode` from that array. Network calls to Gemini, GitHub and YouTube are mocked with `ctx.route(...)`. `tests/gmock.js` recognizes the 2.56 transcription/translation/vision prompts by their opening text, so if you change those prompt texts in `gemini.js`, update `gmock.js` to match.
