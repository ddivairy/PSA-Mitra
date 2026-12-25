'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/src/context/AppContext';
import { PortalLayout } from '@/src/components/layout/PortalLayout';
import { VolunteerDashboard } from '@/src/components/volunteer/VolunteerDashboard';
import { VolunteerProfileStepForm } from '@/src/components/volunteer/VolunteerProfileStepForm';
import { VolunteerApplicationsList } from '@/src/components/volunteer/VolunteerApplicationsList';
import { VolunteerApplyModal } from '@/src/components/volunteer/VolunteerApplyModal';
import { PartnerDashboard } from '@/src/components/partner/PartnerDashboard';
import { PartnerOrganizationForm } from '@/src/components/partner/PartnerOrganizationForm';
import { PartnerProgramsList } from '@/src/components/partner/PartnerProgramsList';
import { PartnerParticipantsList } from '@/src/components/partner/PartnerParticipantsList';
import { PartnerAnalyticsView } from '@/src/components/partner/PartnerAnalyticsView';
import { PartnerAccountSettings } from '@/src/components/partner/PartnerAccountSettings';
import { AdminDashboard } from '@/src/components/admin/AdminDashboard';
import { AdminOverview } from '@/src/components/admin/AdminOverview';
import { ProgramProposalReviewList } from '@/src/components/admin/ProgramProposalReviewList';
import { VolunteerApplicationsManagement } from '@/src/components/admin/VolunteerApplicationsManagement';
import { GeographicGenderAnalytics } from '@/src/components/admin/GeographicGenderAnalytics';
import { AdminUsersActivity } from '@/src/components/admin/AdminUsersActivity';
import { AdminEmailFollowups } from '@/src/components/admin/AdminEmailFollowups';
import { AdminBannerManagement } from '@/src/components/admin/AdminBannerManagement';
import { AdminAccountSettings } from '@/src/components/admin/AdminAccountSettings';
import { AdminIntakeReview } from '@/src/components/admin/AdminIntakeReview';
import { ProgramsDirectory } from '@/src/components/public/ProgramsDirectory';
import {
  PORTAL_PATHS,
  defaultTabForRole,
  isWorkspacePath,
  pathForTab,
  tabFromPath,
} from '@/src/lib/public-navigation';
import type { Program, User, PartnerOrganization } from '@/src/types';
import { workspaceRoleFor } from '@/src/lib/workspace-navigation.mjs';

function mapSessionProfile(profile: any): { user: User; organization?: PartnerOrganization } {
  const raw = profile.profile;
  const user: User = { id: raw.id, name: raw.name, email: raw.email, phone: raw.phone || '', role: profile.role, verified: Boolean(raw.verified), orgId: raw.orgId };
  const org = profile.organization;
  const organization: PartnerOrganization | undefined = org ? { id:org.id,userId:org.user_id,name:org.name,type:org.type,sector:org.sector,description:org.description||'',website:org.website||undefined,address:org.address||'',province:org.province,city:org.city,picName:org.pic_name,picRole:org.pic_role,picPhone:org.pic_phone,picEmail:org.pic_email,collaborationReason:org.collaboration_reason||'',collaborationFocus:org.collaboration_focus||[],collaborationObjective:org.collaboration_objective||'',targetImpact:org.target_impact||'',offeredContribution:org.offered_contribution||'',collaborationPeriod:org.collaboration_period||'',documents:[],status:org.status,reviewNotes:org.review_notes||undefined,pendingChanges:org.pending_changes||undefined,history:[],createdAt:org.created_at } : undefined;
  return { user, organization };
}

export default function WorkspaceApp() {
  const router = useRouter();
  const pathname = usePathname();
  const { role, clearProfile, logoutToPublic, setAuthenticatedUser } = useApp();
  const volunteerPortalEnabled = process.env.NEXT_PUBLIC_PORTAL_VOLUNTEER_ENABLED === 'true';
  const [authChecked, setAuthChecked] = useState(false);

  const workspaceRole = workspaceRoleFor(role);
  const routeTab = tabFromPath(pathname);
  const activeTab = routeTab ?? defaultTabForRole(workspaceRole) ?? 'vol-dashboard';
  const workspaceLoading = !authChecked;

  const navigatePortal = useCallback((tab: string) => {
    if (!volunteerPortalEnabled && tab.startsWith('vol-')) {
      clearProfile();
      router.replace('/?portal=disabled');
      return;
    }
    const path = pathForTab(tab);
    if (path && pathname !== path) router.push(path);
  }, [clearProfile, pathname, router, volunteerPortalEnabled]);

  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      try {
        const response = await fetch('/api/auth/profile', { cache: 'no-store' });
        const profile = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          if (isWorkspacePath(window.location.pathname)) router.replace('/?auth=login');
          clearProfile();
          return;
        }
        if (profile.mustChangePassword) {
          router.replace('/?auth=force_password');
          clearProfile();
          return;
        }
        const sessionProfile = mapSessionProfile(profile);
        setAuthenticatedUser(sessionProfile.user, sessionProfile.organization);
      } catch {
        if (!cancelled && isWorkspacePath(window.location.pathname)) router.replace('/?auth=login');
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    };
    void bootstrap();
    return () => { cancelled = true; };
  }, [clearProfile, router, setAuthenticatedUser]);

  useEffect(() => {
    if (!authChecked) return;
    if (workspaceRole === 'public') {
      if (isWorkspacePath(pathname)) router.replace('/');
      return;
    }
    const expected = defaultTabForRole(workspaceRole);
    if (!expected) return;
    if (!routeTab && isWorkspacePath(pathname)) {
      router.replace(PORTAL_PATHS[expected]);
      return;
    }
    const allowed = workspaceRole === 'volunteer'
      ? activeTab === 'public-programs' || activeTab.startsWith('vol-')
      : activeTab.startsWith(workspaceRole === 'partner' ? 'part-' : 'admin-');
    if (!allowed) router.replace(PORTAL_PATHS[expected]);
  }, [activeTab, authChecked, pathname, routeTab, router, workspaceRole]);

  const [applyingProgram, setApplyingProgram] = useState<Program | null>(null);
  const [selectedProgramForDetail, setSelectedProgramForDetail] = useState<Program | null>(null);

  const handleOpenApply = (prog: Program) => setApplyingProgram(prog);

  const handleLogout = () => {
    logoutToPublic();
    router.push('/');
  };

  return (
    <PortalLayout
      currentTab={activeTab}
      onNavigate={(tab) => {
        navigatePortal(tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onGoToPublic={() => router.push('/')}
      onLogout={handleLogout}
    >
      {workspaceLoading ? (
        <div className="py-8 px-4 sm:px-6 lg:px-8" role="status" aria-live="polite">
          <div className="h-7 w-56 rounded bg-slate-200" />
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="h-24 rounded-lg bg-slate-100" />
            <div className="h-24 rounded-lg bg-slate-100" />
            <div className="h-24 rounded-lg bg-slate-100" />
          </div>
          <div className="mt-6 h-64 rounded-lg bg-slate-100" />
          <span className="sr-only">Memuat data workspace...</span>
        </div>
      ) : (
        <>
          {workspaceRole === 'volunteer' && (
            <>
              {activeTab === 'vol-dashboard' && (
                <VolunteerDashboard
                  onNavigate={navigatePortal}
                  onOpenApply={handleOpenApply}
                  onOpenDetail={(prog) => {
                    setSelectedProgramForDetail(prog);
                    navigatePortal('public-programs');
                  }}
                />
              )}
              {activeTab === 'vol-applications' && (
                <div className="py-8 px-4 sm:px-6 lg:px-8">
                  <VolunteerApplicationsList onExplorePrograms={() => navigatePortal('public-programs')} />
                </div>
              )}
              {activeTab === 'vol-profile' && (
                <div className="py-8 px-4 sm:px-6 lg:px-8">
                  <VolunteerProfileStepForm onComplete={() => navigatePortal('vol-dashboard')} />
                </div>
              )}
              {activeTab === 'public-programs' && (
                <div className="py-4">
                  <ProgramsDirectory
                    onOpenApply={handleOpenApply}
                    selectedProgramForDetail={selectedProgramForDetail}
                    onClearSelectedProgram={() => setSelectedProgramForDetail(null)}
                  />
                </div>
              )}
            </>
          )}

          {workspaceRole === 'partner' && (
            <>
              {activeTab === 'part-dashboard' && <PartnerDashboard onNavigate={navigatePortal} />}
              {activeTab === 'part-programs' && <PartnerProgramsList />}
              {activeTab === 'part-participants' && <PartnerParticipantsList />}
              {activeTab === 'part-analytics' && <PartnerAnalyticsView />}
              {activeTab === 'part-organization' && (
                <div className="py-8 px-4 sm:px-6 lg:px-8">
                  <PartnerOrganizationForm onComplete={() => navigatePortal('part-dashboard')} />
                </div>
              )}
              {activeTab === 'part-settings' && <PartnerAccountSettings />}
            </>
          )}

          {workspaceRole === 'admin' && (
            <>
              {activeTab === 'admin-overview' && <AdminOverview />}
              {activeTab === 'admin-dashboard' && <AdminDashboard onNavigate={navigatePortal} />}
              {activeTab === 'admin-partnerships' && <AdminIntakeReview />}
              {activeTab === 'admin-proposals' && <ProgramProposalReviewList />}
              {activeTab === 'admin-applications' && <VolunteerApplicationsManagement />}
              {activeTab === 'admin-analytics' && <GeographicGenderAnalytics />}
              {activeTab === 'admin-users-activity' && <AdminUsersActivity />}
              {activeTab === 'admin-email-followups' && <AdminEmailFollowups />}
              {activeTab === 'admin-banners' && <AdminBannerManagement />}
              {activeTab === 'admin-settings' && <AdminAccountSettings />}
            </>
          )}

          {applyingProgram && (
            <VolunteerApplyModal
              program={applyingProgram}
              isOpen={!!applyingProgram}
              onClose={() => setApplyingProgram(null)}
              onSuccess={(emailStatus) => {
                alert(emailStatus === 'sent'
                  ? 'Pendaftaran tersimpan dan Gmail menerima email konfirmasi.'
                  : emailStatus === 'unknown'
                    ? 'Pendaftaran tersimpan, tetapi status email belum dapat dipastikan. Admin dapat memeriksa riwayat follow-up sebelum mengirim ulang.'
                    : 'Pendaftaran tersimpan, tetapi email konfirmasi gagal dikirim. Admin dapat menindaklanjuti melalui Follow-up Email.');
                setApplyingProgram(null);
                router.push('/program');
              }}
            />
          )}
        </>
      )}
    </PortalLayout>
  );
}
