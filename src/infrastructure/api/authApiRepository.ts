import type {
  AuthRepositoryPort,
  LoginInput,
  LoginTokensResult,
  MemberProfile,
  RegisterMemberInput,
} from '@/application/ports';

import type { ApiClient } from './apiClient';
import { resolveApiOrigin, resolveProfileImageUrl } from './apiConfig';

interface MemberResponseDto {
  readonly id: number;
  readonly email: string;
  readonly nickname: string;
  readonly profileImageUrl: string | null;
}

export class AuthApiRepository implements AuthRepositoryPort {
  private readonly apiClient: ApiClient;
  private readonly apiOrigin: string;

  constructor(apiClient: ApiClient, apiOrigin?: string) {
    this.apiClient = apiClient;
    this.apiOrigin = resolveApiOrigin(apiOrigin);
  }

  async register(input: RegisterMemberInput): Promise<MemberProfile> {
    const dto = await this.apiClient.request<MemberResponseDto>({
      method: 'POST',
      path: '/members',
      body: input,
      auth: 'none',
    });
    return this.toMemberProfile(dto);
  }

  async login(input: LoginInput): Promise<LoginTokensResult> {
    return this.apiClient.request<LoginTokensResult>({
      method: 'POST',
      path: '/auth/login',
      body: input,
      auth: 'none',
    });
  }

  async logout(refreshToken: string): Promise<void> {
    await this.apiClient.request<void>({
      method: 'POST',
      path: '/auth/logout',
      body: { refreshToken },
      auth: 'none',
    });
  }

  async getMe(): Promise<MemberProfile> {
    const dto = await this.apiClient.request<MemberResponseDto>({
      method: 'GET',
      path: '/members/me',
      auth: 'required',
    });
    return this.toMemberProfile(dto);
  }

  private toMemberProfile(dto: MemberResponseDto): MemberProfile {
    return {
      id: dto.id,
      email: dto.email,
      nickname: dto.nickname,
      profileImageUrl: resolveProfileImageUrl(dto.profileImageUrl, this.apiOrigin),
    };
  }
}
