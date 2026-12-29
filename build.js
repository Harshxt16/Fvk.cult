const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = __dirname;
const pub = path.join(root, 'public');

execFileSync(process.execPath, ['--check', path.join(root, 'server.js')], { stdio: 'inherit' });
execFileSync(process.execPath, ['--check', path.join(root, 'hero3d.js')], { stdio: 'inherit' });
execFileSync(process.execPath, ['--check', path.join(root, 'lib', 'store.js')], { stdio: 'inherit' });

function copyIfExists(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyIfExists(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
copyIfExists(path.join(root, 'index.html'), path.join(pub, 'index.html'));
copyIfExists(path.join(root, 'hero3d.js'), path.join(pub, 'hero3d.js'));
copyIfExists(path.join(root, 'firebase-applet-config.json'), path.join(pub, 'firebase-applet-config.json'));
copyIfExists(path.join(root, 'src', 'assets', 'images'), path.join(pub, 'src', 'assets', 'images'));

console.log('Synced static assets into public/ for Express and Vercel CDN');
