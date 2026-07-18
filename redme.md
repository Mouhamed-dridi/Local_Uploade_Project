Local Upload

Overview

Local Upload is a self-hosted, personal media storage application — a private alternative to cloud services like Google Photos or Google Drive. Instead of trusting a third-party provider with your files, everything is stored on infrastructure you own and control: a self-managed Ubuntu server running MinIO as the object storage engine.

The goal is simple: give a single user (or small group of users) a lightweight, SaaS-like experience for uploading and browsing their own images and PDFs from any device — phone or desktop — while the actual data never leaves the owner's machine.

This is not meant to be a feature-heavy platform. It's a focused personal tool with three core screens: log in, upload a file, and view everything you've uploaded. The emphasis is on simplicity, privacy, and full data ownership rather than replicating every feature of a commercial cloud storage product.

Core Concept


The application is hosted entirely on a self-managed Ubuntu server.
Files (images and PDFs) are the primary content type supported.
The experience should feel like a small SaaS product — clean UI, login-gated access, instant feedback on upload — even though it's running on infrastructure the owner controls.
Accessible from both mobile browsers and desktop browsers, so uploads can happen on the go or from a computer.
No third-party cloud storage, billing, or multi-tenant complexity — this is meant to stay a personal/self-hosted tool.


Core Screens / User Flow


Login Page — Gate access to the app. Only authenticated users should be able to reach the upload or media views. Keeps the app from being an open, public endpoint even if the server is reachable over the network.
Upload Page — A simple interface centered around uploading a file (image or PDF). Should give the user clear feedback that the upload succeeded or failed.
Media / Gallery Page — A view listing everything the user has uploaded, ideally with previews for images and some indicator/icon for PDFs, so the user can browse, open, and manage their stored files.


Tech Stack

Frontend


React — core UI framework for building the single-page application.
shadcn/ui (https://ui.shadcn.com/) — component library for building a clean, modern, consistent interface without designing everything from scratch.
Responsive design is a requirement — the same interface should work comfortably on both mobile and desktop browsers.


Backend


A backend service (framework left to the developer's discretion, e.g. Node.js-based) that sits between the frontend and the storage/database layers.
Responsibilities:

Handling authentication and protecting routes/pages behind login.
Receiving uploaded files from the frontend and forwarding them to MinIO for storage.
Managing file metadata (filename, type, upload date, owner, storage path/key) in the database.
Serving back the list of a user's files and generating access/download links for the frontend to display or retrieve them.





Object Storage


MinIO — S3-compatible object storage, self-hosted on the Ubuntu server. Actual file bytes (images, PDFs) are stored here, not in the database.


Database


MongoDB — stores structured data such as:

User accounts / login credentials
File metadata: original filename, file type, size, upload timestamp, storage reference (bucket/key in MinIO), and the owning user
Anything else needed to reconstruct the media gallery view without querying MinIO directly for listing





Hosting Environment


Ubuntu Server — hosts all pieces of the stack (frontend build, backend service, MinIO, MongoDB) on infrastructure the owner controls.


Architecture Summary

The React/shadcn frontend never talks to MinIO or MongoDB directly. All requests — login, upload, fetching the media list — go through the backend API. The backend authenticates the request, then either:


writes the uploaded file's bytes into MinIO and records its metadata in MongoDB, or
reads metadata from MongoDB and asks MinIO for the actual file content/links when the gallery page needs to display or serve files.


This keeps storage credentials and database access confined to the backend, while the frontend only ever deals with the API layer.

Features to Build


User authentication (login-gated access)
File upload (images, PDFs)
File metadata storage in MongoDB (name, type, size, date, owner, storage reference)
Object storage of actual files in MinIO
Media gallery view listing all of a user's uploaded files, with previews where possible
File retrieval/download from the gallery view
Responsive UI usable from both mobile and desktop browsers


Possible Future Additions


File deletion and renaming
Folders or albums for organizing media
Search and filtering (by name, type, date)
Shareable links with expiry for individual files
Multi-user support with isolated storage per user
Storage usage overview/dashboard
