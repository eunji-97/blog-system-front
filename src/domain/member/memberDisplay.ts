export const WITHDRAWN_MEMBER_NICKNAME = '탈퇴한 회원';

export function resolveAuthorDisplayName(nickname: string | null): string {
  if (nickname === null || nickname.trim().length === 0) {
    return WITHDRAWN_MEMBER_NICKNAME;
  }
  return nickname;
}
