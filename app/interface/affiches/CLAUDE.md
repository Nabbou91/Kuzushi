# The posters (`app/interface/affiches/`)

The user's art direction since 4.3, in his words: « C'est la DA que je veux », « il faut quand même un ratio entre les couleurs et la place que prennent les fonds et la lisibilité des infos sans être bombardé visuellement mais cette DA est superbe », then on three dosages « **Équilibre c'est parfait** ».

**The recipe Équilibre, not to be pushed without asking**: the picture on the upper half (`PL_AR`), the information under it on the blurred dark light of the scene, no boxes; colours 80 %, light 92 %, a shadow around the character, motion reduced by more than half, a strong arrival that settles in two seconds.

**The grid (6.4)**: « le visuel, l'utilisation, la place de chaque chose, la répartition texte image boutons, les ratios ». On every page one reads or touches the word ends at the same height (`PL_G`, 46 % of the screen) and has nearly the same size (`MOT_G`); only the moments seen from afar (timer, end, rest day, first opening) keep their large picture. The picture moves up by itself when the word would fall on the face (`C.fy`, in `plCadre`). `plans-ecrans.test.js` measures that the word does not jump from one page to the next.

**Matte colours (6.3)**: « J'aime bien la DA de certaines images de l'app qui agressent pas trop les yeux c'est mieux que les couleurs pétillantes ». Thirteen duels on real screens: the matte version won five times out of five, even at the strongest dose; painting and ink beat anime twice out of twice; pale misty grounds beat dark ones. The recipe is baked into the pack (`mat` in `anime/outils/relief/cartes.py` of the private repo: vividness capped at 0.072 in OKLab, highlights folded above 0.60), the button colours follow it, and the engine adds nothing back: `halo`, `rayons`, `liser`, `gamut` in `SC_R` and `AMB_C` stay low, no particles. Any new picture goes through it.

## Rules about the images

- **The user chooses every image himself**, shown in its place in the real screens, yes or no. Refused ones never come back: `anime/dimension/choix.json` and `anime/LISEZMOI.md` of the private repo. A new image is shown to him first.
- **Official drawings of the original character only**: « c'est très moche parce que c'est pas le personnage d'origine, c'est un fan art, c'est moche, enlève ». No fan art, no invented outfit. Zerochan's « Official Art » tag is not a proof: read the source account, look for a signature.
- « je veux que de la haute résolution, extrême résolution »: a source of 2 800 px or more, never enlarged, always cut from the original.
- **The subject must speak of the page** (January 2027: « des animes en rapport avec les sports de combat ou la forme physique ou la forme tout court ou les séances »): combat for the mat, effort for the gym, rest for rest.
- **The fifty-three posters of 6.3 came out of a tournament** he played page by page (`anime/tournoi/` of the private repo: results, lists, how to make another one). He chooses better between two pictures than by yes or no.
- **Only fighting and effort** (6.1.1): « je vois toujours des images davants qui ont rien a voir avec la bagarre le depassement ». No portrait, no calm pose, even if he once said yes to it; rest pages may show someone resting. What was taken out waits in `anime/reserve/`.
- **What he likes best is the author's own hand** (6.1: 29 yes out of 36, the best score so far): the paintings and inks of art books, with a gesture of his sport. Advertising art of a character alone leaves him cold. Where to find them: `anime/dimension/LISEZMOI.md` of the private repo.
- **These images are copyrighted: never one of them in clear in this public repo**, not in `outils/`, a test or a CI artifact. One exception he chose: Koro-sensei, the logo. In clear they live in the private repo (`anime/`); `heros/` here is the same pack encrypted with the shared library's code (it keeps the pictures from being shown on GitHub, it is not a secret). `node outils/heros/chiffre.js` refreshes it after a change; pushing is enough, no new version needed.

## The pack (`paquet.js`)

- `aniSuite` takes the pack at the first launch, then looks at `heros/pack.bin` at most every 12 h, or as soon as the app changes version; images are kept in clear in the cache `tako-anime` and work offline; `sw.js` lets `heros/` through. It shows the page's own poster first, fetches the rest behind, resumes what was cut (`ANI.trou`); an image a page needs jumps the queue (`aniTire`). Until they are there, the colours of « Uni ».
- `aniOn()` = the pack is on this device; `aniVu()` = the pages wear it too (not with « Uni » or a chosen background).
- A plan is `f` = `a` (background, repaired behind the character), `b` (cut-out character), `d` (the relief: eight grey bands), `r` height/width, `v` [x, y, depth of the face], `li` where the light comes from, `ra` rays, `br` mist, `ve` wind, `air`, `l` light, `o` shadow, `pn`/`pj` the seven colours by night and by day, `nu` the night tint, `h` the word goes behind the head, `fy` the face to keep whole on a wide screen. `aniLit` keeps only numbers, colours and short texts: add a field there or it is dropped.
- Built by the chain of `anime/outils/relief/` in the private repo (its `LISEZMOI.md` gives the order), images 1300 px wide for 417 points.

## Which poster, and the word (`heros.js`, `plans.js`)

- `aniPage()` returns `{s, q, mot, p}`; `s` null where one studies, on a past day, or with « Uni ». `aniPg(tour)` takes turns, one per day. Le jour follows the next session (`aniGenre`), Récupération says its state (`aniEtat`), the rest between sets has its own.
- The word (`.mot`) is the page's real title, in the DOM: sharp, read by VoiceOver. `motPose` fits it, `motDe` splits « Tout le corps · puissance ». `plCadre` puts it at the bottom of the picture: any page with a `.mot` and an entry in `aniPage` gets a poster.
- One WebGL 2 canvas for the whole app (`PLN`, `SC`), moved from page to page; `.pl-i` holds the same images as plain `<img>`, seen first, and for good when there is no graphics card, when the context is lost or the phone too slow (`plMesure` goes down the levels of `plNiv`). The loop stops about 11 s after the last touch. Check `host.contains(el)`, never `isConnected`. From one tab to the next the canvas dissolves the old poster into the new one; the page that leaves takes a photo (`plFige`). Never remove a class that cuts an animation: it starts again and the picture goes out.

## The rendering (`scene.js`), the ambience (`ambiance.js`)

- Each pixel looks for its point in the depth map, so the camera really turns around the face; the light comes from the picture's own source and passes through the finger. All the dosages are in `SC_R`: do not push them without asking. **No edge of a picture is ever cut**, not even while scrolling (« ça coupe les images net c'est pas beau »).
- Behind the word, the text and the date only the light tones go down, tinted by the scene: no dark veil. « Pencher le téléphone » (`P().gyro`) is off by default and was never tried on a real iPhone.
- `ambiance.js` reflects the picture's colours down to the bottom of the page. `AMB_L` caps the light at night, `AMB_C` the vividness: do not raise them without asking (« pour les fond desfois c'est un peu trop, faut un juste milieux »).
- What stands on the picture is always light (`--iv`); under the word it follows the theme. The end of a session is always by night. On a PC the poster is on the right.

## Backgrounds (`fond.js`)

« Le moine » and « la pagode », or the user's photo, instead of the posters (Profil › Fond d'écran). `BGP` are three private backgrounds without a free licence, AES-GCM encrypted in `fonds/p/`, readable only with a code: never write it into the repo. `sw.js` keeps `fonds/` in its own cache and answers Safari's `Range` requests.

## Checking

`plans.test.js` and `plans-ecrans.test.js` run on invented images (`tests/plans-monde.js`). **After any change to the look or the pack, run both on the real ones, in both themes**: `ANIME=../kuzushi-fiches/anime CS=dark node tests/plans.test.js` (`PART=0/2` and `1/2` cut the second; one at a time, about two minutes each: without a graphics card the real images are heavy, so the measure that gives up the canvas, `plMesure`, is frozen there). A still picture hides what happens between two pages: film it frame by frame (`anime/outils/relief/film.js` in the private repo), then look in WebKit.
