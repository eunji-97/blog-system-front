import {
  DEFAULT_API_ORIGIN,
  resolveApiOrigin,
  resolveProfileImageUrl,
} from '@/infrastructure/api/apiConfig';

describe('apiConfig', () => {
  describe('resolveApiOrigin', () => {
    it('명시된 오리진의 말미 슬래시를 제거하여 반환한다', () => {
      expect(resolveApiOrigin('https://api.saitgeul.kr///')).toBe('https://api.saitgeul.kr');
    });

    it('값이 비어 있으면 기본 로컬 오리진(http://localhost:8080)을 반환한다', () => {
      expect(resolveApiOrigin('   ')).toBe(DEFAULT_API_ORIGIN);
    });
  });

  describe('resolveProfileImageUrl', () => {
    it('상대 경로에 API 오리진을 결합한다', () => {
      expect(
        resolveProfileImageUrl('/api/v1/profile-images/abc.png', 'http://localhost:8080/'),
      ).toBe('http://localhost:8080/api/v1/profile-images/abc.png');
    });

    it('절대 URL은 그대로 유지한다', () => {
      expect(resolveProfileImageUrl('https://cdn.example.com/a.webp')).toBe(
        'https://cdn.example.com/a.webp',
      );
    });

    it('null 또는 공백 문자열에는 null을 반환한다', () => {
      expect(resolveProfileImageUrl(null)).toBeNull();
      expect(resolveProfileImageUrl('  ')).toBeNull();
    });
  });
});
