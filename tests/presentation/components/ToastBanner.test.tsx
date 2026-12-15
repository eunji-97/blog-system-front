import { fireEvent, render, screen } from '@testing-library/react-native';

import { ToastBanner } from '@/presentation/components';

describe('ToastBanner', () => {
  it('성공 토스트 문구를 표시하고 닫기 버튼 클릭 시 onDismiss를 호출한다', async () => {
    const onDismiss = jest.fn();
    await render(
      <ToastBanner variant="success" message="게시물을 저장했어요." onDismiss={onDismiss} />,
    );

    expect(screen.getByText('게시물을 저장했어요.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '알림 닫기' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('오류 토스트 문구를 alert 역할로 표시한다', async () => {
    await render(
      <ToastBanner
        variant="error"
        message="저장하지 못했어요. 잠시 후 다시 시도해 주세요."
        onDismiss={jest.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('저장하지 못했어요. 잠시 후 다시 시도해 주세요.')).toBeTruthy();
  });
});
