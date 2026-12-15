import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors } from '@/shared/theme';

export interface AuthGuardProps {
  readonly isAuthenticated: boolean;
  readonly isRestoring: boolean;
  readonly onUnauthenticated: () => void;
  readonly children: ReactNode;
}

export function AuthGuard({
  isAuthenticated,
  isRestoring,
  onUnauthenticated,
  children,
}: AuthGuardProps) {
  useEffect(() => {
    if (!isRestoring && !isAuthenticated) {
      onUnauthenticated();
    }
  }, [isAuthenticated, isRestoring, onUnauthenticated]);

  if (isRestoring) {
    return (
      <View testID="auth-guard-loading" style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={colors.brandPrimary} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceCanvas,
  },
});
