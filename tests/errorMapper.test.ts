import { describe, expect, it } from 'vitest';
import { mapErrorToUzbek } from '../electron/downloader/errorMapper';

describe('mapErrorToUzbek', () => {
  it('maps network failures to a friendly Uzbek message', () => {
    expect(mapErrorToUzbek('ERROR: Unable to download webpage: <urlopen error [Errno 11001] getaddrinfo failed>'))
      .toContain('Internet aloqasi uzildi');
  });

  it('maps private and age-restricted videos', () => {
    expect(mapErrorToUzbek('ERROR: [youtube] abc123: Private video. Sign in if you have been granted access'))
      .toContain('maxfiy');
  });

  it('maps unavailable and invalid URLs', () => {
    expect(mapErrorToUzbek('ERROR: [youtube] xyz: Video unavailable'))
      .toContain('Video topilmadi');
    expect(mapErrorToUzbek('ERROR: Unsupported URL: https://example.com/nope'))
      .toContain('Video topilmadi');
  });

  it('maps geo-restricted videos', () => {
    expect(mapErrorToUzbek('ERROR: The uploader has not made this video available in your country'))
      .toContain('hududingizda');
  });

  it('maps YouTube extractor/403 issues to yt-dlp update advice', () => {
    expect(mapErrorToUzbek('ERROR: unable to download video data: HTTP Error 403: Forbidden'))
      .toContain('yt-dlp ni yangilab');
  });

  it('maps disk space / permission / missing drive errors', () => {
    expect(mapErrorToUzbek('OSError: [Errno 28] No space left on device'))
      .toContain('diskda');
    expect(mapErrorToUzbek('EDRIVENOTFOUND: Disk topilmadi (Z:\\)'))
      .toContain('yuklash diski');
  });

  it('maps HTTP 503 temporary YouTube server errors to a resume-friendly Uzbek message', () => {
    expect(
      mapErrorToUzbek('ERROR: [download] Got error: HTTP Error 503: Service Unavailable. Giving up after 10 retries'),
    ).toContain('kelgan joyidan davom etadi');
  });

  it('returns a friendly fallback for unknown errors', () => {
    expect(mapErrorToUzbek('Some totally unknown crash')).toContain('kutilmagan xatolik');
  });
});
