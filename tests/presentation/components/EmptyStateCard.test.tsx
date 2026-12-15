import { fireEvent, render, screen } from '@testing-library/react-native';

import { EmptyStateCard } from '@/presentation/components';

describe('EmptyStateCard', () => {
  it('빈 상태 제목과 설명을 표시하고 선택적 액션 버튼을 처리한다', async () => {
    const onAction = jest.fn();
    await render(
      <EmptyStateCard
        title="아직 공개된 게시물이 없어요."
        description="새 글이 올라오면 여기에 표시돼요."
        actionLabel="새 글 작성"
        onAction={onAction}
      />,
    );

    expect(screen.getByText('아직 공개된 게시물이 없어요.')).toBeTruthy();
    expect(screen.getByText('새 글이 올라오면 여기에 표시돼요.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: '새 글 작성' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
