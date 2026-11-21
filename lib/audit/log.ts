import type { SupabaseClient } from '@supabase/supabase-js';

export type AuditEntityType = 'partnership' | 'proposal' | 'application' | 'program' | 'user';

export type AuditEntry = {
  actorId?: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: AuditEntityType;
  entityId: string;
  details: string;
  timestamp?: string;
};

export function recordAuditLog(db: SupabaseClient, entry: AuditEntry) {
  return db.from('audit_logs').insert({
    id: crypto.randomUUID(),
    timestamp: entry.timestamp || new Date().toISOString(),
    actor_id: entry.actorId || null,
    actor_name: entry.actorName,
    actor_role: entry.actorRole,
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId,
    details: entry.details,
  });
}
