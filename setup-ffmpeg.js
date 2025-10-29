// Script to download FFmpeg core files to public/ffmpeg directory
const https = require('https');
const fs = require('fs');
const path = require('path');

const ffmpegDir = path.join(__dirname, 'public', 'ffmpeg');

// Create directory if it doesn't exist
if (!fs.existsSync(ffmpegDir)) {
  fs.mkdirSync(ffmpegDir, { recursive: true });
}

const files = [
  {
    url: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js',
    filename: 'ffmpeg-core.js'
  },
  {
    url: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm',
    filename: 'ffmpeg-core.wasm'
  }
];

async function downloadFile(url, filepath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    https.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`Downloaded: ${filepath}`);
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(filepath, () => {}); // Delete the file async
      reject(err);
    });
  });
}

async function setupFFmpeg() {
  console.log('Setting up FFmpeg core files...');
  
  try {
    for (const file of files) {
      const filepath = path.join(ffmpegDir, file.filename);
      console.log(`Downloading ${file.filename}...`);
      await downloadFile(file.url, filepath);
    }
    console.log('✅ FFmpeg setup complete!');
    console.log('Core files are now available in public/ffmpeg/');
  } catch (error) {
    console.error('❌ Error setting up FFmpeg:', error);
  }
}

setupFFmpeg();
