import { ConfirmBottomSheet } from '@/presentation/components';

export const POST_DELETE_MODAL_TITLE = '게시물을 삭제할까요?';
export const POST_DELETE_MODAL_DESCRIPTION = '삭제한 게시물은 복구할 수 없어요.';
export const POST_DELETE_MODAL_CONFIRM_LABEL = '게시물 삭제';

export interface PostDeleteConfirmModalProps {
  readonly visible: boolean;
  readonly loading?: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function PostDeleteConfirmModal({
  visible,
  loading = false,
  onCancel,
  onConfirm,
}: PostDeleteConfirmModalProps) {
  return (
    <ConfirmBottomSheet
      visible={visible}
      title={POST_DELETE_MODAL_TITLE}
      description={POST_DELETE_MODAL_DESCRIPTION}
      confirmLabel={POST_DELETE_MODAL_CONFIRM_LABEL}
      cancelLabel="취소"
      confirmLoading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
