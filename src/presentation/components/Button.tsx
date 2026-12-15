import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerSoft' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly fullWidth?: boolean;
  readonly testID?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  testID,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const spinnerColor =
    variant === 'primary' || variant === 'danger' ? colors.textOnBrand : colors.brandPrimary;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator testID="button-loading-indicator" size="small" color={spinnerColor} />
      ) : (
        <Text style={[styles.labelBase, labelVariantStyles[variant], labelSizeStyles[size]]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  fullWidth: {
    width: '100%',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
  labelBase: {
    fontWeight: '600',
  },
});

const variantStyles = StyleSheet.create({
  primary: {
    backgroundColor: colors.brandPrimary,
    borderColor: colors.brandPrimary,
  },
  secondary: {
    backgroundColor: colors.surfaceCard,
    borderColor: colors.borderDefault,
  },
  danger: {
    backgroundColor: colors.dangerPrimary,
    borderColor: colors.dangerPrimary,
  },
  dangerSoft: {
    backgroundColor: colors.dangerSoftBg,
    borderColor: colors.dangerSoftBorder,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
});

const labelVariantStyles = StyleSheet.create({
  primary: {
    color: colors.textOnBrand,
  },
  secondary: {
    color: colors.textPrimary,
  },
  danger: {
    color: colors.textOnBrand,
  },
  dangerSoft: {
    color: colors.dangerText,
  },
  ghost: {
    color: colors.textSecondary,
  },
});

const sizeStyles = StyleSheet.create({
  sm: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 36,
  },
  md: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 44,
  },
  lg: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    minHeight: 50,
  },
});

const labelSizeStyles = StyleSheet.create({
  sm: {
    fontSize: typography.caption,
  },
  md: {
    fontSize: typography.label,
  },
  lg: {
    fontSize: typography.body,
  },
});
