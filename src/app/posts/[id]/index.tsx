import { router, useLocalSearchParams, type Href } from 'expo-router';

import { useAuth, useComment, usePost } from '@/presentation/context';
import { PostCommentSection, PostDetailScreen } from '@/presentation/screens/post';
import { parsePositiveIntegerParam } from '@/shared/routeParams';

export default function PostDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const postId = parsePositiveIntegerParam(params.id);
  const { member, toastMessage, setToastMessage } = useAuth();
  const { loadPostDetail, deletePost } = usePost();
  const { loadComments, createComment, createReply, updateComment, deleteComment } = useComment();

  const handleUnauthorized = () => {
    setToastMessage('로그인이 만료됐어요. 다시 로그인해 주세요.');
    router.replace('/login');
  };

  return (
    <PostDetailScreen
      key={postId === null ? 'invalid' : String(postId)}
      postId={postId}
      currentMemberId={member?.id ?? null}
      onLoadPost={loadPostDetail}
      onDeletePost={deletePost}
      onPressBack={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/');
        }
      }}
      onPressGoPublicBoard={() => {
        router.replace('/');
      }}
      onPressEdit={(targetPostId) => {
        router.push(`/posts/${targetPostId}/edit` as Href);
      }}
      onDeleteSuccess={() => {
        router.replace('/');
      }}
      onUnauthorized={handleUnauthorized}
      toastMessage={toastMessage}
      onDismissToast={() => {
        setToastMessage(null);
      }}
      commentSection={
        postId === null ? null : (
          <PostCommentSection
            postId={postId}
            currentMemberId={member?.id ?? null}
            onLoadComments={loadComments}
            onCreateComment={createComment}
            onCreateReply={createReply}
            onUpdateComment={updateComment}
            onDeleteComment={deleteComment}
            onPressLogin={() => {
              router.push('/login');
            }}
            onUnauthorized={handleUnauthorized}
          />
        )
      }
    />
  );
}
