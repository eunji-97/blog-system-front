import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type {
  CreateCommentInput,
  CreateReplyInput,
  DeleteCommentInput,
  DeleteCommentResult,
  LoadCommentsInput,
  LoadCommentsResult,
  SaveCommentResult,
  UpdateCommentInput,
} from '@/application/comment';
import type { CommentItem, CommentThread, PageData } from '@/application/ports';
import { validateCommentContent } from '@/domain/comment';
import { Button, EmptyStateCard, PaginationBar, ToastBanner } from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

import { CommentComposer } from './CommentComposer';
import { CommentDeleteConfirmModal } from './CommentDeleteConfirmModal';
import { CommentItemRow } from './CommentItemRow';

const COMMENT_LENGTH_ERROR_MESSAGE = '댓글은 1~1,000자로 입력해 주세요.';
export const COMMENT_PAGE_SIZE = 20;

export interface PostCommentSectionProps {
  readonly postId: number;
  readonly currentMemberId: number | null;
  readonly onLoadComments: (input: LoadCommentsInput) => Promise<LoadCommentsResult>;
  readonly onCreateComment: (input: CreateCommentInput) => Promise<SaveCommentResult>;
  readonly onCreateReply: (input: CreateReplyInput) => Promise<SaveCommentResult>;
  readonly onUpdateComment: (input: UpdateCommentInput) => Promise<SaveCommentResult>;
  readonly onDeleteComment: (input: DeleteCommentInput) => Promise<DeleteCommentResult>;
  readonly onPressLogin: () => void;
  readonly onUnauthorized?: () => void;
}

function GuestCommentPrompt({ onPressLogin }: { readonly onPressLogin: () => void }) {
  return (
    <View testID="guest-comment-prompt" style={styles.guestCard}>
      <View style={styles.guestTextGroup}>
        <Text style={styles.guestTitle}>로그인하고 댓글을 남겨보세요.</Text>
        <Text style={styles.guestDescription}>글은 계속 읽을 수 있어요.</Text>
      </View>
      <Button
        testID="guest-comment-login-button"
        label="로그인"
        variant="primary"
        size="sm"
        onPress={onPressLogin}
      />
    </View>
  );
}

function CommentListSkeleton() {
  return (
    <View
      testID="comment-list-skeleton"
      accessibilityLabel="댓글 불러오는 중"
      style={styles.skeletonList}
    >
      <View style={styles.skeletonCard}>
        <View style={styles.skeletonHeader} />
        <View style={styles.skeletonLine} />
      </View>
      <View style={styles.skeletonCard}>
        <View style={styles.skeletonHeader} />
        <View style={styles.skeletonLineShort} />
      </View>
    </View>
  );
}

interface CommentThreadBlockProps {
  readonly thread: CommentThread;
  readonly currentMemberId: number | null;
  readonly editingTargetId: number | null;
  readonly editDraft: string;
  readonly editError: string | null;
  readonly editSubmitting: boolean;
  readonly replyTargetId: number | null;
  readonly replyDraft: string;
  readonly replyError: string | null;
  readonly replySubmitting: boolean;
  readonly onChangeEditDraft: (text: string) => void;
  readonly onChangeReplyDraft: (text: string) => void;
  readonly onStartReply: (thread: CommentThread) => void;
  readonly onCancelReply: () => void;
  readonly onSubmitReply: () => void;
  readonly onStartEdit: (item: CommentItem) => void;
  readonly onCancelEdit: () => void;
  readonly onSubmitEdit: () => void;
  readonly onRequestDelete: (item: CommentItem) => void;
}

function CommentThreadBlock({
  thread,
  currentMemberId,
  editingTargetId,
  editDraft,
  editError,
  editSubmitting,
  replyTargetId,
  replyDraft,
  replyError,
  replySubmitting,
  onChangeEditDraft,
  onChangeReplyDraft,
  onStartReply,
  onCancelReply,
  onSubmitReply,
  onStartEdit,
  onCancelEdit,
  onSubmitEdit,
  onRequestDelete,
}: CommentThreadBlockProps) {
  const isReplyingHere = replyTargetId === thread.id;

  return (
    <View testID={`comment-thread-${thread.id}`} style={styles.threadBlock}>
      <CommentItemRow
        item={thread}
        currentMemberId={currentMemberId}
        isReply={false}
        isEditing={editingTargetId === thread.id}
        editDraft={editDraft}
        editError={editError}
        editSubmitting={editSubmitting}
        onChangeEditDraft={onChangeEditDraft}
        onPressReply={() => onStartReply(thread)}
        onPressEdit={() => onStartEdit(thread)}
        onCancelEdit={onCancelEdit}
        onSubmitEdit={onSubmitEdit}
        onPressDelete={() => onRequestDelete(thread)}
      />

      {isReplyingHere ? (
        <View style={styles.replyComposerWrapper}>
          <CommentComposer
            testIdPrefix="reply-composer"
            headerText={`${thread.authorNickname} 님에게 답글 남기기`}
            placeholder="답글을 입력해 주세요."
            value={replyDraft}
            onChangeText={onChangeReplyDraft}
            errorMessage={replyError}
            submitLabel="답글 등록"
            submitting={replySubmitting}
            onSubmit={onSubmitReply}
            onCancel={onCancelReply}
          />
        </View>
      ) : null}

      {thread.replies.length > 0 ? (
        <View testID={`comment-replies-${thread.id}`} style={styles.repliesContainer}>
          {thread.replies.map((reply) => (
            <CommentItemRow
              key={reply.id}
              item={reply}
              currentMemberId={currentMemberId}
              isReply
              isEditing={editingTargetId === reply.id}
              editDraft={editDraft}
              editError={editError}
              editSubmitting={editSubmitting}
              onChangeEditDraft={onChangeEditDraft}
              onPressEdit={() => onStartEdit(reply)}
              onCancelEdit={onCancelEdit}
              onSubmitEdit={onSubmitEdit}
              onPressDelete={() => onRequestDelete(reply)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function PostCommentSection({
  postId,
  currentMemberId,
  onLoadComments,
  onCreateComment,
  onCreateReply,
  onUpdateComment,
  onDeleteComment,
  onPressLogin,
  onUnauthorized,
}: PostCommentSectionProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [pageData, setPageData] = useState<PageData<CommentThread> | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [rootDraft, setRootDraft] = useState('');
  const [rootError, setRootError] = useState<string | null>(null);
  const [rootSubmitting, setRootSubmitting] = useState(false);

  const [replyTarget, setReplyTarget] = useState<CommentThread | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replySubmitting, setReplySubmitting] = useState(false);

  const [editingTarget, setEditingTarget] = useState<CommentItem | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CommentItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void onLoadComments({ postId, uiPage: currentPage, size: COMMENT_PAGE_SIZE }).then((result) => {
      if (cancelled) {
        return;
      }
      if (result.ok) {
        setPageData(result.data);
        setLoadError(null);
      } else {
        setLoadError(result.errorMessage);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [postId, currentPage, reloadKey, onLoadComments]);

  const refreshComments = () => {
    setReloadKey((prev) => prev + 1);
  };

  const handlePageChange = (nextPage: number) => {
    setLoading(true);
    setLoadError(null);
    setCurrentPage(nextPage);
  };

  const handleRetryLoad = () => {
    setLoading(true);
    setLoadError(null);
    refreshComments();
  };

  const handleSaveFailure = (
    result: Extract<SaveCommentResult, { readonly ok: false }>,
    setFieldError: (message: string | null) => void,
  ) => {
    if (result.unauthorized && onUnauthorized) {
      onUnauthorized();
      return;
    }
    if (result.fieldError) {
      setFieldError(result.fieldError);
      return;
    }
    if (result.formError) {
      setActionError(result.formError);
    }
  };

  const handleCreateRootComment = async () => {
    if (rootSubmitting) {
      return;
    }

    const validation = validateCommentContent(rootDraft);
    if (!validation.valid) {
      setRootError(COMMENT_LENGTH_ERROR_MESSAGE);
      return;
    }

    setRootSubmitting(true);
    setRootError(null);
    setActionError(null);

    try {
      const result = await onCreateComment({ postId, content: rootDraft });
      if (result.ok) {
        setRootDraft('');
        refreshComments();
        return;
      }
      handleSaveFailure(result, setRootError);
    } finally {
      setRootSubmitting(false);
    }
  };

  const handleStartReply = (thread: CommentThread) => {
    if (currentMemberId === null) {
      onPressLogin();
      return;
    }
    setEditingTarget(null);
    setEditError(null);
    setReplyTarget(thread);
    setReplyDraft('');
    setReplyError(null);
  };

  const handleSubmitReply = async () => {
    if (!replyTarget || replySubmitting) {
      return;
    }

    const validation = validateCommentContent(replyDraft);
    if (!validation.valid) {
      setReplyError(COMMENT_LENGTH_ERROR_MESSAGE);
      return;
    }

    setReplySubmitting(true);
    setReplyError(null);
    setActionError(null);

    try {
      const result = await onCreateReply({
        postId,
        targetCommentId: replyTarget.id,
        targetParentId: replyTarget.parentId,
        content: replyDraft,
      });
      if (result.ok) {
        setReplyTarget(null);
        setReplyDraft('');
        refreshComments();
        return;
      }
      handleSaveFailure(result, setReplyError);
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleStartEdit = (item: CommentItem) => {
    setReplyTarget(null);
    setReplyError(null);
    setEditingTarget(item);
    setEditDraft(item.content);
    setEditError(null);
  };

  const handleSubmitEdit = async () => {
    if (!editingTarget || editSubmitting) {
      return;
    }

    const validation = validateCommentContent(editDraft);
    if (!validation.valid) {
      setEditError(COMMENT_LENGTH_ERROR_MESSAGE);
      return;
    }

    setEditSubmitting(true);
    setEditError(null);
    setActionError(null);

    try {
      const result = await onUpdateComment({
        commentId: editingTarget.id,
        authorId: editingTarget.authorId,
        currentMemberId,
        content: editDraft,
      });
      if (result.ok) {
        setEditingTarget(null);
        setEditDraft('');
        refreshComments();
        return;
      }
      handleSaveFailure(result, setEditError);
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) {
      return;
    }

    const target = deleteTarget;
    setDeleting(true);
    setActionError(null);

    const result = await onDeleteComment({
      commentId: target.id,
      authorId: target.authorId,
      currentMemberId,
    });
    setDeleting(false);
    setDeleteTarget(null);

    if (result.ok) {
      const shouldMovePreviousPage =
        target.parentId === null && (pageData?.items.length ?? 0) <= 1 && currentPage > 1;
      if (shouldMovePreviousPage) {
        setCurrentPage((prev) => prev - 1);
      } else {
        refreshComments();
      }
      return;
    }

    if (result.unauthorized && onUnauthorized) {
      onUnauthorized();
      return;
    }

    setActionError(result.errorMessage);
  };

  const totalCount = pageData?.totalElements ?? 0;

  const renderBody = () => {
    if (loading) {
      return <CommentListSkeleton />;
    }

    if (loadError) {
      return (
        <EmptyStateCard
          testID="comment-list-error"
          title={loadError}
          actionLabel="다시 시도"
          onAction={handleRetryLoad}
        />
      );
    }

    if (!pageData || pageData.items.length === 0) {
      return (
        <View testID="comment-list-empty" style={styles.emptyCard}>
          <Text style={styles.emptyText}>아직 댓글이 없어요. 첫 댓글을 남겨보세요.</Text>
        </View>
      );
    }

    return (
      <>
        <View style={styles.threadList}>
          {pageData.items.map((thread) => (
            <CommentThreadBlock
              key={thread.id}
              thread={thread}
              currentMemberId={currentMemberId}
              editingTargetId={editingTarget?.id ?? null}
              editDraft={editDraft}
              editError={editError}
              editSubmitting={editSubmitting}
              replyTargetId={replyTarget?.id ?? null}
              replyDraft={replyDraft}
              replyError={replyError}
              replySubmitting={replySubmitting}
              onChangeEditDraft={(text) => {
                setEditDraft(text);
                if (editError) {
                  setEditError(null);
                }
              }}
              onChangeReplyDraft={(text) => {
                setReplyDraft(text);
                if (replyError) {
                  setReplyError(null);
                }
              }}
              onStartReply={handleStartReply}
              onCancelReply={() => {
                setReplyTarget(null);
                setReplyDraft('');
                setReplyError(null);
              }}
              onSubmitReply={() => {
                void handleSubmitReply();
              }}
              onStartEdit={handleStartEdit}
              onCancelEdit={() => {
                setEditingTarget(null);
                setEditDraft('');
                setEditError(null);
              }}
              onSubmitEdit={() => {
                void handleSubmitEdit();
              }}
              onRequestDelete={(item) => {
                setDeleteTarget(item);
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
    <View testID="post-comment-section" style={styles.section}>
      <View style={styles.header}>
        <Text testID="comment-total-count" style={styles.headerTitle}>
          {`댓글 ${totalCount}`}
        </Text>
        <Text testID="comment-sort-label" style={styles.sortLabel}>
          등록순
        </Text>
      </View>

      {actionError ? (
        <ToastBanner
          testID="comment-action-error-toast"
          variant="error"
          message={actionError}
          onDismiss={() => {
            setActionError(null);
          }}
        />
      ) : null}

      {currentMemberId === null ? (
        <GuestCommentPrompt onPressLogin={onPressLogin} />
      ) : (
        <View style={styles.rootComposerCard}>
          <CommentComposer
            testIdPrefix="root-comment"
            placeholder="이 글에 대한 생각을 남겨보세요."
            value={rootDraft}
            onChangeText={(text) => {
              setRootDraft(text);
              if (rootError) {
                setRootError(null);
              }
            }}
            errorMessage={rootError}
            submitLabel="댓글 등록"
            submitting={rootSubmitting}
            onSubmit={() => {
              void handleCreateRootComment();
            }}
          />
        </View>
      )}

      {renderBody()}

      <CommentDeleteConfirmModal
        visible={deleteTarget !== null}
        loading={deleting}
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
          }
        }}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  headerTitle: {
    fontSize: typography.sectionTitle,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sortLabel: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  guestCard: {
    backgroundColor: colors.brandSoftBg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.brandSoftBorder,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  guestTextGroup: {
    flex: 1,
    gap: 2,
  },
  guestTitle: {
    fontSize: typography.label,
    fontWeight: '700',
    color: colors.brandDark,
  },
  guestDescription: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  rootComposerCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.lg,
  },
  threadList: {
    gap: spacing.md,
  },
  threadBlock: {
    gap: spacing.sm,
  },
  replyComposerWrapper: {
    marginLeft: spacing.xl,
    paddingLeft: spacing.md,
    borderLeftWidth: 2,
    borderLeftColor: colors.brandSoftBorder,
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  repliesContainer: {
    marginLeft: spacing.xl,
    paddingLeft: spacing.md,
    borderLeftWidth: 2,
    borderLeftColor: colors.borderDefault,
    gap: spacing.sm,
  },
  emptyCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: typography.label,
    color: colors.textSecondary,
  },
  skeletonList: {
    gap: spacing.sm,
  },
  skeletonCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  skeletonHeader: {
    width: 120,
    height: 16,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonLine: {
    width: '90%',
    height: 14,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonLineShort: {
    width: '60%',
    height: 14,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
});
