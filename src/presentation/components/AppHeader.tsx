import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/theme';

import { Avatar } from './Avatar';
import { Button } from './Button';

export interface HeaderMemberSummary {
  readonly nickname: string;
  readonly profileImageUrl: string | null;
}

export interface AppHeaderProps {
  readonly member: HeaderMemberSummary | null;
  readonly onPressLogo: () => void;
  readonly onPressLogin: () => void;
  readonly onPressSignup: () => void;
  readonly onPressWrite: () => void;
  readonly onPressMyPosts: () => void;
  readonly onPressMyPage: () => void;
  readonly onPressLogout: () => void;
}

export function AppHeader({
  member,
  onPressLogo,
  onPressLogin,
  onPressSignup,
  onPressWrite,
  onPressMyPosts,
  onPressMyPage,
  onPressLogout,
}: AppHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSelectMenuItem = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="사잇글 홈"
          onPress={onPressLogo}
          style={styles.brand}
        >
          <View style={styles.logoMark}>
            <Text style={styles.logoGlyph}>□</Text>
          </View>
          <Text style={styles.brandTitle}>사잇글</Text>
        </Pressable>

        {member === null ? (
          <View style={styles.actions}>
            <Button label="로그인" variant="ghost" size="sm" onPress={onPressLogin} />
            <Button label="회원가입" variant="primary" size="sm" onPress={onPressSignup} />
          </View>
        ) : (
          <View style={styles.actions}>
            <Button label="+ 글쓰기" variant="primary" size="sm" onPress={onPressWrite} />
            <Pressable
              testID="header-nickname-menu-trigger"
              accessibilityRole="button"
              accessibilityLabel={`${member.nickname} 메뉴`}
              onPress={() => setMenuOpen((prev) => !prev)}
              style={styles.memberTrigger}
            >
              <Avatar imageUrl={member.profileImageUrl} size={28} />
              <Text style={styles.nicknameText} numberOfLines={1}>
                {member.nickname}
              </Text>
              <Text style={styles.chevron}>⌄</Text>
            </Pressable>
          </View>
        )}
      </View>

      {member !== null && menuOpen ? (
        <View testID="header-account-menu" style={styles.dropdownMenu}>
          <Pressable
            accessibilityRole="button"
            onPress={() => handleSelectMenuItem(onPressMyPosts)}
            style={styles.menuItem}
          >
            <Text style={styles.menuItemText}>내 게시물</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => handleSelectMenuItem(onPressMyPage)}
            style={styles.menuItem}
          >
            <Text style={styles.menuItemText}>마이페이지</Text>
          </Pressable>
          <View style={styles.menuDivider} />
          <Pressable
            accessibilityRole="button"
            onPress={() => handleSelectMenuItem(onPressLogout)}
            style={styles.menuItem}
          >
            <Text style={styles.menuItemText}>로그아웃</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.surfaceCard,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderDefault,
    zIndex: 20,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logoMark: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoGlyph: {
    color: colors.textOnBrand,
    fontSize: typography.label,
    fontWeight: '700',
  },
  brandTitle: {
    fontSize: typography.sectionTitle,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  memberTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  nicknameText: {
    fontSize: typography.label,
    fontWeight: '600',
    color: colors.textPrimary,
    maxWidth: 96,
  },
  chevron: {
    fontSize: typography.label,
    color: colors.textSecondary,
  },
  dropdownMenu: {
    position: 'absolute',
    right: spacing.lg,
    top: 58,
    minWidth: 156,
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    paddingVertical: spacing.xs,
    shadowColor: colors.brandDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  menuItem: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md - 2,
  },
  menuItemText: {
    fontSize: typography.label,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.borderDefault,
    marginVertical: spacing.xs,
  },
});
