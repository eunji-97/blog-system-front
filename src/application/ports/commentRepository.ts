import type { PageData } from './postRepository';

export interface CommentItem {
  readonly id: number;
  readonly postId: number;
  readonly parentId: number | null;
  readonly authorId: number;
  readonly authorNickname: string;
  readonly authorProfileImageUrl: string | null;
  readonly content: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CommentThread extends CommentItem {
  readonly parentId: null;
  readonly replies: readonly CommentItem[];
}

export interface CommentPageQuery {
  readonly page: number;
  readonly size: number;
}

export interface CreateCommentPayload {
  readonly content: string;
  readonly parentId: number | null;
}

export interface UpdateCommentPayload {
  readonly content: string;
}

export interface CommentRepositoryPort {
  getComments(postId: number, query: CommentPageQuery): Promise<PageData<CommentThread>>;
  createComment(postId: number, payload: CreateCommentPayload): Promise<CommentItem>;
  updateComment(commentId: number, payload: UpdateCommentPayload): Promise<CommentItem>;
  deleteComment(commentId: number): Promise<void>;
}
