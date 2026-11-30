import type { InternalBinaryId, VisibleBinaryId, VisibleBinarySpec } from '../shared/types';

export interface BinaryDownloadSpec {
  id: InternalBinaryId;
  displayName: string;
  visible: boolean;
  reasonUz: string;
  executableName: string;
  url: string;
  archiveType: 'raw' | 'zip';
  /** Entry filename(s) inside zip to extract into binDir */
  zipEntries?: Array<{ matchSuffix: string; targetName: string }>;
  /** True if extracted alongside another binary (e.g., ffprobe comes from ffmpeg zip) */
  providedBy?: InternalBinaryId;
}

export const BINARY_SPECS: BinaryDownloadSpec[] = [
  {
    id: 'yt-dlp',
    displayName: 'yt-dlp',
    visible: true,
    reasonUz:
      "YouTube va boshqa saytlardan video, pleylist hamda audiolarni topish va yuklab olish uchun asosiy dvigatel.",
    executableName: 'yt-dlp.exe',
    url: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe',
    archiveType: 'raw',
  },
  {
    id: 'ffmpeg',
    displayName: 'FFmpeg',
    visible: true,
    reasonUz:
      "Yuqori sifatli (1080p, 4K) video va ovozni birlashtirish, MP3 formatiga o'tkazish hamda subtitrlarni qo'shish uchun kerak.",
    executableName: 'ffmpeg.exe',
    url: 'https://github.com/yt-dlp/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip',
    archiveType: 'zip',
    zipEntries: [
      { matchSuffix: '/bin/ffmpeg.exe', targetName: 'ffmpeg.exe' },
      { matchSuffix: '/bin/ffprobe.exe', targetName: 'ffprobe.exe' },
    ],
  },
  {
    id: 'deno',
    displayName: 'Deno',
    visible: true,
    reasonUz:
      "YouTube himoya tizimlaridan to'g'ri o'tish va video havolalarini xatosiz o'qish uchun yordamchi muhit.",
    executableName: 'deno.exe',
    url: 'https://github.com/denoland/deno/releases/latest/download/deno-x86_64-pc-windows-msvc.zip',
    archiveType: 'zip',
    zipEntries: [{ matchSuffix: 'deno.exe', targetName: 'deno.exe' }],
  },
  {
    id: 'ffprobe',
    displayName: 'ffprobe',
    visible: false,
    reasonUz: '',
    executableName: 'ffprobe.exe',
    url: '',
    archiveType: 'zip',
    providedBy: 'ffmpeg',
  },
  {
    id: 'AtomicParsley',
    displayName: 'AtomicParsley',
    visible: false,
    reasonUz: '',
    executableName: 'AtomicParsley.exe',
    url: 'https://github.com/wez/atomicparsley/releases/latest/download/AtomicParsleyWindows.zip',
    archiveType: 'zip',
    zipEntries: [{ matchSuffix: 'AtomicParsley.exe', targetName: 'AtomicParsley.exe' }],
  },
];

export function getVisibleBinarySpecs(): VisibleBinarySpec[] {
  return BINARY_SPECS.filter((b) => b.visible).map((b) => ({
    id: b.id as VisibleBinaryId,
    displayName: b.displayName,
    reasonUz: b.reasonUz,
    executableName: b.executableName,
  }));
}

export function getSilentBinarySpecs(): BinaryDownloadSpec[] {
  return BINARY_SPECS.filter((b) => !b.visible);
}

export function getDownloadableSpecs(): BinaryDownloadSpec[] {
  return BINARY_SPECS.filter((b) => !b.providedBy);
}
