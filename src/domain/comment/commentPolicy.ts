export type CommentDepth = 0 | 1;

const KST_OFFSET_MINUTES = 9 * 60;
const MILLISECONDS_PER_MINUTE = 60 * 1000;

export function resolveCommentDepth(parentId: number | null): CommentDepth {
  return parentId === null ? 0 : 1;
}

export function canReplyToComment(parentId: number | null): boolean {
  return resolveCommentDepth(parentId) === 0;
}

export function isCommentOwner(authorId: number, currentMemberId: number | null): boolean {
  return authorId === currentMemberId;
}

function padTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatCommentDateTime(
  isoUtc: string,
  offsetMinutes: number = KST_OFFSET_MINUTES,
): string {
  const timestamp = Date.parse(isoUtc);
  if (Number.isNaN(timestamp)) {
    return '';
  }

  const shifted = new Date(timestamp + offsetMinutes * MILLISECONDS_PER_MINUTE);
  const month = padTwoDigits(shifted.getUTCMonth() + 1);
  const day = padTwoDigits(shifted.getUTCDate());
  const hours = padTwoDigits(shifted.getUTCHours());
  const minutes = padTwoDigits(shifted.getUTCMinutes());
  return `${month}.${day} ${hours}:${minutes}`;
}
