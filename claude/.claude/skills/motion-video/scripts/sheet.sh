#!/usr/bin/env bash
# Contact sheet for reviewing frames in one image (Claude sees stills, not video).
#
#   sheet.sh out/stills-a            tiles every still-*.png in the folder -> out/stills-a/contact.png
#   sheet.sh out/film.mp4 [secs]     one frame every N seconds (default 4)  -> out/film-sheet.png
set -euo pipefail
src="${1:?usage: sheet.sh <stills-folder | video.mp4> [seconds-between-frames]}"

if [ -d "$src" ]; then
  n=$(find "$src" -maxdepth 1 -name 'still-*.png' | wc -l | tr -d ' ')
  [ "$n" -gt 0 ] || { echo "no still-*.png in $src" >&2; exit 1; }
  cols=$(( n <= 4 ? 2 : (n <= 9 ? 3 : 4) ))
  rows=$(( (n + cols - 1) / cols ))
  ffmpeg -v error -y -pattern_type glob -i "$src/still-*.png" \
    -vf "scale=640:-1,tile=${cols}x${rows}:padding=6:color=white" -frames:v 1 "$src/contact.png"
  echo "$src/contact.png"
else
  every="${2:-4}"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$src")
  n=$(awk -v d="$dur" -v e="$every" 'BEGIN { n = int(d / e); if (n * e < d) n++; print (n < 1 ? 1 : n) }')
  cols=6
  rows=$(( (n + cols - 1) / cols ))
  out="${src%.*}-sheet.png"
  ffmpeg -v error -y -i "$src" -vf "fps=1/${every},scale=384:-1,tile=${cols}x${rows}:padding=4:color=white" -frames:v 1 "$out"
  echo "$out"
fi
