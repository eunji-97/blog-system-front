import { isApiClientError } from '@/application/ports';
import {
  createApiError,
  createNetworkError,
  resolveUserErrorMessage,
} from '@/infrastructure/api/apiErrorMapper';

const HTTP_STATUS_NUMBER_PATTERN = /\b(400|401|403|404|409|413|422|500|502|503|504)\b/;

describe('apiErrorMapper', () => {
  it.each([
    [400, 'INVALID_EMAIL', '올바른 이메일 형식을 입력해 주세요.'],
    [409, 'DUPLICATE_EMAIL', '이미 사용 중인 이메일이에요.'],
    [400, 'INVALID_CURRENT_PASSWORD', '현재 비밀번호가 올바르지 않아요.'],
    [400, 'SAME_AS_CURRENT_PASSWORD', '새 비밀번호는 현재 비밀번호와 달라야 해요.'],
    [409, 'DUPLICATE_NICKNAME', '이미 사용 중인 닉네임이에요.'],
    [401, 'INVALID_CREDENTIALS', '이메일 또는 비밀번호가 올바르지 않아요.'],
    [400, 'INVALID_PROFILE_IMAGE', '사진 형식 또는 해상도를 확인해 주세요.'],
    [413, 'PROFILE_IMAGE_TOO_LARGE', '5MB 이하의 사진을 선택해 주세요.'],
    [404, 'POST_NOT_FOUND', '게시물을 찾을 수 없어요.'],
    [403, 'POST_ACCESS_DENIED', '이 게시물을 수정하거나 삭제할 권한이 없어요.'],
    [400, 'COMMENT_DEPTH_EXCEEDED', '답글에는 추가 답글을 작성할 수 없어요.'],
    [403, 'COMMENT_ACCESS_DENIED', '이 댓글을 수정하거나 삭제할 권한이 없어요.'],
    [404, 'COMMENT_NOT_FOUND', '삭제되었거나 찾을 수 없는 댓글이에요.'],
  ])(
    '서버 오류(%i, %s)를 상태 코드가 없는 사용자 메시지로 변환한다',
    (status, code, expectedMessage) => {
      const error = createApiError(status, { code, message: 'server raw message' });

      expect(isApiClientError(error)).toBe(true);
      expect(error.status).toBe(status);
      expect(error.code).toBe(code);
      expect(error.userMessage).toBe(expectedMessage);
      expect(error.userMessage).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    },
  );

  it.each([400, 401, 403, 404, 409, 413, 500, 502, 503])(
    '서버 코드가 없는 HTTP %i 응답도 상태 코드 숫자 없이 안전한 안내 문구를 반환한다',
    (status) => {
      const message = resolveUserErrorMessage(status, null);

      expect(message.length).toBeGreaterThan(0);
      expect(message).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    },
  );

  it('네트워크 오류 생성 시 isNetworkError가 true이고 상태 코드 없는 재시도 안내를 반환한다', () => {
    const error = createNetworkError();

    expect(error.isNetworkError).toBe(true);
    expect(error.status).toBeNull();
    expect(error.code).toBeNull();
    expect(error.userMessage).toBe('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    expect(error.userMessage).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
  });
});
