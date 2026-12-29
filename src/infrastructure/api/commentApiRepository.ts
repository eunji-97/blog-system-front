import type {
  CommentItem,
  CommentPageQuery,
  CommentRepositoryPort,
  CommentThread,
  CreateCommentPayload,
  PageData,
  UpdateCommentPayload,
} from '@/application/ports';
import { resolveAuthorDisplayName } from '@/domain/member';

import type { ApiClient } from './apiClient';
import { resolveApiOrigin, resolveProfileImageUrl } from './apiConfig';

interface CommentResponseDto {
  readonly id: number;
  readonly postId: number;
  readonly parentId: number | null;
  readonly authorId: number;
  readonly authorNickname: string | null;
  readonly authorProfileImageUrl: string | null;
  readonly content: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

interface CommentThreadResponseDto {
  readonly id: number;
  readonly postId: number;
  readonly authorId: number;
  readonly authorNickname: string | null;
  readonly authorProfileImageUrl: string | null;
  readonly content: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly replies: readonly CommentResponseDto[];
}

interface PageResponseDto<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
}

export class CommentApiRepository implements CommentRepositoryPort {
  private readonly apiClient: ApiClient;
  private readonly apiOrigin: string;

  constructor(apiClient: ApiClient, apiOrigin?: string) {
    this.apiClient = apiClient;
    this.apiOrigin = resolveApiOrigin(apiOrigin);
  }

  async getComments(postId: number, query: CommentPageQuery): Promise<PageData<CommentThread>> {
    const dto = await this.apiClient.request<PageResponseDto<CommentThreadResponseDto>>({
      method: 'GET',
      path: `/posts/${postId}/comments`,
      query: { page: query.page, size: query.size },
      auth: 'optional',
    });
    return {
      items: dto.items.map((item) => this.toCommentThread(item)),
      page: dto.page,
      size: dto.size,
      totalElements: dto.totalElements,
      totalPages: dto.totalPages,
      hasNext: dto.hasNext,
    };
  }

  async createComment(postId: number, payload: CreateCommentPayload): Promise<CommentItem> {
    const body =
      payload.parentId === null
        ? { content: payload.content }
        : { content: payload.content, parentId: payload.parentId };
    const dto = await this.apiClient.request<CommentResponseDto>({
      method: 'POST',
      path: `/posts/${postId}/comments`,
      body,
      auth: 'required',
    });
    return this.toCommentItem(dto);
  }

  async updateComment(commentId: number, payload: UpdateCommentPayload): Promise<CommentItem> {
    const dto = await this.apiClient.request<CommentResponseDto>({
      method: 'PATCH',
      path: `/comments/${commentId}`,
      body: payload,
      auth: 'required',
    });
    return this.toCommentItem(dto);
  }

  async deleteComment(commentId: number): Promise<void> {
    await this.apiClient.request<void>({
      method: 'DELETE',
      path: `/comments/${commentId}`,
      auth: 'required',
    });
  }

  private toCommentItem(dto: CommentResponseDto): CommentItem {
    return {
      id: dto.id,
      postId: dto.postId,
      parentId: dto.parentId,
      authorId: dto.authorId,
      authorNickname: resolveAuthorDisplayName(dto.authorNickname),
      authorProfileImageUrl: resolveProfileImageUrl(dto.authorProfileImageUrl, this.apiOrigin),
      content: dto.content,
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
    };
  }

  private toCommentThread(dto: CommentThreadResponseDto): CommentThread {
    return {
      id: dto.id,
      postId: dto.postId,
      parentId: null,
      authorId: dto.authorId,
      authorNickname: resolveAuthorDisplayName(dto.authorNickname),
      authorProfileImageUrl: resolveProfileImageUrl(dto.authorProfileImageUrl, this.apiOrigin),
      content: dto.content,
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
      replies: dto.replies.map((reply) => this.toCommentItem(reply)),
    };
  }
}
