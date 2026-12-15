import { resolveAuthorDisplayName, WITHDRAWN_MEMBER_NICKNAME } from '@/domain/member/memberDisplay';

describe('memberDisplay domain rules', () => {
  it('활성 회원의 닉네임을 그대로 반환한다', () => {
    expect(resolveAuthorDisplayName('초록하루')).toBe('초록하루');
  });

  it('닉네임이 null이거나 공백이면 탈퇴한 회원을 반환한다', () => {
    expect(resolveAuthorDisplayName(null)).toBe(WITHDRAWN_MEMBER_NICKNAME);
    expect(resolveAuthorDisplayName('   ')).toBe('탈퇴한 회원');
  });
});
