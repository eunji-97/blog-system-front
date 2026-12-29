import * as ImagePicker from 'expo-image-picker';

import type { ImagePickerPort, PickProfileImageResult } from '@/application/ports';

export interface ExpoImagePickerModule {
  requestMediaLibraryPermissionsAsync(): Promise<{ readonly granted: boolean }>;
  launchImageLibraryAsync(
    options?: ImagePicker.ImagePickerOptions,
  ): Promise<ImagePicker.ImagePickerResult>;
}

const defaultImagePickerModule: ExpoImagePickerModule = {
  requestMediaLibraryPermissionsAsync: () => ImagePicker.requestMediaLibraryPermissionsAsync(),
  launchImageLibraryAsync: (options) => ImagePicker.launchImageLibraryAsync(options),
};

function extractFileNameFromUri(uri: string): string | null {
  const withoutQuery = uri.split('?')[0] ?? '';
  const segments = withoutQuery.split('/');
  const lastSegment = segments[segments.length - 1]?.trim() ?? '';
  return lastSegment.length > 0 ? lastSegment : null;
}

function inferMimeTypeFromFileName(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
    return 'image/jpeg';
  }
  if (lower.endsWith('.png')) {
    return 'image/png';
  }
  if (lower.endsWith('.webp')) {
    return 'image/webp';
  }
  return '';
}

export class ExpoImagePickerAdapter implements ImagePickerPort {
  private readonly picker: ExpoImagePickerModule;

  constructor(picker: ExpoImagePickerModule = defaultImagePickerModule) {
    this.picker = picker;
  }

  async pickProfileImage(): Promise<PickProfileImageResult> {
    const permission = await this.picker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { status: 'permission_denied' };
    }

    const result = await this.picker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 1,
    });

    if (result.canceled || result.assets.length === 0) {
      return { status: 'canceled' };
    }

    const asset = result.assets[0];
    if (!asset) {
      return { status: 'canceled' };
    }

    const fileName =
      asset.fileName ?? asset.file?.name ?? extractFileNameFromUri(asset.uri) ?? 'profile.jpg';
    const mimeType = asset.mimeType ?? asset.file?.type ?? inferMimeTypeFromFileName(fileName);
    const sizeBytes = asset.fileSize ?? asset.file?.size ?? 0;

    return {
      status: 'selected',
      image: {
        uri: asset.uri,
        fileName,
        mimeType,
        sizeBytes,
        widthPx: asset.width,
        heightPx: asset.height,
        webFile: asset.file,
      },
    };
  }
}
