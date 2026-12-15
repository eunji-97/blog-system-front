import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { SignUpFieldErrors, SignUpFormInput, SignUpResult } from '@/application/member';
import type { MemberProfile } from '@/application/ports';
import { Button, FormField } from '@/presentation/components';
import { colors, radius, spacing, typography } from '@/shared/theme';

import { AuthHeroBanner } from './AuthHeroBanner';

export interface SignupScreenProps {
  readonly onSubmit: (input: SignUpFormInput) => Promise<SignUpResult>;
  readonly onSignupSuccess: (member: MemberProfile) => void;
  readonly onPressLogin: () => void;
}

export function SignupScreen({ onSubmit, onSignupSuccess, onPressLogin }: SignupScreenProps) {
  const [email, setEmail] = useState('');
  const [rawPassword, setRawPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [nickname, setNickname] = useState('');
  const [fieldErrors, setFieldErrors] = useState<SignUpFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const clearFieldError = (field: keyof SignUpFieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setFormError(null);

    try {
      const result = await onSubmit({
        email,
        rawPassword,
        passwordConfirmation,
        nickname,
      });

      if (result.ok) {
        setFieldErrors({});
        onSignupSuccess(result.member);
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
      <AuthHeroBanner />

      <View style={styles.card}>
        <View style={styles.headerBlock}>
          <Text style={styles.cardTitle}>회원가입</Text>
          <Text style={styles.cardSubtitle}>계정을 만들어 글과 댓글을 남겨보세요.</Text>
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
            testID="signup-email-input"
            label="이메일"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              clearFieldError('email');
            }}
            placeholder="name@example.com"
            helperText="최대 254자"
            keyboardType="email-address"
            errorMessage={fieldErrors.email}
          />

          <FormField
            testID="signup-password-input"
            label="비밀번호"
            value={rawPassword}
            onChangeText={(text) => {
              setRawPassword(text);
              clearFieldError('rawPassword');
            }}
            placeholder="비밀번호를 만들어 주세요."
            helperText="8~72자 · 영문 대·소문자, 숫자, 특수문자 조합"
            secureTextEntry
            errorMessage={fieldErrors.rawPassword}
          />

          <FormField
            testID="signup-password-confirm-input"
            label="비밀번호 확인"
            value={passwordConfirmation}
            onChangeText={(text) => {
              setPasswordConfirmation(text);
              clearFieldError('passwordConfirmation');
            }}
            placeholder="같은 비밀번호를 한 번 더 입력해 주세요."
            secureTextEntry
            errorMessage={fieldErrors.passwordConfirmation}
          />

          <FormField
            testID="signup-nickname-input"
            label="닉네임"
            value={nickname}
            onChangeText={(text) => {
              setNickname(text);
              clearFieldError('nickname');
            }}
            placeholder="사용할 닉네임을 입력해 주세요."
            helperText="한글·숫자 2~20자"
            errorMessage={fieldErrors.nickname}
          />
        </View>

        <Button
          testID="signup-submit-button"
          label="회원가입"
          variant="primary"
          size="lg"
          fullWidth
          loading={submitting}
          onPress={() => {
            void handleSubmit();
          }}
        />

        <View style={styles.footerLinkRow}>
          <Text style={styles.footerPrompt}>이미 계정이 있나요?</Text>
          <Pressable accessibilityRole="button" onPress={onPressLogin}>
            <Text style={styles.footerLink}>로그인</Text>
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
