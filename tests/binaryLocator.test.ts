import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { getSystemSearchDirs, locateExecutable } from '../electron/binaries/locator';

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('locateExecutable (seamless laptop binary check)', () => {
  it('detects a binary already installed on the user laptop (system folder)', () => {
    const managedDir = makeTempDir('yukla-managed-');
    const systemDir = makeTempDir('yukla-sys-');
    const sysYtDlp = path.join(systemDir, 'yt-dlp.exe');
    fs.writeFileSync(sysYtDlp, 'mock-binary');

    const found = locateExecutable('yt-dlp.exe', managedDir, [systemDir]);
    expect(found).toEqual({ path: sysYtDlp, source: 'system' });
  });

  it('prefers Yukla Uz managed binary over system binary when both exist', () => {
    const managedDir = makeTempDir('yukla-managed-');
    const systemDir = makeTempDir('yukla-sys-');
    const managedYtDlp = path.join(managedDir, 'yt-dlp.exe');
    const sysYtDlp = path.join(systemDir, 'yt-dlp.exe');
    fs.writeFileSync(managedYtDlp, 'newer-managed');
    fs.writeFileSync(sysYtDlp, 'older-system');

    const found = locateExecutable('yt-dlp.exe', managedDir, [systemDir]);
    expect(found).toEqual({ path: managedYtDlp, source: 'managed' });
  });

  it('ignores missing or zero-byte placeholder files', () => {
    const managedDir = makeTempDir('yukla-managed-');
    const systemDir = makeTempDir('yukla-sys-');
    fs.writeFileSync(path.join(systemDir, 'ffmpeg.exe'), '');

    expect(locateExecutable('ffmpeg.exe', managedDir, [systemDir])).toBeNull();
    expect(locateExecutable('deno.exe', managedDir, [systemDir])).toBeNull();
  });

  it('discovers non-PATH AppData bin folders, Python Scripts, and WinGet packages', () => {
    const fakeRoaming = makeTempDir('yukla-roaming-');
    const fakeLocal = makeTempDir('yukla-local-');
    const managedDir = makeTempDir('yukla-managed-');

    const ovdBin = path.join(fakeRoaming, 'com.jelleglebbeek.youtube-dl-gui', 'bin');
    const pyScripts = path.join(fakeLocal, 'Python', 'pythoncore-3.15-64', 'Scripts');
    const wingetBin = path.join(
      fakeLocal,
      'Microsoft',
      'WinGet',
      'Packages',
      'DenoLand.Deno_123',
      'bin',
    );

    fs.mkdirSync(ovdBin, { recursive: true });
    fs.mkdirSync(pyScripts, { recursive: true });
    fs.mkdirSync(wingetBin, { recursive: true });

    fs.writeFileSync(path.join(ovdBin, 'deno.exe'), 'deno-bin');
    fs.writeFileSync(path.join(pyScripts, 'yt-dlp.exe'), 'ytdlp-bin');

    const dirs = getSystemSearchDirs({
      PATH: 'C:\\Tools;C:\\Tools',
      USERPROFILE: 'C:\\Users\\Azamat',
      APPDATA: fakeRoaming,
      LOCALAPPDATA: fakeLocal,
    });

    expect(locateExecutable('deno.exe', managedDir, dirs)).toEqual({
      path: path.join(ovdBin, 'deno.exe'),
      source: 'system',
    });
    expect(locateExecutable('yt-dlp.exe', managedDir, dirs)).toEqual({
      path: path.join(pyScripts, 'yt-dlp.exe'),
      source: 'system',
    });
    expect(dirs).toContain(wingetBin);
  });
});
