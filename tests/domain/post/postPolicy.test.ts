import {
  formatPostDate,
  formatPostDateTime,
  isPostEdited,
  isPostOwner,
} from '@/domain/post/postPolicy';

describe('postPolicy domain rules', () => {
  describe('isPostOwner', () => {
    it('작성자 식별자와 로그인 회원 식별자가 일치하면 true를 반환한다', () => {
      expect(isPostOwner(42, 42)).toBe(true);
    });

    it('비회원(null)이거나 타 회원 식별자이면 false를 반환한다', () => {
      expect(isPostOwner(42, null)).toBe(false);
      expect(isPostOwner(42, 99)).toBe(false);
    });
  });

  describe('isPostEdited', () => {
    it('updatedAt과 createdAt이 다르면 수정된 게시물로 판별한다', () => {
      expect(isPostEdited('2026-04-18T01:24:00Z', '2026-04-18T04:06:00Z')).toBe(true);
    });

    it('updatedAt과 createdAt이 동일하면 수정되지 않은 게시물로 판별한다', () => {
      expect(isPostEdited('2026-04-18T01:24:00Z', '2026-04-18T01:24:00Z')).toBe(false);
    });
  });

  describe('formatPostDate / formatPostDateTime', () => {
    it('UTC ISO 시각을 KST(UTC+9) 기준 YYYY.MM.DD와 YYYY.MM.DD HH:mm으로 변환한다', () => {
      expect(formatPostDate('2026-04-18T01:24:00Z')).toBe('2026.04.18');
      expect(formatPostDateTime('2026-04-18T01:24:00Z')).toBe('2026.04.18 10:24');
    });

    it('UTC 자정 이전 시각이 KST 변환 시 다음 날로 넘어가는 경계를 정확히 계산한다', () => {
      expect(formatPostDate('2026-04-17T15:05:00Z')).toBe('2026.04.18');
      expect(formatPostDateTime('2026-04-17T15:05:00Z')).toBe('2026.04.18 00:05');
    });

    it('명시적 오프셋(UTC+0)을 전달하면 해당 오프셋 기준으로 포맷한다', () => {
      expect(formatPostDate('2026-01-02T03:04:00Z', 0)).toBe('2026.01.02');
      expect(formatPostDateTime('2026-01-02T03:04:00Z', 0)).toBe('2026.01.02 03:04');
    });

    it('유효하지 않은 날짜 문자열에는 빈 문자열을 반환한다', () => {
      expect(formatPostDate('not-a-date')).toBe('');
      expect(formatPostDateTime('not-a-date')).toBe('');
    });
  });
});
