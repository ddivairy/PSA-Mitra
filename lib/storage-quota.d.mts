export type StorageQuotaResult = {
  allowed: boolean;
  reason: 'files' | 'bytes' | null;
  remainingBytes: number;
  remainingFiles: number;
};

export type StorageQuotaOptions = {
  maxBytes?: number;
  maxFiles?: number;
  windowMs?: number;
  now?: number;
};

export function checkStorageQuota(key: string, fileBytes: number, options?: StorageQuotaOptions): StorageQuotaResult;
export function releaseStorageQuota(key: string, fileBytes: number): void;
