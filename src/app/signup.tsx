import { router } from 'expo-router';

import { useAuth } from '@/presentation/context';
import { SignupScreen } from '@/presentation/screens/auth';

export default function SignupRoute() {
  const { signUp, setToastMessage } = useAuth();

  return (
    <SignupScreen
      onSubmit={signUp}
      onSignupSuccess={() => {
        setToastMessage('회원가입이 완료됐어요. 로그인해 주세요.');
        router.replace('/login');
      }}
      onPressLogin={() => {
        router.push('/login');
      }}
    />
  );
}
