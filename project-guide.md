# Project Guide - Local Upload

## Project Overview

Local Upload is a self-hosted file storage application. Users can register, login, upload files, and manage their media. Files are stored locally using MinIO (S3-compatible storage).

## Components

### 1. MongoDB (Database)
- **Container:** `mongo`
- **Port:** `27017`
- **Purpose:** Stores user accounts and file metadata
- **Volume:** `mongo-data` (persistent storage)
- **Credentials:** None (local only)

### 2. MinIO (File Storage)
- **Container:** `minio`
- **Port:** `9000` (API), `9001` (Console)
- **Purpose:** Stores uploaded files (S3-compatible)
- **Volume:** `minio-data` (persistent storage)
- **Credentials:** `minioadmin` / `minioadmin`
- **Console:** http://localhost:9001

### 3. Backend (API Server)
- **Container:** `backend`
- **Port:** `5000`
- **Purpose:** Node.js/Express REST API
- **Features:** Authentication, file upload, JWT tokens
- **Default Admin:** `admin` / `admin123`

### 4. Frontend (Web UI)
- **Container:** `frontend`
- **Port:** `80`
- **Purpose:** React web application
- **URL:** http://localhost

## How Components Connect

```
Frontend (port 80) --> Backend (port 5000) --> MongoDB (port 27017)
                                           --> MinIO (port 9000)
```

All containers are connected via the `localupload-net` Docker network.

## Step-by-Step Setup

### 1. Clone the repository

```bash
git clone https://github.com/Mouhamed-dridi/Local_Uploade_Project.git
cd Local_Uploade_Project
```

### 2. Create Docker network

```bash
docker network create localupload-net
```

### 3. Start all services

```bash
docker-compose up -d
```

### 4. Seed the admin user (automatic)

The backend container runs `node seed.js` on startup, which creates the default admin user automatically.

### 5. Test the application

```bash
# Check all containers are running
docker-compose ps

# Test backend API
curl http://localhost:5000/

# Test login
curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### 6. Open the application

- **Frontend:** http://localhost
- **MinIO Console:** http://localhost:9001
- **Backend API:** http://localhost:5000

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get profile (auth required) |
| PUT | `/api/auth/me` | Update profile (auth required) |

### Files

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/files/upload` | Upload file (auth required) |
| GET | `/api/files` | List files (auth required) |
| GET | `/api/files/:id` | Get file info (auth required) |
| GET | `/api/files/:id/stream` | Stream/download file |
| DELETE | `/api/files/:id` | Delete file (auth required) |

## Environment Variables

### Backend

| Variable | Value | Description |
|----------|-------|-------------|
| `PORT` | `5000` | Server port |
| `MONGODB_URI` | `mongodb://mongo:27017/localupload` | MongoDB connection |
| `MINIO_ENDPOINT` | `minio` | MinIO server |
| `MINIO_PORT` | `9000` | MinIO port |
| `MINIO_ACCESS_KEY` | `minioadmin` | MinIO username |
| `MINIO_SECRET_KEY` | `minioadmin` | MinIO password |
| `JWT_SECRET` | `lu_9f3a7b...` | JWT token secret |
| `CORS_ORIGIN` | `*` | Allowed origins |

## Default Credentials

| Service | Username | Password |
|---------|----------|----------|
| Admin | `admin` | `admin123` |
| Admin Email | `admin@localupload.com` | - |
| MinIO | `minioadmin` | `minioadmin` |

## Troubleshooting

### Container won't start

```bash
# Check logs
docker logs backend
docker logs mongo
docker logs minio
docker logs frontend
```

### Can't login

```bash
# Verify admin user exists
docker exec -it backend node seed.js

# Test login directly
curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### Reset everything

```bash
# Stop and remove all containers
docker-compose down

# Remove volumes (deletes all data)
docker volume rm mongo-data minio-data

# Start fresh
docker-compose up -d
```
