import type { MemberProfile } from './authRepository';
import type { PickedProfileImage } from './imagePicker';

export interface ChangePasswordPayload {
  readonly currentRawPassword: string;
  readonly newRawPassword: string;
}

export interface MemberRepositoryPort {
  updateNickname(nickname: string): Promise<MemberProfile>;
  changePassword(payload: ChangePasswordPayload): Promise<void>;
  withdraw(currentRawPassword: string): Promise<void>;
  uploadProfileImage(image: PickedProfileImage): Promise<MemberProfile>;
  deleteProfileImage(): Promise<void>;
}
