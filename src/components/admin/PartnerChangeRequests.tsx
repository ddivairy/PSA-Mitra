'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { PARTNER_CHANGE_LABELS } from '../../lib/partner-changes';
import type { PartnerOrganization } from '../../types';
import { Modal } from '../common/Modal';
import { Button } from '../ui/Button';

function currentValue(partner: PartnerOrganization, key: string) {
  const values: Record<string, string> = {
    name: partner.name, sector: partner.sector, address: partner.address,
    pic_name: partner.picName, pic_role: partner.picRole, pic_phone: partner.picPhone,
  };
  return values[key] || '-';
}

export function PartnerChangeRequests({ onDecided }: { onDecided: () => Promise<void> }) {
  const { partners, refreshAdminWorkspace } = useApp();
  const [rejecting, setRejecting] = useState<PartnerOrganization | null>(null);
  const [notes, setNotes] = useState('');
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const requests = partners.filter(partner => partner.pendingChanges && Object.keys(partner.pendingChanges).length > 0);

  const decide = async (partner: PartnerOrganization, decision: 'approve' | 'reject') => {
    setBusyId(partner.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/partners/${encodeURIComponent(partner.id)}/changes`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, changes: partner.pendingChanges, notes: decision === 'reject' ? notes.trim() : '' }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Keputusan gagal disimpan.');
      setFeedback({
        ok: result.accountSynced !== false,
        text: decision === 'reject' ? `Perubahan data ${partner.name} ditolak.`
          : result.accountSynced === false ? 'Data organisasi diperbarui, tetapi nama atau nomor di akun login PIC belum ikut berubah.'
          : `Perubahan data ${partner.name} sudah berlaku.`,
      });
      setRejecting(null);
      setNotes('');
    } catch (error) {
      setFeedback({ ok: false, text: error instanceof Error ? error.message : 'Keputusan gagal disimpan.' });
    } finally {
      await Promise.all([refreshAdminWorkspace(), onDecided()]);
      setBusyId('');
    }
  };

  if (!requests.length && !feedback) return null;
  return (
    <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5" aria-labelledby="partner-changes-heading">
      <h2 id="partner-changes-heading" className="text-sm font-bold text-slate-900">Permintaan perubahan data mitra ({requests.length})</h2>
      {feedback && <p role={feedback.ok ? 'status' : 'alert'} className={`text-sm ${feedback.ok ? 'text-emerald-800' : 'text-rose-700'}`}>{feedback.text}</p>}
      {requests.map(partner => (
        <article key={partner.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="text-sm font-bold text-slate-900">{partner.name}</h3>
          <dl className="space-y-2 text-sm">
            {Object.entries(partner.pendingChanges || {}).map(([key, value]) => (
              <div key={key}>
                <dt className="text-xs text-slate-500">{PARTNER_CHANGE_LABELS[key] || key}</dt>
                <dd className="break-words text-slate-900"><span className="text-slate-500 line-through">{currentValue(partner, key)}</span> <span aria-hidden="true">→</span> <strong>{value}</strong></dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" loading={busyId === partner.id} disabled={!!busyId} onClick={() => void decide(partner, 'approve')}>Setujui perubahan</Button>
            <Button variant="secondary" size="sm" disabled={!!busyId} onClick={() => { setNotes(''); setFeedback(null); setRejecting(partner); }}>Tolak</Button>
          </div>
        </article>
      ))}
      <Modal isOpen={!!rejecting} onClose={() => { if (!busyId) setRejecting(null); }} title="Tolak perubahan data" subtitle={rejecting?.name} maxWidth="lg">
        <div className="space-y-4">
          <label className="block text-sm font-semibold text-slate-800">Alasan penolakan
            <textarea className="public-input mt-2 min-h-[96px] w-full" value={notes} maxLength={4000} onChange={event => setNotes(event.target.value)} />
          </label>
          <p className="text-xs text-slate-500">Alasan ini dikirim ke mitra.</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" disabled={!!busyId} onClick={() => setRejecting(null)}>Batal</Button>
            <Button variant="danger" loading={!!busyId} disabled={!notes.trim()} onClick={() => { if (rejecting) void decide(rejecting, 'reject'); }}>Tolak perubahan</Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
