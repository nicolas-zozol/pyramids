/**
 * `yarn measure`: builds the reference revision in a temporary worktree,
 * serves both builds locally with gzip, and measures /rb-compound in each
 * Locale (Lighthouse mobile, a scroll trace to the pmf band, the weights).
 *
 * Design: ./features/performance-epic/image-loading/image-loading.design.md
 * Requirements: R-IMAGELOADING-82
 * Design: ./features/performance-epic/performance-baseline/performance-baseline.design.md
 * Requirements: R-PERFBASELINE-01, R-PERFBASELINE-02, R-PERFBASELINE-03, R-PERFBASELINE-04, R-PERFBASELINE-05, R-PERFBASELINE-21, R-PERFBASELINE-22, R-PERFBASELINE-23, R-PERFBASELINE-24, R-PERFBASELINE-41, R-PERFBASELINE-43, R-PERFBASELINE-61, R-PERFBASELINE-62, R-PERFBASELINE-63, R-PERFBASELINE-81, R-PERFBASELINE-82
 *
 * Pure figures, verdicts and the printed report live in
 * `performance-report.mjs`; the thresholds live in `performance-budgets.json`.
 */
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, readdirSync, readFileSync, statSync, symlinkSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';
import {
  exitCode,
  median,
  missedBudgets,
  paintTasks,
  readBudgets,
  render,
  unstable,
} from './performance-report.mjs';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(app, '..', '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BUDGETS_FILE = join(app, 'performance-budgets.json');
const LOCALES = ['en', 'fr', 'es'];
const PAGE_PATH = { en: '/rb-compound', fr: '/fr/rb-compound', es: '/es/rb-compound' };
const EMULATION = { width: 412, height: 823, deviceScaleFactor: 1.75, mobile: true };
const CPU_SLOWDOWN = 4;
const TRACE_CATEGORIES = [
  'devtools.timeline',
  'disabled-by-default-devtools.timeline',
  'blink.user_timing',
];
const SCROLL_STEP_PX = 400;
const SCROLL_MAX_STEPS = 300;
const USAGE = 'usage: yarn measure [--css <git-revision>] [--passes <n>] [--locale <en|fr|es>]';
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.mjs', '.svg', '.json']);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.avif': 'image/avif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon',
  '.txt': 'text/plain', '.xml': 'application/xml',
};
const PMF_OBSERVER = `
  addEventListener('DOMContentLoaded', () => {
    const band = document.querySelector('.rb-pmf');
    if (!band) return;
    const watch = (mark, options) => {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          performance.mark(mark);
          observer.disconnect();
        }
      }, options);
      observer.observe(band);
    };
    watch('pmf-arrival', { rootMargin: '0px 0px 200% 0px' });
    watch('pmf-in-view', {});
  });
`;

class Unusable extends Error {}

function parseArgs(argv) {
  const options = { css: 'HEAD', passes: 5, locales: LOCALES };
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (value === undefined) throw new Unusable(`${flag} needs a value. ${USAGE}`);
    if (flag === '--css') options.css = value;
    else if (flag === '--passes') {
      if (!/^[1-9]\d*$/.test(value)) throw new Unusable(`--passes needs an integer of 1 or more. ${USAGE}`);
      options.passes = Number(value);
    } else if (flag === '--locale') {
      if (!LOCALES.includes(value)) throw new Unusable(`--locale is one of en, fr, es. ${USAGE}`);
      options.locales = [value];
    } else throw new Unusable(`unknown option ${flag}. ${USAGE}`);
  }
  return options;
}

function newestMtime(dir) {
  let newest = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    newest = Math.max(newest, entry.isDirectory() ? newestMtime(path) : statSync(path).mtimeMs);
  }
  return newest;
}

function git(args, cwd = repo) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function checkPrerequisites(options) {
  if (!existsSync(CHROME)) throw new Unusable(`Google Chrome is missing at ${CHROME}`);
  const page = join(app, 'dist/client/rb-compound.html');
  if (!existsSync(page) || statSync(page).mtimeMs < newestMtime(join(app, 'src'))) {
    throw new Unusable('dist/client is missing or older than src: run yarn build:robusta');
  }
  let sha;
  try {
    sha = git(['rev-parse', '--verify', `${options.css}^{commit}`]);
  } catch {
    throw new Unusable(`unknown git revision for --css: ${options.css}`);
  }
  let budgets;
  try {
    budgets = readBudgets(JSON.parse(readFileSync(BUDGETS_FILE, 'utf8')));
  } catch (error) {
    throw new Unusable(`performance-budgets.json unusable: ${error.message}`);
  }
  return { sha, budgets };
}

async function serve(root, notFound) {
  const server = createHttpServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const base = join(root, pathname);
    const candidates = [base, `${base}.html`, join(base, 'index.html')];
    const file = candidates.find((c) => c.startsWith(root) && existsSync(c) && statSync(c).isFile());
    if (file === undefined) {
      if (pathname !== '/favicon.ico') notFound.push(pathname);
      res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
      return;
    }
    const ext = extname(file);
    const headers = { 'content-type': MIME[ext] ?? 'application/octet-stream', 'cache-control': 'no-store' };
    const stream = createReadStream(file);
    if (COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
      res.writeHead(200, { ...headers, 'content-encoding': 'gzip', vary: 'accept-encoding' });
      stream.pipe(createGzip()).pipe(res);
    } else {
      res.writeHead(200, headers);
      stream.pipe(res);
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

async function freePort() {
  const probe = createNetServer();
  await new Promise((ok) => probe.listen(0, '127.0.0.1', ok));
  const { port } = probe.address();
  await new Promise((ok) => probe.close(ok));
  return port;
}

function buildReference(css) {
  const dir = mkdtempSync(join(tmpdir(), 'rb-measure-'));
  const tree = join(dir, 'tree');
  git(['worktree', 'add', '--detach', tree, css]);
  const cleanup = () => {
    try { git(['worktree', 'remove', '--force', tree]); } catch { /* already gone */ }
  };
  try {
    symlinkSync(join(repo, 'node_modules'), join(tree, 'node_modules'));
    symlinkSync(join(app, 'node_modules'), join(tree, 'apps/robusta-build/node_modules'));
    const cwd = join(tree, 'apps/robusta-build');
    const run = (args) => execFileSync(process.execPath, args, { cwd, stdio: ['ignore', 'ignore', 'pipe'] });
    run(['scripts/emit-v1-map.mjs']);
    run(['scripts/copy-article-images.mjs']);
    run([join(app, 'node_modules/vite/bin/vite.js'), 'build']);
  } catch (error) {
    cleanup();
    throw new Unusable(`reference build failed for ${css}: ${String(error.stderr ?? error.message).split('\n').filter(Boolean).slice(-2).join(' | ')}`);
  }
  return { root: join(tree, 'apps/robusta-build/dist/client'), cleanup };
}

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function tracePass(puppeteer, url, locale, css) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  try {
    const page = await browser.newPage();
    const cdp = await page.createCDPSession();
    await cdp.send('Emulation.setDeviceMetricsOverride', { ...EMULATION, screenWidth: EMULATION.width, screenHeight: EMULATION.height });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
    await page.evaluateOnNewDocument(PMF_OBSERVER);
    await page.goto(url, { waitUntil: 'load' });
    await sleep(500);
    await page.tracing.start({ categories: TRACE_CATEGORIES });
    await page.mouse.move(200, 400);
    const inView = () => page.evaluate(() => performance.getEntriesByName('pmf-in-view').length > 0);
    for (let step = 0; step < SCROLL_MAX_STEPS && !(await inView()); step += 1) {
      await page.mouse.wheel({ deltaY: SCROLL_STEP_PX });
      await sleep(100);
    }
    await sleep(1000);
    const trace = JSON.parse(Buffer.from(await page.tracing.stop()).toString('utf8'));
    const images = await page.evaluate((dpr) => {
      const fileWidth = (img) => {
        const candidates = img.srcset.split(',').map((entry) => entry.trim().split(/\s+/));
        const served = candidates.find(([url]) => new URL(url, location.href).href === img.currentSrc);
        const width = served && /^\d+w$/.test(served[1] ?? '') ? parseInt(served[1], 10) : 0;
        return width || img.naturalWidth;
      };
      const read = (selector) => {
        const img = document.querySelector(selector);
        if (!img) return null;
        return { path: new URL(img.currentSrc || img.src, location.href).pathname, servedPx: fileWidth(img), displayedPx: img.clientWidth * dpr };
      };
      return { mascot: read('.rb-pmf-tux'), wordmark: read('.rb-logo-word') };
    }, EMULATION.deviceScaleFactor);
    return { events: trace.traceEvents, images, locale, css };
  } finally {
    await browser.close();
  }
}

function weightOf(requests, path) {
  const hit = requests.find((r) => new URL(r.url).pathname === path);
  return hit ? hit.transferSize / 1024 : 0;
}

function imageFigures(image, requests) {
  if (image === null) return { servedPx: 0, displayedPx: 0, ratio: 0, weightKb: 0 };
  const ratio = image.displayedPx === 0 ? 0 : image.servedPx / image.displayedPx;
  return { ...image, ratio, weightKb: weightOf(requests, image.path) };
}

async function lighthousePass(puppeteer, lighthouse, url) {
  const port = await freePort();
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: [`--remote-debugging-port=${port}`] });
  try {
    const result = await lighthouse(url, { port, output: 'json', logLevel: 'error', onlyCategories: ['performance'] });
    if (result.lhr.runtimeError) throw new Unusable(`lighthouse: ${result.lhr.runtimeError.message}`);
    return result.lhr;
  } finally {
    await browser.close();
  }
}

function summarize(lhr, trace, budgets) {
  const audits = lhr.audits;
  const summary = Object.fromEntries(audits['resource-summary'].details.items.map((i) => [i.resourceType, i.transferSize / 1024]));
  const requests = audits['network-requests'].details.items;
  const paint = paintTasks(trace.events, budgets.longPaintTaskMs);
  if (paint === null) throw new Unusable(`no arrival on the pmf band: ${trace.locale} ${trace.css}`);
  const kinds = ['document', 'script', 'stylesheet', 'image', 'font', 'other', 'total'];
  const insight = audits['render-blocking-insight'] ?? audits['render-blocking-resources'];
  return {
    score: lhr.categories.performance.score * 100,
    lcpMs: audits['largest-contentful-paint'].numericValue,
    tbtMs: audits['total-blocking-time'].numericValue,
    cls: audits['cumulative-layout-shift'].numericValue,
    paint,
    weightKb: Object.fromEntries(kinds.map((k) => [k, summary[k] ?? 0])),
    mascot: imageFigures(trace.images.mascot, requests),
    wordmark: imageFigures(trace.images.wordmark, requests),
    fontsKb: requests.filter((r) => r.resourceType === 'Font').map((r) => r.transferSize / 1024),
    blockingCssGainMs: insight?.metricSavings?.FCP ?? insight?.details?.overallSavingsMs ?? 0,
  };
}

async function measureSeries({ css, revision, root, locale, passes, budgets, tools }) {
  const notFound = [];
  const { server, origin } = await serve(root, notFound);
  try {
    const url = `${origin}${PAGE_PATH[locale]}`;
    const measured = [];
    for (let i = 0; i < passes; i += 1) {
      const lhr = await lighthousePass(tools.puppeteer, tools.lighthouse, url);
      const trace = await tracePass(tools.puppeteer, url, locale, css);
      if (notFound.length > 0) throw new Unusable(`404 on ${notFound[0]}: ${locale} ${css}`);
      measured.push(summarize(lhr, trace, budgets));
    }
    return { css, revision, measuredAt: new Date().toISOString(), locale, passes: measured };
  } finally {
    server.close();
  }
}

async function measureStable(spec) {
  const first = await measureSeries(spec);
  if (!unstable(first, spec.budgets)) return first;
  const second = await measureSeries(spec);
  if (unstable(second, spec.budgets)) throw new Unusable(`spread above the limit after one replay: ${spec.locale} ${spec.css}`);
  return second;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const { sha, budgets } = checkPrerequisites(options);
  const short = sha.slice(0, 7);
  const dirty = git(['status', '--porcelain', '--', 'apps/robusta-build'], repo) !== '';
  const headShort = git(['rev-parse', '--short', 'HEAD']);
  const tools = {
    puppeteer: (await import('puppeteer-core')).default,
    lighthouse: (await import('lighthouse')).default,
  };
  const reference = buildReference(options.css);
  const onSignal = () => { reference.cleanup(); process.exit(2); };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  try {
    const pairs = [];
    for (const locale of options.locales) {
      const common = { locale, passes: options.passes, budgets, tools };
      const ref = await measureStable({ ...common, css: 'reference', revision: `${options.css} ${short}`, root: reference.root });
      const cur = await measureStable({ ...common, css: 'current', revision: `${headShort}${dirty ? ' + working tree' : ''}`, root: join(app, 'dist/client') });
      pairs.push([ref, cur]);
    }
    process.stdout.write(render(pairs, budgets));
    const missed = pairs.flatMap(([, cur]) => missedBudgets(cur, budgets));
    process.exitCode = exitCode(false, missed);
  } finally {
    reference.cleanup();
  }
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Unusable ? error.message : `measure unusable: ${error.stack ?? error}`}\n`);
  process.exitCode = exitCode(true, []);
});
