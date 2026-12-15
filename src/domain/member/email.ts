export const EMAIL_MAX_LENGTH = 254;

export type EmailValidationError = 'EMPTY' | 'TOO_LONG' | 'INVALID_FORMAT';

export type EmailValidationResult =
  | { readonly valid: true; readonly value: string }
  | { readonly valid: false; readonly reason: EmailValidationError };

const LOCAL_PART_PATTERN = /^[a-z0-9._%+-]+$/;
const DOMAIN_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const TLD_PATTERN = /^[a-z]{2,}$/;

export function normalizeEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase();
}

function isValidLocalPart(localPart: string): boolean {
  if (localPart.length === 0) {
    return false;
  }
  if (localPart.startsWith('.') || localPart.endsWith('.') || localPart.includes('..')) {
    return false;
  }
  return LOCAL_PART_PATTERN.test(localPart);
}

function isValidDomainPart(domainPart: string): boolean {
  const labels = domainPart.split('.');
  if (labels.length < 2) {
    return false;
  }

  const tld = labels[labels.length - 1];
  if (tld === undefined || !TLD_PATTERN.test(tld)) {
    return false;
  }

  return labels.slice(0, -1).every((label) => DOMAIN_LABEL_PATTERN.test(label));
}

export function validateEmail(rawEmail: string): EmailValidationResult {
  const normalized = normalizeEmail(rawEmail);

  if (normalized.length === 0) {
    return { valid: false, reason: 'EMPTY' };
  }

  if (normalized.length > EMAIL_MAX_LENGTH) {
    return { valid: false, reason: 'TOO_LONG' };
  }

  const parts = normalized.split('@');
  if (parts.length !== 2) {
    return { valid: false, reason: 'INVALID_FORMAT' };
  }

  const localPart = parts[0];
  const domainPart = parts[1];
  if (
    localPart === undefined ||
    domainPart === undefined ||
    !isValidLocalPart(localPart) ||
    !isValidDomainPart(domainPart)
  ) {
    return { valid: false, reason: 'INVALID_FORMAT' };
  }

  return { valid: true, value: normalized };
}
