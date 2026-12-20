#!/usr/bin/env bash
# Start backend + frontend for Playwright e2e, using an e2e-only SQLite database
# so the user's data is never touched. Waits for both ports to be ready before
# returning, then keeps running until Playwright stops it.
set -u
export ACCOUNTABLE_DATABASE_URL="sqlite:///./e2e-db/accountable.db"

uv run uvicorn backend.app.main:app --port 8000 &
BACKEND_PID=$!

cd frontend && npx vite &
FRONTEND_PID=$!

# Wait for both servers to be ready.
for i in $(seq 1 30); do
  if curl -sf http://localhost:8000/api/organizations > /dev/null 2>&1 && \
     curl -sf http://localhost:5173/ > /dev/null 2>&1; then
    break
  fi
  sleep 1
done

wait
