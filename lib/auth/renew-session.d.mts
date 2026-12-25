import type { SupabaseClient } from '@supabase/supabase-js';

export function renewSessionAfterPasswordChange(
  sessionClient: Pick<SupabaseClient, 'auth'>,
  email: string,
  newPassword: string,
): Promise<boolean>;
