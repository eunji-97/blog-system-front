import { StyleSheet, Text, View } from 'react-native';

import { getVisibilityLabel, type PostVisibility } from '@/domain/post';
import { colors, radius, spacing, typography } from '@/shared/theme';

export interface VisibilityBadgeProps {
  readonly visibility: PostVisibility;
  readonly testID?: string;
}

export function VisibilityBadge({ visibility, testID }: VisibilityBadgeProps) {
  const isPublic = visibility === 'PUBLIC';
  const label = getVisibilityLabel(visibility);

  return (
    <View
      testID={testID}
      style={[styles.badge, isPublic ? styles.publicBadge : styles.privateBadge]}
    >
      <Text style={[styles.label, isPublic ? styles.publicLabel : styles.privateLabel]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
  },
  publicBadge: {
    backgroundColor: colors.brandSoftBg,
  },
  privateBadge: {
    backgroundColor: colors.surfaceMuted,
  },
  label: {
    fontSize: typography.micro,
    fontWeight: '600',
  },
  publicLabel: {
    color: colors.brandPrimary,
  },
  privateLabel: {
    color: colors.textSecondary,
  },
});
