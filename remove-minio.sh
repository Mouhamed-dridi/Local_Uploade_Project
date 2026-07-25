#!/bin/bash

echo "=== Removing native MinIO installation ==="

# Stop MinIO service
echo "[1/6] Stopping MinIO service..."
sudo systemctl stop minio 2>/dev/null || true

# Disable MinIO service
echo "[2/6] Disabling MinIO service..."
sudo systemctl disable minio 2>/dev/null || true

# Remove systemd service file
echo "[3/6] Removing MinIO systemd service..."
sudo rm -f /usr/lib/systemd/system/minio.service
sudo rm -f /etc/systemd/system/minio.service

# Reload systemd
sudo systemctl daemon-reload
sudo systemctl reset-failed

# Remove MinIO binary
echo "[4/6] Removing MinIO binary..."

MINIO_PATH=$(which minio 2>/dev/null)

if [ -n "$MINIO_PATH" ]; then
    echo "Removing $MINIO_PATH"
    sudo rm -f "$MINIO_PATH"
else
    echo "MinIO binary not found"
fi

# Remove MinIO configuration/data
echo "[5/6] Removing MinIO data directories..."

sudo rm -rf /etc/minio
sudo rm -rf /var/lib/minio

# Kill remaining MinIO processes
echo "[6/6] Killing remaining MinIO processes..."

PID=$(pgrep minio)

if [ -n "$PID" ]; then
    echo "Killing MinIO PID: $PID"
    sudo kill -9 $PID
else
    echo "No MinIO process running"
fi

echo ""
echo "=== Checking port 9000 ==="

if sudo lsof -i :9000; then
    echo "WARNING: Port 9000 is still in use"
else
    echo "Port 9000 is free"
fi

echo ""
echo "=== MinIO removal completed ==="
