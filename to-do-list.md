# Task List — Local Upload

## Phase 0: Environment & Stack Setup
- [ ] Set up backend project structure (Node.js/Express or chosen framework)
- [ ] Set up frontend project structure (React + shadcn/ui)
- [ ] Install and configure MongoDB (for users, auth, and file metadata)
- [ ] Install and configure MinIO (for storing actual media files)
- [ ] Confirm backend can connect to both MongoDB and MinIO before building features

---

## Phase 1: Authentication (Login & Register)
- [ ] Design **Login page** (frontend)
- [ ] Design **Register page** for new users (frontend)
- [ ] Create MongoDB collection/table for **users** (register info: name, email, password hash, created date, etc.)
- [ ] Create MongoDB collection/table for **login sessions/credentials** (or handle via JWT/session tokens tied to the users collection)
- [ ] Backend: build register endpoint — validate input, hash password, save new user to MongoDB
- [ ] Backend: build login endpoint — verify credentials, issue session/token
- [ ] Backend: protect all other routes/pages so only logged-in users can access them
- [ ] Frontend: handle auth state (logged in / logged out) and redirect accordingly

---

## Phase 2: Main Upload Page
- [ ] Design main page with an **Upload button**
- [ ] Add file picker (images, PDFs)
- [ ] Add **upload progress bar** UI while a file is uploading
- [ ] Backend: create upload endpoint that receives the file from frontend
- [ ] Backend: stream/send file to MinIO storage
- [ ] Backend: save file metadata to MongoDB (filename, type, size, upload date, owner/user reference, storage path)
- [ ] Frontend: show success/failure state after upload completes

---

## Phase 3: My Media Page
- [ ] Design **My Media** page — gallery/list view of all files uploaded by the logged-in user
- [ ] Add **left sidebar** for navigation between sections (My Media, Settings, Account, etc.)
- [ ] Add **theme switch** option in sidebar (light/dark mode toggle)
- [ ] Add **Settings** page (account info, maybe password change, theme preference)
- [ ] Add **Account** page/section (basic profile info tied to the user)
- [ ] Backend: endpoint to fetch all media belonging to the logged-in user from MongoDB
- [ ] Backend: endpoint to fetch/serve actual file content or links from MinIO for display
- [ ] Frontend: render previews for images, appropriate icon/preview for PDFs

---

## Phase 4: Per-User Storage Organization (Backend)
- [ ] Backend: on user registration (or first upload), automatically create a **dedicated folder/prefix** in MinIO for that user
- [ ] Backend: ensure all uploads for a user are routed into that user's folder/prefix only
- [ ] Backend: ensure file retrieval always scopes to the logged-in user's own folder (no cross-user access)
- [ ] Backend: keep MongoDB metadata records linked to the correct MinIO folder/path per user

---

## Phase 5: Data Layer Summary (Reference)
- [ ] **MongoDB** — stores:
  - Users table/collection (registration info, login credentials)
  - Media metadata table/collection (file info + reference to MinIO location + owning user)
- [ ] **MinIO** — stores:
  - Actual media files (images, PDFs), organized per-user in separate folders/prefixes

---

## Phase 6: Polish / Later
- [ ] Add file delete option from My Media page
- [ ] Add loading states across pages (not just upload)
- [ ] Responsive check — confirm all pages work well on mobile and desktop
- [ ] Basic error handling/messages across login, register, upload, and media fetch flows
