import {
  SecureTokenStorage,
  type SecureStoreAdapter,
} from '@/infrastructure/storage/secureTokenStorage';

function createMockSecureStore(available: boolean): SecureStoreAdapter {
  const map = new Map<string, string>();
  return {
    isAvailableAsync: jest.fn().mockResolvedValue(available),
    getItemAsync: jest.fn(async (key: string) => map.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      map.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      map.delete(key);
    }),
  };
}

describe('SecureTokenStorage', () => {
  it('SecureStore 사용 가능 환경에서 토큰을 저장·조회·삭제한다', async () => {
    const store = createMockSecureStore(true);
    const storage = new SecureTokenStorage(store);

    expect(await storage.getTokens()).toBeNull();

    await storage.saveTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
    expect(await storage.getTokens()).toEqual({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
    });

    await storage.clearTokens();
    expect(await storage.getTokens()).toBeNull();
    expect(store.setItemAsync).toHaveBeenCalledTimes(2);
    expect(store.deleteItemAsync).toHaveBeenCalledTimes(2);
  });

  it('SecureStore 미지원 환경(웹 등)에서는 메모리 폴백으로 안전하게 동작한다', async () => {
    const store = createMockSecureStore(false);
    const storage = new SecureTokenStorage(store);

    await storage.saveTokens({ accessToken: 'web-access', refreshToken: 'web-refresh' });
    expect(await storage.getTokens()).toEqual({
      accessToken: 'web-access',
      refreshToken: 'web-refresh',
    });

    await storage.clearTokens();
    expect(await storage.getTokens()).toBeNull();
    expect(store.setItemAsync).not.toHaveBeenCalled();
  });
});
