'use client';

import React, { useState } from 'react';
import { 
  Building2, 
  Users, 
  FolderGit2, 
  Clock, 
  CheckCircle2, 
  Plus,
  ArrowRight,
  TrendingUp,
  FileText
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge } from '../common/StatusBadge';
import { CreateProposalModal } from './CreateProposalModal';
import { AnalyticsOverviewWidget, AnalyticsGaugeItem } from '../dashboard/AnalyticsOverviewWidget';
import { NotificationsPanelWidget, NoticeItem } from '../dashboard/NotificationsPanelWidget';
import { AssignmentsTrackerWidget, AssignmentProgressItem } from '../dashboard/AssignmentsTrackerWidget';
import { TodayTasksWidget, TodayTaskItem } from '../dashboard/TodayTasksWidget';
import { HighlightActionCard } from '../dashboard/HighlightActionCard';
import { WorkspaceIntroHeader } from '../dashboard/WorkspaceIntroHeader';
import { PARTNER_CHANGE_LABELS } from '../../lib/partner-changes';

interface PartnerDashboardProps {
  onNavigate: (tab: string) => void;
}

export const PartnerDashboard: React.FC<PartnerDashboardProps> = ({ onNavigate }) => {
  const { partners, programs, applications, currentUser, partnerWorkspaceLoading, partnerWorkspaceError } = useApp();
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);

  const currentOrg = partners.find(p => p.id === currentUser?.orgId);
  const orgPrograms = programs.filter(p => p.partnerId === currentOrg?.id);
  const orgProgramIds = orgPrograms.map(p => p.id);
  const orgParticipants = applications.filter(a => orgProgramIds.includes(a.programId));

  const isApprovedPartner = currentOrg?.status === 'approved';

  const waitingApplicants = orgParticipants.filter(app => ['submitted', 'under_review'].includes(app.status));
  const partnerTasks: TodayTaskItem[] = waitingApplicants.slice(0, 5).map(app => ({
    id: app.id, title: `Tinjau pendaftaran ${app.volunteerName}`, meta: `${app.programTitle} · ${app.volunteerEmail}`,
    assigneeInitial: app.volunteerName.slice(0, 1).toUpperCase(), isUrgent: false, isCompleted: false,
  }));
  const partnerProgress: AssignmentProgressItem[] = orgPrograms.map(program => ({
    id: program.id, title: `Kuota relawan · ${program.title}`,
    progress: program.targetQuota > 0 ? Math.min(100, Math.round(program.enrolledCount / program.targetQuota * 100)) : 0,
    isCoral: false,
  }));
  const totalQuota = orgPrograms.reduce((total, program) => total + program.targetQuota, 0);
  const acceptedCount = orgParticipants.filter(app => app.status === 'accepted').length;
  const partnerGauges: AnalyticsGaugeItem[] = [
    { id: 'quota', label: 'Kuota terisi', percentage: totalQuota ? Math.min(100, Math.round(orgParticipants.length / totalQuota * 100)) : 0, isCoral: false },
    { id: 'accepted', label: 'Pendaftar diterima', percentage: orgParticipants.length ? Math.round(acceptedCount / orgParticipants.length * 100) : 0, isCoral: true },
  ];
  const partnerNotices: NoticeItem[] = [
    ...(currentOrg ? [{ id: `org-${currentOrg.id}`, title: `Status kemitraan: ${currentOrg.status}`, description: currentOrg.reviewNotes || 'Status organisasi dari Supabase.', timeBadge: 'Status' }] : []),
    ...(waitingApplicants.length ? [{ id: 'pending-applicants', title: `${waitingApplicants.length} pendaftaran menunggu tinjauan`, description: 'Pendaftar untuk program organisasi Anda.', timeBadge: 'Perlu ditinjau' }] : []),
  ];

  return (
    <div className="space-y-6">
      {partnerWorkspaceLoading&&<div role="status" className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">Memuat data organisasi dan program…</div>}
      {partnerWorkspaceError&&<div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{partnerWorkspaceError}</div>}
      {/* Workspace Intro Header */}
      <WorkspaceIntroHeader
        eyebrow="PORTAL MITRA"
        title={currentOrg?.name || 'Organisasi Mitra PSA'}
        description={`PIC Resmi: ${currentOrg?.picName || currentUser?.name || 'Admin'} (${currentOrg?.picRole || 'Koordinator Kemitraan'}) · Sektor ${currentOrg?.sector || 'Sosial'}`}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('part-organization')}
              className="steel-button"
            >
              Profil Organisasi
            </button>
            {isApprovedPartner && (
              <button
                type="button"
                onClick={() => setIsProposalModalOpen(true)}
                className="navy-button"
              >
                + Ajukan Program Baru
              </button>
            )}
          </div>
        }
      />

      {currentOrg && (
        <div className={`rounded-2xl border p-4 ${
          currentOrg.status === 'approved' ? 'bg-emerald-50/80 border-emerald-200' :
          currentOrg.status === 'revision_required' ? 'bg-amber-50 border-amber-200' :
          currentOrg.status === 'rejected' ? 'bg-rose-50 border-rose-200' : 'bg-[#5C80B6]/5 border-[#5C80B6]/20'
        }`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              {currentOrg.status === 'approved' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" /> : <Clock size={18} className="mt-0.5 shrink-0 text-[#5C80B6]" />}
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0B2238]">
                  {currentOrg.status === 'approved' ? 'Kemitraan Organisasi Terverifikasi PSA'
                    : currentOrg.status === 'revision_required' ? 'Pengajuan Kemitraan Perlu Revisi'
                    : currentOrg.status === 'rejected' ? 'Pengajuan Kemitraan Ditolak'
                    : 'Pengajuan Kemitraan Sedang Diproses'}
                </p>
                <p className="text-xs text-slate-600">
                  {currentOrg.status === 'approved' ? 'Organisasi dapat mengajukan program dan menerima pendaftar setelah program dipublikasikan Admin PSA.'
                    : currentOrg.status === 'revision_required' ? 'Periksa catatan admin, perbaiki profil/dokumen, lalu kirim ulang.'
                    : currentOrg.status === 'rejected' ? 'Pengajuan tidak dapat dilanjutkan. Hubungi admin PSA untuk informasi lebih lanjut.'
                    : 'Tim admin PSA sedang meninjau kelengkapan dokumen dan profil organisasi Anda.'}
                </p>
                {currentOrg.reviewNotes && <p className="text-xs text-slate-700 whitespace-pre-wrap"><span className="font-semibold">Catatan admin:</span> {currentOrg.reviewNotes}</p>}
                {currentOrg.pendingChanges && <p className="text-xs text-slate-700"><span className="font-semibold">Menunggu persetujuan admin:</span> {Object.keys(currentOrg.pendingChanges).map(key => PARTNER_CHANGE_LABELS[key] || key).join(', ')}</p>}
              </div>
            </div>
            <div className="shrink-0"><StatusBadge status={currentOrg.status} size="sm" /></div>
          </div>
        </div>
      )}

      {/* 3 Modular Feature Highlights Grid (from style.html) */}

      {/* Main 2-Column Dashboard Grid */}
      <div className="dashboard-grid">
        {/* Left Column (Minmax 1.6fr) */}
        <div className="stack">
          {/* Progress across partner projects */}
          <AssignmentsTrackerWidget
            title="Linimasa & Progres Program"
            subtitle="Pemenuhan kuota relawan dan capaian implementasi lapangan"
            timeframeBadge="Data saat ini"
            items={partnerProgress}
          />

          {/* Today's Tasks */}
          <TodayTasksWidget
            key={partnerTasks.map(task => task.id).join()}
            title="Agenda Koordinasi & Tugas Hari Ini"
            initialTasks={partnerTasks}
            timeframeBadge="Tinjauan pendaftar"
          />

          {/* Program Kolaborasi Aktif Milik Mitra */}
          <section className="card panel" aria-labelledby="partner-programs-heading">
            <div className="panel-head">
              <div>
                <h2 id="partner-programs-heading" className="text-base font-extrabold text-[#0F172A]">
                  Daftar Program Kolaborasi Organisasi
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {orgPrograms.length} program terdaftar di platform PSA
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('part-programs')}
                className="text-button"
              >
                Kelola program &rarr;
              </button>
            </div>

            {orgPrograms.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B]">
                Belum ada program yang diajukan. Klik tombol di atas untuk mengajukan proposal pertama Anda.
              </div>
            ) : (
              <div className="space-y-3">
                {orgPrograms.map((prg) => {
                  const applicantsCount = applications.filter(a => a.programId === prg.id).length;
                  return (
                    <div
                      key={prg.id}
                      className="p-4 rounded-2xl bg-slate-50/70 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-sm text-[#0F172A]">{prg.title}</span>
                          <StatusBadge status={prg.proposalStatus} size="sm" />
                          <StatusBadge status={prg.publishedStatus} size="sm" />
                        </div>
                        <p className="text-xs text-[#64748B]">
                          Kategori: <strong className="text-[#0F172A]">{prg.category}</strong> · Lokasi: {prg.city || 'Online'} · Mulai: {prg.startDate}
                        </p>
                        {prg.proposalStatus === 'revision_required' && prg.reviewNotes && (
                          <p className="text-xs text-amber-700">Catatan revisi: {prg.reviewNotes}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-mono font-bold text-[#0F172A] bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                          {applicantsCount} / {prg.targetQuota > 0 ? prg.targetQuota : 'Tidak dibatasi'} Relawan
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('part-participants')}
                          className="px-3 py-1.5 text-xs font-bold text-[#5C80B6] hover:text-[#0B2238] border border-slate-200 hover:border-slate-300 rounded-xl transition-colors cursor-pointer bg-white"
                        >
                          Lihat Peserta
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column (Stack) */}
        <div className="stack">
          {/* Notifications Panel */}
          <NotificationsPanelWidget
            key={partnerNotices.map(notice => notice.title).join()}
            initialNotices={partnerNotices}
            onNoticeClick={() => onNavigate('part-participants')}
          />
{/* Circular Analytics Overview */}
          <AnalyticsOverviewWidget
            title="Efektivitas Perekrutan Relawan"
            items={partnerGauges}
          />

          {/* Premium Callout Card */}
          <HighlightActionCard
            eyebrow="LEBIH BANYAK DAMPAK"
            title="Kolaborasi Berkelanjutan PSA"
            description="Pantau proposal dan pendaftaran pada program yang terhubung ke organisasi Anda."
            buttonText="Pelajari Panduan Mitra"
            onButtonClick={() => onNavigate('part-organization')}
          />
        </div>
      </div>

      {/* Modal Buat Proposal Program */}
      <CreateProposalModal
        isOpen={isProposalModalOpen}
        onClose={() => setIsProposalModalOpen(false)}
        onSuccess={() => setIsProposalModalOpen(false)}
      />
    </div>
  );
};
