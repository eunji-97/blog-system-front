import { validatePostContent } from '@/domain/post/postContent';

describe('validatePostContent', () => {
  it('유효한 본문을 원문 공백·줄바꿈을 보존하여 허용한다', () => {
    const content = '  첫 번째 문단\n\n두 번째 문단  ';

    expect(validatePostContent(content)).toEqual({
      valid: true,
      value: content,
    });
  });

  it('최소 길이(1자)와 최대 길이(10,000자) 경계값을 허용한다', () => {
    const maxContent = '가'.repeat(10_000);

    expect(validatePostContent('가')).toEqual({ valid: true, value: '가' });
    expect(validatePostContent(maxContent)).toEqual({ valid: true, value: maxContent });
  });

  it('빈 문자열과 공백 전용 본문을 EMPTY 오류로 거부한다', () => {
    expect(validatePostContent('')).toEqual({ valid: false, reason: 'EMPTY' });
    expect(validatePostContent('  \n\t  ')).toEqual({ valid: false, reason: 'EMPTY' });
  });

  it('원문 길이가 10,000자를 초과하면 앞뒤 공백 포함 여부와 무관하게 TOO_LONG 오류로 거부한다', () => {
    expect(validatePostContent('가'.repeat(10_001))).toEqual({
      valid: false,
      reason: 'TOO_LONG',
    });
    expect(validatePostContent(` ${'가'.repeat(10_000)}`)).toEqual({
      valid: false,
      reason: 'TOO_LONG',
    });
  });
});
