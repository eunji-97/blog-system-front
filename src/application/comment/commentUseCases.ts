import {
  isApiClientError,
  type CommentItem,
  type CommentRepositoryPort,
  type CommentThread,
  type PageData,
} from '@/application/ports';
import { canReplyToComment, isCommentOwner, validateCommentContent } from '@/domain/comment';
import { DEFAULT_PAGE_SIZE, normalizePageSize, toApiPage, toUiPage } from '@/shared/pagination';

export interface CommentUseCaseDeps {
  readonly commentRepository: CommentRepositoryPort;
}

export interface LoadCommentsInput {
  readonly postId: number;
  readonly uiPage: number;
  readonly size?: number;
}

export interface CreateCommentInput {
  readonly postId: number;
  readonly content: string;
}

export interface CreateReplyInput {
  readonly postId: number;
  readonly targetCommentId: number;
  readonly targetParentId: number | null;
  readonly content: string;
}

export interface UpdateCommentInput {
  readonly commentId: number;
  readonly authorId: number;
  readonly currentMemberId: number | null;
  readonly content: string;
}

export interface DeleteCommentInput {
  readonly commentId: number;
  readonly authorId: number;
  readonly currentMemberId: number | null;
}

export type LoadCommentsResult =
  | { readonly ok: true; readonly data: PageData<CommentThread> }
  | { readonly ok: false; readonly notFound: boolean; readonly errorMessage: string };

export type SaveCommentResult =
  | { readonly ok: true; readonly comment: CommentItem }
  | {
      readonly ok: false;
      readonly fieldError?: string;
      readonly formError?: string;
      readonly unauthorized?: boolean;
      readonly forbiddenOrNotFound?: boolean;
      readonly depthExceeded?: boolean;
    };

export type DeleteCommentResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly unauthorized: boolean;
      readonly forbiddenOrNotFound: boolean;
      readonly errorMessage: string;
    };

const DEFAULT_LOAD_ERROR_MESSAGE = '댓글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
const DEFAULT_SAVE_ERROR_MESSAGE = '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
const CONTENT_ERROR_MESSAGE = '댓글은 1~1,000자로 입력해 주세요.';
const DEPTH_EXCEEDED_ERROR_MESSAGE = '답글에는 추가 답글을 작성할 수 없어요.';
const AUTH_REQUIRED_ERROR_MESSAGE = '로그인이 필요해요. 다시 로그인해 주세요.';
const ACCESS_DENIED_ERROR_MESSAGE = '이 댓글을 수정하거나 삭제할 권한이 없어요.';

function mapSaveCommentError(error: unknown): SaveCommentResult {
  if (!isApiClientError(error)) {
    return { ok: false, formError: DEFAULT_SAVE_ERROR_MESSAGE };
  }

  if (error.status === 401) {
    return { ok: false, unauthorized: true, formError: error.userMessage };
  }

  if (error.status === 403 || error.status === 404) {
    return { ok: false, forbiddenOrNotFound: true, formError: error.userMessage };
  }

  if (error.code === 'INVALID_COMMENT_CONTENT') {
    return { ok: false, fieldError: error.userMessage };
  }

  if (error.code === 'COMMENT_DEPTH_EXCEEDED') {
    return { ok: false, depthExceeded: true, formError: error.userMessage };
  }

  return { ok: false, formError: error.userMessage };
}

export async function loadComments(
  deps: CommentUseCaseDeps,
  input: LoadCommentsInput,
): Promise<LoadCommentsResult> {
  try {
    const raw = await deps.commentRepository.getComments(input.postId, {
      page: toApiPage(input.uiPage),
      size: normalizePageSize(input.size ?? DEFAULT_PAGE_SIZE),
    });
    return {
      ok: true,
      data: {
        ...raw,
        page: toUiPage(raw.page),
      },
    };
  } catch (error) {
    if (isApiClientError(error)) {
      return {
        ok: false,
        notFound: error.status === 404,
        errorMessage: error.userMessage,
      };
    }
    return { ok: false, notFound: false, errorMessage: DEFAULT_LOAD_ERROR_MESSAGE };
  }
}

export async function createComment(
  deps: CommentUseCaseDeps,
  input: CreateCommentInput,
): Promise<SaveCommentResult> {
  const contentResult = validateCommentContent(input.content);
  if (!contentResult.valid) {
    return { ok: false, fieldError: CONTENT_ERROR_MESSAGE };
  }

  try {
    const comment = await deps.commentRepository.createComment(input.postId, {
      content: contentResult.value,
      parentId: null,
    });
    return { ok: true, comment };
  } catch (error) {
    return mapSaveCommentError(error);
  }
}

export async function createReply(
  deps: CommentUseCaseDeps,
  input: CreateReplyInput,
): Promise<SaveCommentResult> {
  if (!canReplyToComment(input.targetParentId)) {
    return { ok: false, depthExceeded: true, formError: DEPTH_EXCEEDED_ERROR_MESSAGE };
  }

  const contentResult = validateCommentContent(input.content);
  if (!contentResult.valid) {
    return { ok: false, fieldError: CONTENT_ERROR_MESSAGE };
  }

  try {
    const comment = await deps.commentRepository.createComment(input.postId, {
      content: contentResult.value,
      parentId: input.targetCommentId,
    });
    return { ok: true, comment };
  } catch (error) {
    return mapSaveCommentError(error);
  }
}

export async function updateComment(
  deps: CommentUseCaseDeps,
  input: UpdateCommentInput,
): Promise<SaveCommentResult> {
  if (input.currentMemberId === null) {
    return { ok: false, unauthorized: true, formError: AUTH_REQUIRED_ERROR_MESSAGE };
  }

  if (!isCommentOwner(input.authorId, input.currentMemberId)) {
    return { ok: false, forbiddenOrNotFound: true, formError: ACCESS_DENIED_ERROR_MESSAGE };
  }

  const contentResult = validateCommentContent(input.content);
  if (!contentResult.valid) {
    return { ok: false, fieldError: CONTENT_ERROR_MESSAGE };
  }

  try {
    const comment = await deps.commentRepository.updateComment(input.commentId, {
      content: contentResult.value,
    });
    return { ok: true, comment };
  } catch (error) {
    return mapSaveCommentError(error);
  }
}

export async function deleteComment(
  deps: CommentUseCaseDeps,
  input: DeleteCommentInput,
): Promise<DeleteCommentResult> {
  if (input.currentMemberId === null) {
    return {
      ok: false,
      unauthorized: true,
      forbiddenOrNotFound: false,
      errorMessage: AUTH_REQUIRED_ERROR_MESSAGE,
    };
  }

  if (!isCommentOwner(input.authorId, input.currentMemberId)) {
    return {
      ok: false,
      unauthorized: false,
      forbiddenOrNotFound: true,
      errorMessage: ACCESS_DENIED_ERROR_MESSAGE,
    };
  }

  try {
    await deps.commentRepository.deleteComment(input.commentId);
    return { ok: true };
  } catch (error) {
    if (isApiClientError(error)) {
      return {
        ok: false,
        unauthorized: error.status === 401,
        forbiddenOrNotFound: error.status === 403 || error.status === 404,
        errorMessage: error.userMessage,
      };
    }
    return {
      ok: false,
      unauthorized: false,
      forbiddenOrNotFound: false,
      errorMessage: DEFAULT_SAVE_ERROR_MESSAGE,
    };
  }
}
