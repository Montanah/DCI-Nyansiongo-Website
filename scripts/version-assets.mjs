import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join, relative } from 'node:path';
import { htmlFiles, root } from './security-policy.mjs';

/* GitHub Pages lets browsers reuse a file for ten minutes, and the CSS and
   JavaScript keep the same names between deploys. Adding ?v=<content hash>
   to each reference makes a browser fetch a file again as soon as it changes,
   while unchanged files keep their cached copy. */

const hashOf = (path) => createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 10);
const local = (url) => join(root, url.replace(/^\//, ''));

// HTML: <link href="/css/..."> and <script src="/js/...">
const HTML_ASSET = /((?:href|src)=")(\/(?:css|js)\/[^"?#]+\.(?:css|js|mjs))(?:\?v=[^"]*)?"/g;
// Modules: import ... from './other.mjs'
const MODULE_IMPORT = /(from\s+')(\.\/[^'?#]+\.mjs)(?:\?v=[^']*)?'/g;

export function versionModule(source, directory) {
  return source.replace(MODULE_IMPORT, (_, prefix, path) => `${prefix}${path}?v=${hashOf(join(directory, path))}'`);
}

export function versionHtml(html) {
  return html.replace(HTML_ASSET, (_, prefix, url) => `${prefix}${url}?v=${hashOf(local(url))}"`);
}

function run(check) {
  const changes = [];
  const update = (path, transform) => {
    const original = readFileSync(path, 'utf8');
    const updated = transform(original);
    if (original === updated) return;
    changes.push(relative(root, path));
    if (!check) writeFileSync(path, updated);
  };
  // Modules first: an import's tag changes the importing file's own hash.
  const jsDirectory = join(root, 'js');
  for (const name of readdirSync(jsDirectory).filter((file) => file.endsWith('.mjs'))) {
    update(join(jsDirectory, name), (source) => versionModule(source, jsDirectory));
  }
  for (const path of htmlFiles()) update(path, versionHtml);
  return changes;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const changes = run(check);
  if (check && changes.length) {
    console.error(`Asset versions are stale; run node scripts/version-assets.mjs:\n  ${changes.join('\n  ')}`);
    process.exitCode = 1;
  }
}
