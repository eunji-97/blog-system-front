import { render, screen } from '@testing-library/react-native';

import { VisibilityBadge } from '@/presentation/components';

describe('VisibilityBadge', () => {
  it('PUBLIC 공개 범위는 전체 공개 라벨을 표시한다', async () => {
    await render(<VisibilityBadge visibility="PUBLIC" />);

    expect(screen.getByText('전체 공개')).toBeTruthy();
  });

  it('PRIVATE 공개 범위는 비공개 라벨을 표시한다', async () => {
    await render(<VisibilityBadge visibility="PRIVATE" />);

    expect(screen.getByText('비공개')).toBeTruthy();
  });
});
