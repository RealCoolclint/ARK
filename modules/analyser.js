const fs   = require('fs');
const path = require('path');

const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.mxf', '.avi', '.mkv', '.r3d', '.braw', '.mts', '.m2ts', '.mpg', '.mpeg'];
const COMPRESS_THRESHOLD = 200 * 1024 * 1024; // 200 Mo

function walkDir(dir, results = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath, results);
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

async function analyseFolder(folderPath) {
  const allFiles = walkDir(folderPath);
  let totalSize = 0;
  let videoSize = 0;
  const videosToCompress = [];
  let otherFiles = 0;

  for (const f of allFiles) {
    const stat = fs.statSync(f);
    const size = stat.size;
    totalSize += size;
    const ext = path.extname(f).toLowerCase();
    if (VIDEO_EXTENSIONS.includes(ext)) {
      if (size > COMPRESS_THRESHOLD) {
        videosToCompress.push({ path: f, size });
        videoSize += size;
      } else {
        otherFiles++;
      }
    } else {
      otherFiles++;
    }
  }

  return { totalSize, videoSize, videosToCompress, otherFiles };
}

module.exports = { analyseFolder };
