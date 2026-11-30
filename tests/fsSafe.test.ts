import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ensureDirSync } from '../electron/utils/fsSafe';

describe('ensureDirSync', () => {
  it('succeeds without throwing EPERM on Windows drive roots (e.g., C:\\)', () => {
    const systemRoot = path.parse(process.cwd()).root;
    expect(() => ensureDirSync(systemRoot)).not.toThrow();
  });

  it('creates nested directories when they do not exist yet', () => {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'yukla-dir-'));
    const nested = path.join(base, 'sub1', 'sub2');
    try {
      ensureDirSync(nested);
      expect(fs.existsSync(nested)).toBe(true);
    } finally {
      fs.rmSync(base, { recursive: true, force: true });
    }
  });

  it('throws EDRIVENOTFOUND when the target drive does not exist', () => {
    if (process.platform === 'win32' && !fs.existsSync('Z:\\')) {
      expect(() => ensureDirSync('Z:\\Videos')).toThrow(/EDRIVENOTFOUND/);
    }
  });
});
