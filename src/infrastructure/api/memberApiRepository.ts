import type {
  ChangePasswordPayload,
  MemberProfile,
  MemberRepositoryPort,
  PickedProfileImage,
} from '@/application/ports';

import type { ApiClient } from './apiClient';
import { resolveApiOrigin, resolveProfileImageUrl } from './apiConfig';

interface MemberResponseDto {
  readonly id: number;
  readonly email: string;
  readonly nickname: string;
  readonly profileImageUrl: string | null;
}

interface ReactNativeFormFile {
  readonly uri: string;
  readonly name: string;
  readonly type: string;
}

export class MemberApiRepository implements MemberRepositoryPort {
  private readonly apiClient: ApiClient;
  private readonly apiOrigin: string;

  constructor(apiClient: ApiClient, apiOrigin?: string) {
    this.apiClient = apiClient;
    this.apiOrigin = resolveApiOrigin(apiOrigin);
  }

  async updateNickname(nickname: string): Promise<MemberProfile> {
    const dto = await this.apiClient.request<MemberResponseDto>({
      method: 'PATCH',
      path: '/members/me/nickname',
      body: { nickname },
      auth: 'required',
    });
    return this.toMemberProfile(dto);
  }

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    await this.apiClient.request<void>({
      method: 'PATCH',
      path: '/members/me/password',
      body: payload,
      auth: 'required',
    });
  }

  async withdraw(currentRawPassword: string): Promise<void> {
    await this.apiClient.request<void>({
      method: 'DELETE',
      path: '/members/me',
      body: { currentRawPassword },
      auth: 'required',
    });
  }

  async uploadProfileImage(image: PickedProfileImage): Promise<MemberProfile> {
    const formData = new FormData();
    if (image.webFile !== undefined) {
      formData.append('file', image.webFile, image.fileName);
    } else {
      const nativeFile: ReactNativeFormFile = {
        uri: image.uri,
        name: image.fileName,
        type: image.mimeType,
      };
      formData.append('file', nativeFile as unknown as Blob);
    }

    const dto = await this.apiClient.request<MemberResponseDto>({
      method: 'PUT',
      path: '/members/me/profile-image',
      formData,
      auth: 'required',
    });
    return this.toMemberProfile(dto);
  }

  async deleteProfileImage(): Promise<void> {
    await this.apiClient.request<void>({
      method: 'DELETE',
      path: '/members/me/profile-image',
      auth: 'required',
    });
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
