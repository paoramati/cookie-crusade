#!/usr/bin/env bash
# Runs inside tmux, as the "crusade" user. Keeps Claude Code's Remote Control
# server running, and starts it again if it stops (it gives up after about
# 10 minutes without a network connection).
export PATH="$HOME/.local/bin:$PATH"
cd "$HOME/cookie-crusade" || exit 1

# The address Zenon opens to see the game (read by Claude from $COOKIE_URL).
COOKIE_URL="$(tailscale status --json 2>/dev/null | python3 -c 'import json,sys; print("https://" + json.load(sys.stdin)["Self"]["DNSName"].rstrip("."))' 2>/dev/null || true)"
export COOKIE_URL

while true; do
  git fetch -q origin +refs/heads/main:refs/remotes/origin/main || true
  claude remote-control \
    --name "Cookie Crusade" \
    --spawn same-dir \
    --permission-mode acceptEdits \
    --settings "$HOME/box/settings.json"
  echo "Remote Control stopped (exit $?). Starting again in 15 seconds. Ctrl+C to quit."
  sleep 15
done
