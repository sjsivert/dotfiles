#!/bin/sh
# Jump to any window: pick it among the windows AeroSpace knows. The idea
# comes from the DevOps Toolbox video on AeroSpace.
#
#   aw.sh         pick with fzf in this terminal (aw in zsh)
#   aw.sh --gui   pick in a choose window (alt-g)

# AeroSpace starts this without the Nix profile on PATH.
PATH=/etc/profiles/per-user/$USER/bin:/opt/homebrew/bin:$PATH

# One line per window: id|workspace  app  title
windows=$(aerospace list-windows --all \
  --format '%{window-id}|%{workspace}  %{app-name}  %{window-title}') || exit 1

if [ "${1:-}" = --gui ]; then
  # choose prints the 0-based index of the pick, and fails on Escape.
  i=$(printf '%s\n' "$windows" | cut -d'|' -f2- |
    choose -i -n 12 -s 18 -f 'Hack Nerd Font' -c 8caaee -b 414559) || exit 0
  id=$(printf '%s\n' "$windows" | sed -n "$((i + 1))p" | cut -d'|' -f1)
else
  id=$(printf '%s\n' "$windows" |
    fzf --delimiter '|' --with-nth 2.. --layout reverse --prompt 'window> ' |
    cut -d'|' -f1)
fi

[ -z "$id" ] || aerospace focus --window-id "$id"
