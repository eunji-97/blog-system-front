import {
  canReplyToComment,
  formatCommentDateTime,
  isCommentOwner,
  resolveCommentDepth,
} from '@/domain/comment/commentPolicy';

describe('commentPolicy domain rules', () => {
  describe('resolveCommentDepth & canReplyToComment', () => {
    it('parentId가 null이면 최상위 댓글(depth 0)로 판별하고 답글을 허용한다', () => {
      expect(resolveCommentDepth(null)).toBe(0);
      expect(canReplyToComment(null)).toBe(true);
    });

    it('parentId가 존재하면 답글(depth 1)로 판별하고 추가 답글을 거부한다', () => {
      expect(resolveCommentDepth(10)).toBe(1);
      expect(canReplyToComment(10)).toBe(false);
    });
  });

  describe('isCommentOwner', () => {
    it('댓글 작성자와 로그인 회원 식별자가 같으면 true를 반환한다', () => {
      expect(isCommentOwner(7, 7)).toBe(true);
    });

    it('비회원(null)이거나 타 회원이면 false를 반환한다', () => {
      expect(isCommentOwner(7, null)).toBe(false);
      expect(isCommentOwner(7, 8)).toBe(false);
    });
  });

  describe('formatCommentDateTime', () => {
    it('UTC ISO 시각을 KST(UTC+9) 기준 MM.DD HH:mm으로 변환한다', () => {
      expect(formatCommentDateTime('2026-04-18T01:42:00Z')).toBe('04.18 10:42');
    });

    it('자정 경계 시각과 명시적 UTC+0 오프셋을 정확히 포맷한다', () => {
      expect(formatCommentDateTime('2026-04-17T15:05:00Z')).toBe('04.18 00:05');
      expect(formatCommentDateTime('2026-01-02T03:04:00Z', 0)).toBe('01.02 03:04');
    });

    it('유효하지 않은 날짜 문자열에는 빈 문자열을 반환한다', () => {
      expect(formatCommentDateTime('invalid-date')).toBe('');
    });
  });
});
