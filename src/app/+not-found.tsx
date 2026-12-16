import { router } from 'expo-router';

import { PostNotFoundScreen } from '@/presentation/screens/post';

export default function NotFoundRoute() {
  return (
    <PostNotFoundScreen
      onPressGoPublicBoard={() => {
        router.replace('/');
      }}
    />
  );
}
