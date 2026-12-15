import {
  isApiClientError,
  type PageData,
  type PostDetail,
  type PostRepositoryPort,
  type PostSummary,
} from '@/application/ports';
import {
  toVisibilityQueryParam,
  validatePostContent,
  validatePostTitle,
  type MyPostsFilter,
  type PostVisibility,
} from '@/domain/post';
import { DEFAULT_PAGE_SIZE, normalizePageSize, toApiPage, toUiPage } from '@/shared/pagination';

export interface PostUseCaseDeps {
  readonly postRepository: PostRepositoryPort;
}

export interface PostFormInput {
  readonly title: string;
  readonly content: string;
  readonly visibility: PostVisibility;
}

export interface PostFormFieldErrors {
  readonly title?: string;
  readonly content?: string;
}

export type LoadPublicPostsResult =
  | { readonly ok: true; readonly data: PageData<PostSummary> }
  | { readonly ok: false; readonly errorMessage: string };

export type LoadMyPostsResult =
  | { readonly ok: true; readonly data: PageData<PostSummary> }
  | { readonly ok: false; readonly unauthorized: boolean; readonly errorMessage: string };

export type LoadPostDetailResult =
  | { readonly ok: true; readonly post: PostDetail }
  | { readonly ok: false; readonly notFound: boolean; readonly errorMessage: string };

export type SavePostResult =
  | { readonly ok: true; readonly post: PostDetail }
  | {
      readonly ok: false;
      readonly fieldErrors: PostFormFieldErrors;
      readonly formError?: string;
      readonly unauthorized?: boolean;
      readonly forbiddenOrNotFound?: boolean;
    };

export type DeletePostResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly unauthorized: boolean;
      readonly forbiddenOrNotFound: boolean;
      readonly errorMessage: string;
    };

const DEFAULT_LOAD_ERROR_MESSAGE = '게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
const DEFAULT_SAVE_ERROR_MESSAGE = '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
const TITLE_ERROR_MESSAGE = '제목은 1~100자로 입력해 주세요.';
const CONTENT_ERROR_MESSAGE = '본문은 1~10,000자로 입력해 주세요.';

function validatePostForm(input: PostFormInput): {
  readonly fieldErrors: PostFormFieldErrors;
  readonly normalizedTitle: string;
  readonly normalizedContent: string;
} {
  const fieldErrors: { title?: string; content?: string } = {};

  const titleResult = validatePostTitle(input.title);
  if (!titleResult.valid) {
    fieldErrors.title = TITLE_ERROR_MESSAGE;
  }

  const contentResult = validatePostContent(input.content);
  if (!contentResult.valid) {
    fieldErrors.content = CONTENT_ERROR_MESSAGE;
  }

  return {
    fieldErrors,
    normalizedTitle: titleResult.valid ? titleResult.value : '',
    normalizedContent: contentResult.valid ? contentResult.value : '',
  };
}

function mapSavePostError(error: unknown): SavePostResult {
  if (!isApiClientError(error)) {
    return { ok: false, fieldErrors: {}, formError: DEFAULT_SAVE_ERROR_MESSAGE };
  }

  if (error.status === 401) {
    return { ok: false, fieldErrors: {}, unauthorized: true, formError: error.userMessage };
  }

  if (error.status === 403 || error.status === 404) {
    return {
      ok: false,
      fieldErrors: {},
      forbiddenOrNotFound: true,
      formError: error.userMessage,
    };
  }

  if (error.code === 'INVALID_POST_TITLE') {
    return { ok: false, fieldErrors: { title: error.userMessage } };
  }

  if (error.code === 'INVALID_POST_CONTENT') {
    return { ok: false, fieldErrors: { content: error.userMessage } };
  }

  return { ok: false, fieldErrors: {}, formError: error.userMessage };
}

export async function loadPublicPosts(
  deps: PostUseCaseDeps,
  params: { readonly uiPage: number; readonly size?: number },
): Promise<LoadPublicPostsResult> {
  try {
    const raw = await deps.postRepository.getPublicPosts({
      page: toApiPage(params.uiPage),
      size: normalizePageSize(params.size ?? DEFAULT_PAGE_SIZE),
    });
    return {
      ok: true,
      data: {
        ...raw,
        page: toUiPage(raw.page),
      },
    };
  } catch (error) {
    const errorMessage = isApiClientError(error) ? error.userMessage : DEFAULT_LOAD_ERROR_MESSAGE;
    return { ok: false, errorMessage };
  }
}

export async function loadMyPosts(
  deps: PostUseCaseDeps,
  params: { readonly uiPage: number; readonly size?: number; readonly filter: MyPostsFilter },
): Promise<LoadMyPostsResult> {
  try {
    const raw = await deps.postRepository.getMyPosts({
      page: toApiPage(params.uiPage),
      size: normalizePageSize(params.size ?? DEFAULT_PAGE_SIZE),
      visibility: toVisibilityQueryParam(params.filter),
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
        unauthorized: error.status === 401,
        errorMessage: error.userMessage,
      };
    }
    return { ok: false, unauthorized: false, errorMessage: DEFAULT_LOAD_ERROR_MESSAGE };
  }
}

export async function loadPostDetail(
  deps: PostUseCaseDeps,
  postId: number,
): Promise<LoadPostDetailResult> {
  try {
    const post = await deps.postRepository.getPostById(postId);
    return { ok: true, post };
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

export async function createPost(
  deps: PostUseCaseDeps,
  input: PostFormInput,
): Promise<SavePostResult> {
  const { fieldErrors, normalizedTitle, normalizedContent } = validatePostForm(input);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  try {
    const post = await deps.postRepository.createPost({
      title: normalizedTitle,
      content: normalizedContent,
      visibility: input.visibility,
    });
    return { ok: true, post };
  } catch (error) {
    return mapSavePostError(error);
  }
}

export async function updatePost(
  deps: PostUseCaseDeps,
  postId: number,
  input: PostFormInput,
): Promise<SavePostResult> {
  const { fieldErrors, normalizedTitle, normalizedContent } = validatePostForm(input);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  try {
    const post = await deps.postRepository.updatePost(postId, {
      title: normalizedTitle,
      content: normalizedContent,
      visibility: input.visibility,
    });
    return { ok: true, post };
  } catch (error) {
    return mapSavePostError(error);
  }
}

export async function deletePost(deps: PostUseCaseDeps, postId: number): Promise<DeletePostResult> {
  try {
    await deps.postRepository.deletePost(postId);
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
