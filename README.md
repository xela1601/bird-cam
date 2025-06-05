# bird‑cam 🐦📷

[![Build & Push bird-cam (arm64 on semver tags)](https://github.com/xela1601/bird-cam/actions/workflows/build_and_push.yaml/badge.svg)](https://github.com/xela1601/bird-cam/actions/workflows/build_and_push.yaml)

**bird‑cam** is a zero‑config Docker image that turns any UVC webcam + mic on a Raspberry Pi 4/5 (64‑bit) into a browser‑viewable stream.

* FFmpeg ↦ WebSocket ↦ JSMpeg  
* Latency ≈ 200 ms @ 720p30  
* Runs by `docker compose up -d`

---

## Quick start

```bash
git clone git@github.com:xela1601/bird-cam.git
cd bird-cam

# pull the tiny in‑browser decoder (≈ 30 kB)
curl -L https://jsmpeg.com/jsmpeg.min.js -o public/jsmpeg.min.js

docker compose up -d   # build + run
```

Browse to **http://localhost:8080**.

---

## Runtime knobs

All capture settings are env‑vars — no rebuild needed.

| variable             | default    | example    |
|----------------------|------------|------------|
| `VIDEO_FPS`          | 30         | 60         |
| `VIDEO_FORMAT`       | mjpeg      | yuyv422    |
| `ALSA_DEVICE`        | default    | plughw:2,0 |
| `PORT`               | 8080       | 9000       |

Change on the fly:

```bash
docker compose run -e VIDEO_FPS=60 bird-cam
```

---

## CI → Docker Hub (optional)

[`.github/workflows/build_and_push.yaml`](.github/workflows/build_and_push.yaml) builds **linux/arm64** and pushes when you tag the repo with a semver like `1.2.3`.

Needed repo secrets:

* `DOCKERHUB_USERNAME`
* `DOCKERHUB_TOKEN`

---

MIT License — © 2025 Alexander Schreiner
