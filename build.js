const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = __dirname;
const dist = path.join(root, 'dist');

execFileSync(process.execPath, ['--check', path.join(root, 'server.js')], { stdio: 'inherit' });
execFileSync(process.execPath, ['--check', path.join(root, 'hero3d.js')], { stdio: 'inherit' });

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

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

copyIfExists(path.join(root, 'index.html'), path.join(dist, 'index.html'));
copyIfExists(path.join(root, 'hero3d.js'), path.join(dist, 'hero3d.js'));
copyIfExists(path.join(root, 'public'), dist);
copyIfExists(path.join(root, 'src', 'assets', 'images'), path.join(dist, 'src', 'assets', 'images'));

console.log('Built static deployment output into dist/');
