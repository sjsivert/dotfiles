#!/usr/bin/env bash
# Mixes music and sound effects and normalises the result to -14 LUFS
# integrated, -1 dBTP true peak (two-pass loudnorm), 48 kHz stereo WAV.
#
#   mix.sh audio/mix.wav audio/music.mp3 audio/sfx.wav     any number of inputs, any format ffmpeg reads
#   LUFS=-16 mix.sh ...                                     another target, e.g. for a quieter room
#
# Then mux it: node render.mjs --sub 4 --audio audio/mix.wav --out out/film.mp4
set -euo pipefail
out="${1:?usage: mix.sh <out.wav> <input> [input ...]}"; shift
[ "$#" -ge 1 ] || { echo "need at least one input" >&2; exit 1; }
target="${LUFS:--14}"
ins=(); for f in "$@"; do ins+=(-i "$f"); done
pre="amix=inputs=$#:normalize=0:duration=longest"

# Pass 1 measures, pass 2 applies a linear gain from the measurement.
m=$(ffmpeg -hide_banner -nostats "${ins[@]}" -filter_complex "${pre},loudnorm=I=${target}:TP=-1:LRA=11:print_format=json" -f null - 2>&1 \
  | awk '/^\{/,/^\}/')
val() { printf '%s' "$m" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
mkdir -p "$(dirname "$out")"
ffmpeg -v error -y "${ins[@]}" -filter_complex \
  "${pre},loudnorm=I=${target}:TP=-1:LRA=11:measured_I=$(val input_i):measured_TP=$(val input_tp):measured_LRA=$(val input_lra):measured_thresh=$(val input_thresh):offset=$(val target_offset):linear=true" \
  -ar 48000 -ac 2 -c:a pcm_s16le "$out"
lufs=$(ffmpeg -hide_banner -nostats -i "$out" -af ebur128=peak=true -f null - 2>&1 | awk '/Integrated loudness:/{f=1} f&&/I:/{print $2; exit}')
echo "$out: ${lufs} LUFS integrated (target ${target})"
