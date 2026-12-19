# The Cookie Crusade box

An always-on Linux machine in the cloud that runs Zenon's Claude Code session and the game's live-reload dev server. His tablet reaches both from anywhere:

```
tablet ──► claude.ai/code ──────► Claude Code on the box (Remote Control)
   │                                   │ edits files, saves, pushes his branch
   └──► Tailscale ─► https://cookie-box.<tailnet>.ts.net ─► dev.js (live reload)
```

It is the same loop as on the laptop (ask for a change, the page reloads by itself, keep it or undo it, share with dad), with the laptop swapped for a box that never sleeps. Nothing about the game changes.

## What you need

- A cloud VM running Ubuntu 22.04 or 24.04 with **4 GB RAM or more** (Claude Code's stated minimum). Any provider. It needs outbound internet only; it does not need any open inbound port.
- A Tailscale account, and the Tailscale app on the tablet. In the Tailscale admin console turn on **HTTPS certificates** (DNS page); `tailscale serve` needs them.
- A GitHub **fine-grained token** for this repo only: Contents (read and write) and Pull requests (read and write), 90-day expiry.
- Your Claude login (the box runs Claude Code as you; see "Accounts and safety").

## One-time setup

1. Create the VM and SSH in.
2. Download and run the setup script as root:
   ```sh
   curl -fsSLO https://raw.githubusercontent.com/paoramati/cookie-crusade/main/box/setup.sh
   sudo bash setup.sh
   ```
   It installs Node and the game's packages, the GitHub CLI, Tailscale and Claude Code, makes a `crusade` user, clones the game, and sets up two services (`cookie-dev` for the live-reload page, `cookie-claude` for Claude in a tmux session). It asks you to sign in to Tailscale (a link) and to paste the GitHub token. Safe to run again.
3. Sign Claude in, once, by hand (this needs a person):
   ```sh
   sudo -iu crusade
   claude auth login                       # choose the claude.ai option
   cd ~/cookie-crusade
   claude remote-control --name "Cookie Crusade" --spawn same-dir
   ```
   Answer "Enable Remote Control?" and "Trust this folder?", then press Ctrl+C. Remote Control needs a normal claude.ai login; tokens from `claude setup-token` do not work for it.
4. Start the service: `exit`, then `sudo systemctl start cookie-claude`.
5. On the tablet: install Tailscale and sign in, open `https://cookie-box.<your-tailnet>.ts.net` for the game, and open claude.ai/code in Chrome. The session called **Cookie Crusade** is waiting.
6. Check that a token in your name cannot merge to `main` (the ruleset says it can't, so confirm it): from the box, make a throwaway branch and PR with `gh`, then try `gh pr merge`. It should be refused. If it is not, stop and switch to a separate machine account on GitHub for the box.

## Day to day

- Zenon opens claude.ai/code on the tablet, picks **Cookie Crusade**, and talks to Claude as he does on the laptop. The game page is open in another tab and reloads after each change.
- Save points are commits on his `zenon-` branch. "Share with dad" pushes the branch and opens a PR, as today.
- Claude is told where the preview is through `$COOKIE_URL`; `CLAUDE.md` says to use that instead of `localhost:5173`.
- Long-running sessions don't re-run the start-of-session routine. If his branch has been merged, start a new session from claude.ai/code.

## Keeping it running

- Claude runs in a tmux session. Look at it with `sudo -iu crusade tmux attach -t claude` (detach with Ctrl+b then d). If Remote Control stops, `start.sh` starts it again after 15 seconds. After a reboot both services come back by themselves.
- Remote Control gives up after about 10 minutes with no network; the loop handles that. Sessions come back for about four hours after a restart, after that a fresh session starts.
- Updates: Claude Code updates itself. To update the game files' helper scripts, re-run `setup.sh` (also needed once after the move to Vite).

## Accounts and safety

- **Claude is 18+.** The box runs on your Claude login, so what we said before still applies: you decide whether you are nearby, and Claude's systems can disable accounts that look like minor use. Cloud, box or laptop does not change that.
- **The settings file** (`~/box/settings.json`, owned by root so Claude can't change it) allows the everyday commands (check, git save points, push of `zenon-*` branches, open a PR) so Zenon isn't asked to approve each one on a tablet, and denies force-push, pushing `main`, and merging. These rules are a convenience, not a wall: Claude Code's own docs say prefix rules can be bypassed by differently written commands.
- **The real wall is GitHub.** The `Main` ruleset needs a PR, a code-owner review (you) and the `syntax` check, with no bypass. The token is limited to this one repo and expires. Anything on the box, including Claude, can read that token.
- **Tailscale:** the box has no public ports. The tablet can reach anything else on your tailnet while it is signed in, so consider Tailscale access rules or node sharing if you add more devices.

## Not verified yet

Written without a real VM, so expect a few fixes the first time:

- `setup.sh` and the two services have not been run end to end.
- Whether the live-reload stream (`/__reload`) passes cleanly through `tailscale serve`. If the page does not reload by itself, try refreshing, then tell Claude.
- Whether a tablet keeps a `claude.ai/code` session usable for long stretches, and how Remote Control behaves when the tablet sleeps.
- Cost: depends on the provider; 4 GB machines vary a lot.
