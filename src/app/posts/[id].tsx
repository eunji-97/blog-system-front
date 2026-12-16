import { router, useLocalSearchParams, type Href } from 'expo-router';

import { useAuth, usePost } from '@/presentation/context';
import { PostDetailScreen } from '@/presentation/screens/post';

function parsePositiveIntegerParam(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
}

export default function PostDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const postId = parsePositiveIntegerParam(params.id);
  const { member, toastMessage, setToastMessage } = useAuth();
  const { loadPostDetail, deletePost } = usePost();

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
      onUnauthorized={() => {
        setToastMessage('로그인이 만료됐어요. 다시 로그인해 주세요.');
        router.replace('/login');
      }}
      toastMessage={toastMessage}
      onDismissToast={() => {
        setToastMessage(null);
      }}
    />
  );
}
