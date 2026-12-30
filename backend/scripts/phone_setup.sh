#!/usr/bin/env bash
# One-time setup of the TaxEase backend inside Debian on Android (Termux + proot-distro). NOT tested on a phone.
# Run inside Debian:  bash ~/TaxEase/backend/scripts/phone_setup.sh   (see docs/phone-server.md for the steps before this)
set -euo pipefail

REPO="https://github.com/Dinesh5331/TaxEase.git"
BRANCH="${TAXEASE_BRANCH:-feat/rag-hardening-and-docs}"     # change to main once the branch is merged
APP="$HOME/TaxEase"
VENV="$HOME/venv"
DOWNLOADS="/mnt/dl"                                          # Termux's Download folder, bound in by `proot-distro login --bind`

step() { printf '\n==> %s\n' "$1"; }

step "Checking memory"
free -m | awk 'NR==2 {print "total " $2 " MB, available " $7 " MB"; if ($7 < 2000) print "WARNING: under 2000 MB available. Close apps and restart the phone before running the backend."}'

step "Installing system packages"
apt-get update
apt-get install -y --no-install-recommends git python3 python3-venv python3-pip tesseract-ocr curl ca-certificates unzip tmux

step "Getting the code"
if [ -d "$APP/.git" ]; then
  git -C "$APP" fetch origin "$BRANCH" && git -C "$APP" checkout "$BRANCH" && git -C "$APP" pull --ff-only origin "$BRANCH"
else
  git clone --depth 1 -b "$BRANCH" "$REPO" "$APP"
fi
cd "$APP/backend"

step "Creating the Python environment"
python3 -m venv "$VENV"
# shellcheck disable=SC1091
. "$VENV/bin/activate"
pip install --upgrade pip

# On ARM, `pip install torch` from PyPI can pull a multi-GB GPU build. Use the CPU-only build, and stop if it is not offered.
step "Installing PyTorch (CPU-only)"
if ! pip install "torch==2.11.0" --index-url https://download.pytorch.org/whl/cpu; then
  echo "Could not install the CPU-only PyTorch 2.11.0 for this phone's architecture."
  echo "Stopping instead of falling back to a huge GPU build. Check https://pytorch.org for an ARM CPU wheel, then edit this script."
  exit 1
fi

step "Installing the other Python packages (this takes a while)"
pip install -r requirements.txt

step "Looking for the corpus (law PDFs and search index)"
if [ ! -d docs/laws ] || [ ! -d vectorstore ]; then
  if [ -f "$DOWNLOADS/corpus.zip" ]; then
    unzip -o "$DOWNLOADS/corpus.zip" -d "$APP/backend"
  else
    echo "Missing docs/laws or vectorstore, and no $DOWNLOADS/corpus.zip found."
    echo "Copy corpus.zip to the phone's Download folder (guide, step 3) and run this script again."
    exit 1
  fi
fi
ls docs/laws

step "Writing settings (.env)"
if [ -f .env ]; then
  echo ".env already exists; leaving it alone."
else
  read -rsp "Paste your Groq API key (hidden): " GROQ_KEY; echo
  SECRET="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"
  umask 077
  cat > .env <<EOF
DATABASE_URL=sqlite:////root/taxease.db
GROQ_API_KEY=$GROQ_KEY
SECRET_KEY=$SECRET
ALLOWED_ORIGINS=http://localhost:3000
PRELOAD_RAG=1
EOF
  unset GROQ_KEY SECRET
fi

step "Installing ngrok"
if ! command -v ngrok >/dev/null; then
  curl -fsSL https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-linux-arm64.tgz | tar -xz -C /usr/local/bin
fi
ngrok version
if ! grep -qs authtoken "$HOME/.config/ngrok/ngrok.yml"; then          # `ngrok config check` passes without a token
  read -rsp "Paste your ngrok authtoken (hidden): " NGROK_TOKEN; echo
  ngrok config add-authtoken "$NGROK_TOKEN"
  unset NGROK_TOKEN
fi

step "Checking the search index"
python - <<'PY'
import sys
sys.path.insert(0, ".")
from rag.config import DOCUMENT_SOURCES, INDEX_SCHEMA_VERSION, PROJECT_ROOT
from rag.index_store import corpus_manifest
import json, pathlib
cur = pathlib.Path("vectorstore/CURRENT").read_text().strip()
meta = json.loads(pathlib.Path(f"vectorstore/versions/{cur}/meta.json").read_text())
same = {p: v["sha256"] for p, v in meta["documents"].items()} == corpus_manifest(DOCUMENT_SOURCES, PROJECT_ROOT)
print("index schema ok:", meta["schema_version"] == INDEX_SCHEMA_VERSION, "| corpus matches index:", same)
if not same:
    print("The first start will rebuild the index on the phone. This is slow: let it finish.")
PY

echo
echo "Setup finished. Start the server with:  bash $APP/backend/scripts/phone_start.sh"
