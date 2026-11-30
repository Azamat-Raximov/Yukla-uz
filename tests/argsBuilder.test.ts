import { describe, expect, it } from 'vitest';
import {
  buildYtDlpArgs,
  extractSubtitleMetadata,
  isLikelyPlaylistUrl,
} from '../electron/downloader/argsBuilder';
import type { DownloadStartRequest } from '../electron/shared/types';

const baseReq: DownloadStartRequest = {
  queueId: 'q1',
  url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  title: 'Test Video',
  format: {
    mode: 'video_audio',
    videoQuality: '1080',
    videoContainer: 'mp4',
    audioFormat: 'mp3',
  },
  subtitles: {
    enabled: false,
    format: 'srt',
    language: 'auto',
    embedInVideo: false,
  },
  downloadDir: 'C:\\Downloads\\Yukla Uz',
  embedThumbnail: true,
  createPlaylistSubfolder: true,
};

describe('buildYtDlpArgs & YouTube multi-dub subtitle selection', () => {
  it('builds 1080p MP4 video+audio args with --progress template, deno, and ffmpeg paths', () => {
    const { targetDir, args } = buildYtDlpArgs(baseReq, 'C:\\bin', 'C:\\bin\\deno.exe');
    expect(targetDir).toBe('C:\\Downloads\\Yukla Uz');
    expect(args).toContain('--progress');
    expect(args).toContain('--progress-template');
    expect(args).toContain('--ffmpeg-location');
    expect(args).toContain('C:\\bin');
    expect(args).toContain('--js-runtimes');
    expect(args).toContain('deno:C:\\bin\\deno.exe');
    expect(args).toContain('--merge-output-format');
    expect(args).toContain('mp4');
    expect(args).toContain('--embed-thumbnail');
  });

  it('matches en-orig instead of alphabetical bn-orig on YouTube multi-dubbed videos (avoiding HTTP 429 on en)', () => {
    // Exact reproduction of 'Master the AK 47 In under 5 Minutes (NO BS)' (ogEsLyvAHa4)
    const meta = extractSubtitleMetadata({
      language: 'en-US',
      subtitles: {},
      automatic_captions: {
        'bn-orig': [{}],
        'nl-NL-orig': [{}],
        'en-orig': [{}],
        en: [{}],
        'ru-orig': [{}],
        'uk-orig': [{}],
      },
    });
    expect(meta.autoOrigSubLang).toBe('en-orig');

    const built = buildYtDlpArgs(
      {
        ...baseReq,
        manualSubLangs: meta.manualSubLangs,
        autoOrigSubLang: meta.autoOrigSubLang,
        autoOrigSubLangs: meta.autoOrigSubLangs,
        subtitles: { enabled: true, format: 'srt', language: 'en', embedInVideo: false },
      },
      'C:\\bin',
      'C:\\bin\\deno.exe',
    );
    const subIdx = built.args.indexOf('--sub-langs');
    expect(built.args[subIdx + 1]).toBe('en-orig');
  });

  it('when user explicitly selects English (en) on a Hindi-only video, requests en and never hi-orig', () => {
    const hindiVideo = buildYtDlpArgs(
      {
        ...baseReq,
        manualSubLangs: ['hi'],
        autoOrigSubLang: 'hi-orig',
        autoOrigSubLangs: ['hi-orig'],
        subtitles: { enabled: true, format: 'srt', language: 'en', embedInVideo: false },
      },
      'C:\\bin',
      'C:\\bin\\deno.exe',
    );
    const subLangIdx = hindiVideo.args.indexOf('--sub-langs');
    expect(hindiVideo.args).toContain('--write-auto-subs');
    expect(hindiVideo.args[subLangIdx + 1]).toBe('en');
    expect(hindiVideo.args).not.toContain('hi-orig');
    expect(hindiVideo.args).not.toContain('hi');
  });

  it('supports skipSubtitles fallback option when YouTube blocks translated subtitles with 429', () => {
    const fallback = buildYtDlpArgs(
      {
        ...baseReq,
        manualSubLangs: [],
        autoOrigSubLang: 'ja-orig',
        autoOrigSubLangs: ['ja-orig'],
        subtitles: { enabled: true, format: 'srt', language: 'uz', embedInVideo: false },
      },
      'C:\\bin',
      'C:\\bin\\deno.exe',
      { skipSubtitles: true },
    );
    expect(fallback.args).not.toContain('--write-subs');
    expect(fallback.args).not.toContain('--write-auto-subs');
  });
});

describe('isLikelyPlaylistUrl', () => {
  it('detects playlist links and ignores single video or radio mix links', () => {
    expect(isLikelyPlaylistUrl('https://www.youtube.com/playlist?list=PL123456')).toBe(true);
    expect(isLikelyPlaylistUrl('https://www.youtube.com/watch?v=abc&list=PL123456')).toBe(true);
    expect(isLikelyPlaylistUrl('https://www.youtube.com/watch?v=abc&list=RDabc')).toBe(false);
    expect(isLikelyPlaylistUrl('https://www.youtube.com/watch?v=abc')).toBe(false);
  });
});
