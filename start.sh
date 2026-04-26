#!/usr/bin/env bash
# EnterpriseIQ — Start both backend and frontend in one terminal session
# Usage: ./start.sh

set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "╔══════════════════════════════════════╗"
echo "║       EnterpriseIQ — Starting        ║"
echo "╚══════════════════════════════════════╝"
echo ""

# ── Backend ────────────────────────────────────────────────────────────────
echo "▶ Starting FastAPI backend on http://localhost:8000 …"
cd "$ROOT_DIR/backend"

if [ ! -d ".venv" ]; then
  echo "  Creating Python virtual environment…"
  python3.11 -m venv .venv
fi

source .venv/bin/activate
pip install -q --upgrade pip
pip install -q -r requirements.txt

# Ensure .env exists
if [ ! -f ".env" ]; then
  echo "  ⚠️  No .env found — copying template. Add your GROQ_API_KEY!"
  cp .env .env.bak 2>/dev/null || true
fi

uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
echo "  Backend PID: $BACKEND_PID"

# ── Frontend ────────────────────────────────────────────────────────────────
echo ""
echo "▶ Starting React frontend on http://localhost:3000 …"
cd "$ROOT_DIR/frontend"

if [ ! -d "node_modules" ]; then
  echo "  Installing npm dependencies…"
  npm install --silent
fi

npm start &
FRONTEND_PID=$!
echo "  Frontend PID: $FRONTEND_PID"

echo ""
echo "✅  Both services running. Press Ctrl+C to stop."
echo ""

# Cleanup on exit
trap "echo ''; echo 'Stopping…'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait
