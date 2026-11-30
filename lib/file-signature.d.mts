export type UploadValidationResult = {
  ok: boolean;
  error: string | null;
};

export function matchesFileSignature(bytes: Uint8Array | ArrayBuffer, contentType: string): boolean;
export function validateUploadedFile(bytes: Uint8Array | ArrayBuffer, contentType: string, maxBytes: number): UploadValidationResult;
