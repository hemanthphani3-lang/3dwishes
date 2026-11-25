# ADR 0005: Zod Scene Schema and Extensible Template Engine

## Status
Accepted

## Context
Future templates (e.g., botanical garden, memorial chapel, celebratory hall) must be added without rewriting the core application, editor, multiplayer, or publishing infrastructure. Furthermore, arbitrary JSON from client browsers must be rigorously validated before ingestion.

## Decision
1. **Scene Schema (`@experience-platform/scene-schema`)**:
   - Universal scene contract validated via Zod schemas.
   - Enforces transforms, environment configuration, spawn coordinates, and strict content schemas for each supported object type (`photo-frame`, `text-plaque`, `memory-wall`, `audio-player`, `welcome-board`, `decorative-object`).
2. **Template Engine Registry (`@experience-platform/template-engine`)**:
   - Templates register via `TemplateRegistry` providing metadata, scene validation, and default scene initializers.
   - Object types register via `ObjectRegistry` providing editor capabilities (movable, rotatable, scalable) and interaction behaviors (inspection distance, audio presence).
3. **Template Packages (`templates/*`)**:
   - Each template is an isolated package implementing `TemplateDefinition`.
   - Adding a new template involves only creating a new package under `templates/` and registering it in the database and engine.

## Consequences
- **Positive**: High extensibility; zero code churn in core apps when creating new templates; strict validation against malicious or malformed scene inputs.
- **Negative**: All object interactions must adhere to standard registry contracts.
