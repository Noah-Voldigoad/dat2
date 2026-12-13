const http = require('http');
const { execSync } = require('child_process');

const server = http.createServer((req, res) => {
  const urlParams = new URL(req.url, `http://${req.headers.host}`);
  const videoId = urlParams.searchParams.get('id');

  if (!videoId) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'ID required' }));
  }

  try {
    const cmd = `curl -s -X POST "https://youtubei.googleapis.com/youtubei/v1/player?key=AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w&prettyPrint=false" -H "Content-Type: application/json" -H "User-Agent: com.google.android.youtube/21.49.127 (Linux; U; Android 15; en_US) gzip" -H "X-Goog-Api-Format-Version: 2" -d '{"context":{"client":{"clientName":"ANDROID","clientVersion":"21.49.127","androidSdkVersion":35,"osName":"Android","osVersion":"15","hl":"id","gl":"ID"}},"videoId":"${videoId}","contentCheckOk":true,"racyOk":true}'`;

    const rawJson = execSync(cmd, { encoding: 'utf-8', timeout: 30000, shell: '/bin/bash', maxBuffer: 10 * 1024 * 1024 }).trim();
    const data = JSON.parse(rawJson);

    if (data.playabilityStatus?.status !== 'OK') {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: data.playabilityStatus?.reason || 'Video unavailable' }));
    }

    const formats = (data.streamingData?.adaptiveFormats || []).filter(f => f.mimeType?.startsWith('audio/'));
    if (formats.length === 0) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'No audio found' }));
    }

    formats.sort((a, b) => (a.bitrate || 0) - (b.bitrate || 0));
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      success: true,
      title: data.videoDetails?.title,
      author: data.videoDetails?.author,
      audioUrl: formats[0].url
    }));
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: e.message }));
  }
});

server.listen(3000, '0.0.0.0', () => {
  console.log('API berjalan di port 3000');
});