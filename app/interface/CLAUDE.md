# The interface (`app/interface/`)

Knows how to draw, move, open, drag. Never knows which page exists: a page plugs itself in (`app/noyau/registre.js`).

**From a tap to the screen.** `evenements.js` is the only listener for clicks, keys and fields: it finds who answers `data-act` (`joue`), a field (`saisie`), a key (`touche(rank, f)`). `rendu.js` finds the page of `state.tab`/`state.sub` (`pageDe`), writes it through `peindre`, then announces « dessine »: charts, poster, video, spaces put themselves back. A page that throws shows « Cette page n'a pas pu s'afficher », is noted, and the app repairs itself once per five minutes. `cadre(tab, f)` wraps every page of a tab (the settings menu on a PC).

**Navigation (6.0, `navigation.js`, `fil.js`).** `go(tab, sub)` opens, `retour()` goes back. `FIL.p` is the thread of pages, each with its scroll, its day and the other values of `FIL_ETAT`; `filPas` decides push, pop, next, prev or tab. « Retour » (`backTo(tab, label, sub)`) goes where the person comes from; the parent given to `backTo` is used when there is no thread, and to recognise a deeper page. `page(…, {nom, passe})`: `nom` is what the next page's « retour » says; `passe:1` a page never kept in the thread, `passe:2` only while the app stays open. Never write a page's own back variable again (there were nine). `kuzushi.ici` reopens the same page at the same height for half an hour after iOS kills the app. In Safari the back gesture belongs to the browser; the installed app has its own left-edge swipe (34 px) and a floating back button.

**Transitions (`mouvements.js`)** without view transitions, which would freeze taps. `mvTake` moves the old nodes into an inert `.mv-old` ghost (no `id`, no `data-act`) that `navFx(dir)` → `mvGo` animates; `go()` stays synchronous. A style that depends on `[data-act=x]` must also match `[data-was=x]` (`mvMort`). `mvCover` opens a course's card (`[data-cov]`) into its page: the copy and the real hero must be superposable at the end. All of it stops with `calm()`. `finShow(x, chiffres, undo)` is the end-of-session screen.

**Sheets and messages (`fenetres.js`).** `openSheet(html)` / `closeSheet()` (`true` = at once), `toast(msg, label, f, ms)`. A sheet takes the focus on its title and gives it back; the page that arrives starts at its `h1` (VoiceOver). Full-screen layers declare themselves with `couche({ouverte, ferme})`.

**One hand (6.0).** The round button `.tb-rond` is under the thumb. `tenir.js`: a held finger (380 ms), a right click or the keyboard open the shortcuts of an element carrying `data-tenir`. The running gym session shows as a pill, `#encours`. Every target is at least 44 px, or has its own inflated `::after`.

**Arranging by dragging (`glisser.js`, 2.146).** A zone `[data-rg="name"]` holds lists `[data-rgl="key"]` of rows `[data-rgi="id"]`, drawn with `rgRow`/`rgGrip`; with `data-rg-long` a held finger takes the whole row. `RGZ[name] = {ok(id, to, from), drop(id, from, to, i, ids)}` says which lists accept the row and what to write. While a row is held (`RG.el`) `render()` waits; the blocking `touchmove` is put on each zone by `rgAfter()`, never on the document. Arrow keys and Échap work too.

**Charts (`courbes.js`).** One component: `crv(id, spec)` returns the block while a page is written, `crvAll()` draws it at its real width. `spec.pts` is a line over time, `spec.cols` stacked columns. The big value above follows the finger, the mouse or the arrows (`crvShow`/`crvOff`): nothing is hidden under the finger. Column colours `--gt`/`--gs`/`--gc` were checked for colour-blindness in both themes: re-check them if they change. A target's name goes where the curve does not pass.

**Guided sessions (`seance-guidee.js`)**, full screen in `#runner`, outside `render()`: `startRunner(id, kind)` with the global `run`. `drawRunner` ticks every 250 ms and catches up what ended while the phone was locked; `runFit` tightens until nothing scrolls. `runLog` writes the real minutes, `runEnd` → `finShow`. Each kind plugs itself in. `dire(t)` speaks when `P().voix`.

**The body (`corps.js`, `corps-traces.js`).** `CORPS` (paths of react-native-body-highlighter, MIT) is written by `node outils/corps/fabrique.js`, never by hand. `coSous(e)` finds the muscle nearest to the finger; the right knee is on the left of the drawing from the front, on the right from the back. A touched day or muscle rewrites its sentence only (`coPose`), never the page.

**Videos (`lecteur-video.js`).** `ytPlayer(host, v, o)` hides the difference between a file, YouTube and a course made of several videos: setting `currentTime` to a second of another video loads that video. Every seek goes through `vdSeek` (one at a time on a `<video>`, six a second on YouTube, the last one always lands).

**The dial (`cadran.js`).** `anneau(id, p, {n, now, vif, w})`: one segment per thing to do; a drawing never claims more than what is done. Koro-sensei is the logo (`.rd-tk`); no medal, no coin: the user dislikes them. `themeSet`/`themeNuit()`/`oeSombre()` say the theme: never call `matchMedia("(prefers-color-scheme: dark)")` to know it.

**On a computer** the layout is CSS only (`styles/ordinateur.css`, from 1000 px; `--side` the sidebar): `PC()`/`ICI()` adapt wording, `pnPc` the plans. Shortcuts are plugged in with `touche`.
