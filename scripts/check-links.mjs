// Fails the build when a page links to a site path that is not in dist/ (a missing PDF, a renamed page).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const SITE = 'https://lykimq.github.io';
// Site-relative links and video posters, plus absolute ones to the site itself (canonical, og:url).
const LINK_PATTERN = new RegExp(`(?:href|src|poster)="(?:${SITE.replace(/\./g, '\\.')})?(/[^"#?]*)`, 'g');

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}

function targetExists(urlPath) {
  const path = join(DIST, decodeURI(urlPath));
  return existsSync(path) && (statSync(path).isFile() || existsSync(join(path, 'index.html')));
}

const broken = [];
for (const file of htmlFiles(DIST)) {
  for (const [, urlPath] of readFileSync(file, 'utf8').matchAll(LINK_PATTERN)) {
    if (urlPath.startsWith('//')) continue;
    if (!targetExists(urlPath)) broken.push(`${file} -> ${urlPath}`);
  }
}

if (broken.length > 0) {
  console.error(`Broken internal links (${broken.length}):\n${broken.join('\n')}`);
  process.exit(1);
}
console.log('Internal links: all targets exist.');
