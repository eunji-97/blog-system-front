import { router, type Href } from 'expo-router';

import { useAuth, usePost } from '@/presentation/context';
import { PublicBoardScreen } from '@/presentation/screens/post';

export default function IndexRoute() {
  const { toastMessage, setToastMessage } = useAuth();
  const { loadPublicPosts } = usePost();

  return (
    <PublicBoardScreen
      onLoadPosts={loadPublicPosts}
      onPressPost={(postId) => {
        router.push(`/posts/${postId}` as Href);
      }}
      toastMessage={toastMessage}
      onDismissToast={() => {
        setToastMessage(null);
      }}
    />
  );
}
