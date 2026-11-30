import fs from 'node:fs';
import path from 'node:path';

/**
 * Safely ensures a directory exists on Windows without crashing on drive roots (e.g., `E:\`, `D:\`).
 * Node's `fs.mkdirSync('E:\\', { recursive: true })` throws `EPERM` on Windows drive roots even
 * when the drive exists and is writable.
 */
export function ensureDirSync(dirPath: string): void {
  const resolved = path.resolve(dirPath);

  if (fs.existsSync(resolved)) {
    const stat = fs.statSync(resolved);
    if (stat.isDirectory()) {
      return;
    }
    throw new Error(`ENOTDIR: "${resolved}" papka emas.`);
  }

  const root = path.parse(resolved).root;
  if (root && !fs.existsSync(root)) {
    throw new Error(`EDRIVENOTFOUND: Disk topilmadi (${root})`);
  }

  fs.mkdirSync(resolved, { recursive: true });
}
