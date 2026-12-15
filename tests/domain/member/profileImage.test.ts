import { validateProfileImageMetadata } from '@/domain/member/profileImage';

describe('profile image metadata domain rules', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp', ' IMAGE/JPEG '])(
    '허용 형식(%s)과 크기·해상도 경계값을 충족하는 이미지를 허용한다',
    (mimeType) => {
      expect(
        validateProfileImageMetadata({
          mimeType,
          sizeBytes: 5_242_880,
          widthPx: 4096,
          heightPx: 4096,
        }),
      ).toEqual({ valid: true });
    },
  );

  it('최소 크기(1바이트)와 최소 해상도(1px × 1px) 경계값을 허용한다', () => {
    expect(
      validateProfileImageMetadata({
        mimeType: 'image/png',
        sizeBytes: 1,
        widthPx: 1,
        heightPx: 1,
      }),
    ).toEqual({ valid: true });
  });

  it('0바이트, 음수, 비유한 크기를 EMPTY_FILE 오류로 거부한다', () => {
    expect(
      validateProfileImageMetadata({
        mimeType: 'image/jpeg',
        sizeBytes: 0,
        widthPx: 100,
        heightPx: 100,
      }),
    ).toEqual({ valid: false, reason: 'EMPTY_FILE' });

    expect(
      validateProfileImageMetadata({
        mimeType: 'image/jpeg',
        sizeBytes: -1,
        widthPx: 100,
        heightPx: 100,
      }),
    ).toEqual({ valid: false, reason: 'EMPTY_FILE' });

    expect(
      validateProfileImageMetadata({
        mimeType: 'image/jpeg',
        sizeBytes: Number.NaN,
        widthPx: 100,
        heightPx: 100,
      }),
    ).toEqual({ valid: false, reason: 'EMPTY_FILE' });
  });

  it('5MB(5,242,880바이트)를 초과하는 이미지를 TOO_LARGE 오류로 거부한다', () => {
    expect(
      validateProfileImageMetadata({
        mimeType: 'image/jpeg',
        sizeBytes: 5_242_881,
        widthPx: 1000,
        heightPx: 1000,
      }),
    ).toEqual({ valid: false, reason: 'TOO_LARGE' });
  });

  it.each(['image/gif', 'image/svg+xml', 'application/pdf', ''])(
    '허용되지 않은 형식(%s)을 UNSUPPORTED_TYPE 오류로 거부한다',
    (mimeType) => {
      expect(
        validateProfileImageMetadata({
          mimeType,
          sizeBytes: 1024,
          widthPx: 500,
          heightPx: 500,
        }),
      ).toEqual({ valid: false, reason: 'UNSUPPORTED_TYPE' });
    },
  );

  it.each([
    { widthPx: 0, heightPx: 100 },
    { widthPx: 100, heightPx: 0 },
    { widthPx: 4097, heightPx: 100 },
    { widthPx: 100, heightPx: 4097 },
    { widthPx: 100.5, heightPx: 100 },
  ])(
    '유효하지 않은 해상도($widthPx x $heightPx)를 INVALID_DIMENSIONS 오류로 거부한다',
    ({ widthPx, heightPx }) => {
      expect(
        validateProfileImageMetadata({
          mimeType: 'image/png',
          sizeBytes: 1024,
          widthPx,
          heightPx,
        }),
      ).toEqual({ valid: false, reason: 'INVALID_DIMENSIONS' });
    },
  );
});
