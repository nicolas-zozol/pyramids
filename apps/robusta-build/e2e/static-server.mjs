/**
 * Serves dist/client on 4173 as Netlify does: `/` is index.html, `/fr` is fr.html, a file is itself.
 *
 * Design: features/joinlist/joinlist.design.md
 * Requirements: R-JOINLIST-82
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const ROOT = join(import.meta.dirname, '..', 'dist', 'client');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

function fileOf(pathname) {
  const clean = normalize(decodeURIComponent(pathname)).replace(
    /^(\.\.[/\\])+/,
    '',
  );
  for (const candidate of [clean, `${clean}.html`, join(clean, 'index.html')]) {
    const file = join(ROOT, candidate);
    if (file.startsWith(ROOT) && existsSync(file) && statSync(file).isFile()) {
      return file;
    }
  }
  return undefined;
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const file = fileOf(pathname === '/' ? '/index.html' : pathname);
  if (file === undefined) {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
  });
  response.end(readFileSync(file));
}).listen(4173, '127.0.0.1');
