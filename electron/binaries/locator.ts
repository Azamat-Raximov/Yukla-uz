import fs from 'node:fs';
import path from 'node:path';

export type BinarySource = 'managed' | 'system';

export interface LocatedBinary {
  path: string;
  source: BinarySource;
}

function isValidExecutable(filePath: string): boolean {
  try {
    const stat = fs.statSync(filePath);
    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}

function listImmediateSubdirs(parentDir: string): string[] {
  try {
    if (!parentDir || !fs.existsSync(parentDir)) return [];
    return fs
      .readdirSync(parentDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => path.join(parentDir, d.name));
  } catch {
    return [];
  }
}

export function getSystemSearchDirs(env: NodeJS.ProcessEnv = process.env): string[] {
  const seen = new Set<string>();
  const dirs: string[] = [];

  const add = (dir?: string | null) => {
    if (!dir) return;
    const cleaned = dir.trim().replace(/^"+|"+$/g, '');
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      dirs.push(cleaned);
    }
  };

  // 1. All directories currently on Windows PATH
  const rawPath = env.PATH || env.Path || '';
  for (const entry of rawPath.split(';')) {
    add(entry);
  }

  const userProfile = env.USERPROFILE || '';
  const localAppData = env.LOCALAPPDATA || '';
  const appData = env.APPDATA || '';
  const programData = env.ProgramData || 'C:\\ProgramData';
  const programFiles = env.ProgramFiles || 'C:\\Program Files';

  // 2. Explicit well-known locations (Deno, WinGet Links, Scoop, Chocolatey, Open Video Downloader)
  if (userProfile) {
    add(path.join(userProfile, '.deno', 'bin'));
    add(path.join(userProfile, 'scoop', 'shims'));
    add(path.join(userProfile, 'scoop', 'apps', 'ffmpeg', 'current', 'bin'));
    add(path.join(userProfile, 'scoop', 'apps', 'yt-dlp', 'current'));
    add(path.join(userProfile, 'scoop', 'apps', 'deno', 'current'));
    add(path.join(userProfile, '.youtube-dl-gui'));
    add(path.join(userProfile, '.stacher'));
  }

  if (appData) {
    // Upstream Open Video Downloader (jely2002 / jelleglebbeek) Roaming AppData bin dir
    add(path.join(appData, 'com.jelleglebbeek.youtube-dl-gui', 'bin'));
    add(path.join(appData, 'youtube-dl-gui', 'bin'));
    add(path.join(appData, 'open-video-downloader', 'bin'));
  }

  if (localAppData) {
    add(path.join(localAppData, 'Microsoft', 'WinGet', 'Links'));
    add(path.join(localAppData, 'com.jelleglebbeek.youtube-dl-gui', 'bin'));
    add(path.join(localAppData, 'open-video-downloader', 'bin'));
    add(path.join(localAppData, 'Programs', 'yt-dlp'));
  }

  add(path.join(programData, 'chocolatey', 'bin'));
  add('C:\\ffmpeg\\bin');
  add(path.join(programFiles, 'ffmpeg', 'bin'));
  add(path.join(programFiles, 'yt-dlp'));

  // 3. Shallow dynamic discovery for non-PATH installs on Windows:
  //    - Python pip Scripts (%LOCALAPPDATA%\Python\*\Scripts, Programs\Python\*\Scripts, %APPDATA%\Python\*\Scripts)
  //    - AppData\*\bin and LocalAppData\*\bin (catches downloader GUIs & portable app data)
  //    - WinGet Packages (%LOCALAPPDATA%\Microsoft\WinGet\Packages\*\* and *\*\bin)
  const pythonRoots = [
    localAppData ? path.join(localAppData, 'Python') : '',
    localAppData ? path.join(localAppData, 'Programs', 'Python') : '',
    appData ? path.join(appData, 'Python') : '',
    'C:\\Python313',
    'C:\\Python312',
    'C:\\Python311',
  ];
  for (const pyRoot of pythonRoots) {
    if (!pyRoot) continue;
    add(path.join(pyRoot, 'Scripts'));
    for (const sub of listImmediateSubdirs(pyRoot)) {
      add(path.join(sub, 'Scripts'));
    }
  }

  if (appData) {
    for (const appSub of listImmediateSubdirs(appData)) {
      const binCandidate = path.join(appSub, 'bin');
      if (fs.existsSync(binCandidate)) add(binCandidate);
    }
  }

  if (localAppData) {
    for (const localSub of listImmediateSubdirs(localAppData)) {
      const binCandidate = path.join(localSub, 'bin');
      if (fs.existsSync(binCandidate)) add(binCandidate);
    }

    const wingetPkgs = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
    for (const pkgDir of listImmediateSubdirs(wingetPkgs)) {
      add(pkgDir);
      add(path.join(pkgDir, 'bin'));
      for (const nested of listImmediateSubdirs(pkgDir)) {
        add(nested);
        add(path.join(nested, 'bin'));
      }
    }
  }

  return dirs;
}

export function locateExecutable(
  executableName: string,
  managedBinDir: string,
  systemSearchDirs: string[],
): LocatedBinary | null {
  // Priority 1: Yukla Uz's own managed bin directory
  const managedCandidate = path.join(managedBinDir, executableName);
  if (isValidExecutable(managedCandidate)) {
    return { path: managedCandidate, source: 'managed' };
  }

  // Priority 2: Already installed on the user's laptop (PATH, AppData, Python Scripts, WinGet, etc.)
  const managedLower = path.resolve(managedBinDir).toLowerCase();
  for (const dir of systemSearchDirs) {
    if (path.resolve(dir).toLowerCase() === managedLower) continue;
    const candidate = path.join(dir, executableName);
    if (isValidExecutable(candidate)) {
      return { path: candidate, source: 'system' };
    }
  }

  return null;
}
