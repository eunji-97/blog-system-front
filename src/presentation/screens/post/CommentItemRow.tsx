import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CommentItem } from '@/application/ports';
import { canReplyToComment, formatCommentDateTime, isCommentOwner } from '@/domain/comment';
import { Avatar } from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

import { CommentComposer } from './CommentComposer';

export interface CommentItemRowProps {
  readonly item: CommentItem;
  readonly currentMemberId: number | null;
  readonly isReply: boolean;
  readonly isEditing: boolean;
  readonly editDraft: string;
  readonly editError: string | null;
  readonly editSubmitting: boolean;
  readonly onChangeEditDraft: (text: string) => void;
  readonly onPressReply?: () => void;
  readonly onPressEdit: () => void;
  readonly onCancelEdit: () => void;
  readonly onSubmitEdit: () => void;
  readonly onPressDelete: () => void;
}

export function CommentItemRow({
  item,
  currentMemberId,
  isReply,
  isEditing,
  editDraft,
  editError,
  editSubmitting,
  onChangeEditDraft,
  onPressReply,
  onPressEdit,
  onCancelEdit,
  onSubmitEdit,
  onPressDelete,
}: CommentItemRowProps) {
  const showReplyAction = canReplyToComment(item.parentId) && Boolean(onPressReply);
  const showOwnerActions = isCommentOwner(item.authorId, currentMemberId);

  return (
    <View
      testID={`comment-item-${item.id}`}
      style={[styles.card, isReply ? styles.replyCard : styles.rootCard]}
    >
      <View style={styles.headerRow}>
        <View style={styles.authorRow}>
          <Avatar imageUrl={item.authorProfileImageUrl} size={isReply ? 26 : 30} />
          <Text testID={`comment-author-${item.id}`} style={styles.authorName}>
            {item.authorNickname}
          </Text>
          <Text testID={`comment-created-at-${item.id}`} style={styles.timestamp}>
            {formatCommentDateTime(item.createdAt)}
          </Text>
        </View>
      </View>

      {isEditing ? (
        <CommentComposer
          testIdPrefix={`comment-edit-${item.id}`}
          placeholder="댓글 내용을 입력해 주세요."
          value={editDraft}
          onChangeText={onChangeEditDraft}
          errorMessage={editError}
          submitLabel="수정 저장"
          submitting={editSubmitting}
          onSubmit={onSubmitEdit}
          onCancel={onCancelEdit}
        />
      ) : (
        <>
          <Text testID={`comment-content-${item.id}`} style={styles.content}>
            {item.content}
          </Text>

          {showReplyAction || showOwnerActions ? (
            <View style={styles.actionRow}>
              {showReplyAction && onPressReply ? (
                <Pressable
                  testID={`comment-reply-button-${item.id}`}
                  accessibilityRole="button"
                  accessibilityLabel="답글 달기"
                  onPress={onPressReply}
                  style={styles.actionButton}
                >
                  <Text style={styles.replyActionText}>답글 달기</Text>
                </Pressable>
              ) : null}

              {showOwnerActions ? (
                <View style={styles.ownerActions}>
                  <Pressable
                    testID={`comment-edit-button-${item.id}`}
                    accessibilityRole="button"
                    accessibilityLabel="수정"
                    onPress={onPressEdit}
                    style={styles.actionButton}
                  >
                    <Text style={styles.actionText}>수정</Text>
                  </Pressable>
                  <Pressable
                    testID={`comment-delete-button-${item.id}`}
                    accessibilityRole="button"
                    accessibilityLabel="삭제"
                    onPress={onPressDelete}
                    style={styles.actionButton}
                  >
                    <Text style={styles.deleteActionText}>삭제</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  rootCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.lg,
  },
  replyCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  authorName: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  timestamp: {
    fontSize: typography.micro,
    color: colors.textMuted,
  },
  content: {
    fontSize: typography.label,
    color: colors.textPrimary,
    lineHeight: 21,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  ownerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  actionButton: {
    paddingVertical: 2,
  },
  replyActionText: {
    fontSize: typography.micro,
    fontWeight: '600',
    color: colors.brandPrimary,
  },
  actionText: {
    fontSize: typography.micro,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  deleteActionText: {
    fontSize: typography.micro,
    fontWeight: '600',
    color: colors.dangerText,
  },
});
