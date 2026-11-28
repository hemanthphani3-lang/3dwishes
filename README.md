# 🏛️ 3D Wishes — Interactive Spatial Experience Platform

<div align="center">

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.170-black?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![React Three Fiber](https://img.shields.io/badge/R3F-8.18-orange?logo=three.js&logoColor=white)](https://docs.pmnd.rs/react-three-fiber/)
[![Rapier 3D](https://img.shields.io/badge/Rapier_3D-Wasm_Physics-red)](https://rapier.rs/)
[![VRM 1.0](https://img.shields.io/badge/VRM_1.0-Humanoid_Avatars-purple)](https://vrm.dev/)
[![Bun](https://img.shields.io/badge/Bun-1.4-F472B6?logo=bun&logoColor=black)](https://bun.sh/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Blender](https://img.shields.io/badge/Blender-4.x_bpy-E87D0D?logo=blender&logoColor=white)](https://www.blender.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_RLS-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![LiveKit](https://img.shields.io/badge/LiveKit-Spatial_Voice-00D2B4)](https://livekit.io/)
[![Turborepo](https://img.shields.io/badge/Turborepo-2.4-EF4444?logo=turborepo&logoColor=white)](https://turbo.build/)
[![Vitest](https://img.shields.io/badge/Vitest-3.2_Passing-729B1B?logo=vitest&logoColor=white)](https://vitest.dev/)

**A next-generation 3D spatial experience platform that transforms personal memories, photos, audio reflections, and milestones into immersive architectural sanctuaries — complete with Free Fire-style VRM humanoid avatars, authoritative 20Hz multiplayer sync, spatial proximity voice, and a no-code Creator Studio.**

[Explore Architecture](#-system-architecture) • [Tech Stack & Software](#-tech-stack--software) • [Key Features](#-flagship-features) • [Quickstart Guide](#-quickstart-guide) • [Controls](#-controls--navigation)

</div>

---

## 🌟 Overview

**3D Wishes** bridges high-fidelity 3D gaming technology with personal storytelling. Rather than browsing flat photo albums or scrolling linear feeds, creators curate three-dimensional memory sanctuaries where visitors walk around together as customizable 3D avatars, inspect exhibits, listen to voice memories, and chat live in real time.

Built on an enterprise-grade monorepo powered by **Bun**, **Turborepo**, **React Three Fiber**, **Rapier 3D**, and **Supabase**, the platform provides butter-smooth 60fps WebGL rendering across both desktop and mobile web browsers without requiring app downloads or VR headsets.

---

## 🚀 Flagship Features

### 🏛️ The Memory Museum Template
- **Architectural Sanctuaries**: Procedural limestone and travertine checkerboard floors, monumental fluted pilasters, warm ambient sconces, coffered ceilings, and elevated sanctuary daises.
- **Interactive Exhibits**: High-resolution framed photographs, 3D memory walls, gilded brass dedication plaques, and spatial audio artifacts with proximity trigger inspection.
- **Dynamic Lighting Rig**: Realistic soft shadows, bloom post-processing, volumetric lighting balance, and day/night environmental ambient switching.

### 🧍 VRM 1.0 Avatars & Free Fire-Style Locomotion
- **Authentic VRM Avatars**: Built-in support for authentic Japanese VRM 1.0 humanoid models (`male_avatar.vrm` and `female_avatar.vrm`), complete with full skeletal bone rigs (`J_Bip_*`).
- **Tactical Athletic Locomotion**: Character kinematics inspired by Free Fire / battle royale games:
  - Pelvic gait bobbing and athletic forward lean counter-rotation.
  - Natural human biomechanics: knees flex dynamically during backward push-off to clear the floor, and extend cleanly on forward heel-plant.
  - Contralateral arm pumping with flexed elbows.
  - In-air airborne jump pose with raised arms and tucked knees.
  - Idle breathing simulation with smooth resting stance blend.
- **Flawless Jumping While Walking**: Physics-engine ground detection combines 1.0m downward raycasting with vertical contact velocity tolerance, **250ms Coyote Time**, and a **250ms Jump Buffer** — allowing players to sprint and jump across the gallery with 100% reliability.
- **Modular Procedural Avatars**: Fallback customizer supporting customizable hair styles, outfits, jackets, oxfords, sneakers, glasses, and skin tones.

### 👥 Seamless Visitor Onboarding & Instant Avatar Matching
- **Link-Based Entry**: Friends and family join directly via vanity links (`/e/:experienceId`, `/visitor/:experienceId`) or 6-character access codes (`/join/:code`).
- **Personalized Welcome Modal**: Upon entry, visitors enter their **Name** and select their **Gender** (Male ♂ / Female ♀).
- **Automated Default Avatar**: The platform immediately equips the corresponding **Male or Female VRM 3D model** as their default persona, with the option to customize clothing, hair, or switch models at any time inside the museum.
- **Session Persistence**: Persona choices persist in `sessionStorage` across reloads.

### 🌐 Authoritative 20Hz Multiplayer Synchronization
- **Server-Authoritative Physics**: WebSocket-driven room server running on the Bun runtime with strict server-side speed validation (12 units/sec anti-cheat ceiling).
- **Shortest-Arc Interpolation**: Custom `PlayerInterpolator` smoothing 20Hz network snapshots into 60fps fluid visual motion, calculating angular deltas modulo $[-\pi, \pi]$ to eliminate 360° rotational snap-spins.
- **Visitor Roster & Nameplates**: Floating 3D billboard nameplates with live presence markers, curator badges, and speaking indicators.
- **Real-Time Spatial Chat**: Integrated overlay drawer for live text conversation with rate limiting.

### 🎙️ Spatial Proximity Voice Chat
- **LiveKit SFU Integration**: Crystal-clear WebRTC audio streaming between nearby visitors.
- **Local Voice Activity Detection (VAD)**: AudioContext-based speaking detection with visual pulsating green voice halos above active speakers' heads.
- **Proximity Attenuation**: Audio automatically attenuates with distance, recreating the natural acoustics of an exhibition gallery.

### 🎨 No-Code 3D Creator Studio
- **Transform Gizmos**: Visual 3D translation, rotation, and scale gizmos for intuitive exhibit placement.
- **Asset Pipeline**: Direct image and audio upload (JPEG, PNG, WebP, MP3, M4A) backed by signed Supabase storage buckets.
- **Atomic Publishing & Draft Recovery**: Auto-saving local and server drafts with immutable published version snapshots and instant version rollback.

### 📱 Mobile Landscape Console Ergonomics
- **Dual-Zone Touch Controls**: Left-thumb 360° virtual joystick for movement, right-thumb drag surface for smooth camera look.
- **Landscape Console Prompt**: Interactive orientation guide encouraging optimal wide-screen mobile gaming experience.
- **Dynamic Resolution Scaling (DRS)**: Rolling GPU frame-rate monitor automatically adjusting pixel ratio (`minDpr: 0.85`) to ensure a sustained 60fps on mobile devices.

### 🐍 Blender Python Automation Pipeline (`bpy`)
- **Procedural 3D Asset Tooling**: Integrated Blender 4.x Python scripts (`blender/scripts/`) for procedural exhibit framing, beveling, material assignment, and LOD baking.
- **Blender Bridge Daemon**: HTTP bridge server (`apps/blender-bridge/`) enabling bi-directional communication between Blender and the web platform.

---

## 🛠️ Tech Stack & Software

### Core Architecture Breakdown

| Layer | Technologies & Software | Purpose |
| :--- | :--- | :--- |
| **3D Rendering & WebGL** | `Three.js` (r170), `@react-three/fiber` (v8), `@react-three/drei`, `GLTFLoader`, `SkeletonUtils` | 60fps WebGL scene rendering, camera rigging, procedural textures, and shaders |
| **3D Humanoid Avatars** | **VRM 1.0 Specification**, **VRoid Studio**, `three-vrm` / custom VRM bone resolver | Authentic anime/realistic humanoid avatars, bone retargeting, and procedural walk cycles |
| **3D Modeling & Pipeline** | **Blender 4.x**, Blender Python API (`bpy`), `gltf-pipeline` | Automated asset processing, procedural 3D model generation, material baking, and LOD optimization |
| **Physics Simulation** | **Rapier 3D** (`@dimforge/rapier3d-compat`, `@react-three/rapier`) | WebAssembly-accelerated rigid body dynamics, capsule collider character physics, raycasting |
| **Frontend Framework** | **React 18.3**, **TypeScript 5.7**, **Vite 6.2**, **Tailwind CSS**, `lucide-react` | Ultra-modern reactive UI, modular component design, and lightning-fast HMR |
| **State Management** | **Zustand** (Engine, Studio, Auth stores), **TanStack React Query v5** | Zero-re-render 60fps input decoupled loop, reactive data fetching, and optimistic cache |
| **Multiplayer Server** | **Bun Runtime**, **Native WebSockets**, Colyseus Architecture Patterns | Authoritative 20Hz state tick, velocity verification, room capacity management, and packet routing |
| **Database & Auth** | **Supabase**, **PostgreSQL 15**, **Row Level Security (RLS)**, JWT | Secure user identity, relational experiences, atomic snapshot transactions, and access policies |
| **Asset Storage** | **Supabase Storage** (S3-compatible), Signed URLs | Tamper-proof media uploads for photos, exhibits, and audio reflections |
| **Spatial Voice** | **LiveKit SFU**, **WebRTC**, Web Audio API | Proximity-attenuated voice communication and local Voice Activity Detection |
| **Monorepo & Build Tooling** | **Turborepo 2.4**, **Bun Workspaces**, **PostCSS**, **Autoprefixer** | High-speed monorepo task orchestration, caching, and dependency deduplication |
| **Testing & Verification** | **Vitest 3.2**, `@testing-library/react`, **JSDOM**, **Playwright** | 100% passing test suites across client, multiplayer room server, and engine math |

---

## 📐 System Architecture

```mermaid
flowchart TD
    subgraph Clients["Clients (Desktop & Mobile Browser)"]
        WebDesktop["Desktop Browser (WASD + Mouse Look)"]
        WebMobile["Mobile Browser (Dual-Zone Joystick + DRS)"]
    end

    subgraph FrontendApp["apps/web (React 18 + R3F + Vite 6)"]
        Engine["3D Engine Loop (Canvas / Three.js)"]
        Physics["Rapier 3D Physics (Capsule Controller)"]
        VRM["VRM Locomotion Rig (Free Fire Kinematics)"]
        Interpolation["PlayerInterpolator (Shortest Arc)"]
        UI["Tailwind UI & VisitorJoinModal"]
    end

    subgraph BackendTier["Authoritative Backend Services"]
        Multiplayer["apps/multiplayer (Bun WebSockets 20Hz)\n• Authoritative Movement & Speed Validation\n• Room State & Broadcast Engine"]
        API["apps/api (Privileged REST Gateway)\n• Atomic Publishing & Snapshot Storage\n• Salted Invitation Verification\n• LiveKit Token Issuance"]
        BlenderBridge["apps/blender-bridge (Python Server)\n• Blender bpy procedural asset pipeline"]
    end

    subgraph CloudServices["Database, Storage & Real-Time Media"]
        PostgreSQL[("Supabase PostgreSQL\n• Row Level Security (RLS)\n• Relational Experiences & Versions")]
        Storage[("Supabase Storage\n• Signed URLs for Photo/Audio Exhibits")]
        LiveKit["LiveKit SFU (WebRTC)\n• Proximity Spatial Voice Streams"]
    end

    WebDesktop --> FrontendApp
    WebMobile --> FrontendApp

    FrontendApp -->|JOIN_AUTH / MOVE_INPUT / CHAT| Multiplayer
    FrontendApp -->|Publish / Upload Media / Validate Code| API
    FrontendApp -->|Spatial WebRTC Audio| LiveKit

    Multiplayer -->|Sync Config| API
    API -->|Service Role Queries| PostgreSQL
    API -->|Sign Upload URLs| Storage
    API -->|Generate Room Tokens| LiveKit
    BlenderBridge -.->|Export GLB Assets| FrontendApp
```

---

## 📂 Repository Structure

```text
3dwishes/
├── apps/
│   ├── web/                    # React Three Fiber 3D client, Studio, HUD & UI
│   │   ├── src/
│   │   │   ├── features/
│   │   │   │   ├── avatars/    # VRMAvatarRenderer, AvatarMesh, AvatarCustomizer
│   │   │   │   ├── engine/     # PlayerController, Raycaster, useDesktopInput, math
│   │   │   │   ├── multiplayer/# useMultiplayerClient, RemotePlayerAvatar, Interpolation
│   │   │   │   ├── studio/     # Creator Studio, Gizmos, Scene Inspector
│   │   │   │   ├── visitor/    # VisitorJoinModal, ExhibitInspectionModal
│   │   │   │   ├── voice/      # useProximityVoice, LiveKit audio helpers
│   │   │   │   └── viewport/   # TouchControlsOverlay, PerformanceMonitor (DRS)
│   │   │   └── pages/          # VisitorExperiencePage, CreatorStudioPage, JoinPage...
│   │   └── public/
│   │       └── avatars/        # Authentic male_avatar.vrm & female_avatar.vrm models
│   ├── multiplayer/            # Authoritative Bun WebSocket room server (20Hz sync)
│   │   └── src/
│   │       ├── rooms/          # ExperienceRoom state, boundaries, velocity validation
│   │       └── services/       # RoomAuthService (visitor tokens, guest tickets)
│   ├── api/                    # Privileged API for publishing, invites & media signing
│   └── blender-bridge/         # Python HTTP server communicating with Blender bpy
│
├── packages/
│   ├── shared-types/           # Domain entities (Experience, Profile, AvatarConfig)
│   ├── scene-schema/           # Zod validation schemas for 3D objects, lighting, cameras
│   ├── multiplayer-protocol/   # Network messages, payloads, and DTO contracts
│   ├── template-engine/        # Template registry and object lifecycle hooks
│   ├── template-memory-museum/ # Memory Museum travertine sanctuary definitions
│   ├── avatar-types/           # Loadout schemas, accessory IDs, and bone mappings
│   ├── validation/             # Boundaries for auth, invites, and asset uploads
│   └── design-system/          # Warm ivory & terracotta tokens, typography, CSS presets
│
├── blender/                    # Blender 4.x procedural asset generation suite
│   ├── scripts/                # Python scripts for procedural beveling, rigging & GLB export
│   └── characters/             # Modular avatar meshes, hair, clothing, and accessories
│
├── supabase/
│   ├── migrations/             # PostgreSQL schema migrations with RLS policies
│   └── seed/                   # Seed data for templates, presets, and sample exhibits
│
└── tooling/
    └── typescript/             # Shared tsconfigs across all workspace packages
```

---

## 🎮 Controls & Navigation

### Desktop Controls

| Action | Key / Input |
| :--- | :--- |
| **Move Forward / Backward** | <kbd>W</kbd> / <kbd>S</kbd> or <kbd>↑</kbd> / <kbd>↓</kbd> |
| **Strafe Left / Right** | <kbd>A</kbd> / <kbd>D</kbd> or <kbd>←</kbd> / <kbd>→</kbd> |
| **Sprint** | <kbd>Shift</kbd> (Hold while moving) |
| **Jump** | <kbd>Space</kbd> *(Works seamlessly while walking, sprinting, or standing)* |
| **Look Around** | Mouse movement *(Click viewport to enter pointer lock)* |
| **Inspect Exhibit** | <kbd>E</kbd> or Left-Click on highlighted object |
| **Switch Camera Mode** | <kbd>V</kbd> (Toggle between First-Person and Third-Person) |
| **Release Cursor** | <kbd>ESC</kbd> |
| **Customize Avatar** | Click **Avatar** in top HUD |

### Mobile Touch Controls

| Action | Gesture / Touch Element |
| :--- | :--- |
| **360° Movement** | Left-thumb virtual floating thumbstick |
| **Camera Look** | Right-half screen drag surface |
| **Jump** | Dedicated floating jump button (bottom-right) |
| **Perspective Switch** | Floating eye camera toggle button (bottom-right) |
| **Inspect Exhibit** | Contextual floating inspection FAB (appears automatically near exhibits) |
| **Toggle Chat / Voice** | Mobile top-right action pills |

---

## ⚡ Quickstart Guide

### 1. Prerequisites
- **[Bun](https://bun.sh/)** v1.2+ *(Recommended runtime and package manager)*
- **[Node.js](https://nodejs.org/)** v20+
- **[Git](https://git-scm.com/)**
- *Optional:* **[Blender 4.x](https://www.blender.org/)** *(For running local 3D procedural generation scripts)*

### 2. Clone and Install
```bash
# Clone the repository
git clone https://github.com/hemanthphani3-lang/3dwishes.git
cd 3dwishes

# Install all monorepo dependencies with Bun
bun install
```

### 3. Environment Setup
Create a `.env` file in the root directory:
```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Multiplayer Server
MULTIPLAYER_PORT=2567
VITE_MULTIPLAYER_URL=ws://localhost:2567

# LiveKit Spatial Audio (Optional for voice)
LIVEKIT_API_KEY=your-livekit-key
LIVEKIT_API_SECRET=your-livekit-secret
LIVEKIT_WS_URL=wss://your-livekit-instance.livekit.cloud
```

### 4. Running the Development Environment
Launch all services concurrently using Turborepo:
```bash
# Start all apps (Web client on :5173, Multiplayer on :2567, API on :4000)
bun dev
```

Alternatively, run specific services:
```bash
# Run web client only
bun run --cwd apps/web dev

# Run multiplayer server only (with hot-reload)
bun run --cwd apps/multiplayer dev

# Run API server only
bun run --cwd apps/api dev
```

### 5. Running Tests & Quality Verification
```bash
# Run complete test suite across all packages (Vitest)
bun run test

# Run strict TypeScript typecheck
bun run typecheck

# Run production build
bun run build
```

---

## 🧪 Testing & Verification

The codebase maintains rigorous automated test coverage across all layers:

```text
✓ src/__tests__/visitor-onboarding-and-multiplayer.test.tsx (5 tests)
✓ src/__tests__/multiplayer-client.test.ts (3 tests)
✓ src/__tests__/social-systems-m7.test.ts (11 tests)
✓ src/__tests__/objects-renderer.test.tsx (7 tests)
✓ src/__tests__/template-m3.test.tsx (5 tests)
✓ src/__tests__/engine.test.tsx (12 tests)
✓ src/__tests__/routes-and-ui.test.tsx (15 tests)
✓ src/__tests__/experience-room.test.ts (8 tests)
✓ src/__tests__/multiplayer-contract.test.ts (4 tests)

Test Files  13 passed (13)
Tests       102 passed (102)
Duration    17.86s
```

---

## 🎨 Asset Attribution & Credits

- **VRM Humanoid Models**: Realistic 3D humanoid male and female models optimized under the VRM 1.0 open avatar specification.
- **Museum Textures**: Procedural canvas-baked travertine marble and brushed bronze PBR materials.
- **Soundscapes**: Royalty-free ambient spatial museum soundscape with distance attenuation.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

<div align="center">

Made with ❤️ for preserving cherished memories in three dimensions.

</div>
