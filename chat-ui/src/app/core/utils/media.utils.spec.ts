import { buildMediaDataUrl, detectMimeType, getInitials } from './media.utils';

describe('media.utils', () => {
  it('should detect PNG and JPEG MIME types from base64 signatures', () => {
    expect(detectMimeType('iVBORw0KGgoAAAANS', 'IMAGE')).toBe('image/png');
    expect(detectMimeType('/9j/4AAQSkZJRgABA', 'IMAGE')).toBe('image/jpeg');
  });

  it('should build a data URL and preserve existing data URLs', () => {
    expect(buildMediaDataUrl('iVBORw0KGgo', 'IMAGE')).toBe('data:image/png;base64,iVBORw0KGgo');
    expect(buildMediaDataUrl('data:image/webp;base64,abc', 'IMAGE')).toBe(
      'data:image/webp;base64,abc'
    );
    expect(buildMediaDataUrl(null, 'IMAGE')).toBeNull();
  });

  it('should compute user initials cleanly', () => {
    expect(getInitials('Ada Lovelace')).toBe('AL');
    expect(getInitials('Madonna')).toBe('MA');
    expect(getInitials('')).toBe('?');
  });
});
