#!/bin/bash

echo "Checking and stopping services using required ports..."

# Stop MongoDB
PID=$(sudo lsof -t -i:27017)
if [ -n "$PID" ]; then
    echo "Stopping MongoDB process PID: $PID"
    sudo kill -9 $PID
else
    echo "Port 27017 is free"
fi

# Stop MinIO
PID=$(sudo lsof -t -i:9000)
if [ -n "$PID" ]; then
    echo "Stopping MinIO process PID: $PID"
    sudo kill -9 $PID
else
    echo "Port 9000 is free"
fi

# Stop Node backend
PID=$(sudo lsof -t -i:5000)
if [ -n "$PID" ]; then
    echo "Stopping Node backend PID: $PID"
    sudo kill -9 $PID
else
    echo "Port 5000 is free"
fi

# Stop Apache
PID=$(sudo lsof -t -i:80)
if [ -n "$PID" ]; then
    echo "Stopping Apache PID(s): $PID"
    sudo kill -9 $PID
else
    echo "Port 80 is free"
fi

echo ""
echo "Checking ports again..."

sudo lsof -i:27017
sudo lsof -i:9000
sudo lsof -i:5000
sudo lsof -i:80

echo "Done."
