# ADR 0004: Immutable Published Snapshots and Atomic Publishing

## Status
Accepted

## Context
When creators edit an experience in Creator Studio, work-in-progress drafts must not affect active visitors currently exploring the world. Furthermore, publishing an update must be atomic and rollback-capable.

## Decision
1. **Draft vs. Snapshot Separation**:
   - Draft scene data is stored in the experience draft record and updated via debounce auto-save.
   - Visitors can ONLY load published snapshots from the `experience_versions` table.
2. **Atomic Publish Transactions**:
   - Publishing locks the experience, validates all asset references and scene schema compliance, creates an immutable row in `experience_versions` with an incremental version number, and updates `experiences.current_version_id` atomically.
   - A composite foreign key constraint `FOREIGN KEY (current_version_id, id) REFERENCES experience_versions(id, experience_id)` guarantees that an experience can only reference its own published versions.
3. **Rollback Safety**:
   - Previous versions remain permanently in `experience_versions` for instant rollback or historical inspection.

## Consequences
- **Positive**: Complete draft isolation; zero risk of visitors observing half-edited scenes; audit trail of all published releases.
- **Negative**: Storage requirements for scene JSON scale with version history (mitigated by JSONB compression in PostgreSQL).
