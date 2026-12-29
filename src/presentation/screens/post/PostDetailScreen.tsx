import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { PostDetail } from '@/application/ports';
import type { DeletePostResult, LoadPostDetailResult } from '@/application/post';
import { formatPostDateTime, isPostEdited, isPostOwner } from '@/domain/post';
import {
  Avatar,
  Button,
  EmptyStateCard,
  ToastBanner,
  VisibilityBadge,
} from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

import { PostDeleteConfirmModal } from './PostDeleteConfirmModal';
import { PostNotFoundScreen } from './PostNotFoundScreen';

export interface PostDetailScreenProps {
  readonly postId: number | null;
  readonly currentMemberId: number | null;
  readonly onLoadPost: (postId: number) => Promise<LoadPostDetailResult>;
  readonly onDeletePost: (postId: number) => Promise<DeletePostResult>;
  readonly onPressBack: () => void;
  readonly onPressGoPublicBoard: () => void;
  readonly onPressEdit: (postId: number) => void;
  readonly onDeleteSuccess: () => void;
  readonly onUnauthorized?: () => void;
  readonly toastMessage?: string | null;
  readonly onDismissToast?: () => void;
  readonly commentSection?: ReactNode;
}

function PostDetailSkeleton() {
  return (
    <View
      testID="post-detail-skeleton"
      accessibilityLabel="게시물 상세 불러오는 중"
      style={styles.skeletonCard}
    >
      <View style={styles.skeletonBadge} />
      <View style={styles.skeletonTitle} />
      <View style={styles.skeletonMetaRow}>
        <View style={styles.skeletonAvatar} />
        <View style={styles.skeletonAuthor} />
      </View>
      <View style={styles.divider} />
      <View style={styles.skeletonBodyLine} />
      <View style={styles.skeletonBodyLineShort} />
    </View>
  );
}

interface PostArticleCardProps {
  readonly post: PostDetail;
}

function PostArticleCard({ post }: PostArticleCardProps) {
  const edited = isPostEdited(post.createdAt, post.updatedAt);

  return (
    <View testID="post-detail-card" style={styles.articleCard}>
      <VisibilityBadge testID="post-detail-visibility" visibility={post.visibility} />

      <Text testID="post-detail-title" style={styles.postTitle}>
        {post.title}
      </Text>

      <View style={styles.metaRow}>
        <View style={styles.authorGroup}>
          <Avatar imageUrl={post.authorProfileImageUrl} size={34} />
          <Text testID="post-detail-author" style={styles.authorName}>
            {post.authorNickname}
          </Text>
        </View>
        <View style={styles.timestampGroup}>
          <Text testID="post-detail-created-at" style={styles.timestamp}>
            {formatPostDateTime(post.createdAt)}
          </Text>
          {edited ? (
            <Text testID="post-detail-updated-at" style={styles.editedTimestamp}>
              {`수정 ${formatPostDateTime(post.updatedAt)}`}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.divider} />

      <Text testID="post-detail-content" style={styles.postContent}>
        {post.content}
      </Text>
    </View>
  );
}

export function PostDetailScreen({
  postId,
  currentMemberId,
  onLoadPost,
  onDeletePost,
  onPressBack,
  onPressGoPublicBoard,
  onPressEdit,
  onDeleteSuccess,
  onUnauthorized,
  toastMessage = null,
  onDismissToast,
  commentSection = null,
}: PostDetailScreenProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(postId !== null);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (postId === null) {
      return;
    }

    let cancelled = false;

    void onLoadPost(postId).then((result) => {
      if (cancelled) {
        return;
      }
      if (result.ok) {
        setPost(result.post);
        setNotFound(false);
        setErrorMessage(null);
      } else if (result.notFound) {
        setPost(null);
        setNotFound(true);
        setErrorMessage(null);
      } else {
        setPost(null);
        setNotFound(false);
        setErrorMessage(result.errorMessage);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [postId, onLoadPost, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setNotFound(false);
    setErrorMessage(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleConfirmDelete = async () => {
    if (!post || deleting) {
      return;
    }

    setDeleting(true);
    setDeleteErrorMessage(null);

    const result = await onDeletePost(post.id);
    setDeleting(false);
    setDeleteModalVisible(false);

    if (result.ok) {
      onDeleteSuccess();
      return;
    }

    if (result.unauthorized && onUnauthorized) {
      onUnauthorized();
      return;
    }

    setDeleteErrorMessage(result.errorMessage);
  };

  if (postId === null || notFound) {
    return <PostNotFoundScreen onPressGoPublicBoard={onPressGoPublicBoard} />;
  }

  const canManagePost = post !== null && isPostOwner(post.authorId, currentMemberId);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {toastMessage && onDismissToast ? (
        <ToastBanner
          testID="post-detail-toast"
          variant="success"
          message={toastMessage}
          onDismiss={onDismissToast}
        />
      ) : null}

      {deleteErrorMessage ? (
        <ToastBanner
          testID="post-delete-error-toast"
          variant="error"
          message={deleteErrorMessage}
          onDismiss={() => {
            setDeleteErrorMessage(null);
          }}
        />
      ) : null}

      <View style={styles.topBar}>
        <Button
          testID="post-detail-back-button"
          label="목록으로"
          variant="secondary"
          size="sm"
          onPress={onPressBack}
        />

        {canManagePost ? (
          <View style={styles.ownerActions}>
            <Button
              testID="post-detail-edit-button"
              label="수정"
              variant="secondary"
              size="sm"
              onPress={() => onPressEdit(post.id)}
            />
            <Button
              testID="post-detail-delete-button"
              label="삭제"
              variant="dangerSoft"
              size="sm"
              onPress={() => {
                setDeleteModalVisible(true);
              }}
            />
          </View>
        ) : null}
      </View>

      {loading ? <PostDetailSkeleton /> : null}

      {!loading && errorMessage ? (
        <EmptyStateCard
          testID="post-detail-error"
          title={errorMessage}
          actionLabel="다시 시도"
          onAction={handleRetry}
        />
      ) : null}

      {!loading && !errorMessage && post ? (
        <>
          <PostArticleCard post={post} />
          {commentSection}
        </>
      ) : null}

      <PostDeleteConfirmModal
        visible={deleteModalVisible}
        loading={deleting}
        onCancel={() => {
          if (!deleting) {
            setDeleteModalVisible(false);
          }
        }}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surfaceCanvas,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  ownerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  articleCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.xl,
    gap: spacing.md,
  },
  postTitle: {
    fontSize: typography.screenTitle,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 32,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  authorGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  authorName: {
    fontSize: typography.label,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  timestampGroup: {
    alignItems: 'flex-end',
    gap: 2,
  },
  timestamp: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  editedTimestamp: {
    fontSize: typography.micro,
    color: colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderDefault,
    marginVertical: spacing.xs,
  },
  postContent: {
    fontSize: typography.body,
    color: colors.textPrimary,
    lineHeight: 24,
  },
  skeletonCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.xl,
    gap: spacing.md,
  },
  skeletonBadge: {
    width: 68,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonTitle: {
    width: '80%',
    height: 26,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  skeletonAvatar: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonAuthor: {
    width: 96,
    height: 14,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonBodyLine: {
    width: '100%',
    height: 16,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonBodyLineShort: {
    width: '65%',
    height: 16,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
});
