# Docker Setup - Run Project Step by Step

## Prerequisites

- Docker installed
- Docker Compose installed

## Step 1: Create Docker Network

```bash
docker network create localupload-net
```

## Step 2: Run MongoDB

```bash
# Build the mongo image
docker build -t moahmed101/local_uploade_back:mongodb ./mongo

# Run mongo container
docker run -d \
  --name mongo \
  --network localupload-net \
  -p 27017:27017 \
  -v mongo-data:/data/db \
  moahmed101/local_uploade_back:mongodb
```

**Verify:**
```bash
docker logs mongo
```

## Step 3: Run MinIO

```bash
# Build the minio image
docker build -t moahmed101/local_uploade_back:minio ./minio

# Run minio container
docker run -d \
  --name minio \
  --network localupload-net \
  -p 9000:9000 \
  -p 9001:9001 \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=minioadmin \
  -v minio-data:/data \
  moahmed101/local_uploade_back:minio server /data --console-address ":9001"
```

**Verify:**
```bash
docker logs minio
# MinIO Console: http://localhost:9001 (minioadmin / minioadmin)
```

## Step 4: Run Backend

```bash
# Build the backend image
docker build -t moahmed101/local_uploade_back:backv2 ./backend

# Run backend container
docker run -d \
  --name backend \
  --network localupload-net \
  -p 5000:5000 \
  -e MINIO_ENDPOINT=minio \
  -e MINIO_PORT=9000 \
  -e MINIO_ACCESS_KEY=minioadmin \
  -e MINIO_SECRET_KEY=minioadmin \
  -e JWT_SECRET=lu_9f3a7b2e4d1c8f6a5e3b9d2c7f4a1e8b5d3c9f6a2e4b8d1c7f3a5e9b2d6c8f4 \
  -e PORT=5000 \
  -e MONGODB_URI=mongodb://mongo:27017/localupload \
  moahmed101/local_uploade_back:backv2
```

**Verify:**
```bash
docker logs backend
# Should show: "Server running on port 5000"
```

## Step 5: Run Frontend

```bash
# Build the frontend image
docker build -t local-uplade-front:latest ./frontend

# Run frontend container
docker run -d \
  --name frontend \
  --network localupload-net \
  -p 80:80 \
  local-uplade-front:latest
```

**Verify:**
```bash
docker logs frontend
```

## Step 6: Test the Application

```bash
# Health check
curl http://localhost:5000/

# Login
curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Open frontend in browser
# http://localhost
```

## Alternative: Docker Compose

Instead of running containers one by one, you can use:

```bash
docker-compose up -d
```

This starts all 4 services at once.

## Stop Everything

```bash
# Stop all containers
docker stop $(docker ps -q)

# Remove all containers
docker rm $(docker ps -aq)

# Remove volumes (optional - deletes data)
docker volume rm mongo-data minio-data
```
