# SyncSpace

SyncSpace is a real-time video conferencing and collaboration web application built with a Warm White (`#FDF4DC`) and Deep Purple (`#533A71`) visual identity. It combines multi-user WebRTC video calling, screen sharing, persistent Socket.io chat, authorized Multer file sharing, and a synchronized collaborative whiteboard behind JWT and Bcrypt authentication.

## Features

- **Landing Page**: Responsive hero layout, instant meeting creation, meeting ID join form, feature highlights, security overview, and testimonials.
- **Authentication**: Split-screen Login and Registration with password visibility toggle, input validation, Bcrypt password hashing, and in-memory JWT bearer sessions.
- **User Dashboard**: Personalized overview, instant meeting launch, join-by-code modal (with private room passcode support), meeting scheduling, search, meeting history, and editable profile.
- **Video Meeting Room**:
  - Multi-user WebRTC audio & video calling with camera/microphone permission handling
  - Grid view and Speaker view
  - Screen sharing (entire display, application window, or browser tab)
  - Live meeting timer, copy invitation link, raise hand, fullscreen mode, and host end-call
  - Real-time chat persisted per room with unread message notifications
  - Authorized file sharing (images, PDF, TXT, CSV, Office documents, ZIP up to 10 MB) restricted to verified room participants
  - Collaborative whiteboard (pen, eraser, text, color swatches, custom color, brush size, undo/redo, clear canvas, and PNG export) synchronized across all room participants

## Project Structure

```text
├── backend/
│   ├── controllers/
│   │   ├── authController.ts      # Register, login, profile updates (Bcrypt + JWT)
│   │   └── meetingController.ts   # Rooms, passcodes, chat logs, Multer files, ICE config
│   ├── middleware/
│   │   ├── auth.ts                # Bearer JWT verification
│   │   └── upload.ts              # Multer validation & path-traversal safeguards
│   ├── routes/
│   │   └── api.ts                 # REST API router
│   ├── data/                      # Runtime JSON database (auto-created)
│   ├── uploads/                   # Uploaded meeting files (UUID filenames)
│   ├── socket.ts                  # Socket.io signaling, chat, presence & whiteboard sync
│   └── store.ts                   # Persistent store schema & helpers
├── src/
│   ├── assets/images/             # Generated editorial visual assets
│   ├── components/                # BrandLogo, Toast, Whiteboard
│   ├── lib/api.ts                 # Typed fetch wrapper & authorized blob downloads
│   ├── pages/                     # LandingPage, AuthPage, DashboardPage, MeetingRoomPage
│   ├── App.tsx                    # Client-side router & protected route handling
│   ├── index.css                  # Theme palette & typography tokens
│   └── types.ts                   # Shared TypeScript interfaces
├── server.ts                      # Express + HTTP + Socket.io + Vite entry point
├── .env.example                   # Environment variable template
└── package.json
```

> **Note on sample data**: When a new account registers, SyncSpace adds 3 sample meeting entries (2 upcoming, 1 past) labeled **Sample** so the dashboard is immediately explorable. All meetings you create, messages you send, files you share, and whiteboard strokes are stored live on the backend.

## Local Installation & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and adjust values if needed:
   ```bash
   cp .env.example .env
   ```
3. Start the full-stack server (Express + Socket.io + Vite on port 3000):
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000` in your browser. To test multi-user video, chat, file sharing, and whiteboard sync locally, open a second browser window or incognito session, register a second account, and join the same meeting ID.

## Configuring STUN / TURN (Production)

WebRTC requires STUN/TURN servers to connect peers behind strict corporate firewalls or symmetric NATs. Never hardcode TURN credentials in frontend code. Instead, configure them on your server environment:

```env
STUN_URL="stun:stun.l.google.com:19302"
TURN_URL="turn:turn.yourdomain.com:3478"
TURN_USERNAME="your-turn-username"
TURN_CREDENTIAL="your-turn-password"
```

The backend exposes them only to authenticated users at `GET /api/config/ice-servers`. You can use a self-hosted **coturn** server or a managed TURN provider (Metered, Twilio Network Traversal, Cloudflare Calls).

## Production Build & Deployment

1. Build the frontend bundle:
   ```bash
   npm run build
   ```
2. Run the server in production mode:
   ```bash
   NODE_ENV=production npm start
   ```
3. Configure HTTPS/WSS via a reverse proxy (Nginx, Caddy, Cloud Run, Render, or Railway) so WebRTC camera, microphone, and screen-sharing APIs work across remote clients.
4. Set `APP_URL` to your deployed origin (e.g., `https://syncspace.yourdomain.com`) so CORS rules and meeting invitation links match your production domain.
5. Set a strong `JWT_SECRET` environment variable on the host so tokens stay valid across server restarts (without it, the server generates an ephemeral in-memory secret on boot).

## Security Summary

- Passwords and private room passcodes are salted and hashed with **Bcrypt**.
- Authenticated routes and Socket.io connections verify **JWT** bearer tokens held in browser memory (never persisted in `localStorage` or `sessionStorage`).
- File uploads validate MIME types, extensions, and 10 MB size limits; files are stored under UUID filenames and served only to authorized participants with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- CORS enforces same-origin / configured `APP_URL` allowlists rather than wildcard `*`.
- WebRTC media streams use standard DTLS-SRTP encryption.
