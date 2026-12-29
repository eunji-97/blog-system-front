export interface PickedProfileImage {
  readonly uri: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly webFile?: File;
}

export type PickProfileImageResult =
  | { readonly status: 'selected'; readonly image: PickedProfileImage }
  | { readonly status: 'canceled' }
  | { readonly status: 'permission_denied' };

export interface ImagePickerPort {
  pickProfileImage(): Promise<PickProfileImageResult>;
}
