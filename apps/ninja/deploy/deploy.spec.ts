import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createFakes, type Fakes } from './test-support.ts';

const DEPLOY_DIR = import.meta.dirname;
const APP_DIR = join(DEPLOY_DIR, '..');
const ACCOUNT = '869935097969';

function git(cwd: string, ...args: string[]) {
  const run = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`git ${args.join(' ')}: ${run.stderr}`);
  return run.stdout.trim();
}

/** A temporary git repository holding the deploy folder and a Dockerfile, one commit on `branch`. */
function makeRepo(branch = 'main') {
  const repo = mkdtempSync(join(tmpdir(), 'ninja-deploy-repo-'));
  mkdirSync(join(repo, 'apps/ninja'), { recursive: true });
  cpSync(DEPLOY_DIR, join(repo, 'apps/ninja/deploy'), {
    recursive: true,
    filter: (source) => !/\.spec\.ts$|test-support\.ts$/.test(source),
  });
  writeFileSync(join(repo, 'apps/ninja/Dockerfile'), 'FROM scratch\n');
  git(repo, 'init', '-q', '-b', branch);
  git(repo, 'config', 'user.email', 'spec@example.com');
  git(repo, 'config', 'user.name', 'spec');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'first');
  return repo;
}

function run(args: string[], options: { repo?: string; fakes?: Fakes } = {}) {
  const repo = options.repo ?? makeRepo();
  const fakes = options.fakes ?? createFakes();
  const result = spawnSync('/bin/bash', [join(repo, 'apps/ninja/deploy/deploy.sh'), ...args], {
    encoding: 'utf8',
    cwd: repo,
    env: fakes.env({ DEPLOY_POLL_DELAY: '0' }),
  });
  const journal = fakes
    .journal()
    .split('\n')
    .filter((l) => l !== '');
  return { repo, fakes, result, journal, tag: git(repo, 'rev-parse', '--short=12', 'HEAD') };
}

const awsCalls = (journal: string[]) => journal.filter((l) => l.startsWith('aws'));

function rewriteEnv(repo: string, transform: (lines: string[]) => string[]) {
  const file = join(repo, 'apps/ninja/deploy/env/prod.env');
  writeFileSync(file, `${transform(readFileSync(file, 'utf8').split('\n').filter((l) => l !== '')).join('\n')}\n`);
  git(repo, 'commit', '-q', '-am', 'env');
}

// R-NINJADEPLOY-01, 02, 41
describe('deploy.sh arguments and environment file', () => {
  it.each([[[]], [['recette']], [['staging']], [['prod', 'prod']], [['']]])(
    'refuses the arguments %j before any aws call',
    (args) => {
      const { result, journal } = run(args);
      expect(result.status).toBe(2);
      expect(journal).toEqual([]);
    },
  );

  it('refuses prod when its file is missing', () => {
    const repo = makeRepo();
    spawnSync('git', ['rm', '-q', 'apps/ninja/deploy/env/prod.env'], { cwd: repo });
    const { result, journal } = run(['prod'], { repo });
    expect(result.status).toBe(2);
    expect(journal).toEqual([]);
  });

  it.each([
    ['CORS_ORIGINS', 'CORS_ORIGINS=https://www.robusta.build'],
    ['an unknown key', 'EXTRA=1'],
    ['a quoted value', "DOMAIN='ninja.robusta.build'"],
    ['a bad parameter name', 'SSM_PARAMETER=ninja postgres'],
    ['a bad auth parameter name', 'AUTH_SSM_PARAMETER=ninja-auth'],
    ['a bad domain', 'DOMAIN=localhost'],
    ['an empty branch', 'REQUIRED_BRANCH='],
  ])('refuses %s in the file before any aws call', (_name, line) => {
    const repo = makeRepo();
    const keyOf = line.split('=')[0]!;
    rewriteEnv(repo, (lines) => [...lines.filter((l) => !l.startsWith(`${keyOf}=`)), line]);
    const { result, journal } = run(['prod'], { repo });
    expect(result.status).toBe(2);
    expect(journal).toEqual([]);
  });

  it.each(['MACHINE_TAG', 'SSM_PARAMETER', 'AUTH_SSM_PARAMETER', 'DOMAIN', 'REQUIRED_BRANCH'])(
    'refuses a file without %s before any aws call',
    (key) => {
      const repo = makeRepo();
      rewriteEnv(repo, (lines) => lines.filter((l) => !l.startsWith(`${key}=`)));
      const { result, journal } = run(['prod'], { repo });
      expect(result.status).toBe(2);
      expect(journal).toEqual([]);
    },
  );

  it('carries the names of the production, exactly five keys', () => {
    const prod = readFileSync(join(DEPLOY_DIR, 'env/prod.env'), 'utf8');
    const keys = prod
      .split('\n')
      .filter((l) => l !== '' && !l.startsWith('#'))
      .map((l) => l.split('=')[0]);
    expect(keys).toEqual(['MACHINE_TAG', 'SSM_PARAMETER', 'AUTH_SSM_PARAMETER', 'DOMAIN', 'REQUIRED_BRANCH']);
    expect(prod).toContain('MACHINE_TAG=robusta-machine');
    expect(prod).toContain('SSM_PARAMETER=/robusta-build/ninja-postgres');
    expect(prod).toContain('AUTH_SSM_PARAMETER=/robusta-build/ninja-auth');
    expect(prod).toContain('DOMAIN=ninja.robusta.build');
    expect(prod).toContain('REQUIRED_BRANCH=main');
  });
});

// R-NINJADEPLOY-03
describe('deploy.sh guards, before any build', () => {
  it.each([
    ['unstaged', (repo: string) => writeFileSync(join(repo, 'apps/ninja/Dockerfile'), 'FROM alpine\n')],
    [
      'staged',
      (repo: string) => {
        writeFileSync(join(repo, 'apps/ninja/Dockerfile'), 'FROM alpine\n');
        git(repo, 'add', 'apps/ninja/Dockerfile');
      },
    ],
  ])('refuses a %s modification of a tracked file with exit 2', (_name, modify) => {
    const repo = makeRepo();
    modify(repo);
    const { result, journal } = run(['prod'], { repo });
    expect(result.status).toBe(2);
    expect(journal).toEqual([]);
  });

  it('lets an untracked file through', () => {
    const repo = makeRepo();
    writeFileSync(join(repo, 'notes.txt'), 'x');
    expect(run(['prod'], { repo }).result.status).toBe(0);
  });

  it('refuses another branch than main, before any aws call', () => {
    const { result, journal } = run(['prod'], { repo: makeRepo('feat/ninja') });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('main');
    expect(journal).toEqual([]);
  });

  it('refuses a detached HEAD', () => {
    const repo = makeRepo('main');
    git(repo, 'checkout', '-q', '--detach');
    const { result, journal } = run(['prod'], { repo });
    expect(result.status).toBe(2);
    expect(journal).toEqual([]);
  });

  it('asks for aws sso login when the session is expired, with only the session call made', () => {
    const fakes = createFakes();
    fakes.put('sso.expired');
    const { result, journal } = run(['prod'], { fakes });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('aws sso login');
    expect(awsCalls(journal)).toEqual(['aws sts get-caller-identity --query Account --output text']);
  });

  it('refuses another account', () => {
    const fakes = createFakes();
    fakes.put('account', '111111111111\n');
    const { result, journal } = run(['prod'], { fakes });
    expect(result.status).toBe(2);
    expect(awsCalls(journal)).toHaveLength(1);
  });

  it('exits 1 when the ECR repository is absent, naming it, before any build', () => {
    const fakes = createFakes();
    fakes.put('ecr.absent');
    const { result, journal } = run(['prod'], { fakes });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('robusta-build/ninja');
    expect(journal.some((l) => l.startsWith('docker'))).toBe(false);
  });

  it.each([
    ['no instance', ''],
    ['two instances', 'i-0abc\ti-0def\n'],
  ])('exits 1 on %s, before any build', (_name, instances) => {
    const fakes = createFakes();
    fakes.put('instances', instances);
    const { result, journal } = run(['prod'], { fakes });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('robusta-machine');
    expect(journal.some((l) => l.startsWith('docker'))).toBe(false);
    expect(journal.some((l) => l.includes('send-command'))).toBe(false);
  });

  it('runs its checks in the order of the design', () => {
    const { journal } = run(['prod']);
    const at = (needle: string) => journal.findIndex((l) => l.includes(needle));
    const positions = [
      'sts get-caller-identity',
      'ecr describe-repositories',
      'ec2 describe-instances',
      'ecr describe-images',
      'buildx',
      'send-command',
    ].map(at);
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});

// R-NINJADEPLOY-04
describe('deploy.sh image', () => {
  it('builds and pushes the commit under its 12 characters sha, and prints only that tag', () => {
    const { result, fakes, journal, tag } = run(['prod']);
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(`${tag}\n`);
    expect(tag).toHaveLength(12);
    const image = `${ACCOUNT}.dkr.ecr.eu-west-3.amazonaws.com/robusta-build/ninja:${tag}`;
    expect(journal).toContain(
      `docker buildx build --platform linux/arm64 --provenance=false --sbom=false -f apps/ninja/Dockerfile --push -t ${image} .`,
    );
    expect(fakes.has('build.context.ok')).toBe(true);
    expect(fakes.read('send-command.args')).toContain('--instance-ids i-0abc');
  });

  it('builds from a temporary export of HEAD, removed on exit', () => {
    const { fakes, repo } = run(['prod']);
    const cwd = fakes.read('build.cwd').trim();
    expect(cwd).not.toBe(repo);
    expect(existsSync(cwd)).toBe(false);
  });

  it('neither builds nor pushes when the tag is already in the ECR', () => {
    const repo = makeRepo();
    const fakes = createFakes();
    const tag = git(repo, 'rev-parse', '--short=12', 'HEAD');
    fakes.put('published', `${tag}\n`);
    const { result, journal } = run(['prod'], { repo, fakes });
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(`${tag}\n`);
    expect(journal.some((l) => l.startsWith('docker buildx'))).toBe(false);
    expect(journal.some((l) => l.includes('ssm send-command'))).toBe(true);
  });

  it('keeps going when a concurrent push published the tag first', () => {
    const fakes = createFakes();
    fakes.put('push.fail');
    fakes.put('push.race');
    expect(run(['prod'], { fakes }).result.status).toBe(0);
  });

  it('exits 1 when the push fails and the tag is not published', () => {
    const fakes = createFakes();
    fakes.put('push.fail');
    const { result, journal } = run(['prod'], { fakes });
    expect(result.status).toBe(1);
    expect(journal.some((l) => l.includes('send-command'))).toBe(false);
  });
});

// R-NINJADEPLOY-05
describe('deploy.sh machine', () => {
  function decodedPayload(fakes: Fakes) {
    const args = fakes.read('send-command.args');
    const encoded = /echo ([A-Za-z0-9+/=]+) \| base64 -d \| bash/.exec(args)![1]!;
    return Buffer.from(encoded, 'base64').toString('utf8');
  }

  it('sends one command to the resolved instance, as the base64 payload of the inputs then machine.sh', () => {
    const { fakes, journal, tag } = run(['prod']);
    expect(journal.filter((l) => l.includes('ssm send-command'))).toHaveLength(1);
    const args = fakes.read('send-command.args');
    expect(args).toContain('--instance-ids i-0abc');
    expect(args).toContain('--document-name AWS-RunShellScript');
    expect(args).toMatch(/"executionTimeout":\["\d+"\]/);
    expect(args.length).toBeLessThan(50000);
    const payload = decodedPayload(fakes);
    expect(payload).toContain(`ENVIRONMENT='prod'`);
    expect(payload).toContain(`TAG='${tag}'`);
    expect(payload).toContain(`IMAGE='${ACCOUNT}.dkr.ecr.eu-west-3.amazonaws.com/robusta-build/ninja:${tag}'`);
    expect(payload).toContain(`SSM_PARAMETER='/robusta-build/ninja-postgres'`);
    expect(payload).toContain(`AUTH_SSM_PARAMETER='/robusta-build/ninja-auth'`);
    expect(payload).toContain(`DOMAIN='ninja.robusta.build'`);
    expect(payload).not.toContain('CORS_ORIGINS');
    expect(payload).toContain(readFileSync(join(DEPLOY_DIR, 'machine.sh'), 'utf8').trimEnd());
  });

  it('never reads a parameter from the laptop', () => {
    const { journal } = run(['prod']);
    expect(journal.some((l) => l.includes('get-parameter'))).toBe(false);
  });

  it('follows the invocation to its end, tolerating InvocationDoesNotExist, and copies the machine output to stderr', () => {
    const fakes = createFakes();
    fakes.put(
      'invocation.json',
      JSON.stringify({
        Status: 'Success',
        ResponseCode: 0,
        StandardOutputContent: 'deployed zzz\n',
        StandardErrorContent: 'a warning\n',
      }),
    );
    const { result, journal } = run(['prod'], { fakes });
    expect(result.status).toBe(0);
    expect(result.stderr).toContain('deployed zzz');
    expect(result.stderr).toContain('a warning');
    expect(result.stdout).not.toContain('deployed zzz');
    expect(journal.filter((l) => l.includes('get-command-invocation')).length).toBeGreaterThan(1);
  });

  it.each([
    ['Failed', 1],
    ['TimedOut', -1],
    ['Success', 3],
  ])('exits 1 on status %s with code %i, the machine cause on stderr', (status, code) => {
    const fakes = createFakes();
    fakes.put(
      'invocation.json',
      JSON.stringify({
        Status: status,
        ResponseCode: code,
        StandardOutputContent: '',
        StandardErrorContent: 'pull: denied\n',
      }),
    );
    const { result } = run(['prod'], { fakes });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('pull: denied');
  });

  it('exits 1 when send-command fails', () => {
    const fakes = createFakes();
    fakes.put('send.fail');
    const { result } = run(['prod'], { fakes });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
  });

  it('writes only the tag on stdout, in success', () => {
    const { result, tag } = run(['prod']);
    expect(result.stdout).toBe(`${tag}\n`);
    expect(result.stderr).not.toBe('');
  });
});

// R-NINJADEPLOY-42
describe('the image', () => {
  it('holds nothing of the deploy folder, and keeps the production settings', () => {
    const dockerfile = readFileSync(join(APP_DIR, 'Dockerfile'), 'utf8');
    const ignore = readFileSync(join(APP_DIR, 'Dockerfile.dockerignore'), 'utf8');
    expect(dockerfile).not.toContain('deploy');
    expect(ignore).not.toContain('deploy');
    expect(ignore).not.toMatch(/^!apps\/ninja\/?$/m);
    expect(dockerfile).toContain('ENV NODE_ENV=production');
    expect(dockerfile).toContain('ENV HOST=0.0.0.0');
  });
});
