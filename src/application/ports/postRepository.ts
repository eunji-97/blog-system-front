import type { PostVisibility } from '@/domain/post';

export interface PageData<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
}

export interface PostSummary {
  readonly id: number;
  readonly title: string;
  readonly visibility: PostVisibility;
  readonly authorId: number;
  readonly authorNickname: string;
  readonly authorProfileImageUrl: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PostDetail extends PostSummary {
  readonly content: string;
}

export interface PostWritePayload {
  readonly title: string;
  readonly content: string;
  readonly visibility: PostVisibility;
}

export interface PublicPostsQuery {
  readonly page: number;
  readonly size: number;
}

export interface MyPostsQuery {
  readonly page: number;
  readonly size: number;
  readonly visibility?: PostVisibility;
}

export interface PostRepositoryPort {
  getPublicPosts(query: PublicPostsQuery): Promise<PageData<PostSummary>>;
  getMyPosts(query: MyPostsQuery): Promise<PageData<PostSummary>>;
  getPostById(postId: number): Promise<PostDetail>;
  createPost(payload: PostWritePayload): Promise<PostDetail>;
  updatePost(postId: number, payload: PostWritePayload): Promise<PostDetail>;
  deletePost(postId: number): Promise<void>;
}
