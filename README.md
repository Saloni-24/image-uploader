# DobbyDrive — Dobby Ads Full Stack Assignment

A Google Drive-inspired image storage application with nested folders, user authentication, recursive folder size calculation, and MCP-compatible AI tools as bonus.

**Tech Stack:** Node.js + Express · React + Vite · MongoDB Atlas

---

## Features

- **Auth** — Signup / Login / Logout with JWT (no Firebase)
- **Nested Folders** — Unlimited depth, like Google Drive
- **Folder Size** — Recursive size computed from all nested images
- **Image Upload** — Drag & drop, name + file, max 10MB
- **User Isolation** — Each user sees only their own folders & images
- **Grid / List View** — Toggle between views
- **Search** — Filter folders/images by name
- **Rename / Delete** — Context menus on folders and images
- **Image Lightbox** — Full preview with download
- **[BONUS] MCP Tools** — AI-compatible API for create folder, upload, list, delete

---

## Quick Start (Local)

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/dobby-ads-drive.git
cd dobby-ads-drive

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 2. Configure Environment

```bash
cd backend
cp .env.example .env
# Fill in MONGO_URI and JWT_SECRET
```

### 3. Run

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

Open http://localhost:5173

### Demo Credentials
```
Email:    demo@dobbyads.com
Password: demo1234
```
*(Create this account on first run via the Signup page)*

---

## Deployment

### Backend → Render

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your repo → select `backend/` as root
4. Build command: `npm install`
5. Start command: `node server.js`
6. Add env vars: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), `PORT=5000`

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → New Project
2. Import your GitHub repo → set root to `frontend/`
3. Add env var: `VITE_API_URL` = your Render backend URL
4. Update `frontend/src/utils/api.js` baseURL to your Render URL for production

---

## API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register user |
| POST | `/api/auth/login` | Login → returns JWT |
| GET | `/api/auth/me` | Get current user |

### Folders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/folders?parent=<id>` | List folders at root or inside parent |
| GET | `/api/folders/:id` | Get folder + breadcrumb + size |
| POST | `/api/folders` | Create folder `{ name, parent? }` |
| PUT | `/api/folders/:id` | Rename folder |
| DELETE | `/api/folders/:id` | Delete folder + all contents recursively |

### Images
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/images?folder=<id>` | List images in folder |
| POST | `/api/images` | Upload image (multipart: name, folder, image) |
| DELETE | `/api/images/:id` | Delete image |

---

## Bonus: MCP-Compatible Tools

The backend exposes AI-ready tools at `/api/mcp/`.

### Tool Discovery
```
GET /api/mcp/tools
```
Returns list of all available tools with their input schemas.

### Tool Execution
```
POST /api/mcp/call
Authorization: Bearer <token>

{
  "tool": "create_folder",
  "input": {
    "name": "Campaigns",
    "parentName": "Projects"
  }
}
```

### Available Tools

| Tool | Description |
|------|-------------|
| `create_folder` | Create a folder, optionally nested inside another by name or ID |
| `list_folders` | List folders at root or inside a named/ID'd parent |
| `upload_image` | Save an image (URL-based) into a named folder |
| `list_images` | List images inside a named folder |
| `delete_folder` | Delete a folder and all its contents |

### Claude Desktop Integration (Bonus)

Add to your Claude Desktop `mcp_config.json`:
```json
{
  "mcpServers": {
    "dobby-drive": {
      "url": "https://your-backend.onrender.com/api/mcp",
      "transport": "http",
      "headers": {
        "Authorization": "Bearer YOUR_JWT_TOKEN"
      }
    }
  }
}
```

Then in Claude Desktop you can say:
> "Create a folder called Campaigns inside Projects"
> "Show me all images in the Campaigns folder"
> "Delete the folder called Drafts"

---

## Project Structure

```
dobby-ads/
├── backend/
│   ├── models/
│   │   ├── User.js          # User schema with bcrypt
│   │   ├── Folder.js        # Folder with materialized path
│   │   └── Image.js         # Image with size tracking
│   ├── routes/
│   │   ├── auth.js          # Signup, login, me
│   │   ├── folders.js       # CRUD + recursive size
│   │   └── images.js        # Upload, list, delete
│   ├── middleware/
│   │   ├── auth.js          # JWT protect middleware
│   │   └── upload.js        # Multer config
│   ├── mcp/
│   │   └── mcpRouter.js     # BONUS: MCP tool endpoints
│   └── server.js
│
└── frontend/
    └── src/
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── SignupPage.jsx
        │   └── DrivePage.jsx
        ├── components/
        │   ├── FolderCard.jsx
        │   ├── ImageCard.jsx
        │   ├── CreateFolderModal.jsx
        │   ├── UploadImageModal.jsx
        │   └── ImageLightbox.jsx
        └── utils/
            ├── api.js
            └── format.js
```

---

## Key Implementation Notes

**Folder Size Algorithm:** Uses MongoDB's materialized path pattern. Each folder stores its full ancestor path. To compute size, we find all descendant folders via path prefix regex, then aggregate image sizes with `$group`.

**User Isolation:** Every query is scoped by `owner: req.user._id`. Users cannot access or enumerate other users' data.

**Auth:** JWT signed with `jsonwebtoken`, hashed with `bcryptjs` (12 salt rounds). No Firebase used.

---

*Built for Dobby Ads Full Stack Developer Assignment*
