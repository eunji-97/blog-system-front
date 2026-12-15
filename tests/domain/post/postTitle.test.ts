import { validatePostTitle } from '@/domain/post/postTitle';

describe('validatePostTitle', () => {
  it('유효한 제목의 앞뒤 공백을 제거하여 성공 결과를 반환한다', () => {
    expect(validatePostTitle('  산책에서 발견한 작은 봄  ')).toEqual({
      valid: true,
      value: '산책에서 발견한 작은 봄',
    });
  });

  it('최소 길이 경계값(1자) 제목을 허용한다', () => {
    expect(validatePostTitle('가')).toEqual({
      valid: true,
      value: '가',
    });
  });

  it('최대 길이 경계값(100자) 제목을 허용한다', () => {
    const title = '가'.repeat(100);

    expect(validatePostTitle(title)).toEqual({
      valid: true,
      value: title,
    });
  });

  it('빈 문자열과 공백 전용 제목을 EMPTY 오류로 거부한다', () => {
    expect(validatePostTitle('')).toEqual({ valid: false, reason: 'EMPTY' });
    expect(validatePostTitle('   \t\n  ')).toEqual({ valid: false, reason: 'EMPTY' });
  });

  it('100자를 초과한 101자 제목을 TOO_LONG 오류로 거부한다', () => {
    const title = '가'.repeat(101);

    expect(validatePostTitle(title)).toEqual({
      valid: false,
      reason: 'TOO_LONG',
    });
  });
});
