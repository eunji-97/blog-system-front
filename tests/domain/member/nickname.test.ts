import { validateNickname } from '@/domain/member/nickname';

describe('nickname domain rules', () => {
  it('완성형 한글과 숫자로 구성된 닉네임을 허용한다', () => {
    expect(validateNickname('초록하루2026')).toEqual({
      valid: true,
      value: '초록하루2026',
    });
  });

  it('최소 길이(2자)와 최대 길이(20자) 경계값을 허용한다', () => {
    const minNickname = '봄1';
    const maxNickname = '가'.repeat(20);

    expect(validateNickname(minNickname)).toEqual({ valid: true, value: minNickname });
    expect(validateNickname(maxNickname)).toEqual({ valid: true, value: maxNickname });
  });

  it('빈 문자열을 EMPTY 오류로 거부한다', () => {
    expect(validateNickname('')).toEqual({ valid: false, reason: 'EMPTY' });
  });

  it('1자 미만 또는 21자 초과 닉네임을 INVALID_LENGTH 오류로 거부한다', () => {
    expect(validateNickname('가')).toEqual({ valid: false, reason: 'INVALID_LENGTH' });
    expect(validateNickname('가'.repeat(21))).toEqual({
      valid: false,
      reason: 'INVALID_LENGTH',
    });
  });

  it.each(['green1', '초록 하루', '초록_하루', '초록ㅋ', '초록ㅏ', '초록!'])(
    '완성형 한글과 숫자 이외 문자가 포함된 닉네임(%s)을 INVALID_CHARACTERS 오류로 거부한다',
    (invalid) => {
      expect(validateNickname(invalid)).toEqual({
        valid: false,
        reason: 'INVALID_CHARACTERS',
      });
    },
  );
});
