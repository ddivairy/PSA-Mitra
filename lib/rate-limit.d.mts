export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: number;
};

export type RateLimitOptions = {
  limit?: number;
  windowMs?: number;
  now?: number;
};

export type FormTimingOptions = {
  now?: number;
};

export type FormTimingResult = {
  ok: boolean;
  error: string | null;
};

export function normalizeRateKey(value: unknown): string;
export function clientIpFromHeaders(headers: Headers): string;
export function checkRateLimit(scope: string, key: string, options?: RateLimitOptions): RateLimitResult;
export function checkFormTiming(honeypot: unknown, submittedAt: unknown, options?: FormTimingOptions): FormTimingResult;
export function rateLimitResponse(result: RateLimitResult, extraHeaders?: Record<string, string>): Response;
