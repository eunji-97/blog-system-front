import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  login as loginUseCase,
  logout as logoutUseCase,
  restoreSession as restoreSessionUseCase,
  signUp as signUpUseCase,
  type AuthUseCaseDeps,
  type LoginFormInput,
  type LoginResult,
  type SignUpFormInput,
  type SignUpResult,
} from '@/application/member';
import type { MemberProfile } from '@/application/ports';

export interface AuthContextValue {
  readonly member: MemberProfile | null;
  readonly isRestoring: boolean;
  readonly toastMessage: string | null;
  readonly setToastMessage: (message: string | null) => void;
  readonly setMember: (member: MemberProfile | null) => void;
  readonly signUp: (input: SignUpFormInput) => Promise<SignUpResult>;
  readonly login: (input: LoginFormInput) => Promise<LoginResult>;
  readonly logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  readonly deps: AuthUseCaseDeps;
  readonly initialMember?: MemberProfile | null;
  readonly skipInitialRestore?: boolean;
  readonly registerSessionExpiredHandler?: (handler: (() => void) | null) => void;
  readonly children: ReactNode;
}

export function AuthProvider({
  deps,
  initialMember = null,
  skipInitialRestore = false,
  registerSessionExpiredHandler,
  children,
}: AuthProviderProps) {
  const [member, setMember] = useState<MemberProfile | null>(initialMember);
  const [isRestoring, setIsRestoring] = useState(!skipInitialRestore);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!registerSessionExpiredHandler) {
      return;
    }

    registerSessionExpiredHandler(() => {
      setMember(null);
      setToastMessage('로그인이 만료됐어요. 다시 로그인해 주세요.');
    });

    return () => {
      registerSessionExpiredHandler(null);
    };
  }, [registerSessionExpiredHandler]);

  useEffect(() => {
    if (skipInitialRestore) {
      return;
    }

    let cancelled = false;
    void restoreSessionUseCase(deps).then((result) => {
      if (cancelled) {
        return;
      }
      setMember(result.authenticated ? result.member : null);
      setIsRestoring(false);
    });

    return () => {
      cancelled = true;
    };
  }, [deps, skipInitialRestore]);

  const signUp = useCallback(
    async (input: SignUpFormInput): Promise<SignUpResult> => signUpUseCase(deps, input),
    [deps],
  );

  const login = useCallback(
    async (input: LoginFormInput): Promise<LoginResult> => {
      const result = await loginUseCase(deps, input);
      if (result.ok) {
        setMember(result.member);
      }
      return result;
    },
    [deps],
  );

  const logout = useCallback(async (): Promise<void> => {
    await logoutUseCase(deps);
    setMember(null);
  }, [deps]);

  const value = useMemo<AuthContextValue>(
    () => ({
      member,
      isRestoring,
      toastMessage,
      setToastMessage,
      setMember,
      signUp,
      login,
      logout,
    }),
    [member, isRestoring, toastMessage, signUp, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
