import {
  changePassword,
  deleteProfileImage,
  PASSWORD_CHANGED_TOAST_MESSAGE,
  pickAndUploadProfileImage,
  updateNickname,
  uploadProfileImage,
  withdrawMember,
  type MyPageUseCaseDeps,
} from '@/application/member';
import {
  ApiClientError,
  type ImagePickerPort,
  type MemberProfile,
  type MemberRepositoryPort,
  type PickedProfileImage,
  type TokenStoragePort,
} from '@/application/ports';

const SAMPLE_MEMBER: MemberProfile = {
  id: 1,
  email: 'user@example.com',
  nickname: '새닉네임2',
  profileImageUrl: 'http://localhost:8080/api/v1/profile-images/avatar.png',
};

const VALID_IMAGE: PickedProfileImage = {
  uri: 'file:///avatar.png',
  fileName: 'avatar.png',
  mimeType: 'image/png',
  sizeBytes: 200_000,
  widthPx: 800,
  heightPx: 800,
};

function createDeps(): {
  deps: MyPageUseCaseDeps;
  memberRepository: jest.Mocked<MemberRepositoryPort>;
  tokenStorage: jest.Mocked<TokenStoragePort>;
  imagePicker: jest.Mocked<ImagePickerPort>;
} {
  const memberRepository: jest.Mocked<MemberRepositoryPort> = {
    updateNickname: jest.fn(),
    changePassword: jest.fn(),
    withdraw: jest.fn(),
    uploadProfileImage: jest.fn(),
    deleteProfileImage: jest.fn(),
  };
  const tokenStorage: jest.Mocked<TokenStoragePort> = {
    getTokens: jest.fn(),
    saveTokens: jest.fn(),
    clearTokens: jest.fn().mockResolvedValue(undefined),
  };
  const imagePicker: jest.Mocked<ImagePickerPort> = {
    pickProfileImage: jest.fn(),
  };

  return {
    deps: { memberRepository, tokenStorage, imagePicker },
    memberRepository,
    tokenStorage,
    imagePicker,
  };
}

describe('myPageUseCases', () => {
  describe('uploadProfileImage & pickAndUploadProfileImage', () => {
    it('유효한 프로필 사진을 업로드하고 갱신된 회원 정보를 반환한다', async () => {
      const { deps, memberRepository } = createDeps();
      memberRepository.uploadProfileImage.mockResolvedValueOnce(SAMPLE_MEMBER);

      const result = await uploadProfileImage(deps, VALID_IMAGE);

      expect(result).toEqual({ ok: true, member: SAMPLE_MEMBER });
      expect(memberRepository.uploadProfileImage).toHaveBeenCalledWith(VALID_IMAGE);
    });

    it('형식·해상도·빈 파일 또는 5MB 초과 시 API를 호출하지 않고 규격 안내를 반환한다', async () => {
      const { deps, memberRepository } = createDeps();

      expect(
        await uploadProfileImage(deps, { ...VALID_IMAGE, sizeBytes: 5 * 1024 * 1024 + 1 }),
      ).toEqual({
        ok: false,
        errorMessage: '5MB 이하의 사진을 선택해 주세요.',
        detailMessage: '용량을 줄인 후 다시 업로드해 주세요.',
      });

      expect(await uploadProfileImage(deps, { ...VALID_IMAGE, mimeType: 'image/gif' })).toEqual({
        ok: false,
        errorMessage: '사진 형식 또는 해상도를 확인해 주세요.',
        detailMessage: 'JPEG·PNG·WEBP · 최대 4,096 × 4,096px',
      });

      expect(await uploadProfileImage(deps, { ...VALID_IMAGE, widthPx: 4097 })).toEqual({
        ok: false,
        errorMessage: '사진 형식 또는 해상도를 확인해 주세요.',
        detailMessage: 'JPEG·PNG·WEBP · 최대 4,096 × 4,096px',
      });

      expect(await uploadProfileImage(deps, { ...VALID_IMAGE, sizeBytes: 0 })).toEqual({
        ok: false,
        errorMessage: '사진 형식 또는 해상도를 확인해 주세요.',
        detailMessage: 'JPEG·PNG·WEBP · 최대 4,096 × 4,096px',
      });

      expect(memberRepository.uploadProfileImage).not.toHaveBeenCalled();
    });

    it('업로드 서버 오류(401, 413, 400, 500, 알 수 없는 예외)를 정확히 매핑한다', async () => {
      const { deps, memberRepository } = createDeps();

      memberRepository.uploadProfileImage.mockRejectedValueOnce(
        new ApiClientError({ status: 401, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
      );
      expect(await uploadProfileImage(deps, VALID_IMAGE)).toEqual({
        ok: false,
        unauthorized: true,
        errorMessage: '만료',
      });

      memberRepository.uploadProfileImage.mockRejectedValueOnce(
        new ApiClientError({ status: 413, code: null, userMessage: '용량 초과' }),
      );
      expect(await uploadProfileImage(deps, VALID_IMAGE)).toEqual({
        ok: false,
        errorMessage: '5MB 이하의 사진을 선택해 주세요.',
        detailMessage: '용량을 줄인 후 다시 업로드해 주세요.',
      });

      memberRepository.uploadProfileImage.mockRejectedValueOnce(
        new ApiClientError({ status: 422, code: 'PROFILE_IMAGE_TOO_LARGE', userMessage: '초과' }),
      );
      expect(await uploadProfileImage(deps, VALID_IMAGE)).toEqual({
        ok: false,
        errorMessage: '5MB 이하의 사진을 선택해 주세요.',
        detailMessage: '용량을 줄인 후 다시 업로드해 주세요.',
      });

      memberRepository.uploadProfileImage.mockRejectedValueOnce(
        new ApiClientError({ status: 400, code: null, userMessage: '잘못된 요청' }),
      );
      expect(await uploadProfileImage(deps, VALID_IMAGE)).toEqual({
        ok: false,
        errorMessage: '사진 형식 또는 해상도를 확인해 주세요.',
        detailMessage: 'JPEG·PNG·WEBP · 최대 4,096 × 4,096px',
      });

      memberRepository.uploadProfileImage.mockRejectedValueOnce(
        new ApiClientError({ status: 422, code: 'INVALID_PROFILE_IMAGE', userMessage: '오류' }),
      );
      expect(await uploadProfileImage(deps, VALID_IMAGE)).toEqual({
        ok: false,
        errorMessage: '사진 형식 또는 해상도를 확인해 주세요.',
        detailMessage: 'JPEG·PNG·WEBP · 최대 4,096 × 4,096px',
      });

      memberRepository.uploadProfileImage.mockRejectedValueOnce(
        new ApiClientError({ status: 500, code: null, userMessage: '서버 오류' }),
      );
      expect(await uploadProfileImage(deps, VALID_IMAGE)).toEqual({
        ok: false,
        errorMessage: '서버 오류',
      });

      memberRepository.uploadProfileImage.mockRejectedValueOnce(new Error('boom'));
      expect(await uploadProfileImage(deps, VALID_IMAGE)).toEqual({
        ok: false,
        errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });

    it('이미지 피커 취소·권한 거부·선택 후 업로드를 분기한다', async () => {
      const { deps, imagePicker, memberRepository } = createDeps();

      imagePicker.pickProfileImage.mockResolvedValueOnce({ status: 'canceled' });
      expect(await pickAndUploadProfileImage(deps)).toEqual({ status: 'canceled' });

      imagePicker.pickProfileImage.mockResolvedValueOnce({ status: 'permission_denied' });
      expect(await pickAndUploadProfileImage(deps)).toEqual({
        status: 'completed',
        ok: false,
        errorMessage: '사진 보관함 접근 권한이 필요해요.',
        detailMessage: '기기 설정에서 사진 접근 권한을 허용해 주세요.',
      });

      imagePicker.pickProfileImage.mockResolvedValueOnce({
        status: 'selected',
        image: VALID_IMAGE,
      });
      memberRepository.uploadProfileImage.mockResolvedValueOnce(SAMPLE_MEMBER);
      expect(await pickAndUploadProfileImage(deps)).toEqual({
        status: 'completed',
        ok: true,
        member: SAMPLE_MEMBER,
      });
    });
  });

  describe('deleteProfileImage', () => {
    it('기본 이미지 삭제 성공 및 오류(401, 500, 알 수 없는 예외)를 반환한다', async () => {
      const { deps, memberRepository } = createDeps();

      memberRepository.deleteProfileImage.mockResolvedValueOnce(undefined);
      expect(await deleteProfileImage(deps)).toEqual({ ok: true });

      memberRepository.deleteProfileImage.mockRejectedValueOnce(
        new ApiClientError({ status: 401, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
      );
      expect(await deleteProfileImage(deps)).toEqual({
        ok: false,
        unauthorized: true,
        errorMessage: '만료',
      });

      memberRepository.deleteProfileImage.mockRejectedValueOnce(
        new ApiClientError({ status: 500, code: null, userMessage: '서버 오류' }),
      );
      expect(await deleteProfileImage(deps)).toEqual({
        ok: false,
        unauthorized: false,
        errorMessage: '서버 오류',
      });

      memberRepository.deleteProfileImage.mockRejectedValueOnce(new Error('boom'));
      expect(await deleteProfileImage(deps)).toEqual({
        ok: false,
        unauthorized: false,
        errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('updateNickname', () => {
    it('유효한 닉네임을 저장하고 갱신된 회원 정보를 반환한다', async () => {
      const { deps, memberRepository } = createDeps();
      memberRepository.updateNickname.mockResolvedValueOnce(SAMPLE_MEMBER);

      const result = await updateNickname(deps, '새닉네임2');

      expect(result).toEqual({ ok: true, member: SAMPLE_MEMBER });
      expect(memberRepository.updateNickname).toHaveBeenCalledWith('새닉네임2');
    });

    it('닉네임 형식을 위반하면 API를 호출하지 않고 필드 오류를 반환한다', async () => {
      const { deps, memberRepository } = createDeps();

      expect(await updateNickname(deps, 'a')).toEqual({
        ok: false,
        fieldError: '닉네임은 완성형 한글과 숫자로 2~20자 입력해 주세요.',
      });
      expect(await updateNickname(deps, ' 새닉네임2 ')).toEqual({
        ok: false,
        fieldError: '닉네임은 완성형 한글과 숫자로 2~20자 입력해 주세요.',
      });
      expect(memberRepository.updateNickname).not.toHaveBeenCalled();
    });

    it('서버 오류(401, 409, DUPLICATE_NICKNAME, INVALID_NICKNAME, 500, 알 수 없는 예외)를 분기한다', async () => {
      const { deps, memberRepository } = createDeps();

      memberRepository.updateNickname.mockRejectedValueOnce(
        new ApiClientError({ status: 401, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
      );
      expect(await updateNickname(deps, '새닉네임2')).toEqual({
        ok: false,
        unauthorized: true,
        formError: '만료',
      });

      memberRepository.updateNickname.mockRejectedValueOnce(
        new ApiClientError({ status: 409, code: null, userMessage: '중복' }),
      );
      expect(await updateNickname(deps, '새닉네임2')).toEqual({
        ok: false,
        fieldError: '중복',
      });

      memberRepository.updateNickname.mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'DUPLICATE_NICKNAME',
          userMessage: '이미 사용 중인 닉네임이에요.',
        }),
      );
      expect(await updateNickname(deps, '새닉네임2')).toEqual({
        ok: false,
        fieldError: '이미 사용 중인 닉네임이에요.',
      });

      memberRepository.updateNickname.mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'INVALID_NICKNAME',
          userMessage: '닉네임 형식 오류',
        }),
      );
      expect(await updateNickname(deps, '새닉네임2')).toEqual({
        ok: false,
        fieldError: '닉네임 형식 오류',
      });

      memberRepository.updateNickname.mockRejectedValueOnce(
        new ApiClientError({ status: 500, code: null, userMessage: '서버 오류' }),
      );
      expect(await updateNickname(deps, '새닉네임2')).toEqual({
        ok: false,
        formError: '서버 오류',
      });

      memberRepository.updateNickname.mockRejectedValueOnce(new Error('boom'));
      expect(await updateNickname(deps, '새닉네임2')).toEqual({
        ok: false,
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('changePassword', () => {
    it('클라이언트 사전 검증 위반 시 API를 호출하지 않고 토큰을 유지한다', async () => {
      const { deps, memberRepository, tokenStorage } = createDeps();

      expect(
        await changePassword(deps, {
          currentRawPassword: '',
          newRawPassword: 'NewPassword1!',
          newPasswordConfirmation: 'NewPassword1!',
        }),
      ).toEqual({
        ok: false,
        fieldErrors: { currentRawPassword: '현재 비밀번호를 입력해 주세요.' },
      });

      expect(
        await changePassword(deps, {
          currentRawPassword: 'OldPassword1!',
          newRawPassword: '',
          newPasswordConfirmation: '',
        }),
      ).toEqual({
        ok: false,
        fieldErrors: {
          newRawPassword:
            '비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.',
        },
      });

      expect(
        await changePassword(deps, {
          currentRawPassword: 'OldPassword1!',
          newRawPassword: 'Short1!',
          newPasswordConfirmation: 'Short1!',
        }),
      ).toEqual({
        ok: false,
        fieldErrors: {
          newRawPassword:
            '비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.',
        },
      });

      expect(
        await changePassword(deps, {
          currentRawPassword: 'OldPassword1!',
          newRawPassword: 'password123!',
          newPasswordConfirmation: 'password123!',
        }),
      ).toEqual({
        ok: false,
        fieldErrors: {
          newRawPassword:
            '비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.',
        },
      });

      expect(
        await changePassword(deps, {
          currentRawPassword: 'OldPassword1!',
          newRawPassword: 'OldPassword1!',
          newPasswordConfirmation: 'OldPassword1!',
        }),
      ).toEqual({
        ok: false,
        fieldErrors: { newRawPassword: '새 비밀번호는 현재 비밀번호와 달라야 해요.' },
      });

      expect(
        await changePassword(deps, {
          currentRawPassword: 'OldPassword1!',
          newRawPassword: 'NewPassword1!',
          newPasswordConfirmation: 'OtherPassword1!',
        }),
      ).toEqual({
        ok: false,
        fieldErrors: { newPasswordConfirmation: '비밀번호가 일치하지 않아요.' },
      });

      expect(memberRepository.changePassword).not.toHaveBeenCalled();
      expect(tokenStorage.clearTokens).not.toHaveBeenCalled();
    });

    it('비밀번호 변경 성공 시 즉시 토큰을 삭제하고 재로그인 토스트 문구를 반환한다', async () => {
      const { deps, memberRepository, tokenStorage } = createDeps();
      memberRepository.changePassword.mockResolvedValueOnce(undefined);

      const result = await changePassword(deps, {
        currentRawPassword: 'OldPassword1!',
        newRawPassword: 'NewPassword1!',
        newPasswordConfirmation: 'NewPassword1!',
      });

      expect(result).toEqual({ ok: true, toastMessage: PASSWORD_CHANGED_TOAST_MESSAGE });
      expect(memberRepository.changePassword).toHaveBeenCalledWith({
        currentRawPassword: 'OldPassword1!',
        newRawPassword: 'NewPassword1!',
      });
      expect(tokenStorage.clearTokens).toHaveBeenCalledTimes(1);
    });

    it('서버 오류 시 토큰을 유지하고 필드·폼 오류를 정확히 분기한다', async () => {
      const { deps, memberRepository, tokenStorage } = createDeps();
      const validInput = {
        currentRawPassword: 'OldPassword1!',
        newRawPassword: 'NewPassword1!',
        newPasswordConfirmation: 'NewPassword1!',
      };

      memberRepository.changePassword.mockRejectedValueOnce(
        new ApiClientError({ status: 401, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
      );
      expect(await changePassword(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: {},
        unauthorized: true,
        formError: '만료',
      });

      memberRepository.changePassword.mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'INVALID_CURRENT_PASSWORD',
          userMessage: '현재 비밀번호가 올바르지 않아요.',
        }),
      );
      expect(await changePassword(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: { currentRawPassword: '현재 비밀번호가 올바르지 않아요.' },
      });

      memberRepository.changePassword.mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'SAME_AS_CURRENT_PASSWORD',
          userMessage: '새 비밀번호는 현재 비밀번호와 달라야 해요.',
        }),
      );
      expect(await changePassword(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: { newRawPassword: '새 비밀번호는 현재 비밀번호와 달라야 해요.' },
      });

      memberRepository.changePassword.mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'INVALID_RAW_PASSWORD',
          userMessage: '정책 오류',
        }),
      );
      expect(await changePassword(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: { newRawPassword: '정책 오류' },
      });

      memberRepository.changePassword.mockRejectedValueOnce(
        new ApiClientError({ status: 500, code: null, userMessage: '서버 오류' }),
      );
      expect(await changePassword(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '서버 오류',
      });

      memberRepository.changePassword.mockRejectedValueOnce(new Error('boom'));
      expect(await changePassword(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });

      expect(tokenStorage.clearTokens).not.toHaveBeenCalled();
    });
  });

  describe('withdrawMember', () => {
    it('현재 비밀번호가 비어 있으면 API를 호출하지 않고 토큰을 유지한다', async () => {
      const { deps, memberRepository, tokenStorage } = createDeps();

      expect(await withdrawMember(deps, '')).toEqual({
        ok: false,
        fieldError: '현재 비밀번호를 입력해 주세요.',
      });
      expect(memberRepository.withdraw).not.toHaveBeenCalled();
      expect(tokenStorage.clearTokens).not.toHaveBeenCalled();
    });

    it('회원 탈퇴 성공 시 토큰을 삭제하고, 실패 시 토큰을 유지한다', async () => {
      const { deps, memberRepository, tokenStorage } = createDeps();
      memberRepository.withdraw.mockResolvedValueOnce(undefined);

      expect(await withdrawMember(deps, 'Current1!')).toEqual({ ok: true });
      expect(memberRepository.withdraw).toHaveBeenCalledWith('Current1!');
      expect(tokenStorage.clearTokens).toHaveBeenCalledTimes(1);

      tokenStorage.clearTokens.mockClear();

      memberRepository.withdraw.mockRejectedValueOnce(
        new ApiClientError({ status: 401, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
      );
      expect(await withdrawMember(deps, 'Current1!')).toEqual({
        ok: false,
        unauthorized: true,
        formError: '만료',
      });

      memberRepository.withdraw.mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'INVALID_CURRENT_PASSWORD',
          userMessage: '현재 비밀번호가 올바르지 않아요.',
        }),
      );
      expect(await withdrawMember(deps, 'Wrong1!')).toEqual({
        ok: false,
        fieldError: '현재 비밀번호가 올바르지 않아요.',
      });

      memberRepository.withdraw.mockRejectedValueOnce(
        new ApiClientError({ status: 500, code: null, userMessage: '서버 오류' }),
      );
      expect(await withdrawMember(deps, 'Current1!')).toEqual({
        ok: false,
        formError: '서버 오류',
      });

      memberRepository.withdraw.mockRejectedValueOnce(new Error('boom'));
      expect(await withdrawMember(deps, 'Current1!')).toEqual({
        ok: false,
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });

      expect(tokenStorage.clearTokens).not.toHaveBeenCalled();
    });
  });

  describe('상태 코드 미노출 검증 (AC-M38)', () => {
    it('마이페이지 유스케이스 오류 문구에 HTTP 상태 코드 번호가 포함되지 않는다', async () => {
      const { deps, imagePicker } = createDeps();
      imagePicker.pickProfileImage.mockResolvedValueOnce({ status: 'permission_denied' });

      const messages: string[] = [];

      const tooLarge = await uploadProfileImage(deps, {
        ...VALID_IMAGE,
        sizeBytes: 5 * 1024 * 1024 + 1,
      });
      if (!tooLarge.ok) {
        messages.push(tooLarge.errorMessage, tooLarge.detailMessage ?? '');
      }

      const invalidType = await uploadProfileImage(deps, {
        ...VALID_IMAGE,
        mimeType: 'image/gif',
      });
      if (!invalidType.ok) {
        messages.push(invalidType.errorMessage, invalidType.detailMessage ?? '');
      }

      const denied = await pickAndUploadProfileImage(deps);
      if (denied.status === 'completed' && !denied.ok) {
        messages.push(denied.errorMessage, denied.detailMessage ?? '');
      }

      const nickFail = await updateNickname(deps, 'a');
      if (!nickFail.ok && nickFail.fieldError) {
        messages.push(nickFail.fieldError);
      }

      const withdrawFail = await withdrawMember(deps, '');
      if (!withdrawFail.ok && withdrawFail.fieldError) {
        messages.push(withdrawFail.fieldError);
      }

      expect(messages.length).toBeGreaterThanOrEqual(8);
      for (const message of messages) {
        expect(message).not.toMatch(/\b(400|401|403|404|409|413|500|502|503)\b/);
      }
    });
  });
});
