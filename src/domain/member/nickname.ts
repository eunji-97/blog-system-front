export const NICKNAME_MIN_LENGTH = 2;
export const NICKNAME_MAX_LENGTH = 20;

const NICKNAME_PATTERN = /^[가-힣0-9]+$/;

export type NicknameValidationError = 'EMPTY' | 'INVALID_LENGTH' | 'INVALID_CHARACTERS';

export type NicknameValidationResult =
  | { readonly valid: true; readonly value: string }
  | { readonly valid: false; readonly reason: NicknameValidationError };

export function validateNickname(rawNickname: string): NicknameValidationResult {
  if (rawNickname.length === 0) {
    return { valid: false, reason: 'EMPTY' };
  }

  if (rawNickname.length < NICKNAME_MIN_LENGTH || rawNickname.length > NICKNAME_MAX_LENGTH) {
    return { valid: false, reason: 'INVALID_LENGTH' };
  }

  if (!NICKNAME_PATTERN.test(rawNickname)) {
    return { valid: false, reason: 'INVALID_CHARACTERS' };
  }

  return { valid: true, value: rawNickname };
}
