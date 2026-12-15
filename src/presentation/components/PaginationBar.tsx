import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/shared/theme';

export interface PaginationBarProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly onPageChange: (page: number) => void;
}

const MAX_VISIBLE_PAGES = 5;

function buildPageNumbers(currentPage: number, totalPages: number): number[] {
  const half = Math.floor(MAX_VISIBLE_PAGES / 2);
  let start = Math.max(1, currentPage - half);
  const end = Math.min(totalPages, start + MAX_VISIBLE_PAGES - 1);
  start = Math.max(1, end - MAX_VISIBLE_PAGES + 1);

  const pages: number[] = [];
  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }
  return pages;
}

export function PaginationBar({ currentPage, totalPages, onPageChange }: PaginationBarProps) {
  if (totalPages <= 0) {
    return null;
  }

  const pages = buildPageNumbers(currentPage, totalPages);
  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= totalPages;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="이전 페이지"
        accessibilityState={{ disabled: isFirstPage }}
        disabled={isFirstPage}
        onPress={() => onPageChange(currentPage - 1)}
        style={[styles.pageButton, isFirstPage && styles.disabledButton]}
      >
        <Text style={styles.pageText}>‹</Text>
      </Pressable>

      {pages.map((page) => {
        const isActive = page === currentPage;
        return (
          <Pressable
            key={page}
            accessibilityRole="button"
            accessibilityLabel={`${page}페이지`}
            accessibilityState={{ selected: isActive }}
            onPress={() => onPageChange(page)}
            style={[styles.pageButton, isActive && styles.activePageButton]}
          >
            <Text style={[styles.pageText, isActive && styles.activePageText]}>{page}</Text>
          </Pressable>
        );
      })}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="다음 페이지"
        accessibilityState={{ disabled: isLastPage }}
        disabled={isLastPage}
        onPress={() => onPageChange(currentPage + 1)}
        style={[styles.pageButton, isLastPage && styles.disabledButton]}
      >
        <Text style={styles.pageText}>›</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  pageButton: {
    minWidth: 38,
    height: 38,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    backgroundColor: colors.surfaceCard,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  activePageButton: {
    backgroundColor: colors.brandPrimary,
    borderColor: colors.brandPrimary,
  },
  disabledButton: {
    opacity: 0.4,
  },
  pageText: {
    fontSize: typography.label,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  activePageText: {
    color: colors.textOnBrand,
  },
});
