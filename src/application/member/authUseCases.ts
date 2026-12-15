import {
  isApiClientError,
  type AuthRepositoryPort,
  type MemberProfile,
  type TokenStoragePort,
} from '@/application/ports';
import {
  validateEmail,
  validateNickname,
  validatePasswordConfirmation,
  validateRawPassword,
} from '@/domain/member';

export interface AuthUseCaseDeps {
  readonly authRepository: AuthRepositoryPort;
  readonly tokenStorage: TokenStoragePort;
}

export interface SignUpFormInput {
  readonly email: string;
  readonly rawPassword: string;
  readonly passwordConfirmation: string;
  readonly nickname: string;
}

export interface SignUpFieldErrors {
  readonly email?: string;
  readonly rawPassword?: string;
  readonly passwordConfirmation?: string;
  readonly nickname?: string;
}

export type SignUpResult =
  | { readonly ok: true; readonly member: MemberProfile }
  | {
      readonly ok: false;
      readonly fieldErrors: SignUpFieldErrors;
      readonly formError?: string;
    };

export interface LoginFormInput {
  readonly email: string;
  readonly rawPassword: string;
}

export interface LoginFieldErrors {
  readonly email?: string;
  readonly rawPassword?: string;
}

export type LoginResult =
  | { readonly ok: true; readonly member: MemberProfile }
  | {
      readonly ok: false;
      readonly fieldErrors: LoginFieldErrors;
      readonly formError?: string;
    };

export interface RestoreSessionResult {
  readonly authenticated: boolean;
  readonly member: MemberProfile | null;
  readonly networkError: boolean;
}

const DEFAULT_ERROR_MESSAGE = '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
const EMAIL_FORMAT_ERROR_MESSAGE = '올바른 이메일 형식을 입력해 주세요.';
const PASSWORD_POLICY_ERROR_MESSAGE =
  '비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.';
const PASSWORD_MISMATCH_ERROR_MESSAGE = '비밀번호가 일치하지 않아요.';
const NICKNAME_FORMAT_ERROR_MESSAGE = '닉네임은 완성형 한글과 숫자로 2~20자 입력해 주세요.';
const PASSWORD_REQUIRED_ERROR_MESSAGE = '비밀번호를 입력해 주세요.';

function validateSignUpFields(input: SignUpFormInput): {
  readonly fieldErrors: SignUpFieldErrors;
  readonly normalizedEmail: string;
  readonly normalizedNickname: string;
} {
  const errors: {
    email?: string;
    rawPassword?: string;
    passwordConfirmation?: string;
    nickname?: string;
  } = {};

  const emailResult = validateEmail(input.email);
  if (!emailResult.valid) {
    errors.email = EMAIL_FORMAT_ERROR_MESSAGE;
  }

  const passwordResult = validateRawPassword(input.rawPassword);
  if (!passwordResult.valid) {
    errors.rawPassword = PASSWORD_POLICY_ERROR_MESSAGE;
  }

  const confirmResult = validatePasswordConfirmation(input.rawPassword, input.passwordConfirmation);
  if (!confirmResult.valid) {
    errors.passwordConfirmation = PASSWORD_MISMATCH_ERROR_MESSAGE;
  }

  const nicknameResult = validateNickname(input.nickname);
  if (!nicknameResult.valid) {
    errors.nickname = NICKNAME_FORMAT_ERROR_MESSAGE;
  }

  return {
    fieldErrors: errors,
    normalizedEmail: emailResult.valid ? emailResult.value : '',
    normalizedNickname: nicknameResult.valid ? nicknameResult.value : '',
  };
}

function mapSignUpServerError(error: unknown): SignUpResult {
  if (!isApiClientError(error)) {
    return { ok: false, fieldErrors: {}, formError: DEFAULT_ERROR_MESSAGE };
  }

  if (error.code === 'DUPLICATE_EMAIL' || error.code === 'INVALID_EMAIL') {
    return { ok: false, fieldErrors: { email: error.userMessage } };
  }

  if (error.code === 'DUPLICATE_NICKNAME' || error.code === 'INVALID_NICKNAME') {
    return { ok: false, fieldErrors: { nickname: error.userMessage } };
  }

  if (error.code === 'INVALID_RAW_PASSWORD') {
    return { ok: false, fieldErrors: { rawPassword: error.userMessage } };
  }

  return { ok: false, fieldErrors: {}, formError: error.userMessage };
}

export async function signUp(deps: AuthUseCaseDeps, input: SignUpFormInput): Promise<SignUpResult> {
  const { fieldErrors, normalizedEmail, normalizedNickname } = validateSignUpFields(input);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  try {
    const member = await deps.authRepository.register({
      email: normalizedEmail,
      rawPassword: input.rawPassword,
      nickname: normalizedNickname,
    });
    return { ok: true, member };
  } catch (error) {
    return mapSignUpServerError(error);
  }
}

export async function login(deps: AuthUseCaseDeps, input: LoginFormInput): Promise<LoginResult> {
  const fieldErrors: { email?: string; rawPassword?: string } = {};

  const emailResult = validateEmail(input.email);
  if (!emailResult.valid) {
    fieldErrors.email = EMAIL_FORMAT_ERROR_MESSAGE;
  }

  if (input.rawPassword.length === 0) {
    fieldErrors.rawPassword = PASSWORD_REQUIRED_ERROR_MESSAGE;
  }

  if (Object.keys(fieldErrors).length > 0 || !emailResult.valid) {
    return { ok: false, fieldErrors };
  }

  try {
    const tokens = await deps.authRepository.login({
      email: emailResult.value,
      rawPassword: input.rawPassword,
    });
    await deps.tokenStorage.saveTokens({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });

    try {
      const member = await deps.authRepository.getMe();
      return { ok: true, member };
    } catch (meError) {
      await deps.tokenStorage.clearTokens();
      const message = isApiClientError(meError) ? meError.userMessage : DEFAULT_ERROR_MESSAGE;
      return { ok: false, fieldErrors: {}, formError: message };
    }
  } catch (error) {
    const message = isApiClientError(error) ? error.userMessage : DEFAULT_ERROR_MESSAGE;
    return { ok: false, fieldErrors: {}, formError: message };
  }
}

export async function logout(deps: AuthUseCaseDeps): Promise<void> {
  const tokens = await deps.tokenStorage.getTokens();
  try {
    if (tokens !== null) {
      await deps.authRepository.logout(tokens.refreshToken);
    }
  } catch {
    // 원격 로그아웃 요청이 실패하더라도 로컬 세션은 반드시 종료한다.
  } finally {
    await deps.tokenStorage.clearTokens();
  }
}

export async function restoreSession(deps: AuthUseCaseDeps): Promise<RestoreSessionResult> {
  const tokens = await deps.tokenStorage.getTokens();
  if (tokens === null) {
    return { authenticated: false, member: null, networkError: false };
  }

  try {
    const member = await deps.authRepository.getMe();
    return { authenticated: true, member, networkError: false };
  } catch (error) {
    if (isApiClientError(error) && (error.status === 401 || error.status === 404)) {
      await deps.tokenStorage.clearTokens();
      return { authenticated: false, member: null, networkError: false };
    }
    return { authenticated: false, member: null, networkError: true };
  }
}
