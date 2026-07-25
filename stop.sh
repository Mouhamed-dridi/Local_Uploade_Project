#!/bin/bash

echo "=== Stopping native services that conflict with Docker ==="

# Stop Apache (port 80)
if systemctl is-active --quiet apache2; then
    echo "Stopping Apache..."
    sudo systemctl stop apache2
    sudo systemctl disable apache2
else
    echo "Apache already stopped"
fi


# Stop MongoDB Snap (port 27017)
if systemctl is-active --quiet snap.mongo44-configurable.mongod; then
    echo "Stopping MongoDB Snap..."
    sudo systemctl stop snap.mongo44-configurable.mongod
    sudo systemctl disable snap.mongo44-configurable.mongod
else
    echo "MongoDB Snap already stopped"
fi


# Stop MinIO service (port 9000)
if systemctl is-active --quiet minio; then
    echo "Stopping MinIO..."
    sudo systemctl stop minio
    sudo systemctl disable minio
else
    echo "MinIO already stopped"
fi


# Kill remaining processes if ports are still busy
echo ""
echo "Checking remaining processes..."

for PORT in 80 27017 5000 9000
do
    PID=$(sudo lsof -t -i:$PORT)

    if [ -n "$PID" ]; then
        echo "Killing process on port $PORT: $PID"
        sudo kill -9 $PID
    else
        echo "Port $PORT is free"
    fi
done


echo ""
echo "=== Port status ==="

for PORT in 80 27017 5000 9000
do
    echo "Checking port $PORT..."
    sudo lsof -i:$PORT || echo "Port $PORT free"
done


echo ""
echo "=== Done. Docker ports are ready ==="
