import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '@/presentation/components';

describe('Button', () => {
  it('버튼 라벨을 렌더링하고 클릭 시 onPress를 호출한다', async () => {
    const onPress = jest.fn();
    await render(<Button label="게시물 저장" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: '게시물 저장' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('disabled 상태에서는 onPress를 호출하지 않는다', async () => {
    const onPress = jest.fn();
    await render(<Button label="게시물 저장" onPress={onPress} disabled />);

    await fireEvent.press(screen.getByRole('button', { name: '게시물 저장' }));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('loading 상태에서는 로딩 인디케이터를 표시하고 클릭을 차단한다', async () => {
    const onPress = jest.fn();
    await render(<Button label="로그인" onPress={onPress} loading variant="secondary" />);

    expect(screen.getByTestId('button-loading-indicator')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '로그인' }));

    expect(onPress).not.toHaveBeenCalled();
  });
});
