# Architecture Specification — Interactive 3D Personal Experience Platform

**Version:** 1.0  
**Status:** Approved Technical Baseline  

---

## 1. System Overview

The Interactive 3D Personal Experience Platform enables non-technical creators to build spatial, interactive 3D environments (such as the flagship Memory Museum) loaded with photographs, audio reflections, and text plaques, and share them securely with family and friends for simultaneous exploration, text chat, and proximity voice conversation.

```mermaid
flowchart TD
    subgraph Clients["Clients (Desktop & Mobile Browser)"]
        Web["apps/web (React Three Fiber / Rapier)"]
    end

    subgraph Edge["API Gateway & Auth"]
        SupaAuth["Supabase Auth (JWT)"]
        API["apps/api (Node.js/Bun)"]
    end

    subgraph StateTier["Three-Tier State Separation"]
        subgraph TierA["Tier A: Persistent Storage"]
            DB[("PostgreSQL (Supabase)\nRLS Enabled")]
            Storage["Supabase Storage\n(Signed URLs)"]
        end

        subgraph TierB["Tier B: Realtime Multiplayer"]
            Colyseus["apps/multiplayer\n(Colyseus Authoritative Room)"]
        end

        subgraph TierC["Tier C: Spatial Voice"]
            LiveKit["LiveKit SFU\n(Proximity WebRTC)"]
        end
    end

    Web -->|Sign In / Profile| SupaAuth
    Web -->|Publish / Invites / Sign Uploads| API
    Web -->|Multiplayer WS (Pos / Rot / Chat)| Colyseus
    Web -->|WebRTC Voice Streams| LiveKit

    API -->|Service Role / Transactions| DB
    API -->|Create Signed Tokens| Storage
    API -->|Generate Voice Tokens| LiveKit
    Colyseus -->|Verify Room Tickets & Snapshots| API
```

---

## 2. Monorepo Structure

```text
experience-platform/
├── apps/
│   ├── web/                    # React Three Fiber 3D viewport, UI & Creator Studio
│   ├── api/                    # Privileged API (Publishing, Invitations, Token issuance)
│   └── multiplayer/            # Colyseus authoritative room server
│
├── packages/
│   ├── shared-types/           # Common domain models, profiles, entities
│   ├── scene-schema/           # Zod schemas & validator for 3D scenes & objects
│   ├── template-engine/        # Template & SceneObject registration lifecycle
│   ├── multiplayer-protocol/   # Client-server sync messages, DTOs & validation
│   ├── validation/             # API boundary schemas (Auth, invites, assets)
│   └── design-system/          # Warm ivory tokens, typography, shadows, Tailwind preset
│
├── templates/
│   └── memory-museum/          # Flagship template definition & default scenes
│
├── supabase/
│   ├── migrations/             # Full PostgreSQL schema with RLS & constraints
│   └── seed/                   # Seed templates, presets, and platform settings
│
├── docs/
│   ├── adr/                    # Architecture Decision Records (0001–0005)
│   ├── architecture/           # System design & component interaction
│   └── prd/                    # Master PRD baseline
│
└── tooling/
    └── typescript/             # Shared tsconfigs (base, react, node)
```

---

## 3. Data Ownership & Security Boundaries

1. **Persistent Relational Data (Tier A)**:
   - All experiences, versions, asset references, and invitations reside in PostgreSQL.
   - Row Level Security (RLS) is strictly enabled across all user-facing tables.
   - Unpublished drafts are hidden from visitors; only immutable published versions can be queried.
2. **Authoritative Multiplayer State (Tier B)**:
   - Player position, rotation, and animation state reside strictly in Colyseus memory.
   - Velocity and bounding checks prevent teleportation and speed-hacking.
   - Temporary room presence is discarded on disconnect without polluting PostgreSQL.
3. **Proximity Voice (Tier C)**:
   - Voice audio streams over WebRTC through LiveKit.
   - Short-lived room tokens are minted server-side by `apps/api`.
   - Voice is strictly opt-in; visitors can explore muted.
