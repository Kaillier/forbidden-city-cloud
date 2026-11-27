import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, 'dist');
const opening = ['index.html', 'assets', 'draco', 'models', 'posters', 'views'];
const guide = [
  'index.html', 'style.css', 'app.js', 'palace-data.js', 'explore.js', 'explore.css', 'assets',
  'atlas3d/index.html', 'atlas3d/atlas.js', 'atlas3d/gallery.js', 'atlas3d/gallery.css',
  'atlas3d/viewer.css', 'atlas3d/CREDITS.md', 'atlas3d/licenses', 'atlas3d/src/precincts.json'
];
const files = [
  ...opening, ...guide.map(file => 'main/' + file),
  'atlas3d/index.html', 'docs/scroll-credits.md', 'docs/licenses', '启动.bat', '启动.command'
];
// Keep already published data and attribution URLs available after moving the guide.
const legacyCredits = [
  'atlas3d/src/precincts.json', 'atlas3d/CREDITS.md', 'atlas3d/licenses',
  'assets/FONT-LICENSE.txt', 'assets/photos/credits.json'
];

const staging = mkdtempSync(path.join(root, '.dist-'));
function copy(source, destination = source) {
  const target = path.join(staging, destination);
  mkdirSync(path.dirname(target), { recursive: true });
  cpSync(path.join(root, source), target, {
    recursive: true,
    filter: file => !path.basename(file).startsWith('.')
  });
}
try {
  for (const file of files) copy(file);
  for (const file of legacyCredits) copy('main/' + file, file);
  rmSync(output, { recursive: true, force: true });
  renameSync(staging, output);
} finally {
  rmSync(staging, { recursive: true, force: true });
}
console.log('两部分课堂展示已生成到 dist');
