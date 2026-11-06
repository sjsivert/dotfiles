#!/usr/bin/env bash
# Contact sheet for reviewing frames in one image (Claude sees stills, not video).
#
#   sheet.sh out/stills-a            tiles every still-*.png in the folder -> out/stills-a/contact.png
#   sheet.sh out/film.mp4 [secs]     one frame every N seconds (default 4)  -> out/film-sheet.png
#   sheet.sh --far 12 <folder|video> [secs]
#                                    distance test: each frame shrunk to 1/N of its width -> *-far12.png
#                                    Calibrated on a 55" 1080p screen: 1/8 is a glance from ~3 m
#                                    (60 px text just readable), 1/12 from ~5 m (90 px just readable).
#                                    For a 4K render (--scale 2) double N.
set -euo pipefail
far=""
if [ "${1:-}" = "--far" ]; then far="${2:?--far needs a divisor, e.g. 12}"; shift 2; fi
src="${1:?usage: sheet.sh [--far N] <stills-folder | video.mp4> [seconds-between-frames]}"
pad=6; [ -n "$far" ] && pad=3

if [ -d "$src" ]; then
  n=$(find "$src" -maxdepth 1 -name 'still-*.png' | wc -l | tr -d ' ')
  [ "$n" -gt 0 ] || { echo "no still-*.png in $src" >&2; exit 1; }
  cols=$(( n <= 4 ? 2 : (n <= 9 ? 3 : 4) ))
  rows=$(( (n + cols - 1) / cols ))
  scale="scale=640:-1"; out="$src/contact.png"
  [ -n "$far" ] && { scale="scale=iw/${far}:-1:flags=area"; out="$src/contact-far${far}.png"; }
  ffmpeg -v error -y -pattern_type glob -i "$src/still-*.png" \
    -vf "${scale},tile=${cols}x${rows}:padding=${pad}:color=white" -frames:v 1 "$out"
  echo "$out"
else
  every="${2:-4}"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$src")
  n=$(awk -v d="$dur" -v e="$every" 'BEGIN { n = int(d / e); if (n * e < d) n++; print (n < 1 ? 1 : n) }')
  cols=6
  rows=$(( (n + cols - 1) / cols ))
  scale="scale=384:-1"; out="${src%.*}-sheet.png"
  [ -n "$far" ] && { scale="scale=iw/${far}:-1:flags=area"; out="${src%.*}-far${far}.png"; }
  ffmpeg -v error -y -i "$src" -vf "fps=1/${every},${scale},tile=${cols}x${rows}:padding=${pad}:color=white" -frames:v 1 "$out"
  echo "$out"
fi
