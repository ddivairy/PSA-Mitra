import { requirePartnerSession } from '@/lib/supabase/server-partner';
import { recordAuditLog } from '@/lib/audit/log';
import {
  canPartnerEditProposal,
  getPartnerProposalStatusAfterSave,
  isPartnerProgramOwner,
  validatePartnerProgramPayload,
} from '@/lib/program/partner-validation.mjs';

export const runtime = 'nodejs';

function sanitizeProgram(program: Record<string, any>) {
  return program;
}

export async function GET() {
  const auth = await requirePartnerSession();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });

  if (!auth.orgId) return Response.json({ programs: [] });
  const { data, error } = await auth.db
    .from('programs')
    .select('*')
    .eq('partner_id', auth.orgId)
    .order('created_at', { ascending: false });
  if (error) return Response.json({ error: 'Gagal memuat program organisasi.' }, { status: 500 });
  return Response.json({ programs: (data || []).map(sanitizeProgram) });
}

export async function POST(request: Request) {
  const auth = await requirePartnerSession();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });

  if (!auth.orgId) {
    return Response.json({ error: 'Data organisasi mitra tidak ditemukan.' }, { status: 403 });
  }

  let body: Record<string, any>;
  try { body = await request.json(); } catch { return Response.json({ error: 'Format data tidak valid.' }, { status: 400 }); }

  const validation = validatePartnerProgramPayload(body, {
    orgId: auth.orgId,
    today: new Date().toISOString().slice(0, 10),
  });
  if (!validation.ok) return Response.json({ error: validation.error }, { status: 400 });

  const { data: existingPrograms } = await auth.db.from('programs').select('id').eq('partner_id', auth.orgId);
  const id = `${auth.orgId}-p${(existingPrograms?.length || 0) + 1}-${Date.now()}`;
  const proposalStatus = getPartnerProposalStatusAfterSave('draft', validation.saveAs);

  const { data: program, error: insertError } = await auth.db
    .from('programs')
    .insert({
      id,
      partner_id: auth.orgId,
      partner_name: auth.orgName,
      ...validation.data,
      enrolled_count: 0,
      proposal_status: proposalStatus,
      published_status: 'draft',
      execution_status: 'planned',
      history: [{
        timestamp: new Date().toISOString(),
        actor: auth.profile.name || auth.user.email || 'Mitra',
        action: proposalStatus === 'draft' ? 'Proposal Disimpan sebagai Draf' : 'Proposal Diajukan',
        details: proposalStatus === 'draft' ? 'Mitra menyimpan draf proposal program.' : 'Mitra mengirim proposal untuk ditinjau admin PSA.',
      }],
      created_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (insertError || !program) {
    console.error('Error inserting program proposal:', insertError);
    return Response.json({ error: 'Gagal menyimpan proposal program ke database.' }, { status: 500 });
  }

  const auditAction = proposalStatus === 'draft' ? 'PROPOSAL_DRAFT_SAVED' : 'PROPOSAL_SUBMITTED';
  const auditResult = await recordAuditLog(auth.db, {
    actorName: auth.profile.name || auth.user.email || 'Mitra',
    actorRole: 'partner',
    action: auditAction,
    entityType: 'proposal',
    entityId: id,
    details: proposalStatus === 'draft'
      ? `Mitra ${auth.orgName} menyimpan draf program: ${validation.data.title}`
      : `Mitra ${auth.orgName} mengajukan proposal program: ${validation.data.title}`,
  });
  if (auditResult.error) console.error('Failed to write proposal audit log:', auditResult.error.message);

  if (proposalStatus === 'submitted') {
    const { data: admins } = await auth.db.from('users').select('id').in('role', ['admin', 'super_admin']);
    if (admins?.length) {
      const notifications = admins.map((admin) => ({
        id: crypto.randomUUID(),
        recipient_user_id: admin.id,
        title: 'Proposal Program Baru',
        message: `Mitra "${auth.orgName}" mengajukan proposal program: "${validation.data.title}".`,
        link_type: 'proposal',
        link_id: id,
        read: false,
        created_at: new Date().toISOString(),
      }));
      await auth.db.from('notifications').insert(notifications);
    }
  }

  return Response.json({ success: true, program }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requirePartnerSession();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  if (!auth.orgId) return Response.json({ error: 'Data organisasi mitra tidak ditemukan.' }, { status: 403 });

  let body: Record<string, any>;
  try { body = await request.json(); } catch { return Response.json({ error: 'Format perubahan proposal tidak valid.' }, { status: 400 }); }

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  if (!id) return Response.json({ error: 'Proposal tidak ditemukan.' }, { status: 404 });

  const { data: existing, error: readError } = await auth.db
    .from('programs')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (readError) return Response.json({ error: 'Proposal gagal dimuat.' }, { status: 500 });
  if (!existing || !isPartnerProgramOwner(existing.partner_id, auth.orgId)) {
    return Response.json({ error: 'Proposal tidak ditemukan pada organisasi Anda.' }, { status: 404 });
  }
  if (!canPartnerEditProposal(existing.proposal_status)) {
    return Response.json({ error: 'Proposal hanya dapat diedit saat berstatus draf atau perlu revisi.' }, { status: 409 });
  }

  const validation = validatePartnerProgramPayload(body, {
    orgId: auth.orgId,
    today: new Date().toISOString().slice(0, 10),
    minQuota: Number(existing.enrolled_count || 0),
  });
  if (!validation.ok) return Response.json({ error: validation.error }, { status: 400 });

  const nextStatus = getPartnerProposalStatusAfterSave(existing.proposal_status, validation.saveAs);
  const now = new Date().toISOString();
  const history = Array.isArray(existing.history) ? existing.history : [];
  const actionLabel = nextStatus === 'submitted'
    ? (existing.proposal_status === 'revision_required' ? 'Proposal Dikirim Ulang' : 'Proposal Diajukan')
    : 'Draf Proposal Diperbarui';

  const { data: program, error } = await auth.db
    .from('programs')
    .update({
      ...validation.data,
      proposal_status: nextStatus,
      review_notes: nextStatus === 'submitted' ? null : existing.review_notes,
      history: [...history, {
        timestamp: now,
        actor: auth.profile.name || auth.user.email || 'Mitra',
        action: actionLabel,
        details: nextStatus === 'submitted'
          ? 'Mitra memperbarui dan mengirim proposal untuk ditinjau admin PSA.'
          : 'Mitra menyimpan perubahan draf proposal.',
      }],
    })
    .eq('id', id)
    .eq('partner_id', auth.orgId)
    .in('proposal_status', ['draft', 'revision_required'])
    .select('*')
    .maybeSingle();

  if (error) return Response.json({ error: 'Perubahan proposal gagal disimpan.' }, { status: 500 });
  if (!program) return Response.json({ error: 'Status proposal berubah. Muat ulang halaman sebelum mengedit.' }, { status: 409 });

  const auditAction = nextStatus === 'submitted'
    ? (existing.proposal_status === 'revision_required' ? 'PROPOSAL_RESUBMITTED' : 'PROPOSAL_SUBMITTED')
    : 'PROPOSAL_DRAFT_UPDATED';
  const auditResult = await recordAuditLog(auth.db, {
    actorName: auth.profile.name || auth.user.email || 'Mitra',
    actorRole: 'partner',
    action: auditAction,
    entityType: 'proposal',
    entityId: id,
    details: nextStatus === 'submitted'
      ? `Mitra ${auth.orgName} mengirim proposal "${validation.data.title}" untuk review.`
      : `Mitra ${auth.orgName} menyimpan perubahan draf "${validation.data.title}".`,
  });
  if (auditResult.error) console.error('Failed to write proposal edit audit log:', auditResult.error.message);

  if (nextStatus === 'submitted') {
    const { data: admins } = await auth.db.from('users').select('id').in('role', ['admin', 'super_admin']);
    if (admins?.length) {
      const notifications = admins.map((admin) => ({
        id: crypto.randomUUID(),
        recipient_user_id: admin.id,
        title: existing.proposal_status === 'revision_required' ? 'Proposal Program Dikirim Ulang' : 'Proposal Program Diajukan',
        message: `Mitra "${auth.orgName}" mengirim proposal: "${validation.data.title}".`,
        link_type: 'proposal',
        link_id: id,
        read: false,
        created_at: new Date().toISOString(),
      }));
      await auth.db.from('notifications').insert(notifications);
    }
  }

  return Response.json({ success: true, program });
}