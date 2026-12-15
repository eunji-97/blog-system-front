import { render, screen } from '@testing-library/react-native';

import Index from '@/app/index';

describe('Index screen', () => {
  it('초기 안내 문구를 렌더링한다', async () => {
    await render(<Index />);

    expect(screen.getByText('Edit src/app/index.tsx to edit this screen.')).toBeTruthy();
  });
});
