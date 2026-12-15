export const POST_CONTENT_MIN_LENGTH = 1;
export const POST_CONTENT_MAX_LENGTH = 10_000;

export type PostContentValidationError = 'EMPTY' | 'TOO_LONG';

export type PostContentValidationResult =
  | { readonly valid: true; readonly value: string }
  | { readonly valid: false; readonly reason: PostContentValidationError };

export function validatePostContent(rawContent: string): PostContentValidationResult {
  if (rawContent.trim().length < POST_CONTENT_MIN_LENGTH) {
    return { valid: false, reason: 'EMPTY' };
  }

  if (rawContent.length > POST_CONTENT_MAX_LENGTH) {
    return { valid: false, reason: 'TOO_LONG' };
  }

  return { valid: true, value: rawContent };
}
