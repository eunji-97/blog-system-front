import { normalizeEmail, validateEmail } from '@/domain/member/email';

describe('email domain rules', () => {
  describe('normalizeEmail', () => {
    it('앞뒤 공백을 제거하고 소문자로 정규화한다', () => {
      expect(normalizeEmail('  Hello.User@Example.COM  ')).toBe('hello.user@example.com');
    });
  });

  describe('validateEmail', () => {
    it('정상 이메일을 소문자 정규화하여 허용한다', () => {
      expect(validateEmail('  Hello.User+tag@sub.example-site.co.kr  ')).toEqual({
        valid: true,
        value: 'hello.user+tag@sub.example-site.co.kr',
      });
    });

    it('단일 문자 로컬 파트와 단일 문자 도메인 레이블을 허용한다', () => {
      expect(validateEmail('a@b.co')).toEqual({
        valid: true,
        value: 'a@b.co',
      });
    });

    it('최대 길이 경계값(254자) 이메일을 허용한다', () => {
      const domain = '@example.com';
      const local = 'a'.repeat(254 - domain.length);
      const email = `${local}${domain}`;

      expect(email).toHaveLength(254);
      expect(validateEmail(email)).toEqual({ valid: true, value: email });
    });

    it('빈 문자열과 공백 전용 이메일을 EMPTY 오류로 거부한다', () => {
      expect(validateEmail('')).toEqual({ valid: false, reason: 'EMPTY' });
      expect(validateEmail('   \t ')).toEqual({ valid: false, reason: 'EMPTY' });
    });

    it('255자 초과 이메일을 TOO_LONG 오류로 거부한다', () => {
      const domain = '@example.com';
      const local = 'a'.repeat(255 - domain.length);
      const email = `${local}${domain}`;

      expect(email).toHaveLength(255);
      expect(validateEmail(email)).toEqual({ valid: false, reason: 'TOO_LONG' });
    });

    it.each([
      'green@example',
      'plainaddress',
      'a@b@c.com',
      'a@b.co@c.com',
      '@example.com',
      '.start@example.com',
      'end.@example.com',
      'two..dots@example.com',
      'bad space@example.com',
      'user@-bad.com',
      'user@bad-.com',
      'user@example.c',
      'user@example.12',
      'user@example.co1',
      'user@example.1co',
      'user@.example.com',
    ])('유효하지 않은 이메일 형식(%s)을 INVALID_FORMAT 오류로 거부한다', (invalid) => {
      expect(validateEmail(invalid)).toEqual({ valid: false, reason: 'INVALID_FORMAT' });
    });
  });
});
