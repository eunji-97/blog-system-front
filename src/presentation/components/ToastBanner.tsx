import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/theme';

export type ToastVariant = 'success' | 'error';

export interface ToastBannerProps {
  readonly variant: ToastVariant;
  readonly message: string;
  readonly onDismiss: () => void;
  readonly testID?: string;
}

export function ToastBanner({ variant, message, onDismiss, testID }: ToastBannerProps) {
  const isSuccess = variant === 'success';

  return (
    <View
      testID={testID ?? 'toast-banner'}
      style={[styles.container, isSuccess ? styles.successBg : styles.errorBg]}
    >
      <Text style={[styles.icon, isSuccess ? styles.successText : styles.errorText]}>
        {isSuccess ? '✓' : '!'}
      </Text>
      <Text
        accessibilityRole="alert"
        style={[styles.message, isSuccess ? styles.successText : styles.errorText]}
      >
        {message}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="알림 닫기"
        onPress={onDismiss}
        style={styles.closeButton}
      >
        <Text style={[styles.closeGlyph, isSuccess ? styles.successText : styles.errorText]}>
          ×
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  successBg: {
    backgroundColor: colors.brandSoftBg,
    borderColor: colors.brandSoftBorder,
  },
  errorBg: {
    backgroundColor: colors.dangerSoftBg,
    borderColor: colors.dangerSoftBorder,
  },
  icon: {
    fontSize: typography.label,
    fontWeight: '700',
  },
  message: {
    flex: 1,
    fontSize: typography.caption,
    fontWeight: '600',
  },
  successText: {
    color: colors.brandPrimary,
  },
  errorText: {
    color: colors.dangerText,
  },
  closeButton: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  closeGlyph: {
    fontSize: typography.cardTitle,
    fontWeight: '600',
  },
});
