import { formatCommentCharCount, validateCommentContent } from '@/domain/comment/commentContent';

describe('commentContent domain rules', () => {
  describe('validateCommentContent', () => {
    it('유효한 댓글 본문의 앞뒤 공백을 제거하여 성공 결과를 반환한다', () => {
      expect(validateCommentContent('  저도 저녁 산책을 좋아해요!  ')).toEqual({
        valid: true,
        value: '저도 저녁 산책을 좋아해요!',
      });
    });

    it('최소 길이(1자)와 최대 길이(1,000자) 경계값을 허용한다', () => {
      const maxContent = '가'.repeat(1000);

      expect(validateCommentContent('가')).toEqual({ valid: true, value: '가' });
      expect(validateCommentContent(maxContent)).toEqual({ valid: true, value: maxContent });
    });

    it('빈 문자열과 공백 전용 본문을 EMPTY 오류로 거부한다', () => {
      expect(validateCommentContent('')).toEqual({ valid: false, reason: 'EMPTY' });
      expect(validateCommentContent('   \n\t  ')).toEqual({ valid: false, reason: 'EMPTY' });
    });

    it('앞뒤 공백 제거 후 1,000자를 초과하는 본문을 TOO_LONG 오류로 거부한다', () => {
      expect(validateCommentContent('가'.repeat(1001))).toEqual({
        valid: false,
        reason: 'TOO_LONG',
      });
    });
  });

  describe('formatCommentCharCount', () => {
    it('현재 글자 수와 최대 한도(1,000)를 포맷하여 반환한다', () => {
      expect(formatCommentCharCount('')).toBe('0 / 1,000');
      expect(formatCommentCharCount('저도 저녁 산책을 좋아해요!')).toBe('15 / 1,000');
      expect(formatCommentCharCount('가'.repeat(1000))).toBe('1,000 / 1,000');
    });
  });
});
