# Local_Uploade_Project
upload your files and media local in your machine and share via mobile 



  0. Project Overview and Goal

  LocalUpload is a self-hosted, private media storage application designed as a personal alternative to cloud storage platforms like Google Drive or Google
  Photos. 

  The goal of this project is to provide a lightweight, responsive, and secure system running completely on your local infrastructure. It allows a single
  user or a small group of users to upload, manage, and browse images and PDFs from both mobile and desktop browsers, ensuring absolute data ownership.

  1. Project Components

   * MongoDB: NoSQL database used to store user credentials, authentication data, and file metadata.
   * MinIO: Self-hosted, S3-compatible object storage server used to store the actual uploaded files and media.
   * React: Modern frontend user interface constructed with Tailwind CSS and Shadcn/ui.
   * Node.js: Server runtime environment for executing backend logic.
   * Express: Fast, minimalist web framework used to build the REST API.

  2. Project Features

   * Simple and Modern UI: Clean interface optimized for responsive viewing across desktop and mobile devices.
   * Local Storage: Absolute control over your files, stored locally on your own infrastructure.
   * Lightweight Performance: Built with a minimal resource footprint, making it easy to run on low-spec hardware.
   * Database Registration and Access: Secure user onboarding and login system to guard access to the upload and media interfaces.

  3. Technical Features

   * Easy Kubernetes Deployment: Fully integrated Helm chart allows deploying the entire stack in one command.
   * Local MinIO Integration: Direct S3-compatible local object storage configuration without external cloud dependencies.
   * Multi-Container Docker Architecture: Pre-configured Docker Compose setup defining network connections, volumes, and services.
   * Automated Admin Seeding: Seamless database initialization with automated default admin creation on backend startup.
   * Nginx Reverse Proxy: Frontend container includes Nginx configured to securely route incoming API requests to the backend.
   * JWT Authentication Flow: Token-based authentication securing all file upload, retrieval, and deletion endpoints.
   * Data Persistence: Persistent Docker volumes for MongoDB and MinIO to prevent data loss across container lifecycle events.
   * Complete REST API: Endpoints for authentication, user management, file streaming, metadata query, and file deletion.

  Quick Start

  1. Start with Docker Compose

   1 docker network create localupload-net
   2 docker-compose up -d

  2. Access the Application
   * Frontend UI: http://localhost
   * Backend API: http://localhost:5000
   * MinIO Console: http://localhost:9001

  3. Default Credentials
   * Admin Username: admin
   * Admin Password: admin123
   * MinIO Access Key: minioadmin
   * MinIO Secret Key: minioadmin
