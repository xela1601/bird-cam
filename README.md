# bird-cam 🐦📷

**bird‑cam** is a tiny container‑first web streamer for Raspberry Pi (or any Linux box) that pipes a USB webcam **and its microphone** through **FFmpeg → WebSocket → JSMpeg** so you can watch the live feed in any modern browser via an HTML `<canvas>`.

---  
## Features
* one‑layer Docker image (Alpine + Node + FFmpeg)
* zero build tools on the host – everything happens inside the container  
* latency ≈  150–200  ms at 1080p30 on a Pi 4  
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
  -p 8080:8080 \
  --name bird-cam \
  bird-cam
```

Open **`http://localhost:8080`** in your browser – you should see the live video and hear the mic.

Stop with **Ctrl‑C**.

---  
## Configuration

Edit **`server.js`** (or fork the image) to tweak capture parameters:

| variable       | default  | note                           |
|----------------|----------|--------------------------------|
| `VIDEO_WIDTH`  | `1920`   | pixels                         |
| `VIDEO_HEIGHT` | `1080`   | pixels                         |
| `VIDEO_FPS`    | `30`     | frames/s                       |
| `ALSA_DEVICE`  | `hw:1,0` | run `arecord -l` to find yours |

Pass them as `-e VAR=value` to `docker run`, e.g.

```bash
docker run ... -e VIDEO_FPS=60 -e VIDEO_WIDTH=640 -e VIDEO_HEIGHT=480 bird-cam
```

---  
## Troubleshooting

| symptom                                | fix                                                                                                           |
|----------------------------------------|---------------------------------------------------------------------------------------------------------------|
| **“Could not initialize SDL”**         | You’re trying to preview with `ffplay` over SSH without `-X`; see earlier notes.                              |
| **Only 30  fps despite asking for 60** | Ensure the webcam is on a USB‑3 port and use the MJPG pixel‑format; check with `v4l2-ctl --list-formats-ext`. |
| **Blank page in browser**              | Open the dev‑tools Console; a 404 on `jsmpeg.min.js` means you missed step 2 above.                           |
| **Audio crackles**                     | Lower `VIDEO_FPS` or raise `-b:a` in `server.js` (MP2 bitrate).                                               |

---  
## License
MIT © 2025 Alexander Schreiner
