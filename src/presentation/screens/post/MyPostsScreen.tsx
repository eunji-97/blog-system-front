import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { PageData, PostSummary } from '@/application/ports';
import type { DeletePostResult, LoadMyPostsResult } from '@/application/post';
import {
  DEFAULT_MY_POSTS_FILTER,
  formatPostDate,
  MY_POSTS_FILTERS,
  type MyPostsFilter,
} from '@/domain/post';
import {
  Button,
  EmptyStateCard,
  PaginationBar,
  PostListSkeleton,
  ToastBanner,
  VisibilityBadge,
} from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

import { PostDeleteConfirmModal } from './PostDeleteConfirmModal';

export const MY_POSTS_PAGE_SIZE = 5;

const MY_POSTS_FILTER_LABELS: Readonly<Record<MyPostsFilter, string>> = {
  ALL: '전체',
  PUBLIC: '전체 공개',
  PRIVATE: '비공개',
};

export interface MyPostsScreenProps {
  readonly onLoadMyPosts: (params: {
    readonly uiPage: number;
    readonly size?: number;
    readonly filter: MyPostsFilter;
  }) => Promise<LoadMyPostsResult>;
  readonly onDeletePost: (postId: number) => Promise<DeletePostResult>;
  readonly onPressWrite: () => void;
  readonly onPressPost: (postId: number) => void;
  readonly onPressEdit: (postId: number) => void;
  readonly onUnauthorized?: () => void;
  readonly toastMessage?: string | null;
  readonly onDismissToast?: () => void;
}

interface FilterTabsProps {
  readonly activeFilter: MyPostsFilter;
  readonly onSelectFilter: (filter: MyPostsFilter) => void;
}

function FilterTabs({ activeFilter, onSelectFilter }: FilterTabsProps) {
  return (
    <View accessibilityRole="tablist" style={styles.filterRow}>
      {MY_POSTS_FILTERS.map((filter) => {
        const selected = activeFilter === filter;
        const label = MY_POSTS_FILTER_LABELS[filter];
        return (
          <Pressable
            key={filter}
            testID={`my-posts-filter-${filter.toLowerCase()}`}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => onSelectFilter(filter)}
            style={({ pressed }) => [
              styles.filterTab,
              selected && styles.filterTabSelected,
              pressed && styles.filterTabPressed,
            ]}
          >
            <Text style={[styles.filterTabText, selected && styles.filterTabTextSelected]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

interface MyPostCardProps {
  readonly post: PostSummary;
  readonly onPressPost: (postId: number) => void;
  readonly onPressEdit: (postId: number) => void;
  readonly onPressDelete: (postId: number) => void;
}

function MyPostCard({ post, onPressPost, onPressEdit, onPressDelete }: MyPostCardProps) {
  return (
    <View testID={`my-post-card-${post.id}`} style={styles.postCard}>
      <View style={styles.postMetaRow}>
        <VisibilityBadge testID={`my-post-visibility-${post.id}`} visibility={post.visibility} />
        <Text testID={`my-post-date-${post.id}`} style={styles.postDate}>
          {formatPostDate(post.createdAt)}
        </Text>
      </View>

      <Pressable
        testID={`my-post-title-${post.id}`}
        accessibilityRole="button"
        onPress={() => onPressPost(post.id)}
        style={({ pressed }) => [pressed && styles.titlePressed]}
      >
        <Text style={styles.postTitle} numberOfLines={2}>
          {post.title}
        </Text>
      </Pressable>

      <View style={styles.cardActions}>
        <Button
          testID={`my-post-edit-${post.id}`}
          label="수정"
          variant="secondary"
          size="sm"
          onPress={() => onPressEdit(post.id)}
        />
        <Button
          testID={`my-post-delete-${post.id}`}
          label="삭제"
          variant="dangerSoft"
          size="sm"
          onPress={() => onPressDelete(post.id)}
        />
      </View>
    </View>
  );
}

export function MyPostsScreen({
  onLoadMyPosts,
  onDeletePost,
  onPressWrite,
  onPressPost,
  onPressEdit,
  onUnauthorized,
  toastMessage = null,
  onDismissToast,
}: MyPostsScreenProps) {
  const [activeFilter, setActiveFilter] = useState<MyPostsFilter>(DEFAULT_MY_POSTS_FILTER);
  const [currentPage, setCurrentPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [pageData, setPageData] = useState<PageData<PostSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void onLoadMyPosts({
      uiPage: currentPage,
      size: MY_POSTS_PAGE_SIZE,
      filter: activeFilter,
    }).then((result) => {
      if (cancelled) {
        return;
      }

      if (result.ok) {
        setPageData(result.data);
        setErrorMessage(null);
      } else if (result.unauthorized && onUnauthorized) {
        onUnauthorized();
      } else {
        setErrorMessage(result.errorMessage);
      }

      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activeFilter, currentPage, onLoadMyPosts, onUnauthorized, reloadKey]);

  const handleSelectFilter = (nextFilter: MyPostsFilter) => {
    if (nextFilter === activeFilter) {
      return;
    }
    setActiveFilter(nextFilter);
    setCurrentPage(1);
    setLoading(true);
    setErrorMessage(null);
  };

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

  const handleConfirmDelete = async () => {
    if (deleteTargetId === null || deleting) {
      return;
    }

    setDeleting(true);
    setDeleteErrorMessage(null);

    const result = await onDeletePost(deleteTargetId);
    setDeleting(false);
    setDeleteTargetId(null);

    if (result.ok) {
      const shouldMovePreviousPage = (pageData?.items.length ?? 0) <= 1 && currentPage > 1;
      setLoading(true);
      setErrorMessage(null);
      if (shouldMovePreviousPage) {
        setCurrentPage((prev) => prev - 1);
      } else {
        setReloadKey((prev) => prev + 1);
      }
      return;
    }

    if (result.unauthorized && onUnauthorized) {
      onUnauthorized();
      return;
    }

    setDeleteErrorMessage(result.errorMessage);
  };

  const renderListBody = () => {
    if (loading) {
      return <PostListSkeleton count={MY_POSTS_PAGE_SIZE} />;
    }

    if (errorMessage) {
      return (
        <EmptyStateCard
          testID="my-posts-error"
          title={errorMessage}
          actionLabel="다시 시도"
          onAction={handleRetry}
        />
      );
    }

    if (!pageData || pageData.items.length === 0) {
      return (
        <EmptyStateCard
          testID="my-posts-empty"
          title="작성한 게시물이 없어요."
          description="새 글을 작성하면 여기에서 공개 범위별로 관리할 수 있어요."
          actionLabel="+ 새 글 작성"
          onAction={onPressWrite}
        />
      );
    }

    return (
      <>
        <View style={styles.list}>
          {pageData.items.map((post) => (
            <MyPostCard
              key={post.id}
              post={post}
              onPressPost={onPressPost}
              onPressEdit={onPressEdit}
              onPressDelete={(postId) => {
                setDeleteTargetId(postId);
              }}
            />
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
        <ToastBanner
          testID="my-posts-toast"
          variant="success"
          message={toastMessage}
          onDismiss={onDismissToast}
        />
      ) : null}

      {deleteErrorMessage ? (
        <ToastBanner
          testID="my-posts-delete-error-toast"
          variant="error"
          message={deleteErrorMessage}
          onDismiss={() => {
            setDeleteErrorMessage(null);
          }}
        />
      ) : null}

      <View style={styles.headerRow}>
        <View style={styles.headerTitles}>
          <Text style={styles.screenTitle}>내 게시물</Text>
          <Text style={styles.screenSubtitle}>작성한 글을 공개 범위별로 관리해 보세요.</Text>
        </View>
        <Button
          testID="my-posts-write-button"
          label="+ 새 글 작성"
          variant="primary"
          size="sm"
          onPress={onPressWrite}
        />
      </View>

      <FilterTabs activeFilter={activeFilter} onSelectFilter={handleSelectFilter} />

      {renderListBody()}

      <PostDeleteConfirmModal
        visible={deleteTargetId !== null}
        loading={deleting}
        onCancel={() => {
          if (!deleting) {
            setDeleteTargetId(null);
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerTitles: {
    flex: 1,
    gap: spacing.xs,
  },
  screenTitle: {
    fontSize: typography.screenTitle,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  screenSubtitle: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  filterTab: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    backgroundColor: colors.surfaceCard,
  },
  filterTabSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: colors.brandPrimary,
  },
  filterTabPressed: {
    opacity: 0.85,
  },
  filterTabText: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterTabTextSelected: {
    color: colors.textOnBrand,
  },
  list: {
    gap: spacing.md,
  },
  postCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.lg,
    gap: spacing.md,
  },
  postMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  postDate: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  titlePressed: {
    opacity: 0.75,
  },
  postTitle: {
    fontSize: typography.cardTitle,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 22,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderDefault,
  },
});
