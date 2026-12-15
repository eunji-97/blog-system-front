export const PROFILE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_IMAGE_MIN_DIMENSION_PX = 1;
export const PROFILE_IMAGE_MAX_DIMENSION_PX = 4096;

export const ALLOWED_PROFILE_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type AllowedProfileImageMimeType = (typeof ALLOWED_PROFILE_IMAGE_MIME_TYPES)[number];

export interface ProfileImageMetadata {
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly widthPx: number;
  readonly heightPx: number;
}

export type ProfileImageValidationError =
  'EMPTY_FILE' | 'TOO_LARGE' | 'UNSUPPORTED_TYPE' | 'INVALID_DIMENSIONS';

export type ProfileImageValidationResult =
  | { readonly valid: true }
  | { readonly valid: false; readonly reason: ProfileImageValidationError };

function isAllowedMimeType(mimeType: string): mimeType is AllowedProfileImageMimeType {
  const normalized = mimeType.trim().toLowerCase();
  return (ALLOWED_PROFILE_IMAGE_MIME_TYPES as readonly string[]).includes(normalized);
}

function isValidDimension(dimensionPx: number): boolean {
  return (
    Number.isInteger(dimensionPx) &&
    dimensionPx >= PROFILE_IMAGE_MIN_DIMENSION_PX &&
    dimensionPx <= PROFILE_IMAGE_MAX_DIMENSION_PX
  );
}

export function validateProfileImageMetadata(
  metadata: ProfileImageMetadata,
): ProfileImageValidationResult {
  if (!Number.isFinite(metadata.sizeBytes) || metadata.sizeBytes <= 0) {
    return { valid: false, reason: 'EMPTY_FILE' };
  }

  if (metadata.sizeBytes > PROFILE_IMAGE_MAX_BYTES) {
    return { valid: false, reason: 'TOO_LARGE' };
  }

  if (!isAllowedMimeType(metadata.mimeType)) {
    return { valid: false, reason: 'UNSUPPORTED_TYPE' };
  }

  if (!isValidDimension(metadata.widthPx) || !isValidDimension(metadata.heightPx)) {
    return { valid: false, reason: 'INVALID_DIMENSIONS' };
  }

  return { valid: true };
}
