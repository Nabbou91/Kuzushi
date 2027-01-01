# Calculations (`app/calculs/`)

Nothing here touches the screen or the network: it all runs in Node (`outils/monde.js`). Never show a number without a basis: say what it comes from, or show nothing.

## The strength engine (`force.js`, 4.8)

The user: « Les séances de musculation manque de précision, il faut que l'app sache vraiment quand augmenter ou baisser et faire des choix et tous le reste en rapport avec les séances ».

- Every logged set is a measurement. `foFiltre` is a Kalman filter per movement (strength = log of the 1RM, body share included, and its slope) over twenty hypotheses (what one rep costs × what one set costs), with every constant of `FO` counted **in reps**. `foEtat(ex, date)` = what Tako knows before that date (`foGarde` keeps it for the current task, `putLog` forgets it). Nothing new is stored: a corrected set corrects what follows.
- `foPlan` decides among the loads that really exist (`foPas`: a machine used at 36 and 41 kg gives 46); `foSuite` the next set, `foForme` the shape of the day shared between exercises, `foPause` the rest, `foPremier` a first time.
- `suggest(ex, c)` (`bloc.js`) is `painAdjust(foCharge(ex, c))` and returns `{kg, reps, R, K, q, dec, d, avant, why, last}`: `R` the reps of each set, `q` the reserve to aim at, `dec` one of `depart`/`monte`/`tient`/`baisse`/`pause`/`reprise`/`decharge`/`douleur`, `why` always « ce qui change : la raison » (`diGras` puts the first part in bold). `live` gives `{t, y, p, kg, r, w}` (`t` the whole sentence, `y` only what changes, `p` the extra rest).
- **Over several weeks** `foTick` takes two decisions, always said, always cancellable (`fo-*` in `foClick`): the deload (`foDecharge`: week 7, sooner if half the movements go down, week 9 if 60 % go up, later after ten days off; kept in `P().dech[<start of the block>]`, read through `dechSem`/`decharge`: never write `blockWeek() === 7` again), and **one change at a time** for a movement that is really stuck (`foPose4`/`foRetour`, four weeks then back: other reps, then one more set, then a variant, which is only proposed; `P().fo`, `P().foH`). It writes **only when something changes**, or the safety net and the backup would copy every day. A session done in a deload or a taper carries `mod:1` (`foMarque`): its loads are not the real strength.
- **Never touch a constant without the bench**: `node outils/force/banc.js 40 1 normal` (the old engine against the new one on simulated athletes; `novice`, `plateau`, `pause`, `jour`, `vague`, `tous`; a fourth word adds the ceiling) and `node outils/force/annee.js bloque 26 1 detail` (months of training through the app's real functions). The studies behind the starting figures are named at the top of the file. Tests: `force`, `force-ecrans`.

## Recovery (`recuperation.js`, `fraicheur.js`, `fatigue.js`, `bilan.js`)

- It was called Yagura until 4.9; the name stays in the address `jour/yagura`, in the data and in `yg…`, and the search still finds the page with it.
- **No morning check-in needed** (2.145): `ygSignals()` reads the sessions (`ygLoad3` the last 3 days against the same weekdays of the past 4 weeks, `ygReserve` the reserves of the last two gym sessions, `ygSuite` the days in a row, `ygPerfDrop` two sessions in a row clearly under what `force.js` expected, `ygPains` within 7 days). Without a check-in `ygState()` says `null` before `YG_JOURS` = 14 days of history, then `tiens`, or `allege` from two different signals; never `pousse`, and a 5-day recovery never starts by itself. With a check-in the older rules apply. Each signal has `t` (the sentence) and `c` (two words).
- `etJours()` gives the freshness out of 10 for the 14 mornings behind, today and the 6 days ahead, from each session's load (`logLoad`) compared with the last four weeks; nothing when there is not enough history (`etMesure` then shows something else). `ET_BORNE` keeps the dial inside what the title allows.
- `coMuscles()` estimates what is still tired. The constants name their studies; `CO_TAPIS`, what an hour of mat leaves, is a guess. A new exercise that `exMus` does not count needs a line in `CO_EX`, or `recup.test.js` fails.
- `bilanWeek`, `bilanProps` are the numbers of « Ta semaine »; its proposals appear only once the week is over (`B.fin`).

## The rest

- `progression.js`: `suOf(ex, suHist(…))` gives a movement's state over 84 days: `up`, `flat`, `stuck`, `down`, `back`, `rest`, `new`, from the slope and the last six weeks of `foTend`, never from the last record alone (it accused a real progress one time in four). `suWhy` gives **one** reason and must never contradict the load that `suNext`/`suggestAt` announces. `suQuand` dates the target weight (28-day slope, 8 weigh-ins over 14 days at least). Hours are shown, never « UA ».
- `competition.js`: `compPlan()` and `PHASES`. `hanches.js`: `hxVa(e)` changes the step and returns its undo; `hxDit(v)` decides after the only question asked; the studies are named at the top of `app/pages/seances/hanches.js`.
- `plan-cours.js`, `plan.js`, `positions.js` make the plans: see `app/pages/jeu/CLAUDE.md`. `revision.js`: `revAskNext` picks a card's question (steps every other review, never random); a missed card comes back in the series, not graded again.
- `etapes.js`: `runPhases(s)` turns a session into steps; `pre:1` = seconds to get into place, not a step; `s:0` = stopwatch, waits for « Fait ».
