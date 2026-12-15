import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/theme';

export function AuthHeroBanner() {
  return (
    <View style={styles.banner}>
      <Text style={styles.eyebrow}>SAITGEUL / ACCOUNT</Text>
      <Text style={styles.title}>쓰고, 읽고, 마음을 나눠요.</Text>
      <Text style={styles.subtitle}>사잇글에서 나만의 이야기를 시작해 보세요.</Text>
      <View style={styles.pill}>
        <Text style={styles.pillText}>이야기가 있는 곳</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.brandDark,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
  eyebrow: {
    fontSize: typography.micro,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.brandAccent,
  },
  title: {
    fontSize: typography.heroTitle - 2,
    fontWeight: '800',
    color: colors.textOnBrand,
  },
  subtitle: {
    fontSize: typography.label,
    color: colors.brandSoftBorder,
    marginBottom: spacing.xs,
  },
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brandPrimary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  pillText: {
    fontSize: typography.micro,
    fontWeight: '600',
    color: colors.brandSoftBg,
  },
});
