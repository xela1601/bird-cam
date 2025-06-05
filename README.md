# bird-cam 🐦📷

**bird‑cam** is a tiny container‑first web streamer for Raspberry Pi (or any Linux box) that pipes a USB webcam **and its microphone** through **FFmpeg → WebSocket → JSMpeg** so you can watch the live feed in any modern browser via an HTML `<canvas>`.

---  
## Features
* one‑layer Docker image (Alpine + Node + FFmpeg)
* zero build tools on the host – everything happens inside the container  
* latency ≈  150–200  ms at 720p30 on a Pi 4  
* works with any UVC webcam (tested with Logitech BRIO)

---  
## Prerequisites
| what                                    | tested version        |
|-----------------------------------------|-----------------------|
| Docker                                  | 24 or newer           |
| Raspberry Pi OS 64‑bit (or other Linux) | Bookworm / kernel 6.x |
| USB webcam & mic                        | UVC‑compatible        |

Make sure your user can access **`/dev/video0`** and **`/dev/snd`** (i.e. they’re in the `video` and `audio` groups).

---  
## Quick start

```bash
# 1. Grab the sources
git clone git@github.com:xela1601/bird-cam.git
cd bird-cam

# 2. Fetch the client decoder (~30  kB, one‑liner)
curl -L https://jsmpeg.com/jsmpeg.min.js -o public/jsmpeg.min.js

# 3. Build the image
docker build -t bird-cam .

# 4. Run it (bind camera + mic + HTTP port)
docker run -it --rm \
      --device /dev/video0 \
      --device /dev/snd \
      --group-add audio \
      -e ALSA_DEVICE=plughw:2,0 \
      -e VIDEO_FPS=30 \
      -p 8080:8080 bird-cam
```

Open **`http://localhost:8080`** in your browser – you should see the live video and hear the mic.

Stop with **Ctrl‑C**.

---  
## Configuration

Edit **`server.js`** (or fork the image) to tweak capture parameters:

| variable       | default  | note                           |
|----------------|----------|--------------------------------|
| `VIDEO_FPS`    | `30`     | frames/s                       |
| `ALSA_DEVICE`  | `hw:2,0` | run `arecord -l` to find yours |

Pass them as `-e VAR=value` to `docker run`, e.g.

---  
## License
MIT © 2025 Alexander Schreiner
