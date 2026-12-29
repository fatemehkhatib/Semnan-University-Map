import { build } from 'esbuild';
import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// Keep the browser originals deployable without npm. Only www is packaged.
await mkdir('www', { recursive: true });
const font = 'node_modules/@fontsource-variable/vazirmatn';
await cp(font + '/files', 'www/files', { recursive: true });
const css = await readFile(font + '/index.css', 'utf8');
assert.match(css, /Vazirmatn/);
await writeFile('www/font.css', css.replaceAll('Vazirmatn Variable', 'Vazirmatn'));
await copyFile(font + '/LICENSE', 'www/font-LICENSE.txt');
await copyFile('node_modules/three/LICENSE', 'www/three-LICENSE.txt');
await copyFile('node_modules/three/build/three.min.js', 'www/three.min.js');
await copyFile('node_modules/three/examples/js/controls/OrbitControls.js', 'www/OrbitControls.js');
await build({
  entryPoints: ['scripts/location.mjs'], bundle: true, minify: true,
  format: 'iife', target: 'chrome90', outfile: 'www/location.js'
});
for (const name of ['index.html', 'elements-library.html']) {
  const original = await readFile(name, 'utf8');
  const html = original
    .replace(/<script src="https:[^"]+"><\/script>/g, '')
    .replace(/<link [^>]+fonts\.(googleapis|gstatic)\.com[^>]*>/g, '')
    .replace(/async function ensureThreeLoaded\(\) \{[\s\S]*?\n    \}/, `async function ensureThreeLoaded() {
      if (!window.THREE?.OrbitControls) throw new Error('Missing local Three.js assets');
    }`)
    .replace('<head>', `<head>
      <link rel="stylesheet" href="font.css">
      <link rel="stylesheet" href="android.css">
      <script src="three.min.js"></script>
      <script src="OrbitControls.js"></script>
      <script src="location.js"></script>`);
  assert.doesNotMatch(html, /<script src="https:|fonts\.googleapis|cdn\.jsdelivr|cdnjs\.cloudflare|unpkg\.com/);
  for (const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(script);
  await writeFile('www/' + name, html);
}
