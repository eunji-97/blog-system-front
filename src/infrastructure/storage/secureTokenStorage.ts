import * as SecureStore from 'expo-secure-store';

import type { AuthTokens, TokenStoragePort } from '@/application/ports';

const ACCESS_TOKEN_KEY = 'saitgeul.access_token';
const REFRESH_TOKEN_KEY = 'saitgeul.refresh_token';

export interface SecureStoreAdapter {
  isAvailableAsync(): Promise<boolean>;
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

const defaultSecureStore: SecureStoreAdapter = {
  isAvailableAsync: () => SecureStore.isAvailableAsync(),
  getItemAsync: (key) => SecureStore.getItemAsync(key),
  setItemAsync: (key, value) => SecureStore.setItemAsync(key, value),
  deleteItemAsync: (key) => SecureStore.deleteItemAsync(key),
};

export class SecureTokenStorage implements TokenStoragePort {
  private readonly store: SecureStoreAdapter;
  private readonly memoryFallback = new Map<string, string>();

  constructor(store: SecureStoreAdapter = defaultSecureStore) {
    this.store = store;
  }

  async getTokens(): Promise<AuthTokens | null> {
    const available = await this.store.isAvailableAsync();
    const accessToken = available
      ? await this.store.getItemAsync(ACCESS_TOKEN_KEY)
      : (this.memoryFallback.get(ACCESS_TOKEN_KEY) ?? null);
    const refreshToken = available
      ? await this.store.getItemAsync(REFRESH_TOKEN_KEY)
      : (this.memoryFallback.get(REFRESH_TOKEN_KEY) ?? null);

    if (!accessToken || !refreshToken) {
      return null;
    }

    return { accessToken, refreshToken };
  }

  async saveTokens(tokens: AuthTokens): Promise<void> {
    const available = await this.store.isAvailableAsync();
    if (available) {
      await Promise.all([
        this.store.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
        this.store.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
      ]);
      return;
    }

    this.memoryFallback.set(ACCESS_TOKEN_KEY, tokens.accessToken);
    this.memoryFallback.set(REFRESH_TOKEN_KEY, tokens.refreshToken);
  }

  async clearTokens(): Promise<void> {
    const available = await this.store.isAvailableAsync();
    if (available) {
      await Promise.all([
        this.store.deleteItemAsync(ACCESS_TOKEN_KEY),
        this.store.deleteItemAsync(REFRESH_TOKEN_KEY),
      ]);
      return;
    }

    this.memoryFallback.delete(ACCESS_TOKEN_KEY);
    this.memoryFallback.delete(REFRESH_TOKEN_KEY);
  }
}
