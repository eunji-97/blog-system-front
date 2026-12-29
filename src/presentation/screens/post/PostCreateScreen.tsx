import type { PostDetail } from '@/application/ports';
import type { PostFormInput, SavePostResult } from '@/application/post';
import { DEFAULT_POST_VISIBILITY } from '@/domain/post';

import { PostEditorForm } from './PostEditorForm';

export interface PostCreateScreenProps {
  readonly onCreatePost: (input: PostFormInput) => Promise<SavePostResult>;
  readonly onSaveSuccess: (post: PostDetail) => void;
  readonly onCancel: () => void;
  readonly onUnauthorized?: () => void;
}

export function PostCreateScreen({
  onCreatePost,
  onSaveSuccess,
  onCancel,
  onUnauthorized,
}: PostCreateScreenProps) {
  return (
    <PostEditorForm
      mode="create"
      initialVisibility={DEFAULT_POST_VISIBILITY}
      onSubmit={onCreatePost}
      onSaveSuccess={onSaveSuccess}
      onCancel={onCancel}
      onUnauthorized={onUnauthorized}
    />
  );
}
