import type { ReactNode } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/theme';

import { Button } from './Button';

export interface ConfirmBottomSheetProps {
  readonly visible: boolean;
  readonly title: string;
  readonly description: string;
  readonly warningText?: string;
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  readonly confirmDisabled?: boolean;
  readonly confirmLoading?: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  readonly children?: ReactNode;
}

export function ConfirmBottomSheet({
  visible,
  title,
  description,
  warningText,
  confirmLabel,
  cancelLabel = '취소',
  confirmDisabled = false,
  confirmLoading = false,
  onCancel,
  onConfirm,
  children,
}: ConfirmBottomSheetProps) {
  if (!visible) {
    return null;
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View testID="confirm-bottom-sheet" style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          {warningText ? <Text style={styles.warning}>{warningText}</Text> : null}
          <Text style={styles.description}>{description}</Text>
          {children ? <View style={styles.body}>{children}</View> : null}
          <View style={styles.actions}>
            <View style={styles.actionCell}>
              <Button label={cancelLabel} variant="secondary" fullWidth onPress={onCancel} />
            </View>
            <View style={styles.actionCell}>
              <Button
                label={confirmLabel}
                variant="danger"
                fullWidth
                disabled={confirmDisabled}
                loading={confirmLoading}
                onPress={onConfirm}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlayBackdrop,
    padding: spacing.md,
  },
  sheet: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.borderInput,
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: typography.sectionTitle,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  warning: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.dangerText,
  },
  description: {
    fontSize: typography.label,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  body: {
    marginTop: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionCell: {
    flex: 1,
  },
});
