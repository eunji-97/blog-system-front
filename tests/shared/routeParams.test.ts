import { parsePositiveIntegerParam } from '@/shared/routeParams';

describe('parsePositiveIntegerParam', () => {
  it('양의 정수 문자열과 문자열 배열의 첫 값을 숫자로 변환한다', () => {
    expect(parsePositiveIntegerParam('42')).toBe(42);
    expect(parsePositiveIntegerParam(['15', '99'])).toBe(15);
  });

  it('유효하지 않은 파라미터는 null을 반환한다', () => {
    expect(parsePositiveIntegerParam(undefined)).toBeNull();
    expect(parsePositiveIntegerParam('')).toBeNull();
    expect(parsePositiveIntegerParam('0')).toBeNull();
    expect(parsePositiveIntegerParam('-7')).toBeNull();
    expect(parsePositiveIntegerParam('3.14')).toBeNull();
    expect(parsePositiveIntegerParam('42abc')).toBeNull();
    expect(parsePositiveIntegerParam('99999999999999999999')).toBeNull();
  });
});
