import { StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/theme';

export interface FormFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChangeText?: (text: string) => void;
  readonly placeholder?: string;
  readonly helperText?: string;
  readonly errorMessage?: string | null;
  readonly editable?: boolean;
  readonly secureTextEntry?: boolean;
  readonly multiline?: boolean;
  readonly numberOfLines?: number;
  readonly maxLength?: number;
  readonly keyboardType?: KeyboardTypeOptions;
  readonly autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  readonly testID?: string;
}

function renderFeedback(hasError: boolean, errorMessage?: string | null, helperText?: string) {
  if (hasError) {
    return (
      <Text accessibilityRole="alert" style={styles.errorText}>
        {errorMessage}
      </Text>
    );
  }
  if (helperText) {
    return <Text style={styles.helperText}>{helperText}</Text>;
  }
  return null;
}

export function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  helperText,
  errorMessage,
  editable = true,
  secureTextEntry = false,
  multiline = false,
  numberOfLines,
  maxLength,
  keyboardType,
  autoCapitalize = 'none',
  testID,
}: FormFieldProps) {
  const hasError = Boolean(errorMessage && errorMessage.trim().length > 0);
  const feedbackElement = renderFeedback(hasError, errorMessage, helperText);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        editable={editable}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        numberOfLines={numberOfLines}
        maxLength={maxLength}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          multiline && styles.multilineInput,
          !editable && styles.readOnlyInput,
          hasError && styles.errorInput,
        ]}
      />
      {feedbackElement}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
  },
  label: {
    fontSize: typography.label,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  input: {
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    fontSize: typography.body,
    color: colors.textPrimary,
    minHeight: 46,
  },
  multilineInput: {
    minHeight: 140,
    paddingTop: spacing.md,
  },
  readOnlyInput: {
    backgroundColor: colors.surfaceMuted,
    color: colors.textSecondary,
  },
  errorInput: {
    borderColor: colors.dangerPrimary,
    backgroundColor: colors.surfaceCard,
  },
  helperText: {
    fontSize: typography.micro,
    color: colors.textSecondary,
  },
  errorText: {
    fontSize: typography.micro,
    color: colors.dangerText,
  },
});
