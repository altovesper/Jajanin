#!/usr/bin/env bash
# Upload the committed HEAD to the server, build it there and restart the service.
# Run from the repo root in Git Bash. The last step asks for the sudo password.
set -euo pipefail
host=arch-vps-public
tmp="$(mktemp -d)"
git archive --format=tar.gz -o "$tmp/jajanin.tar.gz" HEAD
scp "$tmp/jajanin.tar.gz" "$host:/tmp/jajanin.tar.gz"
rm -rf "$tmp"
ssh "$host" 'set -e; export PATH=$HOME/.local/bin:$PATH
  mkdir -p /data/apps/jajanin && tar -xzf /tmp/jajanin.tar.gz -C /data/apps/jajanin && rm /tmp/jajanin.tar.gz
  cd /data/apps/jajanin && CI=1 pnpm install --frozen-lockfile && pnpm --filter @jajanin/web build'
ssh -t "$host" "sudo systemctl restart jajanin-web"
curl -s -o /dev/null -w "https://jajanin.scripta.web.id/ %{http_code}\n" "https://jajanin.scripta.web.id/"
