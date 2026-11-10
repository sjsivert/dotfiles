#!/bin/sh
# Jump to any window: pick it with fzf among the windows AeroSpace knows.
# The idea comes from the DevOps Toolbox video on AeroSpace.
#
#   aw.sh           pick in this terminal (aw in zsh)
#   aw.sh --open    open a new iTerm window that runs aw.sh --popup (alt-g)
#   aw.sh --popup   float this terminal's window and pick. The iTerm profile
#                   closes the window when the script ends.
#
# Escape in --popup goes back to the window you came from.

# iTerm and AeroSpace start this without the Nix profile on PATH.
PATH=/etc/profiles/per-user/$USER/bin:/opt/homebrew/bin:$PATH
title=aw-pick
self=

case ${1:-} in
--open)
  exec osascript \
    -e 'tell application "iTerm"' \
    -e "create window with default profile command \"$0 --popup\"" \
    -e 'activate' \
    -e 'end tell'
  ;;
--popup)
  # Give the window a title AeroSpace can find it by, then float it. A new
  # window takes a moment to show up in AeroSpace.
  printf '\033]0;%s\007' "$title"
  i=0
  while [ -z "$self" ] && [ $i -lt 20 ]; do
    sleep 0.05
    self=$(aerospace list-windows --all --format '%{window-id}|%{window-title}' |
      awk -F'|' -v t="$title" 'index($2, t) { print $1; exit }')
    i=$((i + 1))
  done
  [ -z "$self" ] || aerospace layout --window-id "$self" floating
  ;;
esac

id=$(aerospace list-windows --all \
  --format '%{window-id}|%{workspace}  %{app-name}  %{window-title}' |
  awk -F'|' -v self="$self" '$1 != self' |
  fzf --delimiter '|' --with-nth 2.. --layout reverse --prompt 'window> ' |
  cut -d'|' -f1)

if [ -n "$id" ]; then
  aerospace focus --window-id "$id"
elif [ "${1:-}" = --popup ]; then
  aerospace focus-back-and-forth
fi
