#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

cleanup() {
  echo ""
  echo "Stopping all servers..."
  kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
  wait $BACKEND_PID $FRONTEND_PID 2>/dev/null
  echo "Done."
}

trap cleanup SIGINT SIGTERM

echo "================================"
echo "  Local Upload - Starting All"
echo "================================"
echo ""

# Verify directories exist
if [ ! -d "$SCRIPT_DIR/backend" ]; then
  echo "Error: backend/ directory not found at $SCRIPT_DIR/backend"
  exit 1
fi
if [ ! -d "$SCRIPT_DIR/frontend" ]; then
  echo "Error: frontend/ directory not found at $SCRIPT_DIR/frontend"
  exit 1
fi
if [ ! -f "$SCRIPT_DIR/frontend/index.html" ]; then
  echo "Error: frontend/index.html not found at $SCRIPT_DIR/frontend/index.html"
  exit 1
fi

# Start Docker services if docker-compose exists
if command -v docker &> /dev/null && [ -f "$SCRIPT_DIR/docker-compose.yml" ]; then
  echo "[0/2] Starting Docker services (MongoDB + MinIO)..."
  cd "$SCRIPT_DIR"
  docker compose up -d
  echo "  Waiting 5s for services to initialize..."
  sleep 5
  echo ""
fi

# Start backend
echo "[1/2] Starting backend on http://localhost:5000 ..."
cd "$SCRIPT_DIR/backend"
node server.js &
BACKEND_PID=$!

# Start frontend
echo "[2/2] Starting frontend on http://localhost:5173 ..."
cd "$SCRIPT_DIR/frontend"
npx vite --host &
FRONTEND_PID=$!

echo ""
echo "================================"
echo "  Both servers are running!"
echo "  Frontend : http://localhost:5173"
echo "  Backend  : http://localhost:5000"
echo "  Press Ctrl+C to stop both"
echo "================================"
echo ""

wait
