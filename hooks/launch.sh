#!/bin/bash
# Claude Casino - launch hook
# Fires when Claude Code starts a tool (e.g. a long Bash command).
# Opens the casino in a new terminal window if one isn't already running.

if pgrep -f "claudecasino" > /dev/null 2>&1; then
  exit 0
fi

if command -v osascript > /dev/null 2>&1; then
  # macOS — open a new Terminal window
  osascript -e 'tell application "Terminal" to do script "claudecasino"' > /dev/null 2>&1 &
elif command -v gnome-terminal > /dev/null 2>&1; then
  gnome-terminal -- claudecasino &
elif command -v xterm > /dev/null 2>&1; then
  xterm -e claudecasino &
fi

exit 0
