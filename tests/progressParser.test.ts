import { describe, expect, it } from 'vitest';
import { parseProgressLine } from '../electron/downloader/progressParser';

describe('parseProgressLine', () => {
  it('parses structured YUKLA_PROGRESS template lines with exact byte percentage', () => {
    const res = parseProgressLine('YUKLA_PROGRESS:52428800|104857600|NA| 50.0%| 4.25MiB/s|00:12');
    expect(res).toEqual({
      stage: 'downloading',
      percent: 50,
      totalSize: '50.0 MB / 100.0 MB',
      speed: '4.25MiB/s',
      eta: '00:12',
    });
  });

  it('falls back to total_bytes_estimate for HLS/chunked streams in YUKLA_PROGRESS', () => {
    const res = parseProgressLine('YUKLA_PROGRESS:26214400|NA|104857600| 25.0%| 2.10MiB/s|00:35');
    expect(res?.percent).toBe(25);
    expect(res?.totalSize).toBe('25.0 MB / 100.0 MB');
  });

  it('parses standard yt-dlp download progress lines', () => {
    const res = parseProgressLine('[download]  42.5% of ~120.40MiB at  4.25MiB/s ETA 00:18');
    expect(res).toEqual({
      stage: 'downloading',
      percent: 42.5,
      totalSize: '120.40MiB',
      speed: '4.25MiB/s',
      eta: '00:18',
    });
  });

  it('parses merger stage and final output path', () => {
    const res = parseProgressLine('[Merger] Merging formats into "C:\\Users\\user\\Downloads\\Yukla Uz\\test.mp4"');
    expect(res).toEqual({
      stage: 'merging',
      percent: 99,
      outputPath: 'C:\\Users\\user\\Downloads\\Yukla Uz\\test.mp4',
    });
  });

  it('parses final path marker and ignores irrelevant lines', () => {
    expect(parseProgressLine('YUKLA_FINAL_PATH:C:\\Downloads\\final.mp4')).toEqual({
      stage: 'done',
      percent: 100,
      outputPath: 'C:\\Downloads\\final.mp4',
      isFinalAfterMove: true,
    });
    expect(parseProgressLine('[youtube] Extracting URL: https://youtu.be/abc')).toBeNull();
  });
});
