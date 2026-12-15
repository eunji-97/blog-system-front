import { fireEvent, render, screen } from '@testing-library/react-native';

import { FormField } from '@/presentation/components';

describe('FormField', () => {
  it('라벨, 도움말 문구, 입력 변경 이벤트를 정상 처리한다', async () => {
    const onChangeText = jest.fn();
    await render(
      <FormField
        label="닉네임"
        value="초록하루"
        onChangeText={onChangeText}
        helperText="한글·숫자 2~20자"
      />,
    );

    expect(screen.getByText('닉네임')).toBeTruthy();
    expect(screen.getByText('한글·숫자 2~20자')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('닉네임'), '물빛');
    expect(onChangeText).toHaveBeenCalledWith('물빛');
  });

  it('오류 메시지가 존재하면 도움말 대신 alert 역할의 오류 문구를 표시한다', async () => {
    await render(
      <FormField
        label="이메일"
        value="green@example"
        helperText="최대 254자"
        errorMessage="올바른 이메일 형식을 입력해 주세요."
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('올바른 이메일 형식을 입력해 주세요.');
    expect(screen.queryByText('최대 254자')).toBeNull();
  });

  it('editable이 false이면 읽기 전용 입력란으로 렌더링한다', async () => {
    await render(
      <FormField
        label="이메일"
        value="hello@example.com"
        editable={false}
        helperText="변경할 수 없는 이메일이에요."
      />,
    );

    const input = screen.getByLabelText('이메일');
    expect(input.props.editable).toBe(false);
    expect(screen.getByText('변경할 수 없는 이메일이에요.')).toBeTruthy();
  });
});
