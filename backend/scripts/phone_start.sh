#!/usr/bin/env bash
# Start the API and the ngrok tunnel in tmux sessions inside Debian on Android. NOT tested on a phone.
#   bash ~/TaxEase/backend/scripts/phone_start.sh        start (safe to run again)
#   tmux ls                                               list sessions: "api" and "tunnel"
#   tmux attach -t api                                    watch the API log (detach with Ctrl+b, then d)
#   bash ~/TaxEase/backend/scripts/phone_start.sh stop    stop both
set -euo pipefail

APP="$HOME/TaxEase/backend"
VENV="$HOME/venv"

if [ "${1:-}" = "stop" ]; then
  tmux kill-session -t tunnel 2>/dev/null || true
  tmux kill-session -t api 2>/dev/null || true
  echo "stopped"
  exit 0
fi

if ! tmux has-session -t api 2>/dev/null; then
  # 127.0.0.1: only the tunnel can reach it. One worker: each worker would load its own copy of the models.
  tmux new-session -d -s api "cd $APP && . $VENV/bin/activate && uvicorn api.app:app --host 127.0.0.1 --port 8000 --workers 1"
fi
if ! tmux has-session -t tunnel 2>/dev/null; then
  tmux new-session -d -s tunnel "ngrok http 8000"
fi

echo "Waiting for the API (the first start loads the models and can take a few minutes)..."
for _ in $(seq 1 90); do
  if curl -fs http://127.0.0.1:8000/api/health >/dev/null 2>&1; then
    echo "API is up."
    break
  fi
  sleep 4
done

URL="$(curl -s http://127.0.0.1:4040/api/tunnels | python3 -c 'import sys, json; t = json.load(sys.stdin)["tunnels"]; print(t[0]["public_url"] if t else "")' 2>/dev/null || true)"
if [ -n "$URL" ]; then
  echo "Public address: $URL"
  echo "Set NEXT_PUBLIC_API_URL to this in Vercel (Production and Preview), then redeploy the site."
else
  echo "Tunnel address not available yet. Check:  tmux attach -t tunnel"
fi
free -m | awk 'NR==2 {print "memory used: " $3 " MB, available: " $7 " MB"}'
