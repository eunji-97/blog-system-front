import { useCallback } from 'react';
import { router, type Href } from 'expo-router';

import { AuthGuard } from '@/presentation/components';
import { useAuth, usePost } from '@/presentation/context';
import { POST_SAVED_TOAST_MESSAGE, PostCreateScreen } from '@/presentation/screens/post';

export default function PostCreateRoute() {
  const { member, isRestoring, setToastMessage } = useAuth();
  const { createPost } = usePost();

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
      <PostCreateScreen
        onCreatePost={createPost}
        onSaveSuccess={(post) => {
          setToastMessage(POST_SAVED_TOAST_MESSAGE);
          router.replace(`/posts/${post.id}` as Href);
        }}
        onCancel={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/');
          }
        }}
        onUnauthorized={handleUnauthorized}
      />
    </AuthGuard>
  );
}
