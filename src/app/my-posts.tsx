import { useCallback } from 'react';
import { router, type Href } from 'expo-router';

import { AuthGuard } from '@/presentation/components';
import { useAuth, usePost } from '@/presentation/context';
import { MyPostsScreen } from '@/presentation/screens/post';

export default function MyPostsRoute() {
  const { member, isRestoring, toastMessage, setToastMessage } = useAuth();
  const { loadMyPosts, deletePost } = usePost();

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
      <MyPostsScreen
        onLoadMyPosts={loadMyPosts}
        onDeletePost={deletePost}
        onPressWrite={() => {
          router.push('/posts/new' as Href);
        }}
        onPressPost={(postId) => {
          router.push(`/posts/${postId}` as Href);
        }}
        onPressEdit={(postId) => {
          router.push(`/posts/${postId}/edit` as Href);
        }}
        onUnauthorized={handleUnauthorized}
        toastMessage={toastMessage}
        onDismissToast={() => {
          setToastMessage(null);
        }}
      />
    </AuthGuard>
  );
}
