import { ExpoImagePickerAdapter, type ExpoImagePickerModule } from '@/infrastructure';

function createPickerMock(): jest.Mocked<ExpoImagePickerModule> {
  return {
    requestMediaLibraryPermissionsAsync: jest.fn(),
    launchImageLibraryAsync: jest.fn(),
  };
}

describe('ExpoImagePickerAdapter', () => {
  it('권한이 거부되면 permission_denied를 반환하고 피커를 열지 않는다', async () => {
    const picker = createPickerMock();
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValueOnce({ granted: false });
    const adapter = new ExpoImagePickerAdapter(picker);

    expect(await adapter.pickProfileImage()).toEqual({ status: 'permission_denied' });
    expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('사용자가 선택을 취소하면 canceled를 반환한다', async () => {
    const picker = createPickerMock();
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValueOnce({ granted: true });
    picker.launchImageLibraryAsync.mockResolvedValueOnce({ canceled: true, assets: null });
    const adapter = new ExpoImagePickerAdapter(picker);

    expect(await adapter.pickProfileImage()).toEqual({ status: 'canceled' });
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 1,
    });
  });

  it('선택된 에셋의 메타데이터를 정규화하고 누락된 MIME 타입을 확장자로 추론한다', async () => {
    const picker = createPickerMock();
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true });
    picker.launchImageLibraryAsync
      .mockResolvedValueOnce({
        canceled: false,
        assets: [
          {
            uri: 'file:///cache/photo.jpeg?v=1',
            width: 1024,
            height: 768,
            fileSize: 512_000,
          },
        ],
      })
      .mockResolvedValueOnce({
        canceled: false,
        assets: [
          {
            uri: 'file:///cache/pic.png',
            fileName: 'pic.png',
            width: 500,
            height: 500,
            fileSize: 100_000,
          },
        ],
      })
      .mockResolvedValueOnce({
        canceled: false,
        assets: [
          {
            uri: 'file:///cache/pic.webp',
            fileName: 'pic.webp',
            width: 500,
            height: 500,
            fileSize: 100_000,
          },
        ],
      })
      .mockResolvedValueOnce({
        canceled: false,
        assets: [
          {
            uri: 'file:///cache/raw.gif',
            width: 200,
            height: 200,
          },
        ],
      });

    const adapter = new ExpoImagePickerAdapter(picker);

    expect(await adapter.pickProfileImage()).toEqual({
      status: 'selected',
      image: {
        uri: 'file:///cache/photo.jpeg?v=1',
        fileName: 'photo.jpeg',
        mimeType: 'image/jpeg',
        sizeBytes: 512_000,
        widthPx: 1024,
        heightPx: 768,
        webFile: undefined,
      },
    });

    const png = await adapter.pickProfileImage();
    expect(png.status === 'selected' && png.image.mimeType).toBe('image/png');

    const webp = await adapter.pickProfileImage();
    expect(webp.status === 'selected' && webp.image.mimeType).toBe('image/webp');

    const gif = await adapter.pickProfileImage();
    expect(gif.status === 'selected' && gif.image.mimeType).toBe('');
    expect(gif.status === 'selected' && gif.image.sizeBytes).toBe(0);
  });
});
