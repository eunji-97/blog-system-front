import type {
  MyPostsQuery,
  PageData,
  PostDetail,
  PostRepositoryPort,
  PostSummary,
  PostWritePayload,
  PublicPostsQuery,
} from '@/application/ports';
import { resolveAuthorDisplayName } from '@/domain/member';
import type { PostVisibility } from '@/domain/post';

import type { ApiClient } from './apiClient';
import { resolveApiOrigin, resolveProfileImageUrl } from './apiConfig';

interface PostSummaryDto {
  readonly id: number;
  readonly title: string;
  readonly visibility: PostVisibility;
  readonly authorId: number;
  readonly authorNickname: string | null;
  readonly authorProfileImageUrl: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

interface PostDetailDto extends PostSummaryDto {
  readonly content: string;
}

interface PageResponseDto<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
}

export class PostApiRepository implements PostRepositoryPort {
  private readonly apiClient: ApiClient;
  private readonly apiOrigin: string;

  constructor(apiClient: ApiClient, apiOrigin?: string) {
    this.apiClient = apiClient;
    this.apiOrigin = resolveApiOrigin(apiOrigin);
  }

  async getPublicPosts(query: PublicPostsQuery): Promise<PageData<PostSummary>> {
    const dto = await this.apiClient.request<PageResponseDto<PostSummaryDto>>({
      method: 'GET',
      path: '/posts',
      query: { page: query.page, size: query.size },
      auth: 'none',
    });
    return this.toPageSummary(dto);
  }

  async getMyPosts(query: MyPostsQuery): Promise<PageData<PostSummary>> {
    const dto = await this.apiClient.request<PageResponseDto<PostSummaryDto>>({
      method: 'GET',
      path: '/posts/me',
      query: { page: query.page, size: query.size, visibility: query.visibility },
      auth: 'required',
    });
    return this.toPageSummary(dto);
  }

  async getPostById(postId: number): Promise<PostDetail> {
    const dto = await this.apiClient.request<PostDetailDto>({
      method: 'GET',
      path: `/posts/${postId}`,
      auth: 'optional',
    });
    return this.toPostDetail(dto);
  }

  async createPost(payload: PostWritePayload): Promise<PostDetail> {
    const dto = await this.apiClient.request<PostDetailDto>({
      method: 'POST',
      path: '/posts',
      body: payload,
      auth: 'required',
    });
    return this.toPostDetail(dto);
  }

  async updatePost(postId: number, payload: PostWritePayload): Promise<PostDetail> {
    const dto = await this.apiClient.request<PostDetailDto>({
      method: 'PUT',
      path: `/posts/${postId}`,
      body: payload,
      auth: 'required',
    });
    return this.toPostDetail(dto);
  }

  async deletePost(postId: number): Promise<void> {
    await this.apiClient.request<void>({
      method: 'DELETE',
      path: `/posts/${postId}`,
      auth: 'required',
    });
  }

  private toPostSummary(dto: PostSummaryDto): PostSummary {
    return {
      id: dto.id,
      title: dto.title,
      visibility: dto.visibility,
      authorId: dto.authorId,
      authorNickname: resolveAuthorDisplayName(dto.authorNickname),
      authorProfileImageUrl: resolveProfileImageUrl(dto.authorProfileImageUrl, this.apiOrigin),
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
    };
  }

  private toPostDetail(dto: PostDetailDto): PostDetail {
    return {
      ...this.toPostSummary(dto),
      content: dto.content,
    };
  }

  private toPageSummary(dto: PageResponseDto<PostSummaryDto>): PageData<PostSummary> {
    return {
      items: dto.items.map((item) => this.toPostSummary(item)),
      page: dto.page,
      size: dto.size,
      totalElements: dto.totalElements,
      totalPages: dto.totalPages,
      hasNext: dto.hasNext,
    };
  }
}
