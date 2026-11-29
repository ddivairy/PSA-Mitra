'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, History, Search, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { Button, EmptyState, ErrorState, Skeleton, TextField, useToast } from '../ui';

const roleLabels: Record<UserRole, string> = {
  public: 'Publik', volunteer: 'Relawan', partner: 'Mitra', admin: 'Admin PSA',
  magang: 'Magang', staf_internal: 'Staf Internal', super_admin: 'Super Admin',
};
const ASSIGNABLE: UserRole[] = ['staf_internal', 'magang', 'admin'];
const numberFormatter = new Intl.NumberFormat('id-ID');

type AuditLogRow = { id: string; timestamp: string; actorName: string; actorRole: string; action: string; entityType: string; entityId: string; details: string };
type UserRow = { id: string; name: string; email: string; role: UserRole; verified: boolean; orgId?: string; createdAt?: string };

export const AdminUsersActivity: React.FC = () => {
  const { notifications, currentUser, markNotificationsAsRead, role } = useApp();
  const { toast } = useToast();
  const isSuperAdmin = role === 'super_admin';

  const [users, setUsers] = useState<UserRow[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [savingRoleId, setSavingRoleId] = useState('');

  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [logQuery, setLogQuery] = useState('');
  const [logAction, setLogAction] = useState('');
  const [logEntity, setLogEntity] = useState('');
  const [logRole, setLogRole] = useState('');
  const [logOffset, setLogOffset] = useState(0);
  const [logTotal, setLogTotal] = useState(0);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);
  const [notificationFilter, setNotificationFilter] = useState<'all' | 'unread'>('all');
  const logLimit = 20;

  const loadUsers = useCallback(async () => {
    setUsersLoading(true); setUsersError('');
    try {
      const params = new URLSearchParams({ q: userSearch, limit: '100' });
      if (roleFilter) params.set('role', roleFilter);
      const res = await fetch(`/api/admin/users?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat pengguna.');
      setUsers(data.users || []);
    } catch (e) { setUsersError(e instanceof Error ? e.message : 'Gagal memuat pengguna.'); }
    finally { setUsersLoading(false); }
  }, [userSearch, roleFilter]);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true); setLogsError('');
    try {
      const params = new URLSearchParams({ q: logQuery, action: logAction, entityType: logEntity, actorRole: logRole, limit: String(logLimit), offset: String(logOffset) });
      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat audit log.');
      setLogs(data.logs || []); setLogTotal(data.total || 0);
    } catch (e) { setLogsError(e instanceof Error ? e.message : 'Gagal memuat audit log.'); }
    finally { setLogsLoading(false); }
  }, [logQuery, logAction, logEntity, logRole, logOffset]);

  useEffect(() => { void loadUsers(); }, [loadUsers]);
  useEffect(() => { void loadLogs(); }, [loadLogs]);

  const handleRoleChange = async (userId: string, nextRole: UserRole) => {
    if (!isSuperAdmin) return;
    setSavingRoleId(userId);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah role.');
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: nextRole } : u));
      toast({ tone: 'success', title: 'Role diperbarui', message: 'Role disinkronkan. Pengguna perlu login ulang agar sesi baru berlaku.' });
      void loadLogs();
    } catch (e) { toast({ tone: 'error', title: 'Gagal', message: e instanceof Error ? e.message : 'Gagal mengubah role.' }); }
    finally { setSavingRoleId(''); }
  };

  const visibleNotifications = useMemo(() => {
    const filtered = notifications.filter(n => notificationFilter === 'all' || !n.read);
    return [...filtered].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [notifications, notificationFilter]);
  const ownUnreadCount = notifications.filter(n => n.recipientUserId === currentUser?.id && !n.read).length;

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-blue-600">Administrasi platform</p>
        <h1 className="text-2xl font-bold text-slate-900">Users &amp; Activity</h1>
        <p className="mt-1 text-xs text-slate-500">Kelola role internal, pantau notifikasi, dan audit aktivitas. Data sensitif tidak ditampilkan mentah.</p>
      </header>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2"><Users size={17} className="text-blue-600" aria-hidden="true" /><div>
            <h2 className="text-sm font-bold text-slate-900">Pengguna &amp; Role</h2>
            <p className="text-[11px] text-slate-500">{isSuperAdmin ? 'Super admin dapat mengubah role internal.' : 'Hanya super admin yang dapat mengubah role.'}</p>
          </div></div>
          <div className="flex flex-wrap gap-2">
            <input value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder="Cari nama/email..." aria-label="Cari pengguna" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} aria-label="Filter role" className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
              <option value="">Semua role</option>
              {Object.entries(roleLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <Button variant="secondary" size="sm" onClick={() => void loadUsers()}>Muat ulang</Button>
          </div>
        </div>
        {isSuperAdmin && <div className="border-b border-amber-100 bg-amber-50 px-4 py-2 text-[11px] text-amber-800">Aturan: tidak bisa ubah role sendiri, tidak bisa ubah/turunkan super_admin, akun partner hanya lewat alur pengajuan. Setelah perubahan role, pengguna harus login ulang.</div>}
        {usersLoading ? <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div> : usersError ? <div className="p-4"><ErrorState description={usersError} onRetry={() => void loadUsers()} /></div> : users.length === 0 ? <div className="p-4"><EmptyState title="Tidak ada pengguna" description="Coba ubah pencarian atau filter role." /></div> : (
          <div className="max-h-[28rem] overflow-auto"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-2.5">Pengguna</th><th className="px-4 py-2.5">Role</th><th className="px-4 py-2.5">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">
            {users.map(u => {
              const canEdit = isSuperAdmin && u.id !== currentUser?.id && u.role !== 'super_admin' && u.role !== 'partner';
              return <tr key={u.id}><td className="px-4 py-3"><p className="font-semibold text-slate-800">{u.name}</p><p className="text-[11px] text-slate-500">{u.email}</p></td><td className="px-4 py-3"><span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">{roleLabels[u.role]}</span></td><td className="px-4 py-3">
                {canEdit ? <div className="flex items-center gap-2"><select defaultValue={u.role} disabled={savingRoleId === u.id} onChange={e => void handleRoleChange(u.id, e.target.value as UserRole)} aria-label={`Ubah role ${u.name}`} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs disabled:opacity-50">{ASSIGNABLE.map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}</select>{savingRoleId === u.id && <span className="text-[11px] text-slate-500">Menyimpan...</span>}</div>
                  : <span className="text-[11px] text-slate-500">{u.id === currentUser?.id ? 'Akun sendiri' : u.role === 'partner' ? 'Lewat alur mitra' : u.role === 'super_admin' ? 'Dilindungi' : 'Lihat saja'}</span>}
              </td></tr>;
            })}
          </tbody></table></div>
        )}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-200 p-4"><ShieldCheck size={17} className="text-emerald-600" aria-hidden="true" /><div><h2 className="text-sm font-bold text-slate-900">Hak akses per role</h2><p className="text-[11px] text-slate-500">Ringkasan cakupan akses.</p></div></div>
          <div className="space-y-3 p-4 text-xs text-slate-600">
            <p><span className="font-semibold text-slate-800">Super Admin:</span> Kelola role internal, audit log, semua kemampuan admin.</p>
            <p><span className="font-semibold text-slate-800">Admin PSA:</span> Verifikasi mitra, program, peserta, analytics, audit.</p>
            <p><span className="font-semibold text-slate-800">Staf Internal/Magang:</span> Akses modul internal sesuai kebijakan; role dikelola super admin.</p>
            <p><span className="font-semibold text-slate-800">Mitra/Relawan:</span> Akses portal masing-masing.</p>
          </div>
        </article>

        <article aria-labelledby="notifications-heading" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2"><Bell size={17} className="text-amber-600" aria-hidden="true" /><div><h2 id="notifications-heading" className="text-sm font-bold text-slate-900">Notifikasi</h2><p className="text-[11px] text-slate-500">{numberFormatter.format(notifications.length)} notifikasi</p></div></div>
            <div className="flex gap-2"><select value={notificationFilter} onChange={e => setNotificationFilter(e.target.value as 'all' | 'unread')} className="rounded-lg border border-slate-300 px-3 py-2 text-xs"><option value="all">Semua</option><option value="unread">Belum dibaca</option></select>
              <Button variant="secondary" size="sm" onClick={markNotificationsAsRead} disabled={ownUnreadCount === 0}><CheckCheck size={14} /> Tandai dibaca</Button></div>
          </div>
          <div className="max-h-72 divide-y divide-slate-100 overflow-auto">{visibleNotifications.length ? visibleNotifications.map(n => <article key={n.id} className="px-4 py-3"><div className="flex items-baseline justify-between gap-2"><h3 className="text-xs font-bold text-slate-800">{n.title}</h3><time className="text-[10px] text-slate-400">{n.timestamp}</time></div><p className="mt-0.5 text-xs text-slate-600">{n.message}</p></article>) : <p className="px-4 py-8 text-center text-xs text-slate-500">Tidak ada notifikasi.</p>}</div>
        </article>
      </section>

      <section aria-labelledby="audit-heading" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4">
          <div className="flex items-center gap-2"><History size={17} className="text-violet-600" aria-hidden="true" /><div><h2 id="audit-heading" className="text-sm font-bold text-slate-900">Audit Log</h2><p className="text-[11px] text-slate-500">Data sensitif disamarkan. {numberFormatter.format(logTotal)} entri.</p></div></div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input value={logQuery} onChange={e => { setLogOffset(0); setLogQuery(e.target.value); }} placeholder="Cari aksi/aktor/detail..." aria-label="Cari audit log" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <input value={logAction} onChange={e => { setLogOffset(0); setLogAction(e.target.value); }} placeholder="Filter action" aria-label="Filter action" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <select value={logEntity} onChange={e => { setLogOffset(0); setLogEntity(e.target.value); }} aria-label="Filter entity type" className="rounded-lg border border-slate-300 px-3 py-2 text-xs"><option value="">Semua entitas</option>{['partnership','proposal','application','program','user'].map(v => <option key={v} value={v}>{v}</option>)}</select>
            <select value={logRole} onChange={e => { setLogOffset(0); setLogRole(e.target.value); }} aria-label="Filter actor role" className="rounded-lg border border-slate-300 px-3 py-2 text-xs"><option value="">Semua role aktor</option>{Object.entries(roleLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </div>
        </div>
        {logsLoading ? <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div> : logsError ? <div className="p-4"><ErrorState description={logsError} onRetry={() => void loadLogs()} /></div> : logs.length === 0 ? <div className="p-4"><EmptyState title="Tidak ada audit log" description="Coba ubah filter pencarian." /></div> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-2.5">Waktu</th><th className="px-4 py-2.5">Aktor</th><th className="px-4 py-2.5">Aksi</th><th className="px-4 py-2.5">Entitas</th><th className="px-4 py-2.5">Detail</th></tr></thead><tbody className="divide-y divide-slate-100">
            {logs.map(log => <tr key={log.id} className="align-top hover:bg-slate-50 cursor-pointer" onClick={() => setSelectedLog(log)}><td className="whitespace-nowrap px-4 py-3 font-mono text-[10px] text-slate-500">{log.timestamp}</td><td className="px-4 py-3"><p className="font-semibold text-slate-800">{log.actorName}</p><p className="text-[10px] uppercase text-slate-400">{log.actorRole}</p></td><td className="px-4 py-3 font-mono text-[10px] font-semibold text-blue-700">{log.action}</td><td className="px-4 py-3 text-slate-600">{log.entityType} · {log.entityId}</td><td className="min-w-64 px-4 py-3 text-slate-600">{log.details}</td></tr>)}
          </tbody></table></div>
        )}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span>Menampilkan {logs.length ? logOffset + 1 : 0}-{Math.min(logOffset + logs.length, logTotal)} dari {logTotal}</span>
          <div className="flex gap-2"><Button variant="secondary" size="sm" disabled={logOffset === 0} onClick={() => setLogOffset(Math.max(0, logOffset - logLimit))}>Sebelumnya</Button><Button variant="secondary" size="sm" disabled={logOffset + logLimit >= logTotal} onClick={() => setLogOffset(logOffset + logLimit)}>Berikutnya</Button></div>
        </div>
      </section>

      {selectedLog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-label="Detail audit log"><div className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl"><div className="flex items-start justify-between gap-4"><div><h3 className="text-base font-bold text-slate-900">Detail Audit Log</h3><p className="text-xs text-slate-500">{selectedLog.timestamp}</p></div><Button variant="ghost" size="sm" onClick={() => setSelectedLog(null)}>Tutup</Button></div><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-xs text-slate-500">Aktor</dt><dd>{selectedLog.actorName} ({selectedLog.actorRole})</dd></div><div><dt className="text-xs text-slate-500">Aksi</dt><dd className="font-mono text-xs">{selectedLog.action}</dd></div><div><dt className="text-xs text-slate-500">Entitas</dt><dd>{selectedLog.entityType} · {selectedLog.entityId}</dd></div><div className="sm:col-span-2"><dt className="text-xs text-slate-500">Detail (disamarkan)</dt><dd className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-700">{selectedLog.details}</dd></div></dl></div></div>}
    </div>
  );
};