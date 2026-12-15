import {
  DEFAULT_MY_POSTS_FILTER,
  DEFAULT_POST_VISIBILITY,
  getVisibilityLabel,
  isPostVisibility,
  toVisibilityQueryParam,
} from '@/domain/post/postVisibility';

describe('postVisibility domain rules', () => {
  it('새 글 작성 기본 공개 범위는 PUBLIC이고 내 게시물 기본 필터는 ALL이다', () => {
    expect(DEFAULT_POST_VISIBILITY).toBe('PUBLIC');
    expect(DEFAULT_MY_POSTS_FILTER).toBe('ALL');
  });

  it('유효한 공개 범위 값만 허용한다', () => {
    expect(isPostVisibility('PUBLIC')).toBe(true);
    expect(isPostVisibility('PRIVATE')).toBe(true);
    expect(isPostVisibility('ALL')).toBe(false);
    expect(isPostVisibility('public')).toBe(false);
  });

  it('내 게시물 필터를 백엔드 visibility 쿼리 파라미터로 변환한다', () => {
    expect(toVisibilityQueryParam('ALL')).toBeUndefined();
    expect(toVisibilityQueryParam('PUBLIC')).toBe('PUBLIC');
    expect(toVisibilityQueryParam('PRIVATE')).toBe('PRIVATE');
  });

  it('공개 범위를 보편 언어 한글 라벨로 변환한다', () => {
    expect(getVisibilityLabel('PUBLIC')).toBe('전체 공개');
    expect(getVisibilityLabel('PRIVATE')).toBe('비공개');
  });
});
