#!/usr/bin/env bash
# Checks the loop seam: renders the first and the last frame and compares them.
# Run from the project folder (where render.mjs lives).
#
#   seam.sh                      compare whole frames
#   seam.sh --crop 1920:840:0:120  compare a region (W:H:X:Y), e.g. to skip a HUD timecode
#
# "PSNR average:inf" means pixel-identical: the loop has no visible jump.
set -euo pipefail
crop=""
if [ "${1:-}" = "--crop" ]; then crop="crop=${2:?W:H:X:Y},"; fi

dir="out/seam"
rm -rf "$dir"
node render.mjs --seam --dir "$dir" >/dev/null
files=("$dir"/still-*.png)
first="${files[0]}"; last="${files[${#files[@]}-1]}"
psnr=$(ffmpeg -i "$last" -i "$first" -filter_complex "[0:v]${crop}null[a];[1:v]${crop}null[b];[a][b]psnr" -f null - 2>&1 \
  | grep -o 'average:[^ ]*' || true)
echo "first: $first"
echo "last:  $last"
echo "PSNR $psnr"
[ "$psnr" = "average:inf" ] && echo "seam OK" || echo "frames differ: look at both stills"
