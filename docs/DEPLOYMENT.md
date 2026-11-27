# Production Deployment Guide

This guide details the deployment architecture, environment configuration, containerization, and hosting procedures for the Interactive 3D Personal Experience Platform.

---

## 1. System Topology Overview

The platform uses a decoupled micro-service and static edge architecture:

```
                  ┌────────────────────────────────────────┐
                  │          Cloudflare / DNS & SSL        │
                  └───────────────────┬────────────────────┘
                                      │
            ┌─────────────────────────┼─────────────────────────┐
            │                         │                         │
            ▼                         ▼                         ▼
  ┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
  │  Vercel Edge CDN │      │ Dedicated Host   │      │ Dedicated Host   │
  │  apps/web (SPA)  │      │ apps/api (Docker)│      │apps/multiplayer  │
  │  Port 443 (HTTPS)│      │ Port 4000 (HTTP) │      │ Port 2567 (WSS)  │
  └─────────┬────────┘      └────────┬─────────┘      └────────┬─────────┘
            │                        │                         │
            ▼                        ▼                         ▼
  ┌──────────────────────────────────────────────────────────────────────┐
  │                      Managed Cloud Infrastructure                    │
  │  - Supabase (PostgreSQL 15 + RLS + GoTrue Auth + Private S3 Storage) │
  │  - LiveKit Cloud (SFU WebRTC Proximity Audio Mesh)                   │
  └──────────────────────────────────────────────────────────────────────┘
```

---

## 2. Environment Variables Matrix

### 2.1 Web Frontend (`apps/web`)
Set in Vercel project settings or `.env.production`:

| Variable | Description | Example / Default |
|---|---|---|
| `VITE_SUPABASE_URL` | Public URL for Supabase Project | `https://xyzcompany.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Public Anon JWT key for client Auth & RLS | `eyJhbGciOi...` |
| `VITE_API_URL` | Base URL for backend REST API | `https://api.yourdomain.com` |
| `VITE_MULTIPLAYER_WS_URL` | WebSocket URL for Multiplayer Colyseus | `wss://multiplayer.yourdomain.com` |
| `VITE_LIVEKIT_WS_URL` | LiveKit Cloud WebSocket URL | `wss://livekit.yourdomain.com` |

### 2.2 API Server (`apps/api`)
Set in Fly.io / Render secrets or container environment:

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | API server listen port | `4000` |
| `NODE_ENV` | Runtime environment | `production` |
| `WEB_BASE_URL` | Allowed origin for CORS & cookie credentials | `https://yourdomain.com` |
| `SUPABASE_URL` | Supabase project URL | `https://xyzcompany.supabase.co` |
| `SUPABASE_ANON_KEY` | Supabase anon key | `eyJhbGciOi...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged service key for admin tasks | `eyJhbGciOi...` |
| `LIVEKIT_API_KEY` | LiveKit server API key | `APId9bc46...` |
| `LIVEKIT_API_SECRET` | LiveKit server API secret | `secret...` |
| `LIVEKIT_URL` | LiveKit server endpoint | `wss://livekit.yourdomain.com` |

### 2.3 Multiplayer Server (`apps/multiplayer`)
Set in container environment:

| Variable | Description | Example / Default |
|---|---|---|
| `MULTIPLAYER_PORT` | WebSocket server listen port | `2567` |
| `NODE_ENV` | Runtime environment | `production` |
| `SUPABASE_URL` | Supabase project URL | `https://xyzcompany.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged service key for room auth checks | `eyJhbGciOi...` |

---

## 3. Step-by-Step Deployment Procedure

### Step 1: Database & RLS Schema Setup
1. Log in to [Supabase Console](https://app.supabase.com) and create a production project.
2. In Project Settings > SQL Editor, execute the migration scripts sequentially:
   - `supabase/migrations/20261125000000_core_schema.sql`
   - `supabase/migrations/20261126000000_m1_profiles_storage_rls.sql`
   - `supabase/migrations/20261127000000_m4_draft_scene.sql`
   - `supabase/migrations/20261127000001_m5_publishing_and_visitor.sql`
   - `supabase/migrations/20261127000002_m10_security_hardening.sql`
3. Seed default architectural templates:
   - `supabase/seed/seed.sql`

### Step 2: Storage Buckets Configuration
Ensure the following two private buckets exist with RLS policies enabled:
- `experience-assets` (25MB limit; allowed MIME: `image/jpeg`, `image/png`, `image/webp`, `audio/mpeg`, `audio/mp4`, `audio/x-m4a`, `video/mp4`, `video/webm`)
- `experience-thumbnails` (5MB limit; allowed MIME: `image/jpeg`, `image/png`, `image/webp`)

### Step 3: Container Deployment (API & Multiplayer)

#### Option A: Docker Compose
```bash
# Export production environment variables
export SUPABASE_URL="https://yourproject.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
export WEB_BASE_URL="https://museum.yourdomain.com"
export LIVEKIT_API_KEY="your-livekit-key"
export LIVEKIT_API_SECRET="your-livekit-secret"

# Build and start daemon containers
docker compose -f tooling/docker/docker-compose.yml up --build -d
```

#### Option B: Fly.io Deployment
Each service can be launched with its respective Dockerfile:
```bash
# Deploy API
fly launch --dockerfile tooling/docker/Dockerfile.api --name experience-api --port 4000
fly secrets set SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=...

# Deploy Multiplayer
fly launch --dockerfile tooling/docker/Dockerfile.multiplayer --name experience-multiplayer --port 2567
fly secrets set SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=...
```

### Step 4: Frontend Deployment (Vercel)
1. Link repository to Vercel.
2. Configure build settings:
   - **Framework Preset:** Vite
   - **Root Directory:** `apps/web`
   - **Build Command:** `bun run build`
   - **Output Directory:** `dist`
3. Add single-page application routing rewrite in `apps/web/vercel.json`:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

---

## 4. Post-Deployment Verification Checklist

1. **Health Checks:**
   - `curl -I https://api.yourdomain.com/health` returns `200 OK` with JSON memory and Supabase connection metrics.
   - `curl -I https://multiplayer.yourdomain.com/health` returns `200 OK` with active room counts.
2. **Security Headers:**
   - Inspect response headers for `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and strict HSTS.
3. **Multiplayer WebSocket Handshake:**
   - Run the 20-client load test against the production cluster:
     ```bash
     bun run apps/multiplayer/src/scripts/loadTest.ts --url=wss://multiplayer.yourdomain.com/experiences/smoke-test
     ```
   - Verify median latency <= 50ms and 100% join success rate.
4. **End-to-End User Journey:**
   - Log in, create an experience, publish version 1, generate invitation code `MUSE-XXXXXX`, and join as visitor from mobile device.
