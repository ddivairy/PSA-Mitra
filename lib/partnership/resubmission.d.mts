export function canResubmitApplication(existing: { status?: string | null; account_status?: string | null } | null | undefined): boolean;
export function changedApplicationFields(existing: Record<string, unknown> | null | undefined, next: Record<string, unknown>): string[];
export function buildRevisionRequestMessage(input: { picName: string; organizationName: string; notes: string; formUrl: string }): { subject: string; body: string };
