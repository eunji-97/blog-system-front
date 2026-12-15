import { render, screen } from '@testing-library/react-native';

import { Avatar } from '@/presentation/components';

describe('Avatar', () => {
  it('imageUrl이 존재하면 이미지 컴포넌트를 렌더링한다', async () => {
    await render(<Avatar imageUrl="http://localhost:8080/api/v1/profile-images/test.png" />);

    const image = screen.getByTestId('avatar-image');
    expect(image.props.source).toEqual({
      uri: 'http://localhost:8080/api/v1/profile-images/test.png',
    });
  });

  it('imageUrl이 없거나 공백이면 기본 이미지 플레이스홀더를 렌더링한다', async () => {
    await render(<Avatar imageUrl={null} />);
    expect(screen.getByTestId('avatar-default')).toBeTruthy();

    await render(<Avatar imageUrl="   " />);
    expect(screen.getByTestId('avatar-default')).toBeTruthy();
  });
});
