import { render, screen } from '@testing-library/react-native';

import { PostListSkeleton } from '@/presentation/components';

describe('PostListSkeleton', () => {
  it('지정한 개수만큼 로딩 스켈레톤 행을 렌더링한다', async () => {
    await render(<PostListSkeleton count={4} />);

    expect(screen.getByLabelText('게시물 불러오는 중')).toBeTruthy();
    expect(screen.getAllByTestId('post-list-skeleton-row')).toHaveLength(4);
  });
});
