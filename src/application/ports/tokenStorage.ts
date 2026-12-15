export interface AuthTokens {
  readonly accessToken: string;
  readonly refreshToken: string;
}

export interface TokenStoragePort {
  getTokens(): Promise<AuthTokens | null>;
  saveTokens(tokens: AuthTokens): Promise<void>;
  clearTokens(): Promise<void>;
}
