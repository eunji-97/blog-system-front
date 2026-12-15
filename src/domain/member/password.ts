export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

const UPPERCASE_PATTERN = /[A-Z]/;
const LOWERCASE_PATTERN = /[a-z]/;
const DIGIT_PATTERN = /\d/;
const ASCII_PUNCTUATION_PATTERN = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/;

export type PasswordValidationError = 'EMPTY' | 'INVALID_LENGTH' | 'MISSING_CHARACTER_TYPES';

export type PasswordValidationResult =
  { readonly valid: true } | { readonly valid: false; readonly reason: PasswordValidationError };

export type PasswordConfirmationResult =
  { readonly valid: true } | { readonly valid: false; readonly reason: 'MISMATCH' };

export type PasswordChangeValidationError =
  | 'CURRENT_EMPTY'
  | 'NEW_EMPTY'
  | 'NEW_INVALID_LENGTH'
  | 'NEW_MISSING_CHARACTER_TYPES'
  | 'SAME_AS_CURRENT'
  | 'CONFIRMATION_MISMATCH';

export type PasswordChangeValidationResult =
  | { readonly valid: true }
  | { readonly valid: false; readonly reason: PasswordChangeValidationError };

function containsRequiredCharacterTypes(rawPassword: string): boolean {
  return (
    UPPERCASE_PATTERN.test(rawPassword) &&
    LOWERCASE_PATTERN.test(rawPassword) &&
    DIGIT_PATTERN.test(rawPassword) &&
    ASCII_PUNCTUATION_PATTERN.test(rawPassword)
  );
}

export function validateRawPassword(rawPassword: string): PasswordValidationResult {
  if (rawPassword.length === 0) {
    return { valid: false, reason: 'EMPTY' };
  }

  if (rawPassword.length < PASSWORD_MIN_LENGTH || rawPassword.length > PASSWORD_MAX_LENGTH) {
    return { valid: false, reason: 'INVALID_LENGTH' };
  }

  if (!containsRequiredCharacterTypes(rawPassword)) {
    return { valid: false, reason: 'MISSING_CHARACTER_TYPES' };
  }

  return { valid: true };
}

export function validatePasswordConfirmation(
  rawPassword: string,
  confirmation: string,
): PasswordConfirmationResult {
  if (rawPassword !== confirmation) {
    return { valid: false, reason: 'MISMATCH' };
  }

  return { valid: true };
}

export function validatePasswordChange(
  currentRawPassword: string,
  newRawPassword: string,
  newPasswordConfirmation: string,
): PasswordChangeValidationResult {
  if (currentRawPassword.length === 0) {
    return { valid: false, reason: 'CURRENT_EMPTY' };
  }

  const newPasswordResult = validateRawPassword(newRawPassword);
  if (!newPasswordResult.valid) {
    if (newPasswordResult.reason === 'EMPTY') {
      return { valid: false, reason: 'NEW_EMPTY' };
    }
    if (newPasswordResult.reason === 'INVALID_LENGTH') {
      return { valid: false, reason: 'NEW_INVALID_LENGTH' };
    }
    return { valid: false, reason: 'NEW_MISSING_CHARACTER_TYPES' };
  }

  if (newRawPassword === currentRawPassword) {
    return { valid: false, reason: 'SAME_AS_CURRENT' };
  }

  const confirmationResult = validatePasswordConfirmation(newRawPassword, newPasswordConfirmation);
  if (!confirmationResult.valid) {
    return { valid: false, reason: 'CONFIRMATION_MISMATCH' };
  }

  return { valid: true };
}
