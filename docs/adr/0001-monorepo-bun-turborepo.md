# ADR 0001: Monorepo Architecture with Bun and Turborepo

## Status
Accepted

## Context
The Interactive 3D Personal Experience Platform requires multiple interconnected frontend and backend applications (`apps/web`, `apps/api`, `apps/multiplayer`) that share domain types, scene schemas, template definitions, validation contracts, and design tokens. Without a structured monorepo, contracts drift, duplicate types emerge, and integration testing becomes fragmented.

## Decision
We adopted a unified monorepo managed with **Bun Workspaces** and **Turborepo** (`turbo`):
- Workspaces: `apps/*`, `packages/*`, `templates/*`
- Build orchestration: Turborepo pipeline caching dependencies (`^build`)
- Language: Strict TypeScript 5.7+ across all packages
- Testing: Vitest for fast, native TypeScript testing

## Consequences
- **Positive**: Single source of truth for scene schemas and multiplayer contracts; changes to shared packages immediately typecheck in dependent apps; atomic commits and synchronized releases.
- **Negative**: Requires strict discipline regarding package boundaries and preventing circular dependencies.
