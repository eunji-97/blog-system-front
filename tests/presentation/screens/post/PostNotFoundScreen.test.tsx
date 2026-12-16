import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  DEFAULT_POST_NOT_FOUND_ACTION_LABEL,
  DEFAULT_POST_NOT_FOUND_DESCRIPTION,
  DEFAULT_POST_NOT_FOUND_TITLE,
  PostNotFoundScreen,
} from '@/presentation/screens/post';

const HTTP_STATUS_NUMBER_PATTERN = /\b(400|401|403|404|409|413|500|502|503)\b/;

describe('PostNotFoundScreen (AC-P13, AC-P14, AC-P35)', () => {
  it('기본 미존재 안내 문구와 공개 게시판으로 버튼을 표시하고 선택 시 콜백을 호출한다', async () => {
    const onPressGoPublicBoard = jest.fn();

    await render(<PostNotFoundScreen onPressGoPublicBoard={onPressGoPublicBoard} />);

    const titleNode = screen.getByText(DEFAULT_POST_NOT_FOUND_TITLE);
    const descriptionNode = screen.getByText(DEFAULT_POST_NOT_FOUND_DESCRIPTION);
    const actionButton = screen.getByRole('button', {
      name: DEFAULT_POST_NOT_FOUND_ACTION_LABEL,
    });

    expect(titleNode).toBeTruthy();
    expect(descriptionNode).toBeTruthy();
    expect(actionButton).toBeTruthy();

    expect(String(titleNode.props.children)).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    expect(String(descriptionNode.props.children)).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    expect(screen.queryByText(HTTP_STATUS_NUMBER_PATTERN)).toBeNull();

    await fireEvent.press(actionButton);
    expect(onPressGoPublicBoard).toHaveBeenCalledTimes(1);
  });
});
