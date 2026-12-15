import { fireEvent, render, screen } from '@testing-library/react-native';

import { PaginationBar } from '@/presentation/components';

describe('PaginationBar', () => {
  it('totalPages가 0 이하이면 렌더링하지 않는다', async () => {
    await render(<PaginationBar currentPage={1} totalPages={0} onPageChange={jest.fn()} />);

    expect(screen.queryByRole('button', { name: '이전 페이지' })).toBeNull();
  });

  it('첫 페이지에서는 이전 버튼을 비활성화하고 페이지 번호 및 다음 페이지 이동을 처리한다', async () => {
    const onPageChange = jest.fn();
    await render(<PaginationBar currentPage={1} totalPages={3} onPageChange={onPageChange} />);

    await fireEvent.press(screen.getByRole('button', { name: '이전 페이지' }));
    expect(onPageChange).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: '2페이지' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    await fireEvent.press(screen.getByRole('button', { name: '다음 페이지' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('마지막 페이지에서는 다음 버튼을 비활성화하고 이전 페이지 이동을 처리한다', async () => {
    const onPageChange = jest.fn();
    await render(<PaginationBar currentPage={3} totalPages={3} onPageChange={onPageChange} />);

    await fireEvent.press(screen.getByRole('button', { name: '다음 페이지' }));
    expect(onPageChange).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: '이전 페이지' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
