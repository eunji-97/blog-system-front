export const POST_VISIBILITIES = ['PUBLIC', 'PRIVATE'] as const;
export type PostVisibility = (typeof POST_VISIBILITIES)[number];

export const DEFAULT_POST_VISIBILITY: PostVisibility = 'PUBLIC';

export const MY_POSTS_FILTERS = ['ALL', 'PUBLIC', 'PRIVATE'] as const;
export type MyPostsFilter = (typeof MY_POSTS_FILTERS)[number];

export const DEFAULT_MY_POSTS_FILTER: MyPostsFilter = 'ALL';

export function isPostVisibility(value: string): value is PostVisibility {
  return value === 'PUBLIC' || value === 'PRIVATE';
}

export function toVisibilityQueryParam(filter: MyPostsFilter): PostVisibility | undefined {
  if (filter === 'ALL') {
    return undefined;
  }
  return filter;
}

export function getVisibilityLabel(visibility: PostVisibility): '전체 공개' | '비공개' {
  return visibility === 'PUBLIC' ? '전체 공개' : '비공개';
}
