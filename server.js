// bird-cam  ─ server.js
// Streams a USB webcam + mic over WebSocket as MPEG-TS (MPEG-1 video + MP2 audio)
//
// ───────────── Configurable via env-vars (defaults in parentheses) ─────────────
//   VIDEO_DEVICE   (/dev/video0)  – V4L2 device path
//   VIDEO_FORMAT   (mjpeg)        – pixel format: mjpeg | yuyv422 | …
/* video-mode  */
//   VIDEO_WIDTH    (1280)         – pixels
//   VIDEO_HEIGHT   (720)
//   VIDEO_FPS      (30)           – frames per second
//   VIDEO_BITRATE  (2000k)        – MPEG-1 video bit-rate
/* audio-mode  */
//   ALSA_DEVICE    (default)      – e.g. hw:2,0  or  plughw:2,0
//   AUDIO_BITRATE  (128k)         – MP2 audio bit-rate
/* server      */
//   PORT           (8080)         – HTTP / WebSocket port in the container
// ───────────────────────────────────────────────────────────────────────────────

const { spawn }   = require('child_process');
const path        = require('path');
const express     = require('express');
const WebSocket   = require('ws');

/* ---------- 1. Read configuration from the environment -------------------- */
const cfg = {
  VIDEO_DEVICE  : process.env.VIDEO_DEVICE   || '/dev/video0',
  VIDEO_FORMAT  : process.env.VIDEO_FORMAT   || 'mjpeg',
  VIDEO_WIDTH   : process.env.VIDEO_WIDTH    || '1280',
  VIDEO_HEIGHT  : process.env.VIDEO_HEIGHT   || '720',
  VIDEO_FPS     : process.env.VIDEO_FPS      || '30',
  VIDEO_BITRATE : process.env.VIDEO_BITRATE  || '2000k',

  ALSA_DEVICE   : process.env.ALSA_DEVICE    || 'default',
  AUDIO_BITRATE : process.env.AUDIO_BITRATE  || '128k',

  PORT          : Number(process.env.PORT)   || 8080,
};

/* ---------- 2. Spin up HTTP + WebSocket server ---------------------------- */
const app    = express();
const server = app.listen(cfg.PORT, () =>
    console.log(`open  http://localhost:${cfg.PORT}`));

app.use(express.static(path.join(__dirname, 'public')));

const wss = new WebSocket.Server({ server });
wss.on('connection', () => console.log('🔌  browser connected'));

/* ---------- 3. Launch FFmpeg and bridge its stdout to WS clients ---------- */
const ffmpegArgs = [
  /* video input ----------------------------------------------------------- */
  '-f', 'v4l2',
  '-input_format', cfg.VIDEO_FORMAT,
  '-video_size',   `${cfg.VIDEO_WIDTH}x${cfg.VIDEO_HEIGHT}`,
  '-framerate',    cfg.VIDEO_FPS,
  '-i',            cfg.VIDEO_DEVICE,

  /* audio input ----------------------------------------------------------- */
  '-f', 'alsa',
  '-i', cfg.ALSA_DEVICE,

  /* encode: MPEG-1 video + MP2 audio ------------------------------------- */
  '-codec:v', 'mpeg1video', '-b:v', cfg.VIDEO_BITRATE,
  '-codec:a', 'mp2',        '-b:a', cfg.AUDIO_BITRATE,

  /* wrap both into an MPEG-TS stream piped to stdout --------------------- */
  '-f', 'mpegts', '-',
];

console.log('ffmpeg', ffmpegArgs.join(' '));

const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['ignore', 'pipe', 'pipe'] });

ffmpeg.stdout.on('data', chunk => {
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(chunk);
  }
});

ffmpeg.stderr.on('data', data =>
    process.stderr.write('ffmpeg: ' + data.toString()));

ffmpeg.on('close', code => {
  console.log(`ffmpeg exited with code ${code}`);
  process.exit(code);
});

/* ---------- 4. Graceful shutdown ----------------------------------------- */
function shutdown() {
  console.log('\nShutting down …');
  ffmpeg.kill('SIGINT');
  server.close(() => process.exit(0));
}
process.on('SIGINT',  shutdown);
process.on('SIGTERM', shutdown);
