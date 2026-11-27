# Operational Runbook & Incident Response Guide

This document defines standard operating procedures, disaster recovery protocols, incident response playbooks, and diagnostic checklists for platform engineers and site reliability engineers (SRE).

---

## 1. Service Monitoring & Telemetry

### 1.1 Core Health Endpoints
- **API Server:** `GET https://api.yourdomain.com/health`
  - Payload checks: `status: "ok"`, `uptimeSeconds`, `memory.heapUsedMb`, and `supabase.reachable: true`.
  - Trigger Alert: If status is `"degraded"` or response code != 200 for 2 consecutive minutes.
- **Multiplayer Server:** `GET https://multiplayer.yourdomain.com/health`
  - Payload checks: `status: "ok"`, `activeRooms`, `totalPlayers`.
  - Trigger Alert: If WebSocket handshake fails or health check does not respond within 3 seconds.

### 1.2 Log Inspection
```bash
# API container live logs
docker logs -f --tail 100 experience-api

# Multiplayer server live logs
docker logs -f --tail 100 experience-multiplayer
```

---

## 2. Disaster Recovery & Database Backup/Restore

### 2.1 Scheduled Backup Verification
Supabase automated backups run daily at 00:00 UTC with point-in-time recovery (PITR) enabled.

### 2.2 Manual On-Demand PostgreSQL Backup
To create an immediate point-in-time snapshot before running major database schema migrations:
```bash
# Dump complete schema and data with compression
pg_dump -h db.yourproject.supabase.co -U postgres -d postgres -F c -b -v -f "museum_backup_$(date +%Y%m%d_%H%M%S).dump"
```

### 2.3 Full Database Restoration Procedure
In the event of catastrophic data corruption:
```bash
# 1. Place API in maintenance mode
export MAINTENANCE_MODE=true

# 2. Restore PostgreSQL state from verified dump
pg_restore -h db.yourproject.supabase.co -U postgres -d postgres -v --clean --if-exists "museum_backup_YYYYMMDD_HHMMSS.dump"

# 3. Verify RLS policies are enabled across all 16 tables
psql -h db.yourproject.supabase.co -U postgres -d postgres -c "
  SELECT tablename, rowsecurity 
  FROM pg_tables 
  WHERE schemaname = 'public';
"

# 4. Take API out of maintenance mode
export MAINTENANCE_MODE=false
```

---

## 3. Security Incident Response Playbooks

### Playbook 3.1: Brute-Force Invitation Attacks
- **Symptom:** High volume of 404 or 429 errors on `/api/v1/invitations/validate`.
- **Automated Mitigation:**
  - `invitationRateLimiter` enforces strict cap of 30 attempts per minute per IP.
  - Exceeded requests receive `HTTP 429 Too Many Requests` with `Retry-After: 60`.
- **Manual IP Blacklisting:**
  ```bash
  # If distributed attack, block IP CIDR at Cloudflare / Edge WAF level:
  # Cloudflare Dashboard > Security > WAF > IP Access Rules > Block
  ```

### Playbook 3.2: Urgent Content Moderation & Takedown
When abusive or illicit media is reported:
1. Identify `experience_id` from user report in table `reports_and_moderation`:
   ```sql
   SELECT id, experience_id, reported_user_id, report_type, description, status 
   FROM reports_and_moderation 
   WHERE status = 'pending' 
   ORDER BY created_at DESC LIMIT 10;
   ```
2. Unpublish / quarantine the experience immediately:
   ```sql
   UPDATE experiences 
   SET status = 'archived' 
   WHERE id = '<EXPERIENCE_UUID>';
   ```
3. Revoke all active invitation codes:
   ```sql
   UPDATE invitations 
   SET status = 'revoked' 
   WHERE experience_id = '<EXPERIENCE_UUID>';
   ```
4. Block offending user account:
   ```sql
   -- Ban user auth session
   UPDATE auth.users 
   SET banned_until = now() + interval '90 days' 
   WHERE id = '<OFFENDING_USER_ID>';
   ```

---

## 4. Multiplayer Room Performance Triage

### Playbook 4.1: High WebSocket Latency (> 50ms)
1. Run diagnostic benchmark from bastion host:
   ```bash
   bun run apps/multiplayer/src/scripts/loadTest.ts --url=ws://localhost:2567/experiences/test
   ```
2. Check CPU and event-loop lag:
   - If CPU > 85%, scale horizontal instances with Redis presence adapter.
   - Verify tick interval delta: Server broadcasts at 20Hz (~50ms ticks). If tick period exceeds 75ms, inspect room memory.

### Playbook 4.2: Stale Room Memory Leak
- `pruneEmptyRoom` automatically disposes empty rooms when zero clients remain.
- To inspect active rooms:
  ```bash
  curl http://localhost:2567/health
  # Returns: {"status":"ok","uptime":...,"activeRooms":2,"totalPlayers":5}
  ```

---

## 5. Emergency Rollback Procedures

### API / Frontend Rollback
- **Frontend (Vercel):** Instant Rollback to previous deployment hash in Vercel dashboard (`Deployments > [Select Prior] > Promote to Production`).
- **Containers (Docker / Fly):**
  ```bash
  fly deploy --image experience-api:v1.0.0
  fly deploy --image experience-multiplayer:v1.0.0
  ```
