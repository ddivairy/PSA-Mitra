export type ParsedAuthHash =
  | { kind: 'none' }
  | { kind: 'error'; error: string; code: string; description: string }
  | { kind: 'recovery'; accessToken: string; refreshToken: string; type: string };

export declare function parseAuthHash(rawHash: string): ParsedAuthHash;
