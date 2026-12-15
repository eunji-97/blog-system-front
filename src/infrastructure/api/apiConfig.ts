export const DEFAULT_API_ORIGIN = 'http://localhost:8080';
export const API_V1_PREFIX = '/api/v1';

function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') {
    end -= 1;
  }
  return value.slice(0, end);
}

export function resolveApiOrigin(envOrigin?: string): string {
  const raw = envOrigin ?? process.env.EXPO_PUBLIC_API_BASE_URL ?? '';
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return DEFAULT_API_ORIGIN;
  }
  return stripTrailingSlashes(trimmed);
}

export function resolveProfileImageUrl(
  profileImageUrl: string | null,
  apiOrigin: string = resolveApiOrigin(),
): string | null {
  if (profileImageUrl === null) {
    return null;
  }
  const trimmed = profileImageUrl.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${resolveApiOrigin(apiOrigin)}${normalizedPath}`;
}
