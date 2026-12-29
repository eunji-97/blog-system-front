import { ConfirmBottomSheet } from '@/presentation/components';

export const COMMENT_DELETE_MODAL_TITLE = '댓글을 삭제할까요?';
export const COMMENT_DELETE_MODAL_WARNING = '하위 대댓글도 함께 삭제됨';
export const COMMENT_DELETE_MODAL_DESCRIPTION = '삭제한 댓글은 복구할 수 없어요.';
export const COMMENT_DELETE_MODAL_CONFIRM_LABEL = '댓글 삭제';

export interface CommentDeleteConfirmModalProps {
  readonly visible: boolean;
  readonly loading: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function CommentDeleteConfirmModal({
  visible,
  loading,
  onCancel,
  onConfirm,
}: CommentDeleteConfirmModalProps) {
  return (
    <ConfirmBottomSheet
      visible={visible}
      title={COMMENT_DELETE_MODAL_TITLE}
      warningText={COMMENT_DELETE_MODAL_WARNING}
      description={COMMENT_DELETE_MODAL_DESCRIPTION}
      confirmLabel={COMMENT_DELETE_MODAL_CONFIRM_LABEL}
      confirmLoading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
