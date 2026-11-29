'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
import { AdminIntakeReview } from '@/src/components/admin/AdminIntakeReview';
import { ProgramsDirectory } from '@/src/components/public/ProgramsDirectory';
import { PORTAL_PATHS, tabFromPath } from '@/src/lib/public-navigation';
import type { Program, User, PartnerOrganization } from '@/src/types';

function mapSessionProfile(profile: any): { user: User; organization?: PartnerOrganization } {
  const raw = profile.profile;
  const user: User = { id: raw.id, name: raw.name, email: raw.email, phone: raw.phone || '', role: profile.role, verified: Boolean(raw.verified), orgId: raw.orgId };
  const org = profile.organization;
  const organization: PartnerOrganization | undefined = org ? { id:org.id,userId:org.user_id,name:org.name,type:org.type,sector:org.sector,description:org.description||'',website:org.website||undefined,address:org.address||'',province:org.province,city:org.city,picName:org.pic_name,picRole:org.pic_role,picPhone:org.pic_phone,picEmail:org.pic_email,collaborationReason:org.collaboration_reason||'',collaborationFocus:org.collaboration_focus||[],collaborationObjective:org.collaboration_objective||'',targetImpact:org.target_impact||'',offeredContribution:org.offered_contribution||'',collaborationPeriod:org.collaboration_period||'',documents:[],status:org.status,reviewNotes:org.review_notes||undefined,history:[],createdAt:org.created_at } : undefined;
  return { user, organization };
}

export default function WorkspaceApp() {
  const router = useRouter();
  const { role, setRole, logoutToPublic, setAuthenticatedUser } = useApp();
  const volunteerPortalEnabled = process.env.NEXT_PUBLIC_PORTAL_VOLUNTEER_ENABLED === 'true';

  const [currentPortalTab, setCurrentPortalTab] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return tabFromPath(window.location.pathname) || 'vol-dashboard';
    }
    return 'vol-dashboard';
  });

  const navigatePortal = (tab: string) => {
    if (!volunteerPortalEnabled && tab.startsWith('vol-')) {
      setRole('public');
      router.replace('/?portal=disabled');
      return;
    }
    setCurrentPortalTab(tab);
    const path = PORTAL_PATHS[tab];
    if (path && typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({ portalTab: tab }, '', path);
    }
  };

  useEffect(() => {
    const syncFromHistory = async () => {
      const tab = tabFromPath(window.location.pathname);
      if (!tab && window.location.pathname !== '/') return;
      if (tab && !volunteerPortalEnabled && tab.startsWith('vol-')) {
        router.replace('/?portal=disabled');
        setRole('public');
        return;
      }
      const response = await fetch('/api/auth/profile', { cache: 'no-store' });
      const profile = await response.json();
      if (!response.ok || (tab && profile.role !== (tab.startsWith('admin-') ? 'admin' : tab.startsWith('part-') ? 'partner' : 'volunteer'))) {
        if (!tab) return;
        router.replace('/?auth=login');
        setRole('public');
        return;
      }
      if (profile.mustChangePassword) {
        router.replace('/?auth=force_password');
        setRole('public');
        return;
      }
      const sessionProfile = mapSessionProfile(profile);
      setAuthenticatedUser(sessionProfile.user, sessionProfile.organization);
      if (tab) setCurrentPortalTab(tab);
    };
    void syncFromHistory();
    window.addEventListener('popstate', syncFromHistory);
    return () => window.removeEventListener('popstate', syncFromHistory);
  }, [router, setAuthenticatedUser, setRole, volunteerPortalEnabled]);

  useEffect(() => {
    if (role === 'public') {
      router.replace('/');
      return;
    }
    if (role === 'volunteer' && !currentPortalTab.startsWith('vol-') && currentPortalTab !== 'public-programs') {
      navigatePortal('vol-dashboard');
    } else if (role === 'partner' && !currentPortalTab.startsWith('part-')) {
      navigatePortal('part-dashboard');
    } else if (role === 'admin' && !currentPortalTab.startsWith('admin-')) {
      navigatePortal('admin-overview');
    }
  }, [role]);

  const [applyingProgram, setApplyingProgram] = useState<Program | null>(null);
  const [selectedProgramForDetail, setSelectedProgramForDetail] = useState<Program | null>(null);

  const handleOpenApply = (prog: Program) => setApplyingProgram(prog);

  const handleLogout = () => {
    logoutToPublic();
    router.push('/');
  };

  return (
    <PortalLayout
      currentTab={currentPortalTab}
      onNavigate={(tab) => {
        navigatePortal(tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onGoToPublic={() => router.push('/')}
      onLogout={handleLogout}
    >
      {role === 'volunteer' && (
        <>
          {currentPortalTab === 'vol-dashboard' && (
            <VolunteerDashboard
              onNavigate={navigatePortal}
              onOpenApply={handleOpenApply}
              onOpenDetail={(prog) => {
                setSelectedProgramForDetail(prog);
                navigatePortal('public-programs');
              }}
            />
          )}
          {currentPortalTab === 'vol-applications' && (
            <div className="py-8 px-4 sm:px-6 lg:px-8">
              <VolunteerApplicationsList onExplorePrograms={() => navigatePortal('public-programs')} />
            </div>
          )}
          {currentPortalTab === 'vol-profile' && (
            <div className="py-8 px-4 sm:px-6 lg:px-8">
              <VolunteerProfileStepForm onComplete={() => navigatePortal('vol-dashboard')} />
            </div>
          )}
          {currentPortalTab === 'public-programs' && (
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

      {role === 'partner' && (
        <>
          {currentPortalTab === 'part-dashboard' && <PartnerDashboard onNavigate={navigatePortal} />}
          {currentPortalTab === 'part-programs' && <PartnerProgramsList />}
          {currentPortalTab === 'part-participants' && <PartnerParticipantsList />}
          {currentPortalTab === 'part-analytics' && <PartnerAnalyticsView />}
          {currentPortalTab === 'part-organization' && (
            <div className="py-8 px-4 sm:px-6 lg:px-8">
              <PartnerOrganizationForm onComplete={() => navigatePortal('part-dashboard')} />
            </div>
          )}
          {currentPortalTab === 'part-settings' && <PartnerAccountSettings />}
        </>
      )}

      {role === 'admin' && (
        <>
          {currentPortalTab === 'admin-overview' && <AdminOverview />}
          {currentPortalTab === 'admin-dashboard' && <AdminDashboard onNavigate={navigatePortal} />}
          {currentPortalTab === 'admin-partnerships' && <AdminIntakeReview />}
          {currentPortalTab === 'admin-proposals' && <ProgramProposalReviewList />}
          {currentPortalTab === 'admin-applications' && <VolunteerApplicationsManagement />}
          {currentPortalTab === 'admin-analytics' && <GeographicGenderAnalytics />}
          {currentPortalTab === 'admin-users-activity' && <AdminUsersActivity />}
          {currentPortalTab === 'admin-email-followups' && <AdminEmailFollowups />}
          {currentPortalTab === 'admin-banners' && <AdminBannerManagement />}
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
    </PortalLayout>
  );
}
