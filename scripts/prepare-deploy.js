const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dest = path.join(root, 'dist');

function copyFile(src, destFile) {
  fs.mkdirSync(path.dirname(destFile), { recursive: true });
  fs.copyFileSync(src, destFile);
}

function copyDir(src, destDir, skipNames = []) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    if (skipNames.includes(name)) continue;
    const from = path.join(src, name);
    const to = path.join(destDir, name);
    if (fs.statSync(from).isDirectory()) {
      copyDir(from, to, skipNames);
    } else {
      copyFile(from, to);
    }
  }
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest);

['index.html', 'app.js', 'style.css', 'songs.json'].forEach((file) => {
  copyFile(path.join(root, file), path.join(dest, file));
});

copyDir(path.join(root, 'asset'), path.join(dest, 'asset'), ['Downloads']);
copyDir(path.join(root, 'public'), path.join(dest, 'public'));
fs.writeFileSync(path.join(dest, '.nojekyll'), '');

console.log('Prepared static files in dist/ for GitHub Pages');
