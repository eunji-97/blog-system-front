import { login, logout, restoreSession, signUp, type AuthUseCaseDeps } from '@/application/member';
import {
  ApiClientError,
  type AuthRepositoryPort,
  type AuthTokens,
  type MemberProfile,
  type TokenStoragePort,
} from '@/application/ports';

const SAMPLE_MEMBER: MemberProfile = {
  id: 1,
  email: 'hello@example.com',
  nickname: '초록하루',
  profileImageUrl: null,
};

function createDeps(): {
  deps: AuthUseCaseDeps;
  authRepository: jest.Mocked<AuthRepositoryPort>;
  tokenStorage: jest.Mocked<TokenStoragePort>;
} {
  const authRepository: jest.Mocked<AuthRepositoryPort> = {
    register: jest.fn(),
    login: jest.fn(),
    logout: jest.fn(),
    getMe: jest.fn(),
  };

  let stored: AuthTokens | null = null;
  const tokenStorage: jest.Mocked<TokenStoragePort> = {
    getTokens: jest.fn(async () => stored),
    saveTokens: jest.fn(async (tokens) => {
      stored = tokens;
    }),
    clearTokens: jest.fn(async () => {
      stored = null;
    }),
  };

  return {
    deps: { authRepository, tokenStorage },
    authRepository,
    tokenStorage,
  };
}

describe('authUseCases', () => {
  describe('signUp', () => {
    it('유효한 입력으로 회원가입하면 정규화된 이메일로 register를 호출하고 성공을 반환한다', async () => {
      const { deps, authRepository } = createDeps();
      authRepository.register.mockResolvedValueOnce(SAMPLE_MEMBER);

      const result = await signUp(deps, {
        email: '  Hello@Example.COM ',
        rawPassword: 'Password1!',
        passwordConfirmation: 'Password1!',
        nickname: '초록하루',
      });

      expect(result).toEqual({ ok: true, member: SAMPLE_MEMBER });
      expect(authRepository.register).toHaveBeenCalledWith({
        email: 'hello@example.com',
        rawPassword: 'Password1!',
        nickname: '초록하루',
      });
    });

    it('클라이언트 사전 검증 오류가 있으면 API를 호출하지 않고 필드 오류를 반환한다', async () => {
      const { deps, authRepository } = createDeps();

      const result = await signUp(deps, {
        email: 'green@example',
        rawPassword: 'weak',
        passwordConfirmation: 'different',
        nickname: 'a',
      });

      expect(result).toEqual({
        ok: false,
        fieldErrors: {
          email: '올바른 이메일 형식을 입력해 주세요.',
          rawPassword: '비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.',
          passwordConfirmation: '비밀번호가 일치하지 않아요.',
          nickname: '닉네임은 완성형 한글과 숫자로 2~20자 입력해 주세요.',
        },
      });
      expect(authRepository.register).not.toHaveBeenCalled();
    });

    it.each([
      ['DUPLICATE_EMAIL', 409, '이미 사용 중인 이메일이에요.', 'email'],
      ['INVALID_EMAIL', 400, '올바른 이메일 형식을 입력해 주세요.', 'email'],
      ['DUPLICATE_NICKNAME', 409, '이미 사용 중인 닉네임이에요.', 'nickname'],
      ['INVALID_NICKNAME', 400, '닉네임은 완성형 한글과 숫자로 2~20자 입력해 주세요.', 'nickname'],
      [
        'INVALID_RAW_PASSWORD',
        400,
        '비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.',
        'rawPassword',
      ],
    ] as const)(
      '서버 오류(%s)를 해당 필드 오류(%s)로 매핑한다',
      async (code, status, userMessage, field) => {
        const { deps, authRepository } = createDeps();
        authRepository.register.mockRejectedValueOnce(
          new ApiClientError({ status, code, userMessage }),
        );

        const result = await signUp(deps, {
          email: 'hello@example.com',
          rawPassword: 'Password1!',
          passwordConfirmation: 'Password1!',
          nickname: '초록하루',
        });

        expect(result).toEqual({
          ok: false,
          fieldErrors: { [field]: userMessage },
        });
      },
    );

    it('일반 서버 오류나 알 수 없는 예외는 formError로 반환한다', async () => {
      const { deps, authRepository } = createDeps();
      authRepository.register.mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: null,
          userMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
        }),
      );

      const first = await signUp(deps, {
        email: 'hello@example.com',
        rawPassword: 'Password1!',
        passwordConfirmation: 'Password1!',
        nickname: '초록하루',
      });
      expect(first).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });

      authRepository.register.mockRejectedValueOnce(new Error('unexpected'));
      const second = await signUp(deps, {
        email: 'hello@example.com',
        rawPassword: 'Password1!',
        passwordConfirmation: 'Password1!',
        nickname: '초록하루',
      });
      expect(second).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('login', () => {
    it('정상 로그인 시 토큰을 보안 저장소에 저장하고 내 정보를 조회해 반환한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();
      authRepository.login.mockResolvedValueOnce({
        accessToken: 'acc-1',
        tokenType: 'Bearer',
        expiresInSeconds: 1800,
        refreshToken: 'ref-1',
        refreshTokenExpiresInSeconds: 1209600,
      });
      authRepository.getMe.mockResolvedValueOnce(SAMPLE_MEMBER);

      const result = await login(deps, {
        email: '  Hello@Example.COM  ',
        rawPassword: 'Password1!',
      });

      expect(result).toEqual({ ok: true, member: SAMPLE_MEMBER });
      expect(authRepository.login).toHaveBeenCalledWith({
        email: 'hello@example.com',
        rawPassword: 'Password1!',
      });
      expect(tokenStorage.saveTokens).toHaveBeenCalledWith({
        accessToken: 'acc-1',
        refreshToken: 'ref-1',
      });
    });

    it('이메일 형식 오류나 빈 비밀번호는 API 호출 없이 필드 오류를 반환한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();

      const result = await login(deps, { email: 'invalid', rawPassword: '' });

      expect(result).toEqual({
        ok: false,
        fieldErrors: {
          email: '올바른 이메일 형식을 입력해 주세요.',
          rawPassword: '비밀번호를 입력해 주세요.',
        },
      });
      expect(authRepository.login).not.toHaveBeenCalled();
      expect(tokenStorage.saveTokens).not.toHaveBeenCalled();
    });

    it('인증 실패(401) 시 토큰을 저장하지 않고 formError를 반환한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();
      authRepository.login.mockRejectedValueOnce(
        new ApiClientError({
          status: 401,
          code: 'INVALID_CREDENTIALS',
          userMessage: '이메일 또는 비밀번호가 올바르지 않아요.',
        }),
      );

      const result = await login(deps, {
        email: 'hello@example.com',
        rawPassword: 'WrongPassword1!',
      });

      expect(result).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '이메일 또는 비밀번호가 올바르지 않아요.',
      });
      expect(tokenStorage.saveTokens).not.toHaveBeenCalled();
    });

    it('로그인 후 getMe 조회가 실패하면 저장한 토큰을 즉시 롤백 삭제한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();
      authRepository.login.mockResolvedValueOnce({
        accessToken: 'acc-1',
        tokenType: 'Bearer',
        expiresInSeconds: 1800,
        refreshToken: 'ref-1',
        refreshTokenExpiresInSeconds: 1209600,
      });
      authRepository.getMe.mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: null,
          userMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
        }),
      );

      const result = await login(deps, {
        email: 'hello@example.com',
        rawPassword: 'Password1!',
      });

      expect(result).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
      expect(tokenStorage.clearTokens).toHaveBeenCalledTimes(1);
    });

    it('알 수 없는 예외 발생 시 기본 오류 문구를 반환한다', async () => {
      const { deps, authRepository } = createDeps();
      authRepository.login.mockRejectedValueOnce(new Error('boom'));

      const result = await login(deps, {
        email: 'hello@example.com',
        rawPassword: 'Password1!',
      });

      expect(result).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });

    it('getMe에서 알 수 없는 예외 발생 시에도 토큰을 정리하고 기본 오류 문구를 반환한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();
      authRepository.login.mockResolvedValueOnce({
        accessToken: 'acc-1',
        tokenType: 'Bearer',
        expiresInSeconds: 1800,
        refreshToken: 'ref-1',
        refreshTokenExpiresInSeconds: 1209600,
      });
      authRepository.getMe.mockRejectedValueOnce(new Error('boom'));

      const result = await login(deps, {
        email: 'hello@example.com',
        rawPassword: 'Password1!',
      });

      expect(result).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
      expect(tokenStorage.clearTokens).toHaveBeenCalledTimes(1);
    });
  });

  describe('logout', () => {
    it('저장된 리프레시 토큰으로 원격 로그아웃 후 로컬 토큰을 삭제한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();
      await tokenStorage.saveTokens({ accessToken: 'acc-1', refreshToken: 'ref-1' });
      authRepository.logout.mockResolvedValueOnce(undefined);

      await logout(deps);

      expect(authRepository.logout).toHaveBeenCalledWith('ref-1');
      expect(tokenStorage.clearTokens).toHaveBeenCalledTimes(1);
    });

    it('원격 로그아웃 API가 실패해도 로컬 토큰은 반드시 삭제한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();
      await tokenStorage.saveTokens({ accessToken: 'acc-1', refreshToken: 'ref-1' });
      authRepository.logout.mockRejectedValueOnce(new Error('network fail'));

      await logout(deps);

      expect(tokenStorage.clearTokens).toHaveBeenCalledTimes(1);
    });

    it('저장된 토큰이 없으면 원격 로그아웃을 호출하지 않고 정리만 수행한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();

      await logout(deps);

      expect(authRepository.logout).not.toHaveBeenCalled();
      expect(tokenStorage.clearTokens).toHaveBeenCalledTimes(1);
    });
  });

  describe('restoreSession', () => {
    it('저장된 토큰이 없으면 비회원 상태를 반환한다', async () => {
      const { deps, authRepository } = createDeps();

      const result = await restoreSession(deps);

      expect(result).toEqual({ authenticated: false, member: null, networkError: false });
      expect(authRepository.getMe).not.toHaveBeenCalled();
    });

    it('유효한 토큰이 있으면 내 정보를 복원한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();
      await tokenStorage.saveTokens({ accessToken: 'acc-1', refreshToken: 'ref-1' });
      authRepository.getMe.mockResolvedValueOnce(SAMPLE_MEMBER);

      const result = await restoreSession(deps);

      expect(result).toEqual({
        authenticated: true,
        member: SAMPLE_MEMBER,
        networkError: false,
      });
    });

    it.each([401, 404])(
      '세션 복원 중 HTTP %i 오류가 발생하면 저장된 토큰을 삭제하고 비회원으로 전환한다',
      async (status) => {
        const { deps, authRepository, tokenStorage } = createDeps();
        await tokenStorage.saveTokens({ accessToken: 'acc-1', refreshToken: 'ref-1' });
        authRepository.getMe.mockRejectedValueOnce(
          new ApiClientError({ status, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
        );

        const result = await restoreSession(deps);

        expect(result).toEqual({ authenticated: false, member: null, networkError: false });
        expect(tokenStorage.clearTokens).toHaveBeenCalledTimes(1);
      },
    );

    it('네트워크 오류 시 기존 토큰을 삭제하지 않고 networkError=true를 반환한다', async () => {
      const { deps, authRepository, tokenStorage } = createDeps();
      await tokenStorage.saveTokens({ accessToken: 'acc-1', refreshToken: 'ref-1' });
      authRepository.getMe.mockRejectedValueOnce(
        new ApiClientError({
          status: null,
          code: null,
          userMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
          isNetworkError: true,
        }),
      );

      const result = await restoreSession(deps);

      expect(result).toEqual({ authenticated: false, member: null, networkError: true });
      expect(tokenStorage.clearTokens).not.toHaveBeenCalled();
    });
  });
});
