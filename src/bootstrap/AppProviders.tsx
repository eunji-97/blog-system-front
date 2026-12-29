import { useState, type ReactNode } from 'react';

import {
  ApiClient,
  AuthApiRepository,
  CommentApiRepository,
  PostApiRepository,
  SecureTokenStorage,
} from '@/infrastructure';
import { AuthProvider, CommentProvider, PostProvider } from '@/presentation/context';

export interface AppProvidersProps {
  readonly children: ReactNode;
}

function createAppContainer() {
  let onSessionExpired: (() => void) | null = null;

  const tokenStorage = new SecureTokenStorage();
  const apiClient = new ApiClient({
    tokenStorage,
    onSessionExpired: () => {
      onSessionExpired?.();
    },
  });
  const authRepository = new AuthApiRepository(apiClient);
  const postRepository = new PostApiRepository(apiClient);
  const commentRepository = new CommentApiRepository(apiClient);

  return {
    authDeps: {
      authRepository,
      tokenStorage,
    },
    postDeps: {
      postRepository,
    },
    commentDeps: {
      commentRepository,
    },
    registerSessionExpiredHandler: (handler: (() => void) | null) => {
      onSessionExpired = handler;
    },
  };
}

export function AppProviders({ children }: AppProvidersProps) {
  const [container] = useState(createAppContainer);

  return (
    <AuthProvider
      deps={container.authDeps}
      registerSessionExpiredHandler={container.registerSessionExpiredHandler}
    >
      <PostProvider deps={container.postDeps}>
        <CommentProvider deps={container.commentDeps}>{children}</CommentProvider>
      </PostProvider>
    </AuthProvider>
  );
}
