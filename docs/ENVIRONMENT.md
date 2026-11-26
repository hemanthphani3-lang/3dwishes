# Environment Configuration Guide

This document details all environment variables across applications in the monorepo.

| Variable | Target App | Sensitivity | Description |
|---|---|---|---|
| `VITE_SUPABASE_URL` | `apps/web` | Public | URL of Supabase project |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `apps/web` | Public | Modern Supabase publishable key (`sb_publishable_...`) for client auth & RLS-scoped queries |
| `VITE_SUPABASE_ANON_KEY` | `apps/web` | Public | Legacy JWT anonymous key for client auth & subscriptions |
| `SUPABASE_URL` | `apps/api`, `apps/multiplayer` | Public | Server-side URL of Supabase project |
| `SUPABASE_PUBLISHABLE_KEY` | `apps/api` | Public | Server-side publishable key for non-privileged verification |
| `SUPABASE_ANON_KEY` | `apps/api` | Public | Server-side anon JWT key for user-scoped calls |
| `SUPABASE_SERVICE_ROLE_KEY` | `apps/api` | Secret (Server Only) | Master service role key for atomic publishing & migrations |
| `SUPABASE_STORAGE_BUCKET_ASSETS` | `apps/api` | Internal | Storage bucket for uploaded media |
| `PORT` | `apps/api` | Internal | HTTP port for API (default 4000) |
| `MULTIPLAYER_PORT` | `apps/multiplayer` | Internal | WebSocket port for Colyseus (default 2567) |
| `VITE_MULTIPLAYER_URL` | `apps/web` | Public | Client connection URL to Colyseus |
| `LIVEKIT_URL` | `apps/api`, `apps/web` | Public | WebRTC SFU URL |
| `LIVEKIT_API_KEY` | `apps/api` | Secret (Server Only) | Key used by API to mint join tokens |
| `LIVEKIT_API_SECRET` | `apps/api` | Secret (Server Only) | Secret used by API to sign JWTs |
| `INVITATION_CODE_SALT` | `apps/api` | Secret (Server Only) | Cryptographic salt used for hashing invitation codes |
