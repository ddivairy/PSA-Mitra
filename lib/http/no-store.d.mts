export declare const NO_STORE_HEADERS: Readonly<Record<string, string>>;

export declare function noStoreHeaders(extra?: Record<string, string>): Record<string, string>;

export declare function applyNoStoreHeaders(target: Headers, extra?: Record<string, string>): Headers;

export declare function uploadLimitForPath(pathname: string): number;

export declare function isOversizedContentLength(contentLength: string | null, limitBytes: number): boolean;
