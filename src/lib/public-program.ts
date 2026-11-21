import { cache } from 'react';
import { createServiceSupabase } from '@/lib/supabase/server-db';
import type { Program } from '@/src/types';

export type PublicProgramResult =
  | { status: 'ready'; program: Program }
  | { status: 'missing' }
  | { status: 'unavailable' };

export const getPublicProgram = cache(async (id: string): Promise<PublicProgramResult> => {
  const db = createServiceSupabase();
  if (!db) return { status: 'unavailable' };

  const { data, error } = await db.from('published_program_directory').select('*').eq('id', id).maybeSingle();
  if (error) return { status: 'unavailable' };
  if (!data) return { status: 'missing' };

  const { data: history, error: historyError } = await db.from('program_status_history')
    .select('status,announcement,created_at').eq('program_id', id).eq('is_public', true)
    .order('created_at', { ascending: false }).limit(50);
  if (historyError) return { status: 'unavailable' };

  const program: Program = {
    id: data.id,
    partnerId: data.partner_id,
    partnerName: data.partner_name,
    title: data.title,
    category: data.category,
    summary: data.summary,
    description: data.description,
    objectives: data.objectives || [],
    format: data.format,
    province: data.province || undefined,
    city: data.city || undefined,
    address: data.address || undefined,
    startDate: data.start_date,
    endDate: data.end_date,
    schedule: data.schedule,
    targetQuota: data.target_quota,
    enrolledCount: data.enrolled_count,
    requirements: data.requirements || [],
    accessibilityInfo: data.accessibility_info || undefined,
    deadline: data.deadline,
    picName: data.pic_name || '',
    picContact: data.pic_contact || '',
    proposalStatus: data.proposal_status,
    publishedStatus: data.published_status,
    image: data.image,
    createdAt: data.created_at,
    executionStatus: data.execution_status || 'planned',
    publicAnnouncement: data.public_announcement || undefined,
    publicTimeline: (history || []).map(event => ({
      status: event.status,
      announcement: event.announcement || undefined,
      createdAt: event.created_at,
    })),
  };

  return { status: 'ready', program };
});
