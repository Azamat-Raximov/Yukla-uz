<p align="center">
  <img src="assets/icon.png" alt="Yukla Uz" width="88" height="88" />
</p>

<h1 align="center">Yukla Uz</h1>

<p align="center">
  Uzbekistan's first native Uzbek-language, free, and open-source Windows desktop app for downloading YouTube videos, playlists, audio, and subtitles.
</p>

<p align="center">
  <a href="https://yuklauz.vercel.app"><strong>Download Website</strong></a> ·
  <a href="https://github.com/Azamat-Raximov/Yukla-uz/releases/latest"><strong>Latest Release (Windows)</strong></a> ·
  <a href="#features"><strong>Features</strong></a> ·
  <a href="#development"><strong>Development</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Windows%2010%2F11-E00000?style=flat-square" alt="Windows 10/11" />
  <img src="https://img.shields.io/badge/license-MIT-9FED72?style=flat-square&labelColor=222222" alt="MIT License" />
  <img src="https://img.shields.io/badge/price-100%25%20Free-FFA97B?style=flat-square&labelColor=222222" alt="100% Free" />
</p>

---

## Features

- **Entirely in Uzbek (First in Uzbekistan)** — Uzbekistan's first desktop downloader in its category, crafted from the ground up with a clear, native Uzbek interface.
- **Full YouTube Playlists** — Paste any playlist link to download the entire list or cherry-pick specific videos with a single click.
- **Built-in Subtitles** — Download subtitles in SRT, VTT, ASS, or LRC alongside your video, or embed them directly into the file.
- **High-Quality Video** — Save videos in crisp 4K, 2K, 1080p, 720p, or lower resolutions (MP4, MKV, WebM).
- **Audio Extraction** — Extract clean audio tracks in MP3, M4A, WAV, OPUS, or FLAC.
- **Completely Free** — No ads, no subscriptions, no speed caps, and no hidden paywalls.
- **Open-Source & Secure** — Fully transparent source code built with Electron, React, TypeScript, and `yt-dlp` / `ffmpeg`.

## Preview

<p align="center">
  <img src="website/screenshots/02-video-download.png" alt="Yukla Uz Downloading Videos" width="820" />
</p>

## Installation (Windows)

Download the latest release from the [Yukla Uz website](https://yuklauz.vercel.app) or the [GitHub Releases](https://github.com/Azamat-Raximov/Yukla-uz/releases/latest) page:

- **Windows Installer (`Yukla Uz Setup 1.0.0.exe`)** — Standard installer with Start Menu & Desktop shortcuts.
- **Portable (`Yukla-Uz-Portable-1.0.0.exe`)** — Single executable, no installation required.

## Tech Stack

- **Desktop & UI:** Electron 35, React 19, TypeScript, Tailwind CSS 4, Vite 6
- **Download Engine:** `yt-dlp` & `ffmpeg` (auto-managed on first launch)

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Type-check & run tests
npm run typecheck
npm test

# Build Windows installer & portable .exe
npm run build:win
```

## Author

**Azamat Raximov** — [Telegram](https://t.me/azamat_442) · [Instagram](https://instagram.com/azamat.builds/)

## License

Licensed under the [MIT License](LICENSE).
