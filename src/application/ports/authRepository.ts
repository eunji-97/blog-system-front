export interface MemberProfile {
  readonly id: number;
  readonly email: string;
  readonly nickname: string;
  readonly profileImageUrl: string | null;
}

export interface LoginTokensResult {
  readonly accessToken: string;
  readonly tokenType: 'Bearer';
  readonly expiresInSeconds: number;
  readonly refreshToken: string;
  readonly refreshTokenExpiresInSeconds: number;
}

export interface RegisterMemberInput {
  readonly email: string;
  readonly rawPassword: string;
  readonly nickname: string;
}

export interface LoginInput {
  readonly email: string;
  readonly rawPassword: string;
}

export interface AuthRepositoryPort {
  register(input: RegisterMemberInput): Promise<MemberProfile>;
  login(input: LoginInput): Promise<LoginTokensResult>;
  logout(refreshToken: string): Promise<void>;
  getMe(): Promise<MemberProfile>;
}
