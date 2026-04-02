const fs      = require('fs-extra');
const path    = require('path');
const archiver = require('archiver');
const os      = require('os');

const HANDBRAKE_PATH = '/usr/local/bin/HandBrakeCLI';
const HANDBRAKE_FALLBACK = '/opt/homebrew/bin/HandBrakeCLI';

function getHandBrakePath() {
  if (fs.existsSync(HANDBRAKE_PATH)) return HANDBRAKE_PATH;
  if (fs.existsSync(HANDBRAKE_FALLBACK)) return HANDBRAKE_FALLBACK;
  return null;
}

function compressVideo(inputPath, outputPath, onLog) {
  return new Promise((resolve, reject) => {
    const hb = getHandBrakePath();
    if (!hb) return reject(new Error('HandBrakeCLI introuvable. Installe HandBrake.'));
    const { spawn } = require('child_process');
    const args = ['-i', inputPath, '-o', outputPath, '--preset', 'Fast 1080p30', '-O'];
    const proc = spawn(hb, args);
    proc.stderr.on('data', (d) => { if (onLog) onLog(d.toString()); });
    proc.stdout.on('data', (d) => { if (onLog) onLog(d.toString()); });
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`HandBrake exit code ${code}`));
    });
    proc.on('error', reject);
  });
}

function zipFolder(sourcePath, destZip) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(destZip);
    const archive = archiver('zip', { zlib: { level: 6 } });
    output.on('close', resolve);
    archive.on('error', reject);
    archive.pipe(output);
    archive.directory(sourcePath, path.basename(sourcePath));
    archive.finalize();
  });
}

async function runArchive({ folderPath, videosToCompress, destMode, mondayItemId, apiKey }, onProgress) {
  const folderName = path.basename(folderPath);
  const parentDir  = path.dirname(folderPath);
  const tempDir    = path.join(os.tmpdir(), `ark-${Date.now()}`);
  await fs.copy(folderPath, tempDir);

  // 1. Compression vidéos
  const total = videosToCompress.length;
  for (let i = 0; i < total; i++) {
    const vid = videosToCompress[i];
    const relPath = path.relative(folderPath, vid.path);
    const tempVid = path.join(tempDir, relPath);
    const compressedVid = tempVid.replace(/(\.[^.]+)$/, '_ark$1');

    onProgress({ percent: Math.round((i / (total + 1)) * 80), label: `Compression ${i+1}/${total} : ${path.basename(vid.path)}` });

    await compressVideo(tempVid, compressedVid, (logChunk) => {
      const lines = logChunk.split('\r');
      for (const line of lines) {
        const match = line.match(/Encoding:.*?(\d+\.\d+)\s*%(?:.*?ETA\s*(\S+))?/);
        if (match) {
          const hbPercent = parseFloat(match[1]);
          const eta = match[2] || '…';
          const globalPercent = Math.round(((i / (total + 1)) * 80) + (hbPercent / 100) * (80 / (total + 1)));
          onProgress({
            percent: globalPercent,
            label: `Compression ${i+1}/${total} : ${path.basename(vid.path)} — ${hbPercent.toFixed(1)}% · ETA ${eta}`
          });
        }
      }
    });
    await fs.remove(tempVid);
    await fs.move(compressedVid, tempVid);
  }

  // 2. ZIP
  onProgress({ percent: 85, label: 'Création de l\'archive ZIP…' });
  const zipName = `${folderName}_ARK.zip`;
  const zipDest = path.join(parentDir, zipName);
  await zipFolder(tempDir, zipDest);

  // 3. Gestion destination
  onProgress({ percent: 95, label: 'Finalisation…' });
  if (destMode === 'replace') {
    await fs.remove(folderPath);
  }

  await fs.remove(tempDir);

  onProgress({ percent: 100, label: 'Terminé !' });

  return {
    message: destMode === 'replace'
      ? `Archive créée : ${zipName}. Dossier original supprimé.`
      : `Archive créée : ${zipName}. Dossier original conservé.`
  };
}

module.exports = { runArchive };
