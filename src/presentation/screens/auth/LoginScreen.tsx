import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { LoginFieldErrors, LoginFormInput, LoginResult } from '@/application/member';
import type { MemberProfile } from '@/application/ports';
import { Button, FormField, ToastBanner } from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

import { AuthHeroBanner } from './AuthHeroBanner';

export interface LoginScreenProps {
  readonly onSubmit: (input: LoginFormInput) => Promise<LoginResult>;
  readonly onLoginSuccess: (member: MemberProfile) => void;
  readonly onPressSignup: () => void;
  readonly toastMessage?: string | null;
  readonly onDismissToast?: () => void;
}

export function LoginScreen({
  onSubmit,
  onLoginSuccess,
  onPressSignup,
  toastMessage = null,
  onDismissToast,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [rawPassword, setRawPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    setFormError(null);

    try {
      const result = await onSubmit({ email, rawPassword });
      if (result.ok) {
        setFieldErrors({});
        onLoginSuccess(result.member);
        return;
      }

      setFieldErrors(result.fieldErrors);
      setFormError(result.formError ?? null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {toastMessage && onDismissToast ? (
        <ToastBanner variant="success" message={toastMessage} onDismiss={onDismissToast} />
      ) : null}

      <AuthHeroBanner />

      <View style={styles.card}>
        <View style={styles.headerBlock}>
          <Text style={styles.cardTitle}>로그인</Text>
          <Text style={styles.cardSubtitle}>등록한 이메일로 사잇글을 이용하세요.</Text>
        </View>

        {formError ? (
          <View style={styles.formErrorBox}>
            <Text accessibilityRole="alert" style={styles.formErrorText}>
              {formError}
            </Text>
          </View>
        ) : null}

        <View style={styles.fields}>
          <FormField
            testID="login-email-input"
            label="이메일"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            placeholder="name@example.com"
            keyboardType="email-address"
            errorMessage={fieldErrors.email}
          />

          <FormField
            testID="login-password-input"
            label="비밀번호"
            value={rawPassword}
            onChangeText={(text) => {
              setRawPassword(text);
              if (fieldErrors.rawPassword) {
                setFieldErrors((prev) => ({ ...prev, rawPassword: undefined }));
              }
            }}
            placeholder="비밀번호를 입력해 주세요."
            secureTextEntry
            errorMessage={fieldErrors.rawPassword}
          />
        </View>

        <Button
          testID="login-submit-button"
          label="로그인"
          variant="primary"
          size="lg"
          fullWidth
          loading={submitting}
          onPress={() => {
            void handleSubmit();
          }}
        />

        <View style={styles.footerLinkRow}>
          <Text style={styles.footerPrompt}>아직 계정이 없나요?</Text>
          <Pressable accessibilityRole="button" onPress={onPressSignup}>
            <Text style={styles.footerLink}>회원가입</Text>
          </Pressable>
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
  formErrorBox: {
    backgroundColor: colors.dangerSoftBg,
    borderWidth: 1,
    borderColor: colors.dangerSoftBorder,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 2,
  },
  formErrorText: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.dangerText,
  },
  fields: {
    gap: spacing.md,
  },
  footerLinkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  footerPrompt: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  footerLink: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.brandPrimary,
  },
});
