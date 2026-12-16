import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

export const DEFAULT_POST_NOT_FOUND_TITLE = '게시물을 찾을 수 없어요.';
export const DEFAULT_POST_NOT_FOUND_DESCRIPTION = '삭제되었거나 볼 수 없는 게시물이에요.';
export const DEFAULT_POST_NOT_FOUND_ACTION_LABEL = '공개 게시판으로';

export interface PostNotFoundScreenProps {
  readonly onPressGoPublicBoard: () => void;
  readonly title?: string;
  readonly description?: string;
  readonly actionLabel?: string;
  readonly eyebrow?: string;
  readonly testID?: string;
}

export function PostNotFoundScreen({
  onPressGoPublicBoard,
  title = DEFAULT_POST_NOT_FOUND_TITLE,
  description = DEFAULT_POST_NOT_FOUND_DESCRIPTION,
  actionLabel = DEFAULT_POST_NOT_FOUND_ACTION_LABEL,
  eyebrow = 'SAITGEUL / NOT FOUND',
  testID = 'post-not-found-screen',
}: PostNotFoundScreenProps) {
  return (
    <View testID={testID} style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        <View style={styles.actionWrapper}>
          <Button
            testID="post-not-found-go-board-button"
            label={actionLabel}
            variant="primary"
            size="md"
            onPress={onPressGoPublicBoard}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surfaceCanvas,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  eyebrow: {
    fontSize: typography.micro,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.brandPrimary,
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: typography.screenTitle,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  description: {
    fontSize: typography.label,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  actionWrapper: {
    marginTop: spacing.lg,
  },
});
