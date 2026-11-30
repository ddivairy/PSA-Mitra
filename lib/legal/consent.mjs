export const LEGAL_VERSION = '1.0';
export const LEGAL_CONTACT_EMAIL = 'psa.smarthq@gmail.com';

export function hasLegalConsent(value) {
  if (value === true) return true;
  return typeof value === 'string' && value.trim().toLowerCase() === 'true';
}
