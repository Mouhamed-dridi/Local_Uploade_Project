# LocalUpload - API Documentation

## Architecture Overview

```
Browser :80
  │
  ▼
┌─────────────────────────────────────────────────────────┐
│                  Docker Network: localupload-net         │
│                                                         │
│  ┌─────────────┐    /api/*    ┌────────────────┐        │
│  │  frontend    │────────────►│  backend        │        │
│  │  (nginx)     │             │  (Express)      │        │
│  │  port 80     │             │  port 5000      │        │
│  └─────────────┘             └───────┬────────┘        │
│                                       │                  │
│                          ┌────────────┴───────────┐     │
│                          │                        │     │
│                   ┌──────▼──────┐        ┌───────▼─────┐│
│                   │    mongo     │        │    minio     ││
│                   │  port 27017  │        │  port 9000  ││
│                   └─────────────┘        │  port 9001  ││
│                                          └─────────────┘│
└─────────────────────────────────────────────────────────┘
```

---

## 1. Frontend ↔ Backend Connection

### API Client Setup

The React frontend uses **Axios** configured in `frontend/src/services/api.js`:

```javascript
const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
});

// Attaches JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

### URL Resolution (3 Layers)

| Environment       | `VITE_API_URL` | Proxy Mechanism                    | Backend Target       |
|-------------------|----------------|------------------------------------|----------------------|
| Local dev         | `/api` (default) | Vite dev server proxy             | `http://localhost:5000` |
| Docker production | `/api` (build arg) | nginx reverse proxy             | `http://backend:5000` |
| Custom            | Any URL        | Direct connection                  | As configured        |

### Vite Dev Proxy (`frontend/vite.config.js`)

```javascript
server: {
  proxy: {
    '/api': {
      target: process.env.VITE_API_BACKEND || 'http://localhost:5000',
      changeOrigin: true,
    },
  },
},
```

### nginx Reverse Proxy (`frontend/nginx.conf`)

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

### JWT Authentication Flow

```
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│    Login     │         │   localStorage │         │   Backend    │
│  /auth/login │────────►│  Store token  │────────►│  Verify JWT  │
└──────────────┘         └──────────────┘         └──────────────┘
                                │
                                ▼
                     ┌──────────────────┐
                     │  Axios Interceptor │
                     │  Authorization:   │
                     │  Bearer <token>   │
                     └──────────────────┘
```

- Token stored in `localStorage` on login/register
- Token removed on logout or failed validation
- Token expires after **30 days**
- Backend verifies via `JWT_SECRET` env var

---

## 2. Backend ↔ MongoDB Connection

### Connection Module (`backend/config/db.js`)

```javascript
const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected successfully');
};
```

- Uses **Mongoose v8.12.1**
- No additional connection options (relies on Mongoose 8 defaults)
- Server exits with code 1 on connection failure

### Environment Variables

| Variable       | Local Dev                          | Docker                             |
|----------------|------------------------------------|------------------------------------|
| `MONGODB_URI`  | `mongodb://localhost:27017/localupload` | `mongodb://mongo:27017/localupload` |

### Models

#### User Model (`backend/models/User.js`)

| Field      | Type     | Constraints                     |
|------------|----------|---------------------------------|
| `name`     | String   | required, trimmed               |
| `email`    | String   | required, unique, lowercase     |
| `password` | String   | required, minlength 6           |
| `role`     | String   | enum `['user', 'admin']`, default `'user'` |
| `createdAt`| Date     | auto (timestamps)               |
| `updatedAt`| Date     | auto (timestamps)               |

- Passwords hashed with **bcryptjs** (12 rounds) via pre-save hook
- Instance method: `comparePassword(candidatePassword)`

#### File Model (`backend/models/File.js`)

| Field          | Type              | Constraints      |
|----------------|-------------------|------------------|
| `originalName` | String            | required         |
| `mimeType`     | String            | required         |
| `size`         | Number            | required         |
| `storageKey`   | String            | required         |
| `user`         | ObjectId (ref User)| required        |
| `createdAt`    | Date              | auto (timestamps)|
| `updatedAt`    | Date              | auto (timestamps)|

### Startup Sequence

```
server.js
  │
  ├─1─► dotenv.config()          Load .env
  │
  ├─2─► connectDB()              Connect to MongoDB
  │
  ├─3─► initMinIO()              Create bucket if needed
  │
  └─4─► app.listen(PORT)         Accept requests
```

### Seed Script (`backend/seed.js`)

```bash
cd backend && node seed.js
```

Creates default admin user:
- Email: `admin@localupload.com`
- Password: `admin123`
- Role: `admin`

---

## 3. MinIO File Storage

### Client Configuration (`backend/config/minio.js`)

```javascript
const minioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT,
  port: parseInt(process.env.MINIO_PORT),
  useSSL: false,
  accessKey: process.env.MINIO_ACCESS_KEY,
  secretKey: process.env.MINIO_SECRET_KEY,
});

const BUCKET_NAME = 'localupload';
```

### Environment Variables

| Variable           | Local Dev  | Docker       |
|--------------------|------------|--------------|
| `MINIO_ENDPOINT`   | `localhost`| `minio`      |
| `MINIO_PORT`       | `9000`     | `9000`       |
| `MINIO_ACCESS_KEY` | `minioadmin`| `minioadmin` |
| `MINIO_SECRET_KEY` | `minioadmin`| `minioadmin` |

### Bucket Initialization

On first startup, `initMinIO()`:
1. Checks if bucket `localupload` exists
2. Creates bucket in region `us-east-1` if missing
3. Sets public read policy (`s3:GetObject` for `*`)

### File Upload Flow

```
Client                    Backend                     MinIO
  │                         │                           │
  │  POST /api/files/upload │                           │
  │  (multipart/form-data)  │                           │
  │  field: "file"          │                           │
  │────────────────────────►│                           │
  │                         │                           │
  │                    ┌────┴────┐                      │
  │                    │ multer  │                      │
  │                    │ memory  │                      │
  │                    │ storage │                      │
  │                    └────┬────┘                      │
  │                         │                           │
  │                    Build storageKey:                 │
  │                    {userId}/{timestamp}-{name}       │
  │                         │                           │
  │                         │  putObject(bucket, key,   │
  │                         │    buffer, size, meta)    │
  │                         │──────────────────────────►│
  │                         │                           │
  │                    ┌────┴────────────┐              │
  │                    │ Save to MongoDB  │              │
  │                    │ File model       │              │
  │                    └────┬────────────┘              │
  │                         │                           │
  │  ◄──────────────────────│                           │
  │  201 { file: {...} }    │                           │
```

### Storage Key Pattern

```
<user_mongodb_id>/<timestamp_ms>-<original_filename>

Example:
664f1a2b3c4d5e6f78901234/1719398400000-photo.jpg
```

- User ID prefix ensures file isolation
- Timestamp prevents filename collisions

### File Retrieval Flow

```
Client                    Backend                     MinIO
  │                         │                           │
  │  GET /api/files/stream  │                           │
  │  /:id?token=<jwt>       │                           │
  │────────────────────────►│                           │
  │                         │                           │
  │                    Verify ownership                  │
  │                    (user matches token)              │
  │                         │                           │
  │                         │  getObject(bucket, key)    │
  │                         │──────────────────────────►│
  │                         │                           │
  │                         │  ◄────────────────────────│
  │                         │  ReadStream                │
  │                         │                           │
  │  ◄──────────────────────│                           │
  │  Binary stream          │                           │
  │  Content-Type: <type>   │                           │
```

### File Deletion

```
DELETE /api/files/:id
  │
  ├─► Verify ownership (user matches token)
  │
  ├─► minioClient.removeObject(bucket, storageKey)
  │
  └─► File.findByIdAndDelete(file._id)
```

---

## 4. API Endpoints

### Base URL

```
Local dev:    http://localhost:5000
Docker:       http://localhost:80 (via nginx)
```

### Health Check

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET    | `/`  | No   | `{ message: "Local Upload API is running" }` |

### Auth Routes (`/api/auth`)

| Method | Path              | Auth | Request Body                                      | Response                                      |
|--------|-------------------|------|---------------------------------------------------|-----------------------------------------------|
| POST   | `/api/auth/register` | No | `{ name, email, password }`                       | `{ token, user: { id, name, email, role } }`  |
| POST   | `/api/auth/login`    | No | `{ username, password }` or `{ email, password }` | `{ token, user: { id, name, email, role } }`  |
| GET    | `/api/auth/me`       | Yes| -                                                 | `{ user: { id, name, email, role } }`         |
| PUT    | `/api/auth/me`       | Yes| `{ name?, email?, currentPassword?, newPassword? }` | `{ user: { id, name, email, role } }`     |

**Validation Rules:**
- Register: `name`, `email`, `password` all required; email must be unique
- Login: Accepts `username` OR `email` field
- Update: Password change requires `currentPassword`; new password >= 6 chars

### File Routes (`/api/files`)

| Method | Path                    | Auth | Request Body                    | Response                               |
|--------|-------------------------|------|---------------------------------|----------------------------------------|
| POST   | `/api/files/upload`     | Yes  | FormData (field: `file`)        | `{ file: { id, originalName, mimeType, size, createdAt } }` |
| GET    | `/api/files`            | Yes  | -                               | `{ files: [...] }`                     |
| GET    | `/api/files/stream/:id` | Yes  | -                               | File stream (binary)                   |
| DELETE | `/api/files/:id`        | Yes  | -                               | `{ message: "File deleted successfully" }` |

**Upload Details:**
- Content-Type: `multipart/form-data`
- Max file size: **50 MB**
- Field name: `file`
- Returns HTTP 413 if file exceeds limit

**List Response Shape:**
```json
{
  "files": [
    {
      "id": "664f1a2b3c4d5e6f78901234",
      "originalName": "photo.jpg",
      "mimeType": "image/jpeg",
      "size": 1024000,
      "url": "http://localhost:5000/api/files/stream/664f...?token=eyJ...",
      "createdAt": "2024-06-26T12:00:00.000Z"
    }
  ]
}
```

---

## 5. Environment Variables Reference

### backend/.env (Local Development)

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/localupload
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
JWT_SECRET=CHANGE_ME_TO_A_RANDOM_SECRET_STRING
```

### backend/.env.docker (Docker Compose)

```env
PORT=5000
MONGODB_URI=mongodb://mongo:27017/localupload
MINIO_ENDPOINT=minio
MINIO_PORT=9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
JWT_SECRET=lu_9f3a7b2e4d1c8f6a5e3b9d2c7f4a1e8b5d3c9f6a2e4b8d1c7f3a5e9b2d6c8f4
```

### Key Differences

| Variable       | Local Dev                       | Docker                        |
|----------------|---------------------------------|-------------------------------|
| `MONGODB_URI`  | `mongodb://localhost:27017/...` | `mongodb://mongo:27017/...`   |
| `MINIO_ENDPOINT` | `localhost`                   | `minio`                       |

---

## 6. Quick Start

### Docker (Recommended)

```bash
# Start all services
docker compose up -d

# Check status
docker compose ps

# View logs
docker compose logs -f backend
```

### Local Development

```bash
# Backend
cd backend
cp .env.example .env
npm install
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

### Run API Tests

```bash
chmod +x backend/test-api.sh
./backend/test-api.sh http://localhost:5000
```

---

## 7. Docker Build Commands

```bash
docker build -t localupload-mongo ./mongo
docker build -t localupload-minio ./minio
docker build -t localupload-backend ./backend
docker build -t localupload-frontend ./frontend
```

Or simply:

```bash
docker compose up -d --build
```

---

## 8. Ports Reference

| Service  | Internal Port | External Port | Purpose                    |
|----------|---------------|---------------|----------------------------|
| Frontend | 80            | 80            | React SPA + nginx proxy    |
| Backend  | 5000          | 5000          | Express REST API           |
| MongoDB  | 27017         | 27017         | Database                   |
| MinIO API| 9000          | 9000          | S3-compatible API          |
| MinIO UI | 9001          | 9001          | Web console                |
