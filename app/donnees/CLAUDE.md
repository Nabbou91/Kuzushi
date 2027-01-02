# Data (`app/donnees/`)

**The model.** `modele.js` holds everything Tako keeps in the global `DB`, read once at launch by `ouvrir.js` from `localStorage["kuzushi.v1"]` through `load()` → `normalize()` → `upgrade()` (very old v1 data goes through `migrate1`). `P()` is `DB.prof`: the profile and most settings. Mutate, then `persist()` (debounced save) and `render()`; better, do it inside `geste(words, () => { … })`. `normalize()` drops unknown top-level keys: a new top-level field must be added there, or it vanishes on reload. **Older saved data must always keep loading.** Reading never writes: anything that creates a default structure does it in `ouvrir.js`, before `hiEcart()`.

**History (6.0, `historique.js`).** At each save Tako compares `DB` to what it was, piece by piece (« logs/2026-12-30_lun », « prof/weights/2026-12-30 »), and keeps the before and after for a month in IndexedDB `kuzushi-historique`. `geste` undoes at once; `hiDefait(h)` undoes one change from ten days ago without touching what came after (it says what changed again since, and `force` overrides). What Tako notes for itself goes in `HI_BRUIT`, or it shows up on the page « Ce qui a changé » as if the person had done it. Each change carries its time: it is also what the phone ↔ PC sync reads (`app/services/synchro.js`, 6.5): a new top-level field syncs by itself, a new kind of list needs `HI_LISTES`. Courses are not in it.

**Big things live elsewhere.** `P().courses` is an array in memory, saved in IndexedDB `kuzushi-cours` (`CDB`, `CS`): `flush()` strips it from localStorage only once that copy is confirmed, and falls back to localStorage if IndexedDB fails. Videos and images are in `kuzushi-videos`, three stores: `v` (videos), `cap` (images of fiches), `raw` (raw transcripts), through `VDB` (`videos.js`). Daily copies are in `kuzushi-filet` (`app/services/filet.js`).

**A log outlives its session** (4.14). Deleting a session, or redoing the configuration, keeps its logs: anything that counts the past reads `SL(l)`, never `S(l.kind)` (`P().vieux` holds the name and type of the sessions that left; `gone:1` = it no longer opens). `logMin(l)` gives a log's minutes, `gymRpe` the effort of a gym session from the reserves noted (an `rpe` typed by hand wins).

**Two weeks not to be confused** (`semaine.js`). `DB.week` is the usual week, by weekday; `DB.dec["YYYY-MM-DD"] = {out, in, o, au}` is what changed for that date only. Anything dated reads `idsOn(date)` / `sessOn(date)`, never `daySess(dow)`; `decMove` and `decSet` write it. `compOn(d)` = that day is a competition: `idsOn(d)` then keeps only mobility, and everything follows by itself. `decAuto` (`app/calculs/semaine.js`) pairs a gym or cardio session done on another day of the same week with the missed one, and undoes it when the log is erased.

**Games** (`jeux.js`). Several in `P().jeux = {id:{n, s, e, at}}`, the open one `P().jeuId`. A game is `{s:[{id, n, note}], e:[{id, a, b, w:"moi"|"lui", n, t}]}` from the root `start`; an edge without an arrival points to a hidden situation `x:1` named after the action. A `moi` edge is also a technique in `DB.techs`. `jPrune` drops what is no longer reachable, `jGc` the techniques born from a removed branch (`jeu:1`).

**Courses** (`cours.js`). **A second is always a second of the course**, also when it is made of several videos (`vids:[[yt, start, length, title]…]`): only what is written on screen is local, through `vPart`/`vIn`/`vMm`/`vYt`. `det` keeps the author's order, the order of the movement: **never sort steps by time**, never assume `S[n + 1]` starts later (`stepEnd` gives the end of a step). `courseParse` keeps only the fields it knows: add a field there or it is dropped. Courses made by Gemini before 2.58 (`rel.by === "gemini"`) and by pasting a prompt (`by:"lien"`) still load and say so.

**Never reuse** the names of removed features, still present unread in old saves: `meals`, `eat`, `meas`, `goals`, `vtest`, `vres`, `sp`, `chant`, `drl`, `focus`, `ill`, `invIa`. The weight and calorie functions take the weight first (`kg`): never pass them straight to `map`.

`lexique.js` is shared with the fiches repo: when it changes, regenerate `carte.md` and `lexique.md` there and copy `lexique.js` itself (used by `ecoute.js`).

## On this device only, never in a backup

| Key | What |
|---|---|
| `kuzushi.ghclaude` | `{repo, token}` of the fiches repo, plus `inv` (a friend's invitation, not its own key: `ajInv()`), `de` (who invited), `ami` (the friend's own AI writes) |
| `kuzushi.gemjob`, `gemq`, `gemerr` | the running analysis (name kept from the Gemini era), its queue, the lines the checks removed, sent to Claude with each request |
| `kuzushi.ia`, `kuzushi.iaw` | the Google key `{m, k, ex}` for Gemini, the fiches being written |
| `kuzushi.club` | `{repo, code}` of another library, `{off:1}` after « Quitter » ; absent = the built-in one |
| `kuzushi.ghmin` | this month's billed Actions minutes per finished run |
| `kuzushi.direct`, `kuzushi.run` | the live gym session and its rest (4 h, same day), the guided session (90 min): they reopen after iOS kills the app |
| `kuzushi.ici` | the thread of pages and where each one was, for half an hour (`app/interface/fil.js`) |
| `kuzushi.avis` | `{id, ep, at}`, this device's push subscription |
| `kuzushi.bkauto` | `{on, at, sig, ko}`, the daily GitHub backup, off until switched on |
| `kuzushi.synchro` | `{cle, id, nom, br, blobs, app, reste, neuf}`: this device in the sync, its key included; the time of each change is in IndexedDB `kuzushi-synchro` |
| `kuzushi.theme` | `clair` or `sombre`, absent = « Auto » |
| `kuzushi.anime` | `{at, av, iv, m}`: the checked `pack.json`, when `heros/pack.bin` was last looked at, and by which version |
| `kuzushi.fondcle` | the code of the private backgrounds |
| `kuzushi.pannes` | the last thirty failures (`app/noyau/erreurs.js`) |
| `kuzushi.clenon`, `hint.*`, `vsrate`, `crfv`, `crfm`, `motion`, `drills` | small habits and caches |
