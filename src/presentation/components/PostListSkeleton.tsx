import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';

export interface PostListSkeletonProps {
  readonly count?: number;
}

export function PostListSkeleton({ count = 3 }: PostListSkeletonProps) {
  const rows = Array.from({ length: count }, (_, index) => index);

  return (
    <View
      testID="post-list-skeleton"
      accessibilityLabel="게시물 불러오는 중"
      style={styles.container}
    >
      {rows.map((rowIndex) => (
        <View
          key={rowIndex}
          testID="post-list-skeleton-row"
          style={[styles.row, rowIndex > 0 && styles.rowDivider]}
        >
          <View style={styles.avatarPlaceholder} />
          <View style={styles.textGroup}>
            <View style={styles.titleBar} />
            <View style={styles.metaBar} />
          </View>
          <View style={styles.dateBar} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.borderDefault,
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  textGroup: {
    flex: 1,
    gap: spacing.sm,
  },
  titleBar: {
    height: 14,
    width: '72%',
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  metaBar: {
    height: 11,
    width: '38%',
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  dateBar: {
    height: 12,
    width: 56,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
});
