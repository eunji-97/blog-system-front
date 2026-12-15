import { fireEvent, render, screen } from '@testing-library/react-native';

import { ConfirmBottomSheet } from '@/presentation/components';

describe('ConfirmBottomSheet', () => {
  it('visible이 false이면 모달을 렌더링하지 않는다', async () => {
    await render(
      <ConfirmBottomSheet
        visible={false}
        title="게시물을 삭제할까요?"
        description="삭제한 게시물은 복구할 수 없어요."
        confirmLabel="게시물 삭제"
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );

    expect(screen.queryByTestId('confirm-bottom-sheet')).toBeNull();
  });

  it('취소 시 onConfirm을 호출하지 않고 onCancel만 호출한다', async () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    await render(
      <ConfirmBottomSheet
        visible
        title="댓글을 삭제할까요?"
        warningText="하위 대댓글도 함께 삭제됨"
        description="삭제한 댓글은 복구할 수 없어요."
        confirmLabel="댓글 삭제"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('하위 대댓글도 함께 삭제됨')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '취소' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('확정 버튼 클릭 시 onConfirm을 호출한다', async () => {
    const onConfirm = jest.fn();
    await render(
      <ConfirmBottomSheet
        visible
        title="게시물을 삭제할까요?"
        description="삭제한 게시물은 복구할 수 없어요."
        confirmLabel="게시물 삭제"
        onCancel={jest.fn()}
        onConfirm={onConfirm}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: '게시물 삭제' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
