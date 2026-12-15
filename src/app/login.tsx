import { router } from 'expo-router';

import { useAuth } from '@/presentation/context';
import { LoginScreen } from '@/presentation/screens/auth';

export default function LoginRoute() {
  const { login, toastMessage, setToastMessage } = useAuth();

  return (
    <LoginScreen
      onSubmit={login}
      onLoginSuccess={() => {
        router.replace('/');
      }}
      onPressSignup={() => {
        router.push('/signup');
      }}
      toastMessage={toastMessage}
      onDismissToast={() => {
        setToastMessage(null);
      }}
    />
  );
}
