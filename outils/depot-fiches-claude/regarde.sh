#!/usr/bin/env bash
# Claude regarde ce que l'instructeur montre sans le dire (workflow Fiches, après le contrôle final).
#   bash regarde.sh <id> <dossier d'images>
# 1. regarde.py range en planches les moments où il montre ; 2. Claude écrit les détails qu'il voit, lot par lot ;
# 3. dans une autre conversation, il contre-vérifie chaque détail mêlé à une version fausse ; 4. seuls les détails confirmés entrent.
# Il travaille dans un dossier à part, avec ses seules planches : il ne peut toucher ni aux fiches ni aux phrases.
# Quoi qu'il arrive ici, les fiches d'avant restent : au moindre problème, elles reviennent telles quelles.
id=$1; img=$2; PY=${PY:-python3}; MODELE=${MODELE:-claude-opus-5-6}; ICI=$PWD
[ -s "resultats/$id.json" ] && [ -d "$img" ] || { echo "$id : pas de fiches ou pas d'images, rien à regarder."; exit 0; }
node -e 'process.exit(require("./resultats/" + process.argv[1] + ".json").erreur ? 1 : 0)' "$id" || exit 0
T=$(mktemp -d); rm -rf "vues/$id"; bon=0; node verifie.js "$id" > /dev/null && bon=1
cp "resultats/$id.json" "$T/resultat.json"; cp "demandes/$id.json" "$T/demande.json"
"$PY" regarde.py planches "$id" "$img" || exit 0
ls "vues/$id"/lot-*.json > /dev/null 2>&1 || { echo "$id : rien n'est montré sans être dit."; exit 0; }
mkdir "$T/v"; cp "vues/$id"/* regarde.md "$T/v/"
demande() { (cd "$T/v" && timeout 1500 claude -p "$1" --model "$MODELE" --max-turns 60 --allowedTools "Read,Write" < /dev/null) || true; }
# quatre lots à la fois : l'app attend les fiches
enfile() { [ "$(jobs -rp | wc -l)" -lt 4 ] || wait -n; demande "$1" & }
for f in "$T"/v/lot-*.json; do k=$(basename "$f" .json); k=${k#lot-}
  enfile "Suis regarde.md à la lettre, jusqu'à « Ce que tu écris » compris : regarde chaque planche de lot-$k.json et écris vu-$k.json."
done; wait
cp "$T"/v/vu-*.json "vues/$id/" 2> /dev/null || { echo "$id : aucun détail écrit."; exit 0; }
"$PY" regarde.py questions "$id" "$T/cle.json" || exit 0
rm -f "$T"/v/vu-*.json; cp "vues/$id"/question-*.json "$T/v/" 2> /dev/null || exit 0
for f in "$T"/v/question-*.json; do k=$(basename "$f" .json); k=${k#question-}
  enfile "Lis la partie « Contre-vérifier » de regarde.md et suis-la à la lettre : réponds à chaque phrase de question-$k.json en regardant sa planche, et écris reponse-$k.json."
done; wait
cp "$T"/v/reponse-*.json "vues/$id/" 2> /dev/null || { echo "$id : pas de contre-vérification, aucun détail gardé."; exit 0; }
"$PY" regarde.py garder "$id" "$T/cle.json" && { [ "$bon" = 0 ] || node verifie.js "$id"; } || {
  echo "$id : les fiches d'avant sont gardées."; cp "$T/resultat.json" "$ICI/resultats/$id.json"; cp "$T/demande.json" "$ICI/demandes/$id.json"; }
exit 0
