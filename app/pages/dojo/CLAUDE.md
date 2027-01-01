# The Dojo (`app/pages/dojo/`, address `ecole`)

Video courses split into « fiches », with spaced repetition. **Reading comes first**: the user studies here.

## A fiche (`fiche.js`) and its video (`lecteur.js`)

- Steps in the author's order; `sur` puts the reason or the error under its step (`fkSur`), `vus` « À l'image »; `ctrl` first as « L'essentiel »; `fkMots` folds the terms with the course's own definition before the lexicon's. Steps and reactions are questions when « Cacher » is on (`fk-hide`). « C'est faux »: a long press or right click on `[data-fx]` → `fxGo`: the line goes to `retire`, is logged with `gErrsAdd` and sent to the next analysis.
- `fkStepLoop(n)` loops one step (`VS.sl`), `vsTicks` marks them on the bar as chapter gaps, `.vs-capt` shows the current one in wide. `vsMiniSync` shrinks the video while the page scrolls; `vsPad` keeps `--vs-h` at the full height.
- Seeks go through `vsSeekTo` (one at a time, the latest target waits, read by `vsNow`). Fine scrubbing when the finger rises, double-tap series add 5 s per tap, holding plays at 0.5×, a horizontal swipe changes fiche, swiping the video up goes full screen. `vsTick` redraws only when the time moves. YouTube gives a stale position after a seek: `VS.arm`, `cmLit` ignore it.
- In wide and full screen the video is alone (`body.vs-solo`); « Fiche » shows it beside (`VS.side`). A loop that is off ends with `vsNextOffer` (5 s). `wakeWanted` keeps the screen on.

## Reviewing

- `revision.js`: the day's series, and « En cartes » (`cardsStart(scope, id, keys)`), graded through `revGrade`. `quiz.js`: questions made from the fiches.
- **« Devine la suite »** (`devine.js`, 2.135): the fiche player plays the seconds before a step, `dvCut` stops `DV_COUPE` = 1 s before its sentence, `dvShow` resumes and loops the answer. `vsRoute()` returns `{v, i, dv}` there and `VS.dv` turns off every part that would give the answer away. Nothing is graded or stored, at the user's request.
- **Driller à deux** (`driller.js`, 2.143), `startRunner(null, "drill", {T, m, duo})`: `dgDraw` keeps **one video node** for the whole drill (moving it would stop it); `dgTick` loops the extract, or passes the steps at reading speed when there is no video or the iPhone refuses to autoplay.
- **Te comparer** (`comparer.js`, 3.0): the instructor's video leads, `CM.K` are the moments the user set by dragging, `cmMap(a)` gives your time and the relative speed, `cmSuit` keeps the second video with it. Nothing is stored: keep that sentence true or change it on screen. A file dropped on a PC goes to `cmFile` while `CM.on`.

## Adding a course (`ajout.js`, `invitation.js`, `gemini.js`, `attente.js`)

- « il galère à ajouter un cours […] il a par exemple une vidéo, un lien, un truc, et il galère à faire tout le process ». The same sheet for everyone: one field and « Coller », « Faire le cours », « Choisir une vidéo », the rest in « Plus ». `ajLit(txt)` says what was pasted, `ajVoit` shows the video under the field and names the button after what it will do; `ajAvant` settles everything that is not a new analysis (a course already in the library is taken, without a key `ajSans` offers to send the link to whoever makes the courses). `P().attend` are the videos asked for; `ajArrive` takes the course by itself once it is in the library.
- **What a friend sees never says GitHub, Whisper, dépôt, clé, quota or JSON** (`ajDit` rewrites the failures; the owner keeps the real message): `ajout.test.js` checks every screen. `ajInvite` must keep saying that the invitation gives read and write access to the whole private repo, backups included. Without the owner's key on this device the same button says where the invitation comes from (`ajMoi`): it never silently sends the app's address instead.
- **One link is enough** (4.11): `#cle=<b64e({r, t, n?, a?})>`. Opened in Safari on an iPhone, a script at the head of `index.html` replaces the manifest by the same one with the invitation in `start_url`, so the icon opens already plugged in (`ajIcone`); an icon already there has its own storage, so the link must be pasted once (`ajSafari`). Never seen on a real iPhone.
- **Putting the Gemini key** is accompanied (`iaGuide`, three steps, « Je suis bloqué »; `iaEssaie` retries a key that Google has not activated yet, then asks a real question). `iaPrend` takes over when the owner's Claude is out of quota.
- `attente.js`: where the analysis is and when it will be ready (`gReste`/`gPret`, from `gDuree`, measured on twelve real ones; nothing announced beyond 2.5× the usual time).
- `club.js`: club drills, encrypted in the library's `drills.bin`; the global is `CLUBDR`.
- The literal « Dans tes cours » is banned (`jeucours.test.js`): removed at the user's request. Use « Plans de cours ».
