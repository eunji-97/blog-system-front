import { DEFAULT_PAGE_SIZE, normalizePageSize, toApiPage, toUiPage } from '@/shared/pagination';

describe('pagination shared helpers', () => {
  describe('toApiPage', () => {
    it('1-based UI 페이지를 0-based API 페이지로 변환한다', () => {
      expect(toApiPage(1)).toBe(0);
      expect(toApiPage(3)).toBe(2);
    });

    it('1 미만이거나 정수가 아닌 UI 페이지는 0으로 보정한다', () => {
      expect(toApiPage(0)).toBe(0);
      expect(toApiPage(-2)).toBe(0);
      expect(toApiPage(1.5)).toBe(0);
    });
  });

  describe('toUiPage', () => {
    it('0-based API 페이지를 1-based UI 페이지로 변환한다', () => {
      expect(toUiPage(0)).toBe(1);
      expect(toUiPage(2)).toBe(3);
    });

    it('0 미만이거나 정수가 아닌 API 페이지는 1로 보정한다', () => {
      expect(toUiPage(-1)).toBe(1);
      expect(toUiPage(0.5)).toBe(1);
    });
  });

  describe('normalizePageSize', () => {
    it('허용 범위(1~100)의 정수 크기는 그대로 반환한다', () => {
      expect(normalizePageSize(1)).toBe(1);
      expect(normalizePageSize(20)).toBe(20);
      expect(normalizePageSize(100)).toBe(100);
    });

    it('1 미만이거나 정수가 아닌 크기는 기본값(20)으로 보정하고 100 초과는 100으로 제한한다', () => {
      expect(normalizePageSize(0)).toBe(DEFAULT_PAGE_SIZE);
      expect(normalizePageSize(-5)).toBe(DEFAULT_PAGE_SIZE);
      expect(normalizePageSize(10.5)).toBe(DEFAULT_PAGE_SIZE);
      expect(normalizePageSize(101)).toBe(100);
    });
  });
});
