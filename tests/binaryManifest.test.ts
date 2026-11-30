import { describe, expect, it } from 'vitest';
import {
  getDownloadableSpecs,
  getSilentBinarySpecs,
  getVisibleBinarySpecs,
} from '../electron/binaries/manifest';

describe('binary manifest visibility rules', () => {
  it('exposes ONLY yt-dlp, ffmpeg, and deno as visible binaries', () => {
    const visible = getVisibleBinarySpecs();
    expect(visible.map((b) => b.id)).toEqual(['yt-dlp', 'ffmpeg', 'deno']);
    for (const item of visible) {
      expect(item.reasonUz.length).toBeGreaterThan(20);
    }
  });

  it('keeps ffprobe and AtomicParsley strictly silent (hidden from UI)', () => {
    const silent = getSilentBinarySpecs();
    expect(silent.map((b) => b.id)).toEqual(['ffprobe', 'AtomicParsley']);
  });

  it('bundles ffprobe extraction inside ffmpeg archive and downloads AtomicParsley silently', () => {
    const downloadable = getDownloadableSpecs();
    expect(downloadable.map((b) => b.id)).toEqual(['yt-dlp', 'ffmpeg', 'deno', 'AtomicParsley']);
    const ffmpeg = downloadable.find((b) => b.id === 'ffmpeg');
    expect(ffmpeg?.zipEntries?.map((e) => e.targetName)).toEqual(['ffmpeg.exe', 'ffprobe.exe']);
  });
});
