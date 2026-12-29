import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import {
  createComment as createCommentUseCase,
  createReply as createReplyUseCase,
  deleteComment as deleteCommentUseCase,
  loadComments as loadCommentsUseCase,
  updateComment as updateCommentUseCase,
  type CommentUseCaseDeps,
  type CreateCommentInput,
  type CreateReplyInput,
  type DeleteCommentInput,
  type DeleteCommentResult,
  type LoadCommentsInput,
  type LoadCommentsResult,
  type SaveCommentResult,
  type UpdateCommentInput,
} from '@/application/comment';

export interface CommentContextValue {
  readonly loadComments: (input: LoadCommentsInput) => Promise<LoadCommentsResult>;
  readonly createComment: (input: CreateCommentInput) => Promise<SaveCommentResult>;
  readonly createReply: (input: CreateReplyInput) => Promise<SaveCommentResult>;
  readonly updateComment: (input: UpdateCommentInput) => Promise<SaveCommentResult>;
  readonly deleteComment: (input: DeleteCommentInput) => Promise<DeleteCommentResult>;
}

const CommentContext = createContext<CommentContextValue | null>(null);

export interface CommentProviderProps {
  readonly deps: CommentUseCaseDeps;
  readonly children: ReactNode;
}

export function CommentProvider({ deps, children }: CommentProviderProps) {
  const loadComments = useCallback(
    (input: LoadCommentsInput) => loadCommentsUseCase(deps, input),
    [deps],
  );

  const createComment = useCallback(
    (input: CreateCommentInput) => createCommentUseCase(deps, input),
    [deps],
  );

  const createReply = useCallback(
    (input: CreateReplyInput) => createReplyUseCase(deps, input),
    [deps],
  );

  const updateComment = useCallback(
    (input: UpdateCommentInput) => updateCommentUseCase(deps, input),
    [deps],
  );

  const deleteComment = useCallback(
    (input: DeleteCommentInput) => deleteCommentUseCase(deps, input),
    [deps],
  );

  const value = useMemo<CommentContextValue>(
    () => ({
      loadComments,
      createComment,
      createReply,
      updateComment,
      deleteComment,
    }),
    [loadComments, createComment, createReply, updateComment, deleteComment],
  );

  return <CommentContext.Provider value={value}>{children}</CommentContext.Provider>;
}

export function useComment(): CommentContextValue {
  const context = useContext(CommentContext);
  if (context === null) {
    throw new Error('useComment must be used within CommentProvider');
  }
  return context;
}
