# ADR 0003: Colyseus for Multiplayer Rooms and LiveKit for Proximity Voice

## Status
Accepted

## Context
Multiplayer 3D experiences require authoritative state synchronization (player movement, animation states, interactions) and proximity spatial audio. Vercel serverless functions cannot sustain persistent stateful WebSockets or handle high-frequency WebRTC media routing.

## Decision
1. **Multiplayer Engine**: Dedicated Node.js process running **Colyseus** (`apps/multiplayer`):
   - Authoritative room state with movement rate limiting and speed validation to prevent speed hacks.
   - Interpolated client-side rendering for remote avatars.
   - Room-based isolation so each experience has its own dedicated room lifecycle.
2. **Proximity Voice**: Managed **LiveKit** instance:
   - Dedicated WebRTC SFU providing enterprise audio quality, echo cancellation, and network resilience.
   - Client-side positional attenuation based on 3D distance between player coordinates.
   - Voice is strictly opt-in; visitors can explore without microphone permissions.

## Consequences
- **Positive**: Sub-50ms movement synchronization; resilient voice quality; clear separation between signaling and audio media.
- **Negative**: Requires independent hosting for Colyseus (e.g., Fly.io, Railway, or VPS) alongside serverless web frontend hosting.
