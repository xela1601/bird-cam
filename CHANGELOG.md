# Changelog

All notable changes to **bird‑cam** will be documented in this file.  
This project adheres to [Semantic Versioning](https://semver.org).

## [2.0.0] - 2025-06-11

### Added
- HLS output with 2-second segments and 10-minute rolling window.
- Browser-side rewind via native <video> + hls.js fallback.
- Automatic creation of `public/hls/` on startup.

### Changed
- Replaced WebSocket/MPEG-1 pipeline with H.264/AAC → HLS.
- Updated `index.html` to use <video> element and removed jsmpeg.min.js dependency.
- Dockerfile now builds FFmpeg with libx264 & AAC support.

### Fixed
- Removed duplicate ALSA input that caused “Resource busy” errors.

## [1.2.0] - 2025-06-05
### Added
- favicon
- 
### Changed
- centering of div

## [1.1.0] - 2025-06-05
### Added
- h1 heading to html

### Changed
- center canvas
- allow websocket to use secure connection (wss)

## [1.0.1] - 2025-06-05
### Added
- curl to the docker image to fix its healthcheck

## [1.0.0] - 2025-06-05
### Added
- Initial public release.
- Docker image (`linux/arm64`) that streams a USB webcam + microphone to a browser via FFmpeg → WebSocket → JSMpeg.
- `docker-compose.yml` for one‑command startup on Raspberry Pi 4/5.
- Environment‑variable controls for resolution, FPS, audio device, port, etc.
- GitHub Actions workflow to build & push images on semver tags (arm64 only).
