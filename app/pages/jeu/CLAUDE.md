# Mon jeu and the plans (`app/pages/jeu/`, `app/calculs/plan-cours.js`, `app/calculs/plan.js`)

**One view of a plan** (`plan.js`, 2.138), for a course and for the user's own game. `pnCours(v)` and `pnJeu(id?)` build the same model: positions `st` with their options `rows` (`w`: `moi`, `lui`, `dit`, `suite`), completed by `pnFin`, which groups each position's options **by destination**. `pnRange` lays the positions out in layers, `pnMap` draws the map, `pnHtml(M)` is the page, `pnAfter()` follows every render. Phone: map, then positions in reading order; ≥ 1000 px (`pnPc`): the map stays on the left.

What the user rejected, never to come back: views that hide the options or need a zoom; decorative drawings that carry no information; numbers and one colour per position. Names, not codes: blue leads somewhere, green finishes, orange is his reaction. « Sans réponse » counts only his reactions with no answer.

**How a course becomes a plan** (`crfFlow` from `crSitMeta`):
- Fiches are grouped by starting situation (`pos`), not by chronological order. Old courses whose `pos` are long sentences use `crSitLegacyParts` (`SIT_BASES` + a short qualifier).
- An option's arrival comes first from its `vers` (`crfVersBase`), then `Suite : <pos exact>` in `next`, its `idee`, its `next`/`react` words. Since 2.99 `crfFlow` **never invents a link**: a step nothing reaches is its own root (« Autre départ »).
- `crRef` links only on an exact title or at least two whole useful title words. `crfIsNote` covers explanation fiches (Pourquoi, Objectif, Principe…, `type:"base"`, Posture/distance): shown as « La base », never as options. `crfFin` shows « ✓ … » under an option that ends the work.
- **The closed list of positions** lives in `CRF_POS`, `AT_FAM` (`app/calculs/plan.js`), and in the fiches repo in `verifie.js`, `plan.js` (`NEUTRE`), `CLAUDE.md`, `comprendre.md`, `carte.md`, `kit-ami/`: change them together. The seven standing grips of 3.1 (`Collar tie`, `Russian tie`, `Underhook debout`, `Overhook debout`, `Body lock debout`, `Sa jambe en main`, `Il tient ta jambe`) only exist written exactly.
- `crfToJeu` copies a course's plan into the game, `o.dry` previews it. `crfTidyPrompt`/`crfTidyApply` (« Remettre ce plan au propre ») let Gemini rewrite positions and titles of an old course, strictly checked and undoable. `crfPdf` writes a valid PDF on the phone (the font is `pdf-police.js`, loaded on demand), never `window.print`.

**« Par position »** (`positions.js`, 2.143), `ecole/positions` and `ecole/pos:<key>`, shown from two courses on (`atOn`): `pnTous()` merges every course; same technique + same destination = one row (`fis` its fiches, `par` the instructors).

**The user's game** (`jeu.js`, `revision.js`, `technique.js`): the data is in `app/donnees/CLAUDE.md`. Undo is `geste`. « Réviser ton jeu » (`jRevAll`, spaced in `P().jrev`). The positional drill of a situation (`drillOf`, `drillSheet`) logs nothing. Sparring express, chantiers, monthly goals and « proven in sparring » were removed in 2.73 because the user never fills anything in after training: don't bring them back. The « Dans tes cours » suggestions were removed in 2.74 at his request.
