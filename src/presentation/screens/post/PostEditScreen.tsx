import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { PostDetail } from '@/application/ports';
import type { LoadPostDetailResult, PostFormInput, SavePostResult } from '@/application/post';
import { isPostOwner } from '@/domain/post';
import { EmptyStateCard } from '@/presentation/components';
import { colors, radius, spacing } from '@/shared/theme';

import { PostEditorForm } from './PostEditorForm';
import { PostNotFoundScreen } from './PostNotFoundScreen';

export interface PostEditScreenProps {
  readonly postId: number | null;
  readonly currentMemberId: number | null;
  readonly onLoadPost: (postId: number) => Promise<LoadPostDetailResult>;
  readonly onUpdatePost: (postId: number, input: PostFormInput) => Promise<SavePostResult>;
  readonly onSaveSuccess: (post: PostDetail) => void;
  readonly onCancel: () => void;
  readonly onPressGoPublicBoard: () => void;
  readonly onUnauthorized?: () => void;
}

function PostEditSkeleton() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View
        testID="post-edit-skeleton"
        accessibilityLabel="수정할 게시물 불러오는 중"
        style={styles.skeletonCard}
      >
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonInput} />
        <View style={styles.skeletonRadio} />
        <View style={styles.skeletonTextarea} />
      </View>
    </ScrollView>
  );
}

export function PostEditScreen({
  postId,
  currentMemberId,
  onLoadPost,
  onUpdatePost,
  onSaveSuccess,
  onCancel,
  onPressGoPublicBoard,
  onUnauthorized,
}: PostEditScreenProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(postId !== null);
  const [forbiddenOrNotFound, setForbiddenOrNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
        if (!isPostOwner(result.post.authorId, currentMemberId)) {
          setPost(null);
          setForbiddenOrNotFound(true);
          setErrorMessage(null);
        } else {
          setPost(result.post);
          setForbiddenOrNotFound(false);
          setErrorMessage(null);
        }
      } else if (result.notFound) {
        setPost(null);
        setForbiddenOrNotFound(true);
        setErrorMessage(null);
      } else {
        setPost(null);
        setForbiddenOrNotFound(false);
        setErrorMessage(result.errorMessage);
      }

      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [postId, currentMemberId, onLoadPost, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setForbiddenOrNotFound(false);
    setErrorMessage(null);
    setReloadKey((prev) => prev + 1);
  };

  if (postId === null || forbiddenOrNotFound) {
    return <PostNotFoundScreen onPressGoPublicBoard={onPressGoPublicBoard} />;
  }

  if (loading) {
    return <PostEditSkeleton />;
  }

  if (errorMessage || !post) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <EmptyStateCard
          testID="post-edit-error"
          title={errorMessage ?? '게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'}
          actionLabel="다시 시도"
          onAction={handleRetry}
        />
      </ScrollView>
    );
  }

  return (
    <PostEditorForm
      key={post.id}
      mode="edit"
      initialTitle={post.title}
      initialContent={post.content}
      initialVisibility={post.visibility}
      onSubmit={(input) => onUpdatePost(post.id, input)}
      onSaveSuccess={onSaveSuccess}
      onCancel={onCancel}
      onUnauthorized={onUnauthorized}
      onForbiddenOrNotFound={() => {
        setForbiddenOrNotFound(true);
      }}
    />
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
  skeletonCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  skeletonTitle: {
    width: '45%',
    height: 26,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonInput: {
    width: '100%',
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonRadio: {
    width: '100%',
    height: 76,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonTextarea: {
    width: '100%',
    height: 160,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
});
