import { Image, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/shared/theme';

export interface AvatarProps {
  readonly imageUrl?: string | null;
  readonly size?: number;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export function Avatar({
  imageUrl,
  size = 32,
  accessibilityLabel = '프로필 사진',
  testID,
}: AvatarProps) {
  const hasImage = Boolean(imageUrl && imageUrl.trim().length > 0);
  const containerDimension = {
    width: size,
    height: size,
    borderRadius: size / 2,
  };

  if (hasImage && imageUrl) {
    return (
      <Image
        testID={testID ?? 'avatar-image'}
        accessibilityLabel={accessibilityLabel}
        source={{ uri: imageUrl }}
        style={[styles.image, containerDimension]}
      />
    );
  }

  return (
    <View
      testID={testID ?? 'avatar-default'}
      accessibilityLabel={accessibilityLabel}
      style={[styles.placeholder, containerDimension]}
    >
      <Text style={[styles.placeholderGlyph, { fontSize: Math.round(size * 0.45) }]}>○</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.brandSoftBg,
  },
  placeholder: {
    backgroundColor: colors.brandSoftBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderGlyph: {
    color: colors.brandPrimary,
    fontWeight: '600',
  },
});
