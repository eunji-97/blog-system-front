import { StyleSheet, Text, TextInput, View } from 'react-native';

import { COMMENT_CONTENT_MAX_LENGTH, formatCommentCharCount } from '@/domain/comment';
import { Button } from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

export interface CommentComposerProps {
  readonly testIdPrefix: string;
  readonly headerText?: string;
  readonly placeholder: string;
  readonly value: string;
  readonly onChangeText: (text: string) => void;
  readonly errorMessage?: string | null;
  readonly submitLabel: string;
  readonly cancelLabel?: string;
  readonly submitting: boolean;
  readonly onSubmit: () => void;
  readonly onCancel?: () => void;
}

export function CommentComposer({
  testIdPrefix,
  headerText,
  placeholder,
  value,
  onChangeText,
  errorMessage = null,
  submitLabel,
  cancelLabel = '취소',
  submitting,
  onSubmit,
  onCancel,
}: CommentComposerProps) {
  const hasError = Boolean(errorMessage);
  const isOverLimit = value.trim().length > COMMENT_CONTENT_MAX_LENGTH;

  return (
    <View testID={`${testIdPrefix}-form`} style={styles.container}>
      {headerText ? (
        <Text testID={`${testIdPrefix}-header`} style={styles.headerText}>
          {headerText}
        </Text>
      ) : null}

      <TextInput
        testID={`${testIdPrefix}-input`}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        editable={!submitting}
        multiline
        numberOfLines={3}
        accessibilityLabel={placeholder}
        style={[styles.input, hasError && styles.inputError]}
      />

      {errorMessage ? (
        <Text testID={`${testIdPrefix}-error`} accessibilityRole="alert" style={styles.errorText}>
          {errorMessage}
        </Text>
      ) : null}

      <View style={styles.footer}>
        <Text
          testID={`${testIdPrefix}-counter`}
          style={[styles.counterText, isOverLimit && styles.counterOverLimit]}
        >
          {formatCommentCharCount(value)}
        </Text>

        <View style={styles.actions}>
          {onCancel ? (
            <Button
              testID={`${testIdPrefix}-cancel-button`}
              label={cancelLabel}
              variant="secondary"
              size="sm"
              disabled={submitting}
              onPress={onCancel}
            />
          ) : null}
          <Button
            testID={`${testIdPrefix}-submit-button`}
            label={submitLabel}
            variant="primary"
            size="sm"
            loading={submitting}
            onPress={onSubmit}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  headerText: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.brandPrimary,
  },
  input: {
    minHeight: 84,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceCard,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.label,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: colors.dangerPrimary,
    backgroundColor: colors.dangerSoftBg,
  },
  errorText: {
    fontSize: typography.micro,
    color: colors.dangerText,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  counterText: {
    fontSize: typography.micro,
    color: colors.textMuted,
  },
  counterOverLimit: {
    color: colors.dangerText,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
