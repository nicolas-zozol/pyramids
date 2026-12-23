import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createFakes } from './test-support.ts';

const MACHINE = join(import.meta.dirname, 'machine.sh');
const IMAGE = '869935097969.dkr.ecr.eu-west-3.amazonaws.com/robusta-build/ninja:abc123def456';
const PARAM = { host: '10.1.0.100', port: 5432, db: 'ninja', user: 'ninja', password: 'p@ss:w/rd' };
const AUTH = { password: 'correct-horse-battery', token: 'another-long-token-value' };
const SECRETS = [PARAM.password, 'p%40ss', AUTH.password, AUTH.token];

function deploy(setup: (f: ReturnType<typeof createFakes>) => void = () => {}, without: string[] = []) {
  const fakes = createFakes(without);
  fakes.put('param.json', JSON.stringify(PARAM));
  fakes.put('auth-param.json', JSON.stringify(AUTH));
  setup(fakes);
  const lock = join(mkdtempSync(join(tmpdir(), 'ninja-deploy-lock-')), 'lock');
  const run = spawnSync('/bin/bash', [MACHINE], {
    encoding: 'utf8',
    env: fakes.env({
      ENVIRONMENT: 'prod',
      IMAGE,
      TAG: 'abc123def456',
      REGION: 'eu-west-3',
      SSM_PARAMETER: '/robusta-build/ninja-postgres',
      AUTH_SSM_PARAMETER: '/robusta-build/ninja-auth',
      DOMAIN: 'ninja.robusta.build',
      LOCK_FILE: lock,
      READY_TIMEOUT: '1',
      PROXY_RETRY_DELAY: '0',
      PROXY_SITE: join(fakes.bin, 'robusta-proxy-site'),
    }),
  });
  return { fakes, run, journal: fakes.journal().split('\n') };
}

const index = (journal: string[], prefix: string) => journal.findIndex((l) => l.startsWith(prefix));

// R-NINJADEPLOY-21, 23, 25
describe('machine.sh', () => {
  it('replaces the container, deposits the site and reports the tag', () => {
    const { run, journal, fakes } = deploy();
    expect(run.status).toBe(0);
    expect(run.stdout.trim().split('\n').pop()).toBe('deployed abc123def456');
    expect(journal).toContain(
      `docker run -d --name ninja --restart unless-stopped -p 127.0.0.1:7318:8080 --log-opt max-size=10m --log-opt max-file=3 -e DATABASE_URL -e AUTH_PASSWORD -e AUTH_TOKEN -e PORT=8080 ${IMAGE}`,
    );
    expect(fakes.read('site.conf')).toBe('ninja.robusta.build {\n\treverse_proxy 127.0.0.1:7318\n}\n');
    expect(journal).toContain('robusta-proxy-site put ninja');
    expect(fakes.read('auth-passwords').trim()).toBe(AUTH.password);
    expect(fakes.read('auth-tokens').trim()).toBe(AUTH.token);
  });

  it('takes an exclusive lock before any change', () => {
    const { journal } = deploy();
    expect(index(journal, 'flock -x')).toBeGreaterThan(-1);
    expect(index(journal, 'flock -x')).toBeLessThan(index(journal, 'docker login'));
    expect(index(journal, 'flock -x')).toBeLessThan(index(journal, 'docker rm'));
  });

  it('logs in to ECR by stdin and pulls before it touches the container', () => {
    const { journal } = deploy();
    expect(journal).toContain(
      'docker login --username AWS --password-stdin 869935097969.dkr.ecr.eu-west-3.amazonaws.com',
    );
    expect(index(journal, 'docker pull')).toBeLessThan(index(journal, 'docker rm'));
    expect(index(journal, 'docker rm')).toBeLessThan(index(journal, 'docker run'));
  });

  it('stops before any change when a tool is absent', () => {
    const { run, journal } = deploy(() => {}, ['docker']);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('tools:');
    expect(run.stderr).toContain('docker');
    expect(journal.filter((l) => l !== '')).toEqual([]);
  });

  it('names the proxy association when robusta-proxy-site is absent', () => {
    const { run, journal } = deploy(() => {}, ['robusta-proxy-site']);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('robusta-prod-proxy');
    expect(index(journal, 'docker rm')).toBe(-1);
  });
});

// R-NINJADEPLOY-22, 26
describe('machine.sh parameters and secrets', () => {
  it('builds a valid DATABASE_URL from a password holding @, : and /', () => {
    const { fakes } = deploy();
    expect(fakes.read('database-urls').trim()).toBe('postgres://ninja:p%40ss%3Aw%2Frd@10.1.0.100:5432/ninja');
  });

  it('never writes a secret anywhere visible', () => {
    const { run, journal } = deploy();
    const seen = [run.stdout, run.stderr, ...journal].join('\n');
    for (const secret of SECRETS) expect(seen).not.toContain(secret);
    expect(seen).not.toContain('postgres://');
  });

  it('never writes a secret on stderr when it fails either', () => {
    const { run, journal } = deploy((f) => f.put('ready.fail'));
    const seen = [run.stdout, run.stderr, ...journal].join('\n');
    for (const secret of SECRETS) expect(seen).not.toContain(secret);
  });

  it('keeps the script free of the names of the other app and of its secrets', () => {
    const script = readFileSync(MACHINE, 'utf8');
    expect(script).not.toContain('robusta-build');
    expect(script).not.toContain('7317');
    expect(script).not.toMatch(/--name api|-e CORS/);
    expect(script).not.toMatch(/set -[a-z]*x/);
  });

  it.each([
    ['login', 'login.fail'],
    ['pull', 'pull.fail'],
    ['ssm', 'ssm.fail'],
    ['parameter', 'auth.fail'],
  ])('leaves the old container alone when the %s fails', (_step, flag) => {
    const { run, journal } = deploy((f) => f.put(flag));
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/^\w+: /m);
    expect(index(journal, 'docker rm')).toBe(-1);
    expect(index(journal, 'docker run')).toBe(-1);
  });

  it.each([
    ['not json', 'not json'],
    ['a missing field', JSON.stringify({ host: 'h', port: 5432, db: 'd', user: 'u' })],
    ['an empty field', JSON.stringify({ ...PARAM, password: '' })],
  ])('refuses %s in the database parameter before any container change', (_name, body) => {
    const { run, journal } = deploy((f) => f.put('param.json', body));
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('parameter: /robusta-build/ninja-postgres');
    expect(index(journal, 'docker rm')).toBe(-1);
  });

  it.each([
    ['not json', 'not json'],
    ['a missing password', JSON.stringify({ token: AUTH.token })],
    ['a missing token', JSON.stringify({ password: AUTH.password })],
    ['an empty password', JSON.stringify({ password: '', token: AUTH.token })],
    ['an empty token', JSON.stringify({ password: AUTH.password, token: '' })],
    ['a non string token', JSON.stringify({ password: AUTH.password, token: 12 })],
    ['equal values', JSON.stringify({ password: AUTH.password, token: AUTH.password })],
  ])('refuses %s in the auth parameter before any container change, without echoing a value', (_name, body) => {
    const { run, journal } = deploy((f) => f.put('auth-param.json', body));
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('parameter: /robusta-build/ninja-auth');
    expect(run.stderr).not.toContain(AUTH.password);
    expect(run.stderr).not.toContain(AUTH.token);
    expect(index(journal, 'docker rm')).toBe(-1);
    expect(index(journal, 'docker run')).toBe(-1);
  });
});

// R-NINJADEPLOY-24
describe('machine.sh readiness and rollback', () => {
  it('rolls back to the previous image when the container never answers', () => {
    const previous = 'registry/robusta-build/ninja:0000previous';
    const { run, journal } = deploy((f) => {
      f.put('previous.image', previous);
      f.put('ready.fail');
    });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('ready:');
    expect(run.stderr).toContain('container log line');
    expect(journal).toContain('docker logs --tail 50 ninja');
    const runs = journal.filter((l) => l.startsWith('docker run'));
    expect(runs).toHaveLength(2);
    expect(runs[0]!.endsWith(IMAGE)).toBe(true);
    expect(runs[1]!.endsWith(previous)).toBe(true);
    expect(runs[1]!.replace(previous, IMAGE)).toBe(runs[0]);
    expect(index(journal, 'robusta-proxy-site')).toBe(-1);
  });

  it('waits on a 503 of the health route, then fails', () => {
    const { run, journal } = deploy((f) => f.put('health.503'));
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('no health answer');
    expect(journal.filter((l) => l.startsWith('curl')).length).toBeGreaterThan(1);
    expect(index(journal, 'robusta-proxy-site')).toBe(-1);
  });

  it('asks the health route, not the root', () => {
    const { journal } = deploy();
    expect(journal.some((l) => l.startsWith('curl') && l.includes('http://127.0.0.1:7318/api/health'))).toBe(true);
  });

  it('fails at once when the container stopped before answering', () => {
    const { run, journal } = deploy((f) => {
      f.put('previous.image', 'registry/robusta-build/ninja:0000previous');
      f.put('container.stopped');
    });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('stopped');
    expect(journal.filter((l) => l.startsWith('curl')).length).toBe(0);
    expect(journal.filter((l) => l.startsWith('docker run'))).toHaveLength(2);
  });

  it('removes the container and keeps its logs on a first deployment that fails', () => {
    const { run, journal } = deploy((f) => f.put('ready.fail'));
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('container log line');
    expect(journal.filter((l) => l.startsWith('docker run'))).toHaveLength(1);
    expect(journal.filter((l) => l.startsWith('docker rm'))).toHaveLength(2);
  });
});

// R-NINJADEPLOY-25
describe('machine.sh proxy', () => {
  it('retries the proxy on exit 3 and succeeds on the next answer', () => {
    const { run, journal } = deploy((f) => f.put('proxy.codes', '3\n0\n'));
    expect(run.status).toBe(0);
    expect(journal.filter((l) => l.startsWith('robusta-proxy-site'))).toHaveLength(2);
  });

  it('gives up after 6 calls of the proxy, the new container staying up', () => {
    const { run, journal } = deploy((f) => f.put('proxy.codes', '3\n'));
    expect(run.status).toBe(1);
    expect(journal.filter((l) => l.startsWith('robusta-proxy-site'))).toHaveLength(6);
    expect(journal.filter((l) => l.startsWith('docker run'))).toHaveLength(1);
    expect(journal.filter((l) => l.startsWith('docker rm'))).toHaveLength(1);
  });

  it.each([1, 2])('stops on exit %i of the proxy and shows the cause of Caddy', (code) => {
    const { run, journal } = deploy((f) => {
      f.put('proxy.codes', `${code}\n`);
      f.put('proxy.stderr', 'ambiguous site definition: ninja.robusta.build\n');
    });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('ambiguous site definition');
    expect(journal.filter((l) => l.startsWith('robusta-proxy-site'))).toHaveLength(1);
  });

  it('fails when the shared Caddy does not redirect to https', () => {
    const { run, journal } = deploy((f) => f.put('redirect.none'));
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('redirect:');
    expect(journal).toContain(
      'curl -s -o /dev/null --max-time 5 -H Host: ninja.robusta.build -w %{http_code} %{redirect_url} http://127.0.0.1:80/',
    );
  });

  it('never traces its commands', () => {
    const { run } = deploy();
    expect(run.stderr).not.toMatch(/^\+/m);
  });

  it('leaves the container and the slug of the other app alone', () => {
    const { journal } = deploy();
    expect(journal.filter((l) => l.startsWith('docker rm')).every((l) => l.endsWith(' ninja'))).toBe(true);
    expect(journal.some((l) => l.includes('7317') || l.includes('put robusta-build'))).toBe(false);
  });
});

describe('machine.sh as a piped payload', () => {
  it('runs from stdin the way send-command feeds it', () => {
    const fakes = createFakes();
    fakes.put('param.json', JSON.stringify(PARAM));
    fakes.put('auth-param.json', JSON.stringify(AUTH));
    const lock = join(mkdtempSync(join(tmpdir(), 'ninja-deploy-lock-')), 'lock');
    const run = spawnSync('/bin/bash', ['-c', `base64 < '${MACHINE}' | base64 -d | bash`], {
      encoding: 'utf8',
      env: fakes.env({
        ENVIRONMENT: 'prod',
        IMAGE,
        TAG: 'abc123def456',
        REGION: 'eu-west-3',
        SSM_PARAMETER: '/robusta-build/ninja-postgres',
        AUTH_SSM_PARAMETER: '/robusta-build/ninja-auth',
        DOMAIN: 'ninja.robusta.build',
        LOCK_FILE: lock,
        READY_TIMEOUT: '1',
        PROXY_RETRY_DELAY: '0',
        PROXY_SITE: join(fakes.bin, 'robusta-proxy-site'),
      }),
    });
    expect(run.status).toBe(0);
    expect(run.stdout.trim().split('\n').pop()).toBe('deployed abc123def456');
  });
});
