import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/shared/theme';

import { AppHeader, type AppHeaderProps } from './AppHeader';

export interface AppShellProps extends AppHeaderProps {
  readonly children: ReactNode;
}

export function AppShell({ children, ...headerProps }: AppShellProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader {...headerProps} />
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surfaceCard,
  },
  body: {
    flex: 1,
    backgroundColor: colors.surfaceCanvas,
  },
});
