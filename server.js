import express from 'express';
import cors from 'cors';
import { spawn } from 'child_process';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { detectSite } from './src/utils/siteDetector.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5173;

app.use(cors());
app.use(express.json());

// Download directory
const DOWNLOAD_DIR = path.join(__dirname, 'downloads');
if (!fs.existsSync(DOWNLOAD_DIR)) fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });

// Serve static frontend in production
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  console.log(`📦 Serving static files from ${distPath}`);
}

// Store job statuses
const jobs = new Map();

// --- API: Get video info ---
app.post('/api/info', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const site = detectSite(url);
    const info = await getVideoInfo(url, site);
    res.json({ ...info, site });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function getVideoInfo(url, site) {
  return new Promise((resolve, reject) => {
    // YouTube uses bestvideo+bestaudio merge; Bilibili and others use no format arg (yt-dlp default)
    const formatArg = site?.id === 'youtube'
      ? 'bestvideo[height<=2160]+bestaudio/best'
      : null;

    const args = [
      '--dump-json',
      '--no-playlist',
    ];
    if (formatArg) args.push('-f', formatArg);
    args.push(url);

    let stdout = '';
    let stderr = '';

    const proc = spawn('yt-dlp', args);
    proc.stdout.on('data', d => stdout += d.toString());
    proc.stderr.on('data', d => stderr += d.toString());

    proc.on('close', code => {
      if (code !== 0 && !stdout) return reject(new Error(stderr || 'Failed'));
      try {
        const data = JSON.parse(stdout.trim().split('\n').pop());
        resolve({
          id: data.id,
          title: data.title,
          duration: data.duration,
          thumbnail: data.thumbnail,
          formats: data.formats
            .filter(f => f.height)
            .map(f => ({
              format_id: f.format_id,
              resolution: f.resolution || `${f.height || '?'}p`,
              width: f.width,
              height: f.height,
              ext: f.ext,
              filesize: f.filesize,
              tbr: f.tbr,
              vcodec: f.vcodec,
              acodec: f.acodec,
            }))
        });
      } catch (e) {
        reject(new Error('Failed to parse video info'));
      }
    });
  });
}

// --- API: Start download ---
app.post('/api/download', async (req, res) => {
  const { url, format, targetExt, targetHeight, directMode } = req.body;
  if (!url) return res.status(400).json({ error: 'URL required' });

  const jobId = uuidv4();
  const jobDir = path.join(DOWNLOAD_DIR, jobId);
  fs.mkdirSync(jobDir, { recursive: true });

  const job = {
    id: jobId,
    status: 'starting',
    progress: 0,
    title: '',
    error: null,
    filePath: null,
    fileName: null,
  };
  jobs.set(jobId, job);
  res.json({ jobId });

  // Start download process
  try {
    let formatArg = format;

    // Direct mode: m3u8/mp4 bypass — skip info fetch, download directly
    if (directMode) {
      job.status = 'downloading';
      job.title = 'direct_stream';

      const outputPath = path.join(jobDir, 'video.%(ext)s');
      await downloadVideo(url, null, outputPath, (progress) => {
        job.progress = Math.floor(progress * 100);
      });

      const files = fs.readdirSync(jobDir).filter(f => !f.endsWith('.part'));
      const videoFile = files.find(f => /\.(mp4|webm|mkv|m3u8)$/i.test(f));
      if (!videoFile) throw new Error('Downloaded file not found');

      const downloadedPath = path.join(jobDir, videoFile);

      // Convert if needed
      const ext = targetExt || 'mp4';
      const needConvert = !videoFile.endsWith(`.${ext}`);
      if (needConvert) {
        job.status = 'converting';
        const outputFile = `video.${ext}`;
        const outPath = path.join(jobDir, outputFile);
        await convertVideo(downloadedPath, outPath, targetHeight, (p) => {
          job.progress = 80 + Math.floor(p * 20);
        });
        fs.unlinkSync(downloadedPath);
        job.filePath = outPath;
        job.fileName = outputFile;
      } else {
        job.filePath = downloadedPath;
        job.fileName = videoFile;
      }

      job.status = 'completed';
      job.progress = 100;
      return;
    }

    // Normal site-based download
    // Step 1: Get title for filename
    const site = detectSite(url);
    const info = await getVideoInfo(url, site);
    job.title = info.title;

    // Determine format selection — YouTube uses bestvideo+bestaudio, others use yt-dlp default (no -f)
    if (!formatArg) {
      if (site?.id === 'youtube') {
        formatArg = `bestvideo[height<=${targetHeight || 720}]+bestaudio/best[height<=${targetHeight || 720}]`;
      }
      // Bilibili and others: no -f arg, let yt-dlp pick best available
    }

    // Step 2: Download with yt-dlp
    const safeTitle = info.title.replace(/[\/:*?"<>|]/g, '_');
    const outputTmpl = path.join(jobDir, `${safeTitle}.%(ext)s`);

    job.status = 'downloading';
    await downloadVideo(url, formatArg, outputTmpl, (progress) => {
      job.progress = Math.floor(progress * 80); // download = 0-80%
    });

    // Find the downloaded file
    const files = fs.readdirSync(jobDir).filter(f => !f.endsWith('.part'));
    const videoFile = files.find(f => /\.(mp4|webm|mkv)$/i.test(f));
    if (!videoFile) throw new Error('Downloaded file not found');

    const downloadedPath = path.join(jobDir, videoFile);
    job.progress = 80;

    // Step 3: Convert if needed
    const ext = targetExt || 'mp4';
    const needConvert = !videoFile.endsWith(`.${ext}`);

    if (needConvert) {
      job.status = 'converting';
      const outputFile = `${safeTitle}.${ext}`;
      const outputPath = path.join(jobDir, outputFile);

      await convertVideo(downloadedPath, outputPath, targetHeight, (progress) => {
        job.progress = 80 + Math.floor(progress * 20); // convert = 80-100%
      });

      // Remove original
      fs.unlinkSync(downloadedPath);
      job.filePath = outputPath;
      job.fileName = outputFile;
    } else {
      job.filePath = downloadedPath;
      job.fileName = videoFile;
    }

    job.status = 'completed';
    job.progress = 100;
  } catch (err) {
    job.status = 'error';
    job.error = err.message;
    console.error('Download error:', err);
  }
});

// --- API: Get job status ---
app.get('/api/job/:id', (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json({
    id: job.id,
    status: job.status,
    progress: job.progress,
    title: job.title,
    error: job.error,
    fileName: job.fileName,
  });
});

// --- API: Download file ---
app.get('/api/file/:id', (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job || !job.filePath) return res.status(404).json({ error: 'File not found' });
  res.download(job.filePath, job.fileName);
});

// --- Cleanup old jobs after 30 minutes ---
setInterval(() => {
  const now = Date.now();
  for (const [id, job] of jobs) {
    if (job.status === 'completed' || job.status === 'error') {
      setTimeout(() => {
        if (job.filePath && fs.existsSync(job.filePath)) {
          const dir = path.dirname(job.filePath);
          fs.rmSync(dir, { recursive: true, force: true });
        }
        jobs.delete(id);
      }, 30 * 60 * 1000);
    }
  }
}, 60 * 1000);

// --- Helper: Download video ---
function downloadVideo(url, formatArg, output, onProgress) {
  return new Promise((resolve, reject) => {
    const args = [
      '-o', output,
      '--no-playlist',
      '--newline',
      '--progress',
    ];
    if (formatArg) args.push('-f', formatArg);
    args.push(url);

    const proc = spawn('yt-dlp', args);
    let stderr = '';

    proc.stderr.on('data', d => {
      const text = d.toString();
      stderr += text;
      // Parse progress: [download] 52.0% of ~50MiB at 1MiB/s ETA 10s
      const match = text.match(/\[download\]\s+(\d+\.?\d*)%/);
      if (match) onProgress(parseFloat(match[1]) / 100);
    });

    proc.on('close', code => {
      if (code !== 0) reject(new Error(stderr.split('\n').slice(-3).join('\n') || 'Download failed'));
      else resolve();
    });
  });
}

// --- Helper: Convert video ---
function convertVideo(input, output, targetHeight, onProgress) {
  return new Promise((resolve, reject) => {
    const args = [
      '-i', input,
      '-max_muxing_queue_size', '9999',
    ];

    // Build filter: fps first, then scale
    const filters = [];
    if (targetHeight) {
      filters.push(`scale=w=-2:h=${targetHeight}`);
    }
    // Ensure yuv420p for max compatibility
    filters.push('format=yuv420p');
    args.push('-vf', filters.join(','));

    args.push(
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '23',
      '-pix_fmt', 'yuv420p',
    );
    args.push('-c:a', 'aac', '-b:a', '128k');
    args.push('-y', output);

    console.log('ffmpeg args:', args.join(' '));

    const proc = spawn('ffmpeg', args);
    let stderr = '';
    let totalDuration = null;

    proc.stderr.on('data', d => {
      const text = d.toString();
      stderr += text;

      // Parse total duration (once, from accumulated stderr)
      if (!totalDuration) {
        const durMatch = stderr.match(/Duration:\s*(\d+):(\d+):(\d+)\.(\d+)/);
        if (durMatch) {
          totalDuration = parseInt(durMatch[1]) * 3600 + parseInt(durMatch[2]) * 60 + parseInt(durMatch[3]) + parseInt(durMatch[4]) / 100;
          console.log('[ffmpeg] duration:', totalDuration.toFixed(2), 's');
        }
      }

      // Parse current time - use global match for all time= occurrences
      const timeMatches = text.match(/time=(\d+):(\d+):(\d+)\.(\d+)/g);
      if (timeMatches && totalDuration) {
        for (const tm of timeMatches) {
          const m = tm.match(/time=(\d+):(\d+):(\d+)\.(\d+)/);
          if (m) {
            const cur = parseInt(m[1]) * 3600 + parseInt(m[2]) * 60 + parseInt(m[3]) + parseInt(m[4]) / 100;
            if (totalDuration > 0) {
              const pct = Math.min(cur / totalDuration, 1);
              console.log('[ffmpeg] progress:', (pct * 100).toFixed(0), '%');
              onProgress(pct);
            }
          }
        }
      }
    });

    proc.on('close', code => {
      if (code !== 0) reject(new Error(stderr.slice(-500) || 'Conversion failed'));
      else resolve();
    });
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running at http://0.0.0.0:${PORT}`);
});

// SPA fallback: serve index.html for non-API routes
const distIndex = path.join(__dirname, 'dist', 'index.html');
if (fs.existsSync(distIndex)) {
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(distIndex);
  });
}
