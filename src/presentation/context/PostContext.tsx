import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import {
  createPost as createPostUseCase,
  deletePost as deletePostUseCase,
  loadMyPosts as loadMyPostsUseCase,
  loadPostDetail as loadPostDetailUseCase,
  loadPublicPosts as loadPublicPostsUseCase,
  updatePost as updatePostUseCase,
  type DeletePostResult,
  type LoadMyPostsResult,
  type LoadPostDetailResult,
  type LoadPublicPostsResult,
  type PostFormInput,
  type PostUseCaseDeps,
  type SavePostResult,
} from '@/application/post';
import type { MyPostsFilter } from '@/domain/post';

export interface PostContextValue {
  readonly loadPublicPosts: (params: {
    readonly uiPage: number;
    readonly size?: number;
  }) => Promise<LoadPublicPostsResult>;
  readonly loadMyPosts: (params: {
    readonly uiPage: number;
    readonly size?: number;
    readonly filter: MyPostsFilter;
  }) => Promise<LoadMyPostsResult>;
  readonly loadPostDetail: (postId: number) => Promise<LoadPostDetailResult>;
  readonly createPost: (input: PostFormInput) => Promise<SavePostResult>;
  readonly updatePost: (postId: number, input: PostFormInput) => Promise<SavePostResult>;
  readonly deletePost: (postId: number) => Promise<DeletePostResult>;
}

const PostContext = createContext<PostContextValue | null>(null);

export interface PostProviderProps {
  readonly deps: PostUseCaseDeps;
  readonly children: ReactNode;
}

export function PostProvider({ deps, children }: PostProviderProps) {
  const loadPublicPosts = useCallback(
    (params: { readonly uiPage: number; readonly size?: number }) =>
      loadPublicPostsUseCase(deps, params),
    [deps],
  );

  const loadMyPosts = useCallback(
    (params: { readonly uiPage: number; readonly size?: number; readonly filter: MyPostsFilter }) =>
      loadMyPostsUseCase(deps, params),
    [deps],
  );

  const loadPostDetail = useCallback(
    (postId: number) => loadPostDetailUseCase(deps, postId),
    [deps],
  );

  const createPost = useCallback((input: PostFormInput) => createPostUseCase(deps, input), [deps]);

  const updatePost = useCallback(
    (postId: number, input: PostFormInput) => updatePostUseCase(deps, postId, input),
    [deps],
  );

  const deletePost = useCallback((postId: number) => deletePostUseCase(deps, postId), [deps]);

  const value = useMemo<PostContextValue>(
    () => ({
      loadPublicPosts,
      loadMyPosts,
      loadPostDetail,
      createPost,
      updatePost,
      deletePost,
    }),
    [loadPublicPosts, loadMyPosts, loadPostDetail, createPost, updatePost, deletePost],
  );

  return <PostContext.Provider value={value}>{children}</PostContext.Provider>;
}

export function usePost(): PostContextValue {
  const context = useContext(PostContext);
  if (context === null) {
    throw new Error('usePost must be used within PostProvider');
  }
  return context;
}
