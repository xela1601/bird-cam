const { spawn } = require('child_process');
const WebSocket = require('ws');
const express   = require('express');

const app = express();
app.use(express.static(__dirname + '/public'));

const httpServer = app.listen(8080, () =>
  console.log('open http://localhost:8080'));
const wss = new WebSocket.Server({ server: httpServer });

wss.on('connection', () => console.log('🔌 browser connected'));

/* ---- launch FFmpeg -------------------------------------------------- */
/* change width/height/fps to a mode your Brio supports at high fps
   and change `hw:1,0` if the mic is on another ALSA card              */
const ffmpeg = spawn('ffmpeg', [
  '-f', 'v4l2',            '-input_format', 'mjpeg',
  '-video_size', '1920x1080','-framerate', '30', '-i', '/dev/video0',
  '-f', 'alsa',            '-i', 'hw:1,0',

  /* encode: MPEG-1 video + MP2 audio -> understood by JSMpeg */
  '-codec:v', 'mpeg1video','-b:v', '2000k',
  '-codec:a', 'mp2',       '-b:a', '128k',
  '-f', 'mpegts',          '-'    // pipe to stdout
]);

ffmpeg.stdout.on('data', data =>
  wss.clients.forEach(c => c.readyState === 1 && c.send(data)));

ffmpeg.stderr.on('data', d => console.error('ffmpeg:', d.toString()));
process.on('SIGINT', () => ffmpeg.kill('SIGINT'));

