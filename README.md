# MLBB OBS Rank Overlay

Web application and transparent OBS Studio Browser Source overlay for displaying live Mobile Legends: Bang Bang (MLBB) player profile, current rank, and highest rank.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Axios, React Router
- **Backend:** Node.js, Express, SQLite (`node:sqlite` / `better-sqlite3`), Axios
- **External API:** Rone Arena API (`https://arena.fastapicloud.dev/api`)

## Quick Start

1. Copy `.env.example` to `.env` and configure strong random values for `ENCRYPTION_KEY` and `SESSION_SECRET`:

   ```bash
   cp .env.example .env
   ```

2. Install all dependencies:

   ```bash
   npm run install:all
   ```

3. Start both backend (`http://localhost:3000`) and frontend (`http://localhost:5173`):

   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173`, connect your MLBB account using your User ID, Server ID, and in-game verification code, then copy your secret Overlay URL into OBS Studio.

## OBS Browser Source Setup

Add a **Browser** source in OBS Studio with:

| Setting | Recommended Value |
|---|---|
| URL | `http://localhost:5173/overlay/<your-slug>` |
| Width | `1080` |
| Height | `380` |
| FPS | `30` |
| Shutdown source when not visible | Disabled |
| Refresh browser when scene becomes active | Disabled |

## Testing & Build

```bash
# Run backend unit & integration tests
npm test

# Build frontend for production
npm run build
```
