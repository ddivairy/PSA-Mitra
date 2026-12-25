import type { SupabaseClient } from '@supabase/supabase-js';

type Notice = { title: string; message: string; linkType: 'application' | 'partnership' | 'proposal' };

async function insertFor(db: SupabaseClient, recipientIds: string[], notice: Notice) {
  if (!recipientIds.length) return;
  const { error } = await db.from('notifications').insert(recipientIds.map((recipientId) => ({
    id: crypto.randomUUID(), recipient_user_id: recipientId,
    title: notice.title, message: notice.message, link_type: notice.linkType, read: false,
  })));
  if (error) console.error('[notifications] insert failed', error.code || 'unknown');
}

export async function notifyAdmins(db: SupabaseClient, notice: Notice) {
  const { data, error } = await db.from('users').select('id').in('role', ['admin', 'super_admin']);
  if (error) console.error('[notifications] admin lookup failed', error.code || 'unknown');
  await insertFor(db, (data || []).map((admin) => admin.id), notice);
}

export async function notifyPartner(db: SupabaseClient, partnerId: string, notice: Notice) {
  const { data, error } = await db.from('partner_organizations').select('user_id').eq('id', partnerId).maybeSingle();
  if (error) console.error('[notifications] partner lookup failed', error.code || 'unknown');
  await insertFor(db, data?.user_id ? [data.user_id] : [], notice);
}
