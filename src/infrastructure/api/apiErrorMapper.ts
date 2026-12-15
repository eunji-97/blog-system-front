import { ApiClientError } from '@/application/ports';

export interface ServerErrorPayload {
  readonly code?: string;
  readonly message?: string;
  readonly timestamp?: string;
}

const DEFAULT_FALLBACK_MESSAGE = '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';

const ERROR_CODE_MESSAGES: Readonly<Record<string, string>> = {
  INVALID_EMAIL: '올바른 이메일 형식을 입력해 주세요.',
  DUPLICATE_EMAIL: '이미 사용 중인 이메일이에요.',
  INVALID_RAW_PASSWORD:
    '비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.',
  INVALID_CURRENT_PASSWORD: '현재 비밀번호가 올바르지 않아요.',
  SAME_AS_CURRENT_PASSWORD: '새 비밀번호는 현재 비밀번호와 달라야 해요.',
  INVALID_NICKNAME: '닉네임은 완성형 한글과 숫자로 2~20자 입력해 주세요.',
  DUPLICATE_NICKNAME: '이미 사용 중인 닉네임이에요.',
  INVALID_CREDENTIALS: '이메일 또는 비밀번호가 올바르지 않아요.',
  AUTHENTICATION_REQUIRED: '로그인이 필요해요. 다시 로그인해 주세요.',
  INVALID_TOKEN: '로그인이 만료됐어요. 다시 로그인해 주세요.',
  EXPIRED_TOKEN: '로그인이 만료됐어요. 다시 로그인해 주세요.',
  INVALID_REFRESH_TOKEN: '로그인이 만료됐어요. 다시 로그인해 주세요.',
  EXPIRED_REFRESH_TOKEN: '로그인이 만료됐어요. 다시 로그인해 주세요.',
  REUSED_REFRESH_TOKEN: '보안을 위해 로그아웃됐어요. 다시 로그인해 주세요.',
  MEMBER_NOT_FOUND: '회원 정보를 찾을 수 없어요.',
  ALREADY_WITHDRAWN: '이미 탈퇴한 회원이에요.',
  INVALID_PROFILE_IMAGE: '사진 형식 또는 해상도를 확인해 주세요.',
  PROFILE_IMAGE_TOO_LARGE: '5MB 이하의 사진을 선택해 주세요.',
  PROFILE_IMAGE_NOT_FOUND: '프로필 사진을 찾을 수 없어요.',
  INVALID_POST_TITLE: '제목은 1~100자로 입력해 주세요.',
  INVALID_POST_CONTENT: '본문은 1~10,000자로 입력해 주세요.',
  INVALID_POST_VISIBILITY: '공개 범위를 다시 선택해 주세요.',
  INVALID_PAGE_REQUEST: '요청한 페이지 정보를 확인할 수 없어요.',
  POST_NOT_FOUND: '게시물을 찾을 수 없어요.',
  POST_ACCESS_DENIED: '이 게시물을 수정하거나 삭제할 권한이 없어요.',
  ALREADY_DELETED: '이미 삭제된 항목이에요.',
  INVALID_COMMENT_CONTENT: '댓글은 1~1,000자로 입력해 주세요.',
  COMMENT_DEPTH_EXCEEDED: '답글에는 추가 답글을 작성할 수 없어요.',
  COMMENT_NOT_FOUND: '삭제되었거나 찾을 수 없는 댓글이에요.',
  COMMENT_ACCESS_DENIED: '이 댓글을 수정하거나 삭제할 권한이 없어요.',
};

const HTTP_STATUS_FALLBACK_MESSAGES: Readonly<Record<number, string>> = {
  400: '입력 내용을 다시 확인해 주세요.',
  401: '로그인이 필요하거나 인증이 만료됐어요.',
  403: '이 작업을 수행할 권한이 없어요.',
  404: '요청한 정보를 찾을 수 없어요.',
  409: '이미 사용 중이거나 충돌이 발생했어요.',
  413: '5MB 이하의 사진을 선택해 주세요.',
};

export function resolveUserErrorMessage(status: number | null, code: string | null): string {
  if (code !== null && code in ERROR_CODE_MESSAGES) {
    return ERROR_CODE_MESSAGES[code] ?? DEFAULT_FALLBACK_MESSAGE;
  }

  if (status !== null && status in HTTP_STATUS_FALLBACK_MESSAGES) {
    return HTTP_STATUS_FALLBACK_MESSAGES[status] ?? DEFAULT_FALLBACK_MESSAGE;
  }

  return DEFAULT_FALLBACK_MESSAGE;
}

export function createApiError(status: number, payload: ServerErrorPayload | null): ApiClientError {
  const code = typeof payload?.code === 'string' ? payload.code : null;
  const userMessage = resolveUserErrorMessage(status, code);
  return new ApiClientError({
    status,
    code,
    userMessage,
    isNetworkError: false,
  });
}

export function createNetworkError(): ApiClientError {
  return new ApiClientError({
    status: null,
    code: null,
    userMessage: DEFAULT_FALLBACK_MESSAGE,
    isNetworkError: true,
  });
}
