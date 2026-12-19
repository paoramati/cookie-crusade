#!/usr/bin/env bash
# One-time setup for the Cookie Crusade box: a small always-on Linux machine that
# runs Zenon's Claude Code session and the game's live-reload dev server, and is
# reachable from his tablet over Tailscale.
#
#   Ubuntu 22.04 or 24.04, 4 GB RAM or more. Run as root:
#     curl -fsSLO https://raw.githubusercontent.com/paoramati/cookie-crusade/main/box/setup.sh
#     sudo bash setup.sh
#
# Safe to run again. Optional environment variables:
#   TS_AUTHKEY   Tailscale auth key (skips the browser sign-in step)
#   TS_HOSTNAME  name on your tailnet (default: cookie-box)
#   GIT_EMAIL    email on Zenon's commits (default: zenon@cookie-box.invalid)
set -euo pipefail

[ "$(id -u)" = 0 ] || { echo "Run this as root: sudo bash setup.sh"; exit 1; }

USER_NAME=crusade
REPO=paoramati/cookie-crusade
HOME_DIR=/home/$USER_NAME
TS_HOSTNAME="${TS_HOSTNAME:-cookie-box}"
GIT_EMAIL="${GIT_EMAIL:-zenon@cookie-box.invalid}"
as_user() { sudo -u "$USER_NAME" -H bash -lc "$*"; }

echo "==> Packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl git tmux ca-certificates gnupg python3

echo "==> Node.js (the game needs 22 or newer)"
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs
fi
node -v

echo "==> GitHub CLI"
if ! command -v gh >/dev/null; then
  curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /usr/share/keyrings/githubcli-archive-keyring.gpg
  chmod go+r /usr/share/keyrings/githubcli-archive-keyring.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
    > /etc/apt/sources.list.d/github-cli.list
  apt-get update -qq
  apt-get install -y -qq gh
fi

echo "==> User '$USER_NAME'"
id "$USER_NAME" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$USER_NAME"

echo "==> Tailscale"
command -v tailscale >/dev/null || curl -fsSL https://tailscale.com/install.sh | sh
if ! tailscale status >/dev/null 2>&1; then
  tailscale up --ssh --hostname="$TS_HOSTNAME" ${TS_AUTHKEY:+--auth-key="$TS_AUTHKEY"}
fi
# Needs "HTTPS certificates" switched on for your tailnet (admin console > DNS).
tailscale serve --bg 5173 || echo "!! tailscale serve failed. Turn on HTTPS certificates for your tailnet, then run: tailscale serve --bg 5173"

echo "==> Claude Code"
as_user 'command -v claude >/dev/null || [ -x "$HOME/.local/bin/claude" ] || curl -fsSL https://claude.ai/install.sh | bash'
as_user 'grep -q ".local/bin" "$HOME/.profile" || echo '"'"'export PATH="$HOME/.local/bin:$PATH"'"'"' >> "$HOME/.profile"'

echo "==> GitHub sign-in (fine-grained token for $REPO only)"
if ! as_user 'gh auth status' >/dev/null 2>&1; then
  read -rsp "Paste the GitHub token (input hidden): " TOKEN </dev/tty; echo
  printf '%s' "$TOKEN" | as_user 'gh auth login --with-token'
  unset TOKEN
fi
as_user 'gh auth setup-git'
as_user "git config --global user.name 'Zenon (with Claude)' && git config --global user.email '$GIT_EMAIL'"

echo "==> The game"
if [ ! -d "$HOME_DIR/cookie-crusade/.git" ]; then
  as_user "git clone https://github.com/$REPO.git ~/cookie-crusade"
fi
as_user 'cd ~/cookie-crusade && git fetch -q origin +refs/heads/main:refs/remotes/origin/main'
as_user 'cd ~/cookie-crusade && npm install --no-audit --no-fund'

echo "==> Claude settings and start script (owned by root, so Claude can't change them)"
SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
[ -f "$SRC_DIR/settings.json" ] || SRC_DIR="$HOME_DIR/cookie-crusade/box"
[ -f "$SRC_DIR/settings.json" ] || { echo "box/ files not found. Merge the box PR into main first, or run setup.sh from a checkout of the box branch."; exit 1; }
install -d -o root -g root -m 755 "$HOME_DIR/box"
install -o root -g root -m 644 "$SRC_DIR/settings.json" "$HOME_DIR/box/settings.json"
install -o root -g root -m 755 "$SRC_DIR/start.sh" "$HOME_DIR/box/start.sh"

echo "==> Services"
cat > /etc/systemd/system/cookie-dev.service <<UNIT
[Unit]
Description=Cookie Crusade dev server (live reload)
After=network.target

[Service]
User=$USER_NAME
WorkingDirectory=$HOME_DIR/cookie-crusade
ExecStartPre=$(command -v npm) install --no-audit --no-fund
ExecStart=$(command -v node) dev.js
Restart=always
RestartSec=2

[Install]
WantedBy=multi-user.target
UNIT
cat > /etc/systemd/system/cookie-claude.service <<UNIT
[Unit]
Description=Cookie Crusade Claude Code (Remote Control, in tmux)
After=network-online.target tailscaled.service
Wants=network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
User=$USER_NAME
WorkingDirectory=$HOME_DIR/cookie-crusade
Environment=HOME=$HOME_DIR
ExecStart=/usr/bin/tmux new-session -d -s claude $HOME_DIR/box/start.sh
ExecStop=/usr/bin/tmux kill-session -t claude

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable cookie-dev.service
systemctl restart cookie-dev.service
systemctl enable cookie-claude.service   # started after the one-time sign-in below

URL="$(tailscale status --json | python3 -c 'import json,sys; print("https://" + json.load(sys.stdin)["Self"]["DNSName"].rstrip("."))' 2>/dev/null || echo '(see: tailscale serve status)')"
cat <<DONE

Done. Game preview (open on a device signed in to your tailnet): $URL

Two things are left, and they need a person at a keyboard (see box/README.md, step 5):
  1. sudo -iu $USER_NAME
  2. claude auth login          (choose the claude.ai option)
  3. cd ~/cookie-crusade && claude remote-control --name "Cookie Crusade" --spawn same-dir
     answer the questions, then press Ctrl+C
  4. exit, then: sudo systemctl start cookie-claude
DONE
