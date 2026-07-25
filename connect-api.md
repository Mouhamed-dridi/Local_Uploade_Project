# LocalUpload - API & Container Architecture

## Architecture Overview

```
                        Docker Network: localupload-net
                    ┌──────────────────────────────────────┐
                    │                                      │
  Browser :80  ──►  │  ┌─────────────┐    ┌────────────┐  │
                    │  │  frontend    │    │  backend    │  │
                    │  │  (nginx)     │───►│  (Express)  │  │
                    │  │  port 80     │/api│  port 5000  │  │
                    │  └─────────────┘    └──────┬─────┘  │
                    │                            │        │
                    │                  ┌─────────┴──────┐ │
                    │                  │                │ │
                    │           ┌──────▼─────┐  ┌──────▼──────┐
                    │           │   mongo     │  │    minio     │
                    │           │  port 27017 │  │  port 9000   │
                    │           └────────────┘  │  port 9001   │
                    │                           └─────────────┘
                    └──────────────────────────────────────┘
```

## Docker Services

| Service    | Container Name        | Image                   | Port(s)     | Purpose                     |
|------------|----------------------|-------------------------|-------------|-----------------------------|
| frontend   | localupload-frontend | localupload-frontend    | 80          | React SPA + nginx reverse proxy |
| backend    | localupload-backend  | localupload-backend     | 5000        | Express REST API            |
| mongo      | localupload-mongo    | localupload-mongo       | 27017       | MongoDB database            |
| minio      | localupload-minio    | localupload-minio       | 9000, 9001  | S3-compatible file storage  |

## How Frontend Connects to Backend

### Docker Networking

All containers run on the `localupload-net` bridge network. Containers communicate using their **service names** as hostnames:

- Frontend → Backend: `http://backend:5000`
- Backend → MongoDB: `mongodb://mongo:27017/localupload`
- Backend → MinIO: `http://minio:9000`

### nginx Reverse Proxy

The frontend nginx config (`frontend/nginx.conf`) proxies API requests:

```
Browser ──► nginx:80 ──► /api/* ──► backend:5000
                       ──► /*     ──► serves React SPA
```

```nginx
location /api {
    proxy_pass http://backend:5000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    client_max_body_size 50M;
}
```

### Frontend API Client

The React app uses Axios with `VITE_API_URL=/api`:

```javascript
// All requests go to /api/* which nginx proxies to backend:5000
const api = axios.create({ baseURL: '/api' });

// Auto-attaches JWT token from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

## API Endpoints

### Auth Routes (`/api/auth`)

| Method | Path                 | Auth | Body                                        | Response                                    |
|--------|----------------------|------|---------------------------------------------|---------------------------------------------|
| POST   | `/api/auth/register` | No   | `{ name, email, password }`                 | `{ token, user: { id, name, email, role } }`|
| POST   | `/api/auth/login`    | No   | `{ username, password }`                    | `{ token, user: { id, name, email, role } }`|
| GET    | `/api/auth/me`       | Yes  | -                                           | `{ user: { id, name, email, role } }`       |
| PUT    | `/api/auth/me`       | Yes  | `{ name?, email?, currentPassword?, newPassword? }` | `{ user: { id, name, email, role } }`|

### File Routes (`/api/files`)

| Method | Path                    | Auth | Body/Params                  | Response                               |
|--------|-------------------------|------|------------------------------|----------------------------------------|
| POST   | `/api/files/upload`     | Yes  | FormData (field: `file`)     | `{ file: { id, originalName, ... } }` |
| GET    | `/api/files`            | Yes  | -                            | `{ files: [...] }`                     |
| GET    | `/api/files/stream/:id` | Yes  | -                            | File stream (binary)                   |
| DELETE | `/api/files/:id`        | Yes  | -                            | `{ message: "File deleted" }`          |

### Health Check

| Method | Path | Response                               |
|--------|------|----------------------------------------|
| GET    | `/`  | `{ message: "Local Upload API is running" }` |

## Environment Variables

### backend/.env.docker (used by Docker)

```
PORT=5000
MONGODB_URI=mongodb://mongo:27017/localupload
MINIO_ENDPOINT=minio
MINIO_PORT=9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
JWT_SECRET=lu_9f3a7b2e4d1c8f6a5e3b9d2c7f4a1e8b5d3c9f6a2e4b8d1c7f3a5e9b2d6c8f4
```

### Key Difference from Local Dev

| Variable         | Local Dev (localhost)      | Docker (service name)     |
|------------------|---------------------------|---------------------------|
| MONGODB_URI      | `mongodb://localhost:27017/localupload` | `mongodb://mongo:27017/localupload` |
| MINIO_ENDPOINT   | `localhost`               | `minio`                   |

## How to Run

### Build all images

```bash
docker build -t localupload-mongo ./mongo
docker build -t localupload-minio ./minio
docker build -t localupload-backend ./backend
docker build -t localupload-frontend ./frontend
```

### Start all services

```bash
docker compose up -d
```

### Check status

```bash
docker compose ps
docker compose logs -f backend
```

### Run API tests

```bash
chmod +x backend/test-api.sh

# Test against backend directly
./backend/test-api.sh http://localhost:5000

# Test via nginx proxy
./backend/test-api.sh http://localhost:80
```

### Stop all services

```bash
docker compose down

# Remove volumes (fresh start)
docker compose down -v
```

## K8s Migration Notes

Each service has its own Dockerfile for K8s deployment. When migrating:

- Service names in env vars (`mongo`, `minio`, `backend`) map to K8s Service names
- Volumes (`mongo-data`, `minio-data`) map to PersistentVolumes
- Port mappings stay the same
- The `docker-compose.yml` can be converted to K8s manifests using tools like `kompose`
