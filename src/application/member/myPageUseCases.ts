import {
  isApiClientError,
  type ImagePickerPort,
  type MemberProfile,
  type MemberRepositoryPort,
  type PickedProfileImage,
  type TokenStoragePort,
} from '@/application/ports';
import {
  validateNickname,
  validatePasswordChange,
  validateProfileImageMetadata,
  type PasswordChangeValidationError,
} from '@/domain/member';

export const PASSWORD_CHANGED_TOAST_MESSAGE = '비밀번호가 변경됐어요. 다시 로그인해 주세요.';

const DEFAULT_SAVE_ERROR_MESSAGE = '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
const NICKNAME_FORMAT_ERROR_MESSAGE = '닉네임은 완성형 한글과 숫자로 2~20자 입력해 주세요.';
const CURRENT_PASSWORD_REQUIRED_MESSAGE = '현재 비밀번호를 입력해 주세요.';
const PASSWORD_POLICY_ERROR_MESSAGE =
  '비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.';
const SAME_AS_CURRENT_PASSWORD_MESSAGE = '새 비밀번호는 현재 비밀번호와 달라야 해요.';
const PASSWORD_MISMATCH_ERROR_MESSAGE = '비밀번호가 일치하지 않아요.';
const IMAGE_FORMAT_OR_RESOLUTION_ERROR = '사진 형식 또는 해상도를 확인해 주세요.';
const IMAGE_FORMAT_OR_RESOLUTION_DETAIL = 'JPEG·PNG·WEBP · 최대 4,096 × 4,096px';
const IMAGE_TOO_LARGE_ERROR = '5MB 이하의 사진을 선택해 주세요.';
const IMAGE_TOO_LARGE_DETAIL = '용량을 줄인 후 다시 업로드해 주세요.';
const IMAGE_PERMISSION_DENIED_ERROR = '사진 보관함 접근 권한이 필요해요.';
const IMAGE_PERMISSION_DENIED_DETAIL = '기기 설정에서 사진 접근 권한을 허용해 주세요.';

export interface MyPageUseCaseDeps {
  readonly memberRepository: MemberRepositoryPort;
  readonly tokenStorage: TokenStoragePort;
  readonly imagePicker: ImagePickerPort;
}

export type UploadProfileImageResult =
  | { readonly ok: true; readonly member: MemberProfile }
  | {
      readonly ok: false;
      readonly errorMessage: string;
      readonly detailMessage?: string;
      readonly unauthorized?: boolean;
    };

export type PickAndUploadProfileImageResult =
  { readonly status: 'canceled' } | ({ readonly status: 'completed' } & UploadProfileImageResult);

export type DeleteProfileImageResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly unauthorized: boolean; readonly errorMessage: string };

export type UpdateNicknameResult =
  | { readonly ok: true; readonly member: MemberProfile }
  | {
      readonly ok: false;
      readonly fieldError?: string;
      readonly formError?: string;
      readonly unauthorized?: boolean;
    };

export interface ChangePasswordInput {
  readonly currentRawPassword: string;
  readonly newRawPassword: string;
  readonly newPasswordConfirmation: string;
}

export interface ChangePasswordFieldErrors {
  readonly currentRawPassword?: string;
  readonly newRawPassword?: string;
  readonly newPasswordConfirmation?: string;
}

export type ChangePasswordResult =
  | { readonly ok: true; readonly toastMessage: string }
  | {
      readonly ok: false;
      readonly fieldErrors: ChangePasswordFieldErrors;
      readonly formError?: string;
      readonly unauthorized?: boolean;
    };

export type WithdrawMemberResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly fieldError?: string;
      readonly formError?: string;
      readonly unauthorized?: boolean;
    };

function mapPasswordValidationError(
  reason: PasswordChangeValidationError,
): ChangePasswordFieldErrors {
  switch (reason) {
    case 'CURRENT_EMPTY':
      return { currentRawPassword: CURRENT_PASSWORD_REQUIRED_MESSAGE };
    case 'SAME_AS_CURRENT':
      return { newRawPassword: SAME_AS_CURRENT_PASSWORD_MESSAGE };
    case 'CONFIRMATION_MISMATCH':
      return { newPasswordConfirmation: PASSWORD_MISMATCH_ERROR_MESSAGE };
    case 'NEW_EMPTY':
    case 'NEW_INVALID_LENGTH':
    case 'NEW_MISSING_CHARACTER_TYPES':
      return { newRawPassword: PASSWORD_POLICY_ERROR_MESSAGE };
  }
}

function mapUploadImageServerError(error: unknown): UploadProfileImageResult {
  if (!isApiClientError(error)) {
    return { ok: false, errorMessage: DEFAULT_SAVE_ERROR_MESSAGE };
  }

  if (error.status === 401) {
    return { ok: false, unauthorized: true, errorMessage: error.userMessage };
  }

  if (error.status === 413 || error.code === 'PROFILE_IMAGE_TOO_LARGE') {
    return {
      ok: false,
      errorMessage: IMAGE_TOO_LARGE_ERROR,
      detailMessage: IMAGE_TOO_LARGE_DETAIL,
    };
  }

  if (error.status === 400 || error.code === 'INVALID_PROFILE_IMAGE') {
    return {
      ok: false,
      errorMessage: IMAGE_FORMAT_OR_RESOLUTION_ERROR,
      detailMessage: IMAGE_FORMAT_OR_RESOLUTION_DETAIL,
    };
  }

  return { ok: false, errorMessage: error.userMessage };
}

export async function uploadProfileImage(
  deps: Pick<MyPageUseCaseDeps, 'memberRepository'>,
  image: PickedProfileImage,
): Promise<UploadProfileImageResult> {
  const validation = validateProfileImageMetadata({
    mimeType: image.mimeType,
    sizeBytes: image.sizeBytes,
    widthPx: image.widthPx,
    heightPx: image.heightPx,
  });

  if (!validation.valid) {
    if (validation.reason === 'TOO_LARGE') {
      return {
        ok: false,
        errorMessage: IMAGE_TOO_LARGE_ERROR,
        detailMessage: IMAGE_TOO_LARGE_DETAIL,
      };
    }
    return {
      ok: false,
      errorMessage: IMAGE_FORMAT_OR_RESOLUTION_ERROR,
      detailMessage: IMAGE_FORMAT_OR_RESOLUTION_DETAIL,
    };
  }

  try {
    const member = await deps.memberRepository.uploadProfileImage(image);
    return { ok: true, member };
  } catch (error) {
    return mapUploadImageServerError(error);
  }
}

export async function pickAndUploadProfileImage(
  deps: Pick<MyPageUseCaseDeps, 'memberRepository' | 'imagePicker'>,
): Promise<PickAndUploadProfileImageResult> {
  const picked = await deps.imagePicker.pickProfileImage();
  if (picked.status === 'canceled') {
    return { status: 'canceled' };
  }

  if (picked.status === 'permission_denied') {
    return {
      status: 'completed',
      ok: false,
      errorMessage: IMAGE_PERMISSION_DENIED_ERROR,
      detailMessage: IMAGE_PERMISSION_DENIED_DETAIL,
    };
  }

  const uploadResult = await uploadProfileImage(deps, picked.image);
  return { status: 'completed', ...uploadResult };
}

export async function deleteProfileImage(
  deps: Pick<MyPageUseCaseDeps, 'memberRepository'>,
): Promise<DeleteProfileImageResult> {
  try {
    await deps.memberRepository.deleteProfileImage();
    return { ok: true };
  } catch (error) {
    if (isApiClientError(error)) {
      return {
        ok: false,
        unauthorized: error.status === 401,
        errorMessage: error.userMessage,
      };
    }
    return { ok: false, unauthorized: false, errorMessage: DEFAULT_SAVE_ERROR_MESSAGE };
  }
}

export async function updateNickname(
  deps: Pick<MyPageUseCaseDeps, 'memberRepository'>,
  rawNickname: string,
): Promise<UpdateNicknameResult> {
  const validation = validateNickname(rawNickname);
  if (!validation.valid) {
    return { ok: false, fieldError: NICKNAME_FORMAT_ERROR_MESSAGE };
  }

  try {
    const member = await deps.memberRepository.updateNickname(validation.value);
    return { ok: true, member };
  } catch (error) {
    if (!isApiClientError(error)) {
      return { ok: false, formError: DEFAULT_SAVE_ERROR_MESSAGE };
    }

    if (error.status === 401) {
      return { ok: false, unauthorized: true, formError: error.userMessage };
    }

    if (
      error.status === 409 ||
      error.code === 'DUPLICATE_NICKNAME' ||
      error.code === 'INVALID_NICKNAME'
    ) {
      return { ok: false, fieldError: error.userMessage };
    }

    return { ok: false, formError: error.userMessage };
  }
}

export async function changePassword(
  deps: Pick<MyPageUseCaseDeps, 'memberRepository' | 'tokenStorage'>,
  input: ChangePasswordInput,
): Promise<ChangePasswordResult> {
  const validation = validatePasswordChange(
    input.currentRawPassword,
    input.newRawPassword,
    input.newPasswordConfirmation,
  );
  if (!validation.valid) {
    return {
      ok: false,
      fieldErrors: mapPasswordValidationError(validation.reason),
    };
  }

  try {
    await deps.memberRepository.changePassword({
      currentRawPassword: input.currentRawPassword,
      newRawPassword: input.newRawPassword,
    });
    await deps.tokenStorage.clearTokens();
    return { ok: true, toastMessage: PASSWORD_CHANGED_TOAST_MESSAGE };
  } catch (error) {
    if (!isApiClientError(error)) {
      return { ok: false, fieldErrors: {}, formError: DEFAULT_SAVE_ERROR_MESSAGE };
    }

    if (error.status === 401) {
      return { ok: false, fieldErrors: {}, unauthorized: true, formError: error.userMessage };
    }

    if (error.code === 'INVALID_CURRENT_PASSWORD') {
      return { ok: false, fieldErrors: { currentRawPassword: error.userMessage } };
    }

    if (error.code === 'SAME_AS_CURRENT_PASSWORD' || error.code === 'INVALID_RAW_PASSWORD') {
      return { ok: false, fieldErrors: { newRawPassword: error.userMessage } };
    }

    return { ok: false, fieldErrors: {}, formError: error.userMessage };
  }
}

export async function withdrawMember(
  deps: Pick<MyPageUseCaseDeps, 'memberRepository' | 'tokenStorage'>,
  currentRawPassword: string,
): Promise<WithdrawMemberResult> {
  if (currentRawPassword.length === 0) {
    return { ok: false, fieldError: CURRENT_PASSWORD_REQUIRED_MESSAGE };
  }

  try {
    await deps.memberRepository.withdraw(currentRawPassword);
    await deps.tokenStorage.clearTokens();
    return { ok: true };
  } catch (error) {
    if (!isApiClientError(error)) {
      return { ok: false, formError: DEFAULT_SAVE_ERROR_MESSAGE };
    }

    if (error.status === 401) {
      return { ok: false, unauthorized: true, formError: error.userMessage };
    }

    if (error.code === 'INVALID_CURRENT_PASSWORD') {
      return { ok: false, fieldError: error.userMessage };
    }

    return { ok: false, formError: error.userMessage };
  }
}
