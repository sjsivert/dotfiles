#!/bin/sh
# Switch between yabai with skhd and AeroSpace while AeroSpace is on trial.
#
#   wm.sh aerospace [-n]   stop yabai and skhd, then start AeroSpace
#   wm.sh yabai [-n]       quit AeroSpace, then start yabai and skhd
#   wm.sh status           show which of them run
#
# -n prints what it would do and changes nothing.
#
# AeroSpace wants one macOS Space per display, and it does not see windows on
# Spaces that are not showing. So `wm.sh aerospace` has yabai move every
# window to the first Space on its display and remove the other Spaces. Once
# AeroSpace runs, each window goes to the workspace with the number its Space
# had. `wm.sh yabai` goes the other way: the main display gets its 4 Spaces
# back, and each window goes to the Space with its workspace's number. yabai
# and AeroSpace use the same window ids.
#
# yabai and skhd still start at login, and AeroSpace does not. After a
# restart yabai runs, but with one Space per display: run `wm.sh yabai` to get
# the Spaces back.

dir=${XDG_STATE_HOME:-$HOME/.local/state}/wm
spaces=4 # Spaces on the main display under yabai. The laptop has the 5th.
dry=

log() { echo "wm.sh: $*"; }

# Log the command, and run it unless this is a dry run.
run() {
  log "$*"
  [ -n "$dry" ] || "$@"
}

# Wait up to $1 seconds for the rest of the arguments, a command, to succeed.
wait_for() {
  n=$1
  shift
  until "$@" >/dev/null 2>&1; do
    n=$((n - 1))
    [ "$n" -gt 0 ] || return 1
    sleep 1
  done
}

aerospace_runs() { pgrep -xq AeroSpace; }
aerospace_answers() { aerospace list-workspaces --focused; }
aerospace_gone() { ! aerospace_runs; }
yabai_answers() { yabai -m query --spaces; }

to_aerospace() {
  if aerospace_runs; then
    log "AeroSpace already runs"
    return 1
  fi
  mkdir -p "$dir"
  windows=$dir/windows
  [ -z "$dry" ] || windows=$dir/windows.dry

  if yabai_answers >/dev/null 2>&1; then
    focused=$(yabai -m query --spaces --space | jq .index)
    all=$(yabai -m query --spaces)
    # The lowest Space on each display stays, apart from native fullscreen.
    first=$(echo "$all" | jq -c 'map(select(."is-native-fullscreen" | not))
      | group_by(.display)
      | map({key: (.[0].display | tostring), value: (map(.index) | min)})
      | from_entries')
    # The others go, highest first, so the rest keep their numbers meanwhile.
    extra=$(echo "$all" | jq -r 'map(select(."is-native-fullscreen" | not))
      | group_by(.display) | map(sort_by(.index) | .[1:][].index)
      | sort | reverse | .[]')
    # Each window with its Space now and the Space it moves to. Windows on
    # every Space, minimized, hidden or in native fullscreen stay put.
    yabai -m query --windows | jq -r --argjson first "$first" '.[]
      | select((."is-sticky" or ."is-minimized" or ."is-hidden"
        or ."is-native-fullscreen") | not)
      | "\(.id) \(.space) \($first[.display | tostring]) \(.app)"' >"$windows"

    while read -r id space to app; do
      [ "$space" = "$to" ] || run yabai -m window "$id" --space "$to"
    done <"$windows"
    for space in $extra; do
      run yabai -m space "$space" --destroy
    done
  else
    log "yabai does not answer, so the windows stay where they are"
    : >"$windows"
  fi

  run skhd --stop-service
  run yabai --stop-service
  run open -a AeroSpace
  if [ -z "$dry" ] && ! wait_for 30 aerospace_answers; then
    log "AeroSpace does not answer. If macOS asked, give it Accessibility"
    log "access in System Settings, then run wm.sh aerospace again."
    log "wm.sh yabai goes back."
    return 1
  fi

  while read -r id space to app; do
    run aerospace move-node-to-workspace --window-id "$id" "$space" ||
      log "AeroSpace has no window $id ($app)"
  done <"$windows"
  [ -z "$focused" ] || run aerospace workspace "$focused"
  [ -n "$dry" ] || aerospace reload-config --no-gui --dry-run ||
    log "the config has errors, see above"
}

to_yabai() {
  mkdir -p "$dir"
  workspaces=$dir/workspaces
  [ -z "$dry" ] || workspaces=$dir/workspaces.dry
  : >"$workspaces"

  if aerospace_runs; then
    aerospace list-windows --all \
      --format '%{window-id} %{workspace} %{app-name}' >"$workspaces"
    # Quitting puts every window back where it can be seen.
    run osascript -e 'quit app "AeroSpace"'
    if [ -z "$dry" ] && ! wait_for 10 aerospace_gone; then
      log "AeroSpace did not quit"
      return 1
    fi
  fi
  # AeroSpace started Sketchybar, and it shows AeroSpace's workspaces.
  if pgrep -xq sketchybar; then
    run pkill -x sketchybar
  fi

  if ! yabai_answers >/dev/null 2>&1; then
    run yabai --start-service
    if [ -z "$dry" ] && ! wait_for 30 yabai_answers; then
      log "yabai does not answer"
      return 1
    fi
    # yabairc loads the scripting addition, which --create and --space need.
    [ -n "$dry" ] || sleep 2
  fi

  have=$(yabai -m query --displays --display 1 2>/dev/null | jq '.spaces | length')
  have=${have:-$spaces}
  while [ "$have" -lt $spaces ]; do
    run yabai -m space --create 1
    have=$((have + 1))
  done

  while read -r id workspace app; do
    case $workspace in
    [1-5]) run yabai -m window "$id" --space "$workspace" ;;
    *) log "$app stays where it is: yabai has no space $workspace" ;;
    esac
  done <"$workspaces"

  pgrep -xq skhd || run skhd --start-service
}

status() {
  for p in AeroSpace yabai skhd borders sketchybar; do
    if pgrep -xq "$p"; then echo "$p runs"; else echo "$p does not run"; fi
  done
}

cmd=${1:-}
[ $# -eq 0 ] || shift
[ "${1:-}" != -n ] || dry=1
case $cmd in
aerospace) to_aerospace ;;
yabai) to_yabai ;;
status) status ;;
*)
  echo "usage: wm.sh aerospace [-n] | yabai [-n] | status" >&2
  exit 2
  ;;
esac
