import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createFakes, type Fakes } from './test-support.ts';

const DEPLOY_DIR = import.meta.dirname;
const ACCOUNT = '869935097969';

function git(cwd: string, ...args: string[]) {
  const run = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`git ${args.join(' ')}: ${run.stderr}`);
  return run.stdout.trim();
}

/** A temporary git repository holding the deploy folder and a Dockerfile, one commit on `branch`. */
function makeRepo(branch = 'epic/robusta-v2') {
  const repo = mkdtempSync(join(tmpdir(), 'api-deploy-repo-'));
  mkdirSync(join(repo, 'apps/api'), { recursive: true });
  cpSync(DEPLOY_DIR, join(repo, 'apps/api/deploy'), {
    recursive: true,
    filter: (source) => !/\.spec\.ts$|test-support\.ts$/.test(source),
  });
  writeFileSync(join(repo, 'apps/api/Dockerfile'), 'FROM scratch\n');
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
  const result = spawnSync(
    '/bin/bash',
    [join(repo, 'apps/api/deploy/deploy.sh'), ...args],
    {
      encoding: 'utf8',
      cwd: repo,
      env: fakes.env({ DEPLOY_POLL_DELAY: '0' }),
    },
  );
  const journal = fakes
    .journal()
    .split('\n')
    .filter((l) => l !== '');
  return {
    repo,
    fakes,
    result,
    journal,
    tag: git(repo, 'rev-parse', '--short=12', 'HEAD'),
  };
}

const awsCalls = (journal: string[]) =>
  journal.filter((l) => l.startsWith('aws'));

describe('deploy.sh arguments and environment file', () => {
  it.each([[[]], [['staging']], [['recette', 'prod']], [['']]])(
    'refuses the arguments %j before any aws call',
    (args) => {
      const { result, journal } = run(args);
      expect(result.status).toBe(2);
      expect(journal).toEqual([]);
    },
  );

  it('refuses an environment whose file is missing', () => {
    const repo = makeRepo();
    spawnSync('git', ['rm', '-q', 'apps/api/deploy/env/prod.env'], {
      cwd: repo,
    });
    const { result, journal } = run(['prod'], { repo });
    expect(result.status).toBe(2);
    expect(journal).toEqual([]);
  });

  it.each([
    ['a wildcard origin', 'CORS_ORIGINS=*'],
    ['an http origin', 'CORS_ORIGINS=http://www.robusta.build'],
    ['localhost without its port', 'CORS_ORIGINS=http://localhost'],
    ['localhost with a path', 'CORS_ORIGINS=http://localhost:5173/app'],
    ['a subdomain of localhost', 'CORS_ORIGINS=http://evil.localhost:5173'],
    ['an origin with a path', 'CORS_ORIGINS=https://www.robusta.build/app'],
    [
      'an origin with a space',
      'CORS_ORIGINS=https://a.robusta.build, https://b.robusta.build',
    ],
    [
      'an empty item',
      'CORS_ORIGINS=https://a.robusta.build,,https://b.robusta.build',
    ],
    ['an unknown key', 'EXTRA=1'],
    ['a quoted value', "DOMAIN='api.recette.robusta.build'"],
    ['a bad parameter name', 'SSM_PARAMETER=robusta build'],
  ])('refuses %s in the file before any aws call', (_name, line) => {
    const repo = makeRepo();
    const file = join(repo, 'apps/api/deploy/env/recette.env');
    const keyOf = line.split('=')[0]!;
    const kept = readFileSync(file, 'utf8')
      .split('\n')
      .filter((l) => !l.startsWith(`${keyOf}=`));
    writeFileSync(file, [...kept, line, ''].join('\n'));
    git(repo, 'commit', '-q', '-am', 'bad env');
    const { result, journal } = run(['recette'], { repo });
    expect(result.status).toBe(2);
    expect(journal).toEqual([]);
  });

  it('carries the names of the recette and of the production', () => {
    const recette = readFileSync(join(DEPLOY_DIR, 'env/recette.env'), 'utf8');
    const prod = readFileSync(join(DEPLOY_DIR, 'env/prod.env'), 'utf8');
    expect(recette).toContain('MACHINE_TAG=robusta-recette-machine');
    expect(recette).toContain('SSM_PARAMETER=/robusta-build-recette/postgres');
    expect(recette).toContain('DOMAIN=api.recette.robusta.build');
    expect(recette).toContain(
      'CORS_ORIGINS=https://epic-robusta-v2--robusta-build.netlify.app,http://localhost:5173',
    );
    expect(recette).not.toContain('REQUIRED_BRANCH');
    expect(prod).toContain('MACHINE_TAG=robusta-machine');
    expect(prod).toContain('SSM_PARAMETER=/robusta-build/postgres');
    expect(prod).toContain('DOMAIN=api.robusta.build');
    expect(prod).toContain(
      'CORS_ORIGINS=https://www.robusta.build,https://robusta.build',
    );
    expect(prod).toContain('REQUIRED_BRANCH=main');
  });
});

describe('deploy.sh guards, before any build', () => {
  it.each([
    [
      'unstaged',
      (repo: string) =>
        writeFileSync(join(repo, 'apps/api/Dockerfile'), 'FROM alpine\n'),
    ],
    [
      'staged',
      (repo: string) => {
        writeFileSync(join(repo, 'apps/api/Dockerfile'), 'FROM alpine\n');
        git(repo, 'add', 'apps/api/Dockerfile');
      },
    ],
  ])(
    'refuses a %s modification of a tracked file with exit 2',
    (_name, modify) => {
      const repo = makeRepo();
      modify(repo);
      const { result, journal } = run(['recette'], { repo });
      expect(result.status).toBe(2);
      expect(journal).toEqual([]);
    },
  );

  it('lets an untracked file through', () => {
    const repo = makeRepo();
    writeFileSync(join(repo, 'notes.txt'), 'x');
    expect(run(['recette'], { repo }).result.status).toBe(0);
  });

  it('refuses prod from another branch than main, before any aws call', () => {
    const { result, journal } = run(['prod']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('main');
    expect(journal).toEqual([]);
  });

  it('refuses prod on a detached HEAD', () => {
    const repo = makeRepo('main');
    git(repo, 'checkout', '-q', '--detach');
    const { result, journal } = run(['prod'], { repo });
    expect(result.status).toBe(2);
    expect(journal).toEqual([]);
  });

  it('deploys the recette from a work branch', () => {
    expect(run(['recette']).result.status).toBe(0);
  });

  it('asks for aws sso login when the session is expired, with only the session call made', () => {
    const fakes = createFakes();
    fakes.put('sso.expired');
    const { result, journal } = run(['recette'], { fakes });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('aws sso login');
    expect(awsCalls(journal)).toEqual([
      'aws sts get-caller-identity --query Account --output text',
    ]);
  });

  it('refuses another account', () => {
    const fakes = createFakes();
    fakes.put('account', '111111111111\n');
    const { result, journal } = run(['recette'], { fakes });
    expect(result.status).toBe(2);
    expect(awsCalls(journal)).toHaveLength(1);
  });

  it('exits 1 when the ECR repository is absent, naming it, before any build', () => {
    const fakes = createFakes();
    fakes.put('ecr.absent');
    const { result, journal } = run(['recette'], { fakes });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('robusta-build/api');
    expect(journal.some((l) => l.startsWith('docker'))).toBe(false);
  });

  it.each([
    ['no instance', ''],
    ['two instances', 'i-0abc\ti-0def\n'],
  ])('exits 1 on %s, before any build', (_name, instances) => {
    const fakes = createFakes();
    fakes.put('instances', instances);
    const { result, journal } = run(['recette'], { fakes });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('robusta-recette-machine');
    expect(journal.some((l) => l.startsWith('docker'))).toBe(false);
    expect(journal.some((l) => l.includes('send-command'))).toBe(false);
  });

  it('runs its checks in the order of the design', () => {
    const { journal } = run(['recette']);
    const at = (needle: string) => journal.findIndex((l) => l.includes(needle));
    const order = [
      'sts get-caller-identity',
      'ecr describe-repositories',
      'ec2 describe-instances',
      'ecr describe-images',
      'buildx',
      'send-command',
    ];
    const positions = order.map(at);
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});

describe('deploy.sh image', () => {
  it('builds and pushes the commit under its 12 characters sha, and prints only that tag', () => {
    const { result, fakes, journal, tag } = run(['recette']);
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(`${tag}\n`);
    expect(tag).toHaveLength(12);
    const image = `${ACCOUNT}.dkr.ecr.eu-west-3.amazonaws.com/robusta-build/api:${tag}`;
    expect(journal).toContain(
      `docker buildx build --platform linux/arm64 --provenance=false --sbom=false -f apps/api/Dockerfile --push -t ${image} .`,
    );
    expect(fakes.has('build.context.ok')).toBe(true);
    expect(fakes.read('send-command.args')).toContain('--instance-ids i-0abc');
  });

  it('builds from a temporary export of HEAD, removed on exit', () => {
    const { fakes, repo } = run(['recette']);
    const cwd = fakes.read('build.cwd').trim();
    expect(cwd).not.toBe(repo);
    expect(existsSync(cwd)).toBe(false);
  });

  it('neither builds nor pushes when the tag is already in the ECR', () => {
    const repo = makeRepo();
    const fakes = createFakes();
    const tag = git(repo, 'rev-parse', '--short=12', 'HEAD');
    fakes.put('published', `${tag}\n`);
    const { result, journal } = run(['recette'], { repo, fakes });
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(`${tag}\n`);
    expect(journal.some((l) => l.startsWith('docker buildx'))).toBe(false);
    expect(journal.some((l) => l.includes('ssm send-command'))).toBe(true);
  });

  it('keeps going when a concurrent push published the tag first', () => {
    const fakes = createFakes();
    fakes.put('push.fail');
    fakes.put('push.race');
    const { result } = run(['recette'], { fakes });
    expect(result.status).toBe(0);
  });

  it('exits 1 when the push fails and the tag is not published', () => {
    const fakes = createFakes();
    fakes.put('push.fail');
    const { result, journal } = run(['recette'], { fakes });
    expect(result.status).toBe(1);
    expect(journal.some((l) => l.includes('send-command'))).toBe(false);
  });
});

describe('deploy.sh machine', () => {
  function decodedPayload(fakes: Fakes) {
    const args = fakes.read('send-command.args');
    const encoded = /echo ([A-Za-z0-9+/=]+) \| base64 -d \| bash/.exec(
      args,
    )![1]!;
    return Buffer.from(encoded, 'base64').toString('utf8');
  }

  it('sends one command to the resolved instance, as the base64 payload of machine.sh', () => {
    const { fakes, journal, tag } = run(['recette']);
    expect(journal.filter((l) => l.includes('ssm send-command'))).toHaveLength(
      1,
    );
    const args = fakes.read('send-command.args');
    expect(args).toContain('--instance-ids i-0abc');
    expect(args).toContain('--document-name AWS-RunShellScript');
    expect(args).toMatch(/"executionTimeout":\["\d+"\]/);
    expect(args.length).toBeLessThan(50000);
    const payload = decodedPayload(fakes);
    expect(payload).toContain(`ENVIRONMENT='recette'`);
    expect(payload).toContain(`TAG='${tag}'`);
    expect(payload).toContain(
      `SSM_PARAMETER='/robusta-build-recette/postgres'`,
    );
    expect(payload).toContain(`DOMAIN='api.recette.robusta.build'`);
    expect(payload).toContain(
      `CORS_ORIGINS='https://epic-robusta-v2--robusta-build.netlify.app,http://localhost:5173'`,
    );
    expect(payload).toContain(
      readFileSync(join(DEPLOY_DIR, 'machine.sh'), 'utf8').trimEnd(),
    );
  });

  it('names nothing of the production when deploying the recette', () => {
    const { fakes, journal } = run(['recette']);
    const seen = [...journal, decodedPayload(fakes)].join('\n');
    for (const prodName of [
      'robusta-machine',
      '/robusta-build/postgres',
      'api.robusta.build',
    ]) {
      expect(seen).not.toContain(prodName);
    }
  });

  it('never reads the parameter from the laptop', () => {
    const { journal } = run(['recette']);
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
    const { result, journal } = run(['recette'], { fakes });
    expect(result.status).toBe(0);
    expect(result.stderr).toContain('deployed zzz');
    expect(result.stderr).toContain('a warning');
    expect(result.stdout).not.toContain('deployed zzz');
    expect(
      journal.filter((l) => l.includes('get-command-invocation')).length,
    ).toBeGreaterThan(1);
  });

  it.each([
    ['Failed', 1],
    ['TimedOut', -1],
    ['Success', 3],
  ])(
    'exits 1 on status %s with code %i, the machine cause on stderr',
    (status, code) => {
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
      const { result } = run(['recette'], { fakes });
      expect(result.status).toBe(1);
      expect(result.stdout).toBe('');
      expect(result.stderr).toContain('pull: denied');
    },
  );

  it('exits 1 when send-command fails', () => {
    const fakes = createFakes();
    fakes.put('send.fail');
    const { result } = run(['recette'], { fakes });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
  });

  it('writes only the tag on stdout, in success', () => {
    const { result, tag } = run(['recette']);
    expect(result.stdout).toBe(`${tag}\n`);
    expect(result.stderr).not.toBe('');
  });
});
