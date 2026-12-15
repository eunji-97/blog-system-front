export const POST_TITLE_MIN_LENGTH = 1;
export const POST_TITLE_MAX_LENGTH = 100;

export type PostTitleValidationError = 'EMPTY' | 'TOO_LONG';

export type PostTitleValidationResult =
  | { readonly valid: true; readonly value: string }
  | { readonly valid: false; readonly reason: PostTitleValidationError };

export function validatePostTitle(rawTitle: string): PostTitleValidationResult {
  const trimmed = rawTitle.trim();

  if (trimmed.length < POST_TITLE_MIN_LENGTH) {
    return { valid: false, reason: 'EMPTY' };
  }

  if (trimmed.length > POST_TITLE_MAX_LENGTH) {
    return { valid: false, reason: 'TOO_LONG' };
  }

  return { valid: true, value: trimmed };
}
