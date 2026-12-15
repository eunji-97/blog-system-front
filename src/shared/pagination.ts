export const DEFAULT_PAGE_SIZE = 20;
export const MIN_PAGE_SIZE = 1;
export const MAX_PAGE_SIZE = 100;

export function toApiPage(uiPage: number): number {
  if (!Number.isInteger(uiPage) || uiPage < 1) {
    return 0;
  }
  return uiPage - 1;
}

export function toUiPage(apiPage: number): number {
  if (!Number.isInteger(apiPage) || apiPage < 0) {
    return 1;
  }
  return apiPage + 1;
}

export function normalizePageSize(size: number): number {
  if (!Number.isInteger(size) || size < MIN_PAGE_SIZE) {
    return DEFAULT_PAGE_SIZE;
  }
  if (size > MAX_PAGE_SIZE) {
    return MAX_PAGE_SIZE;
  }
  return size;
}
