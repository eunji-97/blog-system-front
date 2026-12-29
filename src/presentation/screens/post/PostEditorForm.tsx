import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { PostDetail } from '@/application/ports';
import type { PostFormFieldErrors, PostFormInput, SavePostResult } from '@/application/post';
import {
  DEFAULT_POST_VISIBILITY,
  getVisibilityLabel,
  POST_VISIBILITIES,
  type PostVisibility,
} from '@/domain/post';
import { Button, FormField, ToastBanner } from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

export const POST_SAVED_TOAST_MESSAGE = '게시물을 저장했어요.';

const VISIBILITY_DESCRIPTIONS: Readonly<Record<PostVisibility, string>> = {
  PUBLIC: '공개 게시판에서 누구나 볼 수 있어요.',
  PRIVATE: '내 게시물에서 나만 볼 수 있어요.',
};

export interface PostEditorFormProps {
  readonly mode: 'create' | 'edit';
  readonly initialTitle?: string;
  readonly initialContent?: string;
  readonly initialVisibility?: PostVisibility;
  readonly onSubmit: (input: PostFormInput) => Promise<SavePostResult>;
  readonly onSaveSuccess: (post: PostDetail) => void;
  readonly onCancel: () => void;
  readonly onUnauthorized?: () => void;
  readonly onForbiddenOrNotFound?: () => void;
}

export function PostEditorForm({
  mode,
  initialTitle = '',
  initialContent = '',
  initialVisibility = DEFAULT_POST_VISIBILITY,
  onSubmit,
  onSaveSuccess,
  onCancel,
  onUnauthorized,
  onForbiddenOrNotFound,
}: PostEditorFormProps) {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [visibility, setVisibility] = useState<PostVisibility>(initialVisibility);
  const [fieldErrors, setFieldErrors] = useState<PostFormFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const clearFieldError = (field: keyof PostFormFieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const result = await onSubmit({
        title,
        content,
        visibility,
      });

      if (result.ok) {
        setFieldErrors({});
        onSaveSuccess(result.post);
        return;
      }

      if (result.unauthorized && onUnauthorized) {
        onUnauthorized();
        return;
      }

      if (result.forbiddenOrNotFound && onForbiddenOrNotFound) {
        onForbiddenOrNotFound();
        return;
      }

      setFieldErrors(result.fieldErrors);
      setFormError(result.formError ?? null);
    } finally {
      setSubmitting(false);
    }
  };

  const screenTitle = mode === 'create' ? '새 글 작성' : '게시물 수정';
  const screenSubtitle =
    mode === 'create'
      ? '일상의 생각과 기록을 차분히 남겨 보세요.'
      : '제목, 본문, 공개 범위를 수정할 수 있어요.';
  const submitLabel = mode === 'create' ? '게시물 저장' : '변경 사항 저장';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {formError ? (
        <ToastBanner
          testID="post-editor-error-toast"
          variant="error"
          message={formError}
          onDismiss={() => {
            setFormError(null);
          }}
        />
      ) : null}

      <View style={styles.card}>
        <View style={styles.headerBlock}>
          <Text style={styles.cardTitle}>{screenTitle}</Text>
          <Text style={styles.cardSubtitle}>{screenSubtitle}</Text>
        </View>

        <View style={styles.fields}>
          <FormField
            testID="post-title-input"
            label="제목"
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              clearFieldError('title');
            }}
            placeholder="제목을 입력해 주세요."
            helperText="1~100자"
            errorMessage={fieldErrors.title}
          />

          <View style={styles.visibilitySection}>
            <Text style={styles.sectionLabel}>공개 범위</Text>
            <View accessibilityRole="radiogroup" style={styles.visibilityGroup}>
              {POST_VISIBILITIES.map((option) => {
                const selected = visibility === option;
                const label = getVisibilityLabel(option);
                return (
                  <Pressable
                    key={option}
                    testID={`post-visibility-${option.toLowerCase()}`}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ checked: selected, selected }}
                    onPress={() => {
                      setVisibility(option);
                    }}
                    style={({ pressed }) => [
                      styles.visibilityOption,
                      selected && styles.visibilityOptionSelected,
                      pressed && styles.visibilityOptionPressed,
                    ]}
                  >
                    <View style={styles.visibilityHeader}>
                      <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
                        {selected ? <View style={styles.radioInner} /> : null}
                      </View>
                      <Text
                        style={[styles.visibilityTitle, selected && styles.visibilityTitleSelected]}
                      >
                        {label}
                      </Text>
                    </View>
                    <Text style={styles.visibilityDescription}>
                      {VISIBILITY_DESCRIPTIONS[option]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <FormField
            testID="post-content-input"
            label="본문"
            value={content}
            onChangeText={(text) => {
              setContent(text);
              clearFieldError('content');
            }}
            placeholder="여기에 이야기를 남겨 보세요."
            helperText="1~10,000자"
            multiline
            numberOfLines={8}
            errorMessage={fieldErrors.content}
          />
        </View>

        <View style={styles.actions}>
          <View style={styles.actionItem}>
            <Button
              testID="post-cancel-button"
              label="취소"
              variant="secondary"
              size="lg"
              fullWidth
              disabled={submitting}
              onPress={onCancel}
            />
          </View>
          <View style={styles.actionItem}>
            <Button
              testID="post-submit-button"
              label={submitLabel}
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
              onPress={() => {
                void handleSubmit();
              }}
            />
          </View>
        </View>
      </View>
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
  card: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  headerBlock: {
    gap: spacing.xs,
  },
  cardTitle: {
    fontSize: typography.screenTitle,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: typography.label,
    color: colors.textSecondary,
  },
  fields: {
    gap: spacing.lg,
  },
  visibilitySection: {
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: typography.label,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  visibilityGroup: {
    gap: spacing.sm,
  },
  visibilityOption: {
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceCard,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  visibilityOptionSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: colors.brandSoftBg,
  },
  visibilityOptionPressed: {
    opacity: 0.9,
  },
  visibilityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderInput,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceCard,
  },
  radioOuterSelected: {
    borderColor: colors.brandPrimary,
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
  },
  visibilityTitle: {
    fontSize: typography.label,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  visibilityTitleSelected: {
    color: colors.brandPrimary,
  },
  visibilityDescription: {
    fontSize: typography.micro,
    color: colors.textSecondary,
    paddingLeft: 26,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  actionItem: {
    flex: 1,
  },
});
