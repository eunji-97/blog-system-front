import {
  validatePasswordChange,
  validatePasswordConfirmation,
  validateRawPassword,
} from '@/domain/member/password';

describe('password domain rules', () => {
  describe('validateRawPassword', () => {
    it('4종 문자 조합을 충족하는 8자 경계값 비밀번호를 허용한다', () => {
      expect(validateRawPassword('Ab1!aaaa')).toEqual({ valid: true });
    });

    it('4종 문자 조합을 충족하는 72자 경계값 비밀번호를 허용한다', () => {
      const password = `Ab1!${'a'.repeat(68)}`;

      expect(password).toHaveLength(72);
      expect(validateRawPassword(password)).toEqual({ valid: true });
    });

    it('빈 비밀번호를 EMPTY 오류로 거부한다', () => {
      expect(validateRawPassword('')).toEqual({ valid: false, reason: 'EMPTY' });
    });

    it('7자 미만 및 73자 초과 비밀번호를 INVALID_LENGTH 오류로 거부한다', () => {
      expect(validateRawPassword('Ab1!aaa')).toEqual({ valid: false, reason: 'INVALID_LENGTH' });
      expect(validateRawPassword(`Ab1!${'a'.repeat(69)}`)).toEqual({
        valid: false,
        reason: 'INVALID_LENGTH',
      });
    });

    it('영문 대문자, 영문 소문자, 숫자, ASCII 특수문자 중 하나라도 누락되면 MISSING_CHARACTER_TYPES 오류로 거부한다', () => {
      expect(validateRawPassword('ab1!aaaa')).toEqual({
        valid: false,
        reason: 'MISSING_CHARACTER_TYPES',
      });
      expect(validateRawPassword('AB1!AAAA')).toEqual({
        valid: false,
        reason: 'MISSING_CHARACTER_TYPES',
      });
      expect(validateRawPassword('Abc!aaaa')).toEqual({
        valid: false,
        reason: 'MISSING_CHARACTER_TYPES',
      });
      expect(validateRawPassword('Ab12aaaa')).toEqual({
        valid: false,
        reason: 'MISSING_CHARACTER_TYPES',
      });
    });
  });

  describe('validatePasswordConfirmation', () => {
    it('비밀번호와 확인 값이 일치하면 허용한다', () => {
      expect(validatePasswordConfirmation('Ab1!aaaa', 'Ab1!aaaa')).toEqual({ valid: true });
    });

    it('비밀번호와 확인 값이 다르면 MISMATCH 오류로 거부한다', () => {
      expect(validatePasswordConfirmation('Ab1!aaaa', 'Ab1!aaab')).toEqual({
        valid: false,
        reason: 'MISMATCH',
      });
    });
  });

  describe('validatePasswordChange', () => {
    it('유효한 현재 비밀번호, 상이한 새 비밀번호, 일치하는 확인 값을 허용한다', () => {
      expect(validatePasswordChange('OldPass1!', 'NewPass2@', 'NewPass2@')).toEqual({
        valid: true,
      });
    });

    it('현재 비밀번호가 비어 있으면 CURRENT_EMPTY 오류로 거부한다', () => {
      expect(validatePasswordChange('', 'NewPass2@', 'NewPass2@')).toEqual({
        valid: false,
        reason: 'CURRENT_EMPTY',
      });
    });

    it('새 비밀번호가 비어 있으면 NEW_EMPTY 오류로 거부한다', () => {
      expect(validatePasswordChange('OldPass1!', '', '')).toEqual({
        valid: false,
        reason: 'NEW_EMPTY',
      });
    });

    it('새 비밀번호 길이가 범위를 벗어나면 NEW_INVALID_LENGTH 오류로 거부한다', () => {
      expect(validatePasswordChange('OldPass1!', 'Ab1!aaa', 'Ab1!aaa')).toEqual({
        valid: false,
        reason: 'NEW_INVALID_LENGTH',
      });
    });

    it('새 비밀번호 문자 조합이 누락되면 NEW_MISSING_CHARACTER_TYPES 오류로 거부한다', () => {
      expect(validatePasswordChange('OldPass1!', 'newpass22', 'newpass22')).toEqual({
        valid: false,
        reason: 'NEW_MISSING_CHARACTER_TYPES',
      });
    });

    it('새 비밀번호가 현재 비밀번호와 동일하면 SAME_AS_CURRENT 오류로 거부한다', () => {
      expect(validatePasswordChange('OldPass1!', 'OldPass1!', 'OldPass1!')).toEqual({
        valid: false,
        reason: 'SAME_AS_CURRENT',
      });
    });

    it('새 비밀번호와 확인 값이 다르면 CONFIRMATION_MISMATCH 오류로 거부한다', () => {
      expect(validatePasswordChange('OldPass1!', 'NewPass2@', 'NewPass3#')).toEqual({
        valid: false,
        reason: 'CONFIRMATION_MISMATCH',
      });
    });
  });
});
