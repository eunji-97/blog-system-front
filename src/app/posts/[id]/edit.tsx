import { useCallback } from 'react';
import { router, useLocalSearchParams, type Href } from 'expo-router';

import { AuthGuard } from '@/presentation/components';
import { useAuth, usePost } from '@/presentation/context';
import { POST_SAVED_TOAST_MESSAGE, PostEditScreen } from '@/presentation/screens/post';
import { parsePositiveIntegerParam } from '@/shared/routeParams';

export default function PostEditRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const postId = parsePositiveIntegerParam(params.id);
  const { member, isRestoring, setToastMessage } = useAuth();
  const { loadPostDetail, updatePost } = usePost();

  const handleUnauthenticated = useCallback(() => {
    router.replace('/login');
  }, []);

  const handleUnauthorized = useCallback(() => {
    setToastMessage('로그인이 만료됐어요. 다시 로그인해 주세요.');
    router.replace('/login');
  }, [setToastMessage]);

  return (
    <AuthGuard
      isAuthenticated={member !== null}
      isRestoring={isRestoring}
      onUnauthenticated={handleUnauthenticated}
    >
      <PostEditScreen
        key={postId === null ? 'invalid' : String(postId)}
        postId={postId}
        currentMemberId={member?.id ?? null}
        onLoadPost={loadPostDetail}
        onUpdatePost={updatePost}
        onSaveSuccess={(post) => {
          setToastMessage(POST_SAVED_TOAST_MESSAGE);
          router.replace(`/posts/${post.id}` as Href);
        }}
        onCancel={() => {
          if (router.canGoBack()) {
            router.back();
          } else if (postId !== null) {
            router.replace(`/posts/${postId}` as Href);
          } else {
            router.replace('/');
          }
        }}
        onPressGoPublicBoard={() => {
          router.replace('/');
        }}
        onUnauthorized={handleUnauthorized}
      />
    </AuthGuard>
  );
}
