import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, 'dist');
const files = ['index.html', 'style.css', 'app.js', 'palace-data.js', 'explore.js', 'explore.css', 'assets', 'atlas3d'];
mkdirSync(output, { recursive: true });
function copyEntry(relative) {
  const source = path.join(root, relative);
  const target = path.join(output, relative);
  if (statSync(source).isFile()) {
    writeFileSync(target, readFileSync(source));
    return;
  }
  mkdirSync(target, { recursive: true });
  for (const name of readdirSync(source)) {
    if (name !== 'node_modules') copyEntry(path.join(relative, name));
  }
}
files.forEach(copyEntry);
console.log('静态展示已生成到 dist');
