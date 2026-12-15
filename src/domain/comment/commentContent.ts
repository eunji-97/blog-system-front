export const COMMENT_CONTENT_MIN_LENGTH = 1;
export const COMMENT_CONTENT_MAX_LENGTH = 1_000;

export type CommentContentValidationError = 'EMPTY' | 'TOO_LONG';

export type CommentContentValidationResult =
  | { readonly valid: true; readonly value: string }
  | { readonly valid: false; readonly reason: CommentContentValidationError };

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US');

export function validateCommentContent(rawContent: string): CommentContentValidationResult {
  const trimmed = rawContent.trim();

  if (trimmed.length < COMMENT_CONTENT_MIN_LENGTH) {
    return { valid: false, reason: 'EMPTY' };
  }

  if (trimmed.length > COMMENT_CONTENT_MAX_LENGTH) {
    return { valid: false, reason: 'TOO_LONG' };
  }

  return { valid: true, value: trimmed };
}

export function formatCommentCharCount(rawContent: string): string {
  const current = NUMBER_FORMATTER.format(rawContent.length);
  const max = NUMBER_FORMATTER.format(COMMENT_CONTENT_MAX_LENGTH);
  return `${current} / ${max}`;
}
