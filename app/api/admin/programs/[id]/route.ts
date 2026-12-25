import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { recordAuditLog } from '@/lib/audit/log';
import { notifyPartner } from '@/lib/notifications/create';
import { validateAdminProgramPatch } from '@/lib/program/admin-validation.mjs';

export const runtime = 'nodejs';
const DECISION_LABELS: Record<string, string> = {
  under_review: 'sedang ditinjau', revision_required: 'perlu revisi', approved: 'disetujui', rejected: 'ditolak',
};
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: 'Data perubahan program tidak valid.' }, { status: 400 }); }
  const { id } = await params;

  const { data: existing, error: readError } = await auth.db.from('programs')
    .select('id,title,partner_id,partner_name,proposal_status,published_status,execution_status,start_date,end_date,deadline,category,summary,description,objectives,format,province,city,address,schedule,target_quota,requirements,accessibility_info,pic_name,pic_contact,image')
    .eq('id', id).maybeSingle();
  if (readError || !existing) return Response.json({ error: 'Program tidak ditemukan.' }, { status: 404 });

  const validation = validateAdminProgramPatch(input, existing);
  if (!validation.ok) return Response.json({ error: validation.error }, { status: 400 });
  const { notes, proposalStatus, publicationStatus, executionStatus, detailData, hasDetailPatch } = validation as any;

  if (executionStatus) {
    if (executionStatus !== 'completed' && executionStatus !== 'canceled') {
      return Response.json({ error: 'Status pelaksanaan final tidak valid.' }, { status: 400 });
    }
    if (existing.proposal_status !== 'approved' || !['published', 'closed'].includes(existing.published_status) || (executionStatus === 'completed' && existing.execution_status !== 'pending_completion')) {
      return Response.json({ error: 'Program harus sudah terbit; penyelesaian hanya dapat dikonfirmasi setelah mitra mengirim permintaan penyelesaian.' }, { status: 409 });
    }
    const { data, error } = await auth.db.rpc('finalize_program_execution', {
      p_program_id: id, p_status: executionStatus, p_notes: notes,
      p_user_id: auth.user.id, p_actor_name: auth.user.user_metadata?.name || auth.user.email || 'Admin PSA',
    });
    if (error) {
      console.error('Admin program finalization failed:', error.message);
      if (error.message.includes('reports_not_complete')) return Response.json({ error: 'Setujui dulu laporan terbaru. Program belum bisa selesai selama ada laporan yang menunggu review atau revisi.' }, { status: 409 });
      if (error.message.includes('program_is_final')) return Response.json({ error: 'Program ini sudah selesai atau dibatalkan.' }, { status: 409 });
      return Response.json({ error: 'Penyelesaian status pelaksanaan gagal divalidasi.' }, { status: 409 });
    }
    await notifyPartner(auth.db, existing.partner_id, {
      title: executionStatus === 'completed' ? `Program Selesai: ${existing.title}` : `Program Dibatalkan: ${existing.title}`,
      message: `Admin PSA menetapkan program ini ${executionStatus === 'completed' ? 'selesai' : 'dibatalkan'}.${notes ? ` Catatan: ${notes}` : ''}`,
      linkType: 'proposal',
    });
    return Response.json({ program: data });
  }

  const changes: Record<string, unknown> = {};
  if (detailData) Object.assign(changes, detailData);
  if (proposalStatus) {
    changes.proposal_status = proposalStatus;
    changes.review_notes = notes || null;
    if (['revision_required', 'rejected'].includes(proposalStatus) && (publicationStatus ? publicationStatus === 'published' : existing.published_status === 'published')) {
      changes.published_status = 'closed';
    }
  }
  if (publicationStatus) changes.published_status = publicationStatus;

  let updateQuery = auth.db.from('programs').update(changes).eq('id', id);
  if (proposalStatus) updateQuery = updateQuery.eq('proposal_status', existing.proposal_status);
  if (publicationStatus) updateQuery = updateQuery.eq('published_status', existing.published_status);
  const { data: program, error } = await updateQuery.select('*').maybeSingle();
  if (error) return Response.json({ error: 'Gagal menyimpan perubahan program.' }, { status: 500 });
  if (!program) return Response.json({ error: 'Status program berubah oleh admin lain. Muat ulang sebelum menyimpan keputusan.' }, { status: 409 });

  const actorName = auth.user.user_metadata?.name || auth.user.email || 'Admin PSA';
  const timestamp = new Date().toISOString();
  const audits = [];
  if (hasDetailPatch) {
    audits.push(recordAuditLog(auth.db, {
      actorId: auth.user.id, actorName, actorRole: 'admin', action: 'PROGRAM_DETAILS_UPDATED',
      entityType: 'program', entityId: id, details: `Detail program diperbarui: ${existing.title}`, timestamp,
    }));
  }
  if (proposalStatus) {
    audits.push(recordAuditLog(auth.db, {
      actorId: auth.user.id, actorName, actorRole: 'admin', action: `PROPOSAL_${proposalStatus.toUpperCase()}`,
      entityType: 'proposal', entityId: id, details: `Status proposal ${proposalStatus}. Catatan: ${notes || '-'}`, timestamp,
    }));
  }
  if (publicationStatus) {
    audits.push(recordAuditLog(auth.db, {
      actorId: auth.user.id, actorName, actorRole: 'admin', action: 'PROGRAM_PUBLICATION_UPDATED',
      entityType: 'program', entityId: id, details: `Status publikasi diubah menjadi ${publicationStatus}`, timestamp,
    }));
  }
  const auditResults = await Promise.all(audits);
  auditResults.forEach((r) => { if (r?.error) console.error('Failed to save admin program audit log:', r.error.message); });

  if (proposalStatus) {
    await notifyPartner(auth.db, existing.partner_id, {
      title: `Review Proposal: ${existing.title}`,
      message: `Keputusan PSA: ${DECISION_LABELS[proposalStatus] || proposalStatus}.${notes ? ` Catatan: ${notes}` : ''}`,
      linkType: 'proposal',
    });
  }

  return Response.json({ program });
}
