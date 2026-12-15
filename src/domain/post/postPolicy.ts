const KST_OFFSET_MINUTES = 9 * 60;
const MILLISECONDS_PER_MINUTE = 60 * 1000;

export function isPostOwner(authorId: number, currentMemberId: number | null): boolean {
  return currentMemberId !== null && authorId === currentMemberId;
}

export function isPostEdited(createdAt: string, updatedAt: string): boolean {
  return updatedAt !== createdAt;
}

function toOffsetDate(isoUtc: string, offsetMinutes: number): Date | null {
  const timestamp = Date.parse(isoUtc);
  if (Number.isNaN(timestamp)) {
    return null;
  }
  return new Date(timestamp + offsetMinutes * MILLISECONDS_PER_MINUTE);
}

function padTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatPostDate(isoUtc: string, offsetMinutes: number = KST_OFFSET_MINUTES): string {
  const shifted = toOffsetDate(isoUtc, offsetMinutes);
  if (shifted === null) {
    return '';
  }

  const year = shifted.getUTCFullYear();
  const month = padTwoDigits(shifted.getUTCMonth() + 1);
  const day = padTwoDigits(shifted.getUTCDate());
  return `${year}.${month}.${day}`;
}

export function formatPostDateTime(
  isoUtc: string,
  offsetMinutes: number = KST_OFFSET_MINUTES,
): string {
  const shifted = toOffsetDate(isoUtc, offsetMinutes);
  if (shifted === null) {
    return '';
  }

  const year = shifted.getUTCFullYear();
  const month = padTwoDigits(shifted.getUTCMonth() + 1);
  const day = padTwoDigits(shifted.getUTCDate());
  const hours = padTwoDigits(shifted.getUTCHours());
  const minutes = padTwoDigits(shifted.getUTCMinutes());
  return `${year}.${month}.${day} ${hours}:${minutes}`;
}
