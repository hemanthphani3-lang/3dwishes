# Master PRD & Engineering Specification — Version 1.0

## 1. Product Summary
- Platform: Interactive 3D Personal Experience Platform
- First Flagship Template: Memory Museum
- Scope: M0 to M10
- Non-goals for V1: No public feed, no public marketplace, no VR headsets, no AI generation of whole 3D scenes, no user 3D uploads, no in-world monetization.

## 2. Core Functional Requirements
- FR-001: Authentication (Email/Password, Supabase Auth, profiles)
- FR-002: Avatar System (Preset selection, hair/clothing colors, skin tone)
- FR-003: Template Discovery (Browse, preview, select)
- FR-004: Creator Studio (3D viewport, gizmos, photo frames, text plaques, memory walls, audio players, welcome boards)
- FR-005: Asset Management (JPEG, PNG, WebP, MP3, M4A with signed storage paths)
- FR-006: Experience Persistence (Auto-save drafts, reload recovery)
- FR-007: Publishing (Atomic publish transactions, immutable snapshots)
- FR-008: Invitations (Salted hash codes, vanity share links, revocations)
- FR-009: Multiplayer (Colyseus authoritative rooms, player interpolation)
- FR-010: Text Chat (Realtime in-room text chat, rate limits)
- FR-011: Proximity Voice (LiveKit spatial WebRTC audio)
- FR-012: Mobile Support (Touch joystick, responsive layouts)
- FR-013: Creator Permissions (Server-side ownership verification)

## 3. Implementation Milestones
- M0: Product Foundation & Engineering Setup (Current)
- M1: Application Foundation & Accounts
- M2: 3D Foundation (R3F, Rapier collisions, camera controls)
- M3: Template Engine (Registration, object lifecycle)
- M4: Creator Studio (Scene editor, media upload, drafts)
- M5: Publishing & Invitation System (Snapshots, code hashes)
- M6: Multiplayer Engine (Colyseus synchronization, interpolation)
- M7: Social & Interaction System (Avatars, inspection, chat, LiveKit voice)
- M8: Mobile Experience & Performance
- M9: Memory Museum Flagship Experience (End-to-end integration gate)
- M10: Production Readiness & Hardening
