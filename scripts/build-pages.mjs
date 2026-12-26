// Static Pages build for the current TypeScript entry point (Node 24+).
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const out = resolve('dist');
const read = path => readFileSync(path, 'utf8');
function write(path, content) {
  mkdirSync(dirname(resolve(out, path)), { recursive: true });
  writeFileSync(resolve(out, path), content);
}

rmSync(out, { recursive: true, force: true });
for (const path of ['assets/fonts', 'assets/pixel-ui', 'models', 'textures', 'december95-engine.js']) {
  cpSync('public/' + path, resolve(out, path), { recursive: true });
}
write('.nojekyll', '');
write('manifest.webmanifest', JSON.stringify({
  name: 'Декабрь, 1995', short_name: 'December 95', start_url: './', scope: './',
  display: 'standalone', orientation: 'landscape', background_color: '#0c1426',
  theme_color: '#0c1426'
}, null, 2) + '\n');
write('index.html', read('index.html')
  .replace(/<link rel="manifest"[^>]*>/, '<link rel="manifest" href="./manifest.webmanifest">')
  .replace(/(["'(])\/assets\//g, '$1./assets/')
  .replace('src="/src/main.tsx"', 'src="./src/main.js"'));
write('assets/fonts/pixel-fonts.css', read('public/assets/fonts/pixel-fonts.css')
  .replaceAll('/assets/fonts/', './'));

function compile(path) {
  const code = stripTypeScriptTypes(read(path), { mode: 'transform' })
    .replace(/(from\s+['"]\.[^'"]+)\.ts(['"])/g, '$1.js$2')
    .replace(/(['"])\/(models\/|textures\/|december95-engine\.js)/g, '$1./$2');
  write(path.replace(/\.tsx?$/, '.js'), code);
}
compile('src/main.tsx');
for (const name of readdirSync('src/game')) {
  if (name.endsWith('.ts') && !name.endsWith('.test.ts')) compile('src/game/' + name);
}
