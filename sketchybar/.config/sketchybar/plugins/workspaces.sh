#!/bin/sh
# Colour the workspace items from sketchybarrc: the focused workspace in a
# box, the ones with windows white, the empty ones grey. 6-9 hide while
# empty. aerospace_workspace_change brings FOCUSED_WORKSPACE. For the other
# events this asks AeroSpace.

PATH=/etc/profiles/per-user/$USER/bin:/opt/homebrew/bin:$PATH
# Every item keeps its box, so the items keep their size. Only the focused
# one gets a colour: the one of the border around the focused window.
box=0xff8caaee
none=0x00000000
focused=${FOCUSED_WORKSPACE:-$(aerospace list-workspaces --focused)}
busy=" $(aerospace list-workspaces --monitor all --empty no | tr '\n' ' ') "

has_windows() {
  case $busy in *" $1 "*) return 0 ;; esac
  return 1
}

set --
for ws in 1 2 3 4 5 6 7 8 9; do
  if [ "$ws" = "$focused" ]; then
    look="drawing=on background.color=$box label.color=0xff1e1e2e"
  elif has_windows "$ws"; then
    look="drawing=on background.color=$none label.color=0xffcad3f5"
  elif [ "$ws" -le 5 ]; then
    look="drawing=on background.color=$none label.color=0xff5b6078"
  else
    look="drawing=off"
  fi
  # $look splits into one argument per property.
  # shellcheck disable=SC2086
  set -- "$@" --set "space.$ws" $look
done
sketchybar "$@"
