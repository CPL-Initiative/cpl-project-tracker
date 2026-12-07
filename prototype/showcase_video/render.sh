#!/usr/bin/env bash
# Renders the film: bash render.sh  (about 15 minutes). Needs node, the pre-installed Playwright Chromium, ffmpeg with libx264 and aac.
# Order: narrate.py (only when the script changed) -> capture.cjs (only to refresh the captures) -> build.py -> this.
set -euo pipefail
cd "$(dirname "$0")"
NAME=${NAME:-20261207_MAP_Tech_Showcase_Film_v1}
python3 build.py
DUR=$(python3 -c "import json;print(json.load(open('narration_layout.json'))['total'])")
LAST=$(python3 -c "import math;print(math.ceil($DUR*30))")
rm -rf .frames; mkdir -p .frames out
W=4; STEP=$(( (LAST + W) / W ))
for i in $(seq 0 $((W-1))); do A=$((i*STEP)); Z=$((A+STEP-1)); [ $Z -gt $LAST ] && Z=$LAST; node render.cjs $A $Z & done; wait
python3 score.py "$DUR" .music.wav
# the voice over the bed: the bed sits 17 dB down and dips further under the voice; loudnorm brings the mix to -16 LUFS
ffmpeg -y -hide_banner -loglevel error -framerate 30 -i .frames/f%05d.jpg -i narration.mp3 -i .music.wav \
  -filter_complex "[1:a]aformat=channel_layouts=stereo,asplit=2[v][sc];[2:a]volume=-17dB[m];[m][sc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=700[md];[v][md]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]" \
  -map 0:v -map "[a]" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -t "$DUR" -movflags +faststart "out/$NAME.mp4"
# the silent loop: the same picture and burned-in captions, no audio track
ffmpeg -y -hide_banner -loglevel error -i "out/$NAME.mp4" -an -c:v copy -movflags +faststart "out/${NAME}_Silent_Loop.mp4"
rm -rf .frames .music.wav
echo "wrote out/$NAME.mp4 and out/${NAME}_Silent_Loop.mp4"
