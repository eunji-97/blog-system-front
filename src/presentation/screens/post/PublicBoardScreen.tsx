import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { PageData, PostSummary } from '@/application/ports';
import type { LoadPublicPostsResult } from '@/application/post';
import { formatPostDate } from '@/domain/post';
import {
  Avatar,
  EmptyStateCard,
  PaginationBar,
  PostListSkeleton,
  ToastBanner,
} from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

export const PUBLIC_BOARD_PAGE_SIZE = 5;

export interface PublicBoardScreenProps {
  readonly onLoadPosts: (params: {
    readonly uiPage: number;
    readonly size?: number;
  }) => Promise<LoadPublicPostsResult>;
  readonly onPressPost: (postId: number) => void;
  readonly toastMessage?: string | null;
  readonly onDismissToast?: () => void;
}

export function PublicBoardScreen({
  onLoadPosts,
  onPressPost,
  toastMessage = null,
  onDismissToast,
}: PublicBoardScreenProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [pageData, setPageData] = useState<PageData<PostSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void onLoadPosts({
      uiPage: currentPage,
      size: PUBLIC_BOARD_PAGE_SIZE,
    }).then((result) => {
      if (cancelled) {
        return;
      }
      if (result.ok) {
        setPageData(result.data);
      } else {
        setErrorMessage(result.errorMessage);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [currentPage, onLoadPosts, reloadKey]);

  const handlePageChange = (nextPage: number) => {
    setLoading(true);
    setErrorMessage(null);
    setCurrentPage(nextPage);
  };

  const handleRetry = () => {
    setLoading(true);
    setErrorMessage(null);
    setReloadKey((prev) => prev + 1);
  };

  const renderBoardBody = () => {
    if (loading) {
      return <PostListSkeleton count={PUBLIC_BOARD_PAGE_SIZE} />;
    }

    if (errorMessage) {
      return (
        <EmptyStateCard
          testID="public-board-error"
          title={errorMessage}
          actionLabel="다시 시도"
          onAction={handleRetry}
        />
      );
    }

    if (!pageData || pageData.items.length === 0) {
      return (
        <EmptyStateCard
          testID="public-board-empty"
          title="아직 공개된 게시물이 없어요."
          description="새 글이 올라오면 여기에 표시돼요."
        />
      );
    }

    return (
      <>
        <View style={styles.listCard}>
          {pageData.items.map((post, index) => (
            <Pressable
              key={post.id}
              testID={`public-post-card-${post.id}`}
              accessibilityRole="button"
              onPress={() => onPressPost(post.id)}
              style={({ pressed }) => [
                styles.postRow,
                index > 0 && styles.postRowDivider,
                pressed && styles.postRowPressed,
              ]}
            >
              <Text style={styles.postTitle} numberOfLines={2}>
                {post.title}
              </Text>
              <View style={styles.postMetaRow}>
                <View style={styles.authorGroup}>
                  <Avatar imageUrl={post.authorProfileImageUrl} size={26} />
                  <Text style={styles.authorName}>{post.authorNickname}</Text>
                </View>
                <Text style={styles.postDate}>{formatPostDate(post.createdAt)}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        <PaginationBar
          currentPage={pageData.page}
          totalPages={pageData.totalPages}
          onPageChange={handlePageChange}
        />
      </>
    );
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {toastMessage && onDismissToast ? (
        <ToastBanner variant="success" message={toastMessage} onDismiss={onDismissToast} />
      ) : null}

      <View style={styles.heroBanner}>
        <Text style={styles.heroEyebrow}>SAITGEUL / COMMUNITY</Text>
        <Text style={styles.heroTitle}>{'일상의 한 조각을\n여기에 남겨요.'}</Text>
        <Text style={styles.heroSubtitle}>{'가벼운 이야기부터 오래 남기고\n싶은 생각까지.'}</Text>
      </View>

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitles}>
          <Text style={styles.sectionTitle}>공개 게시판</Text>
          <Text style={styles.sectionSubtitle}>누구나 볼 수 있는 글을 모았어요.</Text>
        </View>
        {pageData ? (
          <Text testID="public-board-total" style={styles.totalCount}>
            {`총 ${pageData.totalElements}개`}
          </Text>
        ) : null}
      </View>

      {renderBoardBody()}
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
  heroBanner: {
    backgroundColor: colors.brandDark,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
  heroEyebrow: {
    fontSize: typography.micro,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.brandAccent,
  },
  heroTitle: {
    fontSize: typography.heroTitle,
    fontWeight: '800',
    color: colors.textOnBrand,
    lineHeight: 36,
  },
  heroSubtitle: {
    fontSize: typography.label,
    color: colors.brandSoftBorder,
    lineHeight: 21,
    marginTop: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  sectionTitles: {
    gap: spacing.xs,
  },
  sectionTitle: {
    fontSize: typography.screenTitle,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  totalCount: {
    fontSize: typography.label,
    fontWeight: '700',
    color: colors.brandPrimary,
  },
  listCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    overflow: 'hidden',
  },
  postRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  postRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.borderDefault,
  },
  postRowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  postTitle: {
    fontSize: typography.cardTitle,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 22,
  },
  postMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authorGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  authorName: {
    fontSize: typography.caption,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  postDate: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
});
