// bird-cam ─ server.js (2025-06-05)
// Streams a USB webcam + microphone from a Raspberry Pi (or any Linux host)
// over WebSocket as an MPEG-TS (MPEG-1 video + MP2 audio) that JSMpeg can
// render inside a <canvas> element in any modern browser.
//
// ─────────────────────────── ENVIRONMENT VARIABLES ───────────────────────────
//  VIDEO_DEVICE   (/dev/video0)  – V4L2 device path
//  VIDEO_FORMAT   (mjpeg)        – pixel-format (mjpeg | yuyv422 …)
//  VIDEO_WIDTH    (1280)         – capture width  in pixels
//  VIDEO_HEIGHT   (720)          – capture height in pixels
//  VIDEO_FPS      (30)           – frames per second
//  VIDEO_BITRATE  (2000k)        – target video bitrate (MPEG-1)
//
//  ALSA_DEVICE    (default)      – ALSA capture device, e.g. hw:2,0 or plughw:2,0
//  AUDIO_BITRATE  (128k)         – MP2 audio bitrate
//
//  PORT           (8080)         – HTTP / WebSocket port inside the container
// ─────────────────────────────────────────────────────────────────────────────
//  Example run:
//    docker run -it --rm \
//      --device /dev/video0 \
//      --device /dev/snd \
//      --group-add audio \
//      -e ALSA_DEVICE=plughw:2,0 \
//      -e VIDEO_WIDTH=640 -e VIDEO_HEIGHT=480 -e VIDEO_FPS=60 \
//      -p 8080:8080 bird-cam
//
//  Then open   http://<pi-ip>:8080   and the stream pops up.
// ─────────────────────────────────────────────────────────────────────────────

const {spawn} = require('child_process');
const path = require('path');
const fs = require('fs');
const express = require('express');
const WebSocket = require('ws');

const hlsDir = path.join(__dirname, 'public/hls');
fs.mkdirSync(hlsDir, {recursive: true});

// ─────────────────────── 1. Runtime configuration ───────────────────────────
const cfg = {
    VIDEO_DEVICE: process.env.VIDEO_DEVICE || '/dev/video0',
    VIDEO_FORMAT: process.env.VIDEO_FORMAT || 'mjpeg',
    VIDEO_WIDTH: '1280',
    VIDEO_HEIGHT: '720',
    VIDEO_FPS: process.env.VIDEO_FPS || '30',
    VIDEO_BITRATE: process.env.VIDEO_BITRATE || '2000k',

    ALSA_DEVICE: process.env.ALSA_DEVICE || 'default',
    AUDIO_BITRATE: process.env.AUDIO_BITRATE || '128k',

    PORT: Number(process.env.PORT) || 8080,
};

// Helpful log of current effective settings
console.table(cfg);

// ─────────────────────── 2. Express + WebSocket ─────────────────────────────
const app = express();
const server = app.listen(cfg.PORT, () =>
    console.log(`⚡  open  http://localhost:${cfg.PORT}`));

app.use(express.static(path.join(__dirname, 'public')));

const wss = new WebSocket.Server({server});
wss.on('connection', () => console.log('🔌  browser connected'));

// ─────────────────────── 3. Spawn FFmpeg ────────────────────────────────────
const ffmpegArgs = [
    /* video input ----------------------------------------------------------- */
    '-f', 'v4l2',
    '-input_format', cfg.VIDEO_FORMAT,
    '-video_size', `${cfg.VIDEO_WIDTH}x${cfg.VIDEO_HEIGHT}`,
    '-framerate', cfg.VIDEO_FPS,
    '-i', cfg.VIDEO_DEVICE,

    /* audio input  (ONE occurrence!) --------------------------------------- */
    '-f', 'alsa',
    '-i', cfg.ALSA_DEVICE,

    /* encode H.264 + AAC ---------------------------------------------------- */
    '-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'zerolatency',
    '-b:v', cfg.VIDEO_BITRATE,
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', cfg.AUDIO_BITRATE,

    /* rolling-window HLS ---------------------------------------------------- */
    '-f', 'hls',
    '-hls_time', '2',
    '-hls_list_size', '300',             // 2 s × 300 ≈ 10 min
    '-hls_flags', 'delete_segments',
    path.join(hlsDir, 'stream.m3u8')
];

console.log('ffmpeg', ffmpegArgs.join(' '));

const ffmpeg = spawn('ffmpeg', ffmpegArgs, {stdio: ['ignore', 'pipe', 'pipe']});

ffmpeg.stdout.on('data', data => {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(data);
        }
    });
});

ffmpeg.stderr.on('data', d => process.stderr.write('ffmpeg: ' + d.toString()));

ffmpeg.on('close', code => {
    console.log(`ffmpeg exited with code ${code}`);
    process.exit(code);
});

// ─────────────────────── 4. Graceful shutdown ───────────────────────────────
function shutdown(signal) {
    console.log(`\n${signal} received, shutting down…`);
    ffmpeg.kill('SIGINT');
    server.close(() => process.exit(0));
}

['SIGINT', 'SIGTERM'].forEach(sig => process.on(sig, () => shutdown(sig)));
