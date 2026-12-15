import { router, Stack, type Href } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProviders } from '@/bootstrap';
import { AppShell } from '@/presentation/components';
import { useAuth } from '@/presentation/context';

function ConnectedAppShell() {
  const { member, logout } = useAuth();

  return (
    <AppShell
      member={
        member ? { nickname: member.nickname, profileImageUrl: member.profileImageUrl } : null
      }
      onPressLogo={() => {
        router.replace('/');
      }}
      onPressLogin={() => {
        router.push('/login');
      }}
      onPressSignup={() => {
        router.push('/signup');
      }}
      onPressWrite={() => {
        router.push('/posts/new' as Href);
      }}
      onPressMyPosts={() => {
        router.push('/my-posts' as Href);
      }}
      onPressMyPage={() => {
        router.push('/my-page' as Href);
      }}
      onPressLogout={() => {
        void logout().then(() => {
          router.replace('/');
        });
      }}
    >
      <Stack screenOptions={{ headerShown: false }} />
    </AppShell>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProviders>
        <ConnectedAppShell />
      </AppProviders>
    </SafeAreaProvider>
  );
}
