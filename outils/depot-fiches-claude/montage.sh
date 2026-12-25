#!/usr/bin/env bash
# La vidéo envoyée (branche envoi/<id>, déjà dans FETCH_HEAD) redevient du son ou des images, dans l'ordre du cours.
#   bash montage.sh son <id>      → cours.opus
#   bash montage.sh images <id>   → img/00001.jpg (0 s), img/00002.jpg (2 s)…
# Une seule vidéo : des morceaux video.000, video.001… Une liste YouTube (3.1) : v00.000, v00.001, v01.000…, et la demande dit
# où commence chaque vidéo et combien elle dure ("videos":[{yt,titre,debut,duree}]). Chacune est complétée ou coupée à cette durée
# exacte (un nombre pair de secondes) : la seconde d'une phrase et le numéro d'une image tombent donc toujours juste.
set -euo pipefail
quoi=$1; id=$2; FF="ffmpeg -nostdin -loglevel error -y"
noms=$(git ls-tree --name-only FETCH_HEAD | sort)
colle() { local f; for f in $(grep "^$1\." <<< "$noms"); do git cat-file blob "FETCH_HEAD:$f"; done; }
videos=$(node -e 'const d = JSON.parse(require("fs").readFileSync(`demandes/${process.argv[1]}.json`, "utf8")); (d.videos || []).forEach((v, i) => console.log(String(i).padStart(2, "0"), v.debut, v.duree))' "$id")
if [ "$quoi" = son ]; then
  if [ -z "$videos" ]; then colle video > video; ls -l video; $FF -i video -vn -ac 1 -ar 16000 -c:a libopus -b:a 24k cours.opus
  else
    rm -f liste.txt
    while read -r n debut duree; do
      colle "v$n" > video; echo "vidéo $n : $(stat -c %s video) octets, $debut s, $duree s"
      $FF -i video -vn -ac 1 -ar 16000 -af apad -t "$duree" -c:a pcm_s16le "son-$n.wav"; rm video; echo "file 'son-$n.wav'" >> liste.txt
    done <<< "$videos"
    $FF -f concat -safe 0 -i liste.txt -c:a libopus -b:a 24k cours.opus; rm -f son-*.wav liste.txt
  fi
else
  mkdir -p img
  # round=up : 00001.jpg est bien l'image de la seconde 0 (sinon ffmpeg décale tout d'une seconde). Une vidéo sans image (un son seul) n'en donne aucune.
  if [ -z "$videos" ]; then colle video > video; $FF -i video -an -vf "fps=1/2:round=up,scale=640:-2" -q:v 5 img/%05d.jpg || true
  else
    while read -r n debut duree; do
      colle "v$n" > video
      $FF -i video -an -vf "fps=1/2:round=up,scale=640:-2" -q:v 5 -frames:v $((duree / 2)) -start_number $((debut / 2 + 1)) img/%05d.jpg || true; rm video
      # le silence entre deux vidéos n'a pas d'image : la dernière de la vidéo y reste, sinon la numérotation aurait des trous (regarde.py s'arrêtait dessus)
      d=""; for k in $(seq $((debut / 2 + 1)) $(((debut + duree) / 2))); do f=$(printf 'img/%05d.jpg' "$k"); if [ -s "$f" ]; then d=$f; elif [ -n "$d" ]; then cp "$d" "$f"; fi; done
    done <<< "$videos"
  fi
  echo "$(ls img | wc -l) images, $(du -sh img | cut -f1)"
fi
