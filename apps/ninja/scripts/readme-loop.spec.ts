import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const README = readFileSync(join(import.meta.dirname, '..', 'README.md'), 'utf8');
const LOOP = /## Boucle de Claude Code[\s\S]*?```sh\n([\s\S]*?)```/.exec(README)![1]!;

/** Runs the loop of the README against a curl that answers `answers` one after the other; sleep is a no-op. */
function runLoop(answers: { code: string; body: string; transport?: boolean }[]) {
  const dir = mkdtempSync(join(tmpdir(), 'ninja-loop-'));
  const script = (name: string, content: string) => {
    writeFileSync(join(dir, name), content);
    chmodSync(join(dir, name), 0o755);
  };
  answers.forEach((answer, i) => {
    writeFileSync(join(dir, `code.${i + 1}`), answer.code);
    writeFileSync(join(dir, `body.${i + 1}`), answer.body);
    if (answer.transport) writeFileSync(join(dir, `transport.${i + 1}`), '');
  });
  script(
    'curl',
    `#!/bin/bash
echo "$*" >> "${dir}/calls"
n=$(cat "${dir}/n" 2>/dev/null || echo 0); n=$((n+1)); echo $n > "${dir}/n"
out=$(sed -n 's/.*-o \\([^ ]*\\) .*/\\1/p' <<< "$*" | head -1)
[ -f "${dir}/transport.$n" ] && exit 7
cat "${dir}/body.$n" > "$out"
cat "${dir}/code.$n"
`,
  );
  script('sleep', `#!/bin/bash\necho "sleep $*" >> "${dir}/calls"\n`);
  const run = spawnSync('/bin/bash', ['-c', LOOP], {
    encoding: 'utf8',
    env: { PATH: `${dir}:${process.env.PATH}`, NINJA_API_TOKEN: 'the-token-of-claude', NINJA_URL: 'http://ninja.test' },
  });
  return { run, calls: readFileSync(join(dir, 'calls'), 'utf8').split('\n').filter((l) => l !== '') };
}

// R-NINJADEPLOY-124
describe('the loop of Claude Code in the README', () => {
  it('sends the token of the environment as a Bearer and never writes it in the README', () => {
    const { calls } = runLoop([{ code: '200', body: '{"actions":[{"id":1}]}' }]);
    expect(calls[0]).toContain('Authorization: Bearer the-token-of-claude');
    expect(calls[0]).toContain('http://ninja.test/api/actions?after=0');
    expect(README).toContain('Authorization: Bearer $NINJA_API_TOKEN');
    expect(README).not.toContain('the-token-of-claude');
  });

  it('ends on a response that carries an action, printing it', () => {
    const { run } = runLoop([{ code: '200', body: '{"actions":[{"id":1}]}' }]);
    expect(run.status).toBe(0);
    expect(run.stdout.trim()).toBe('{"actions":[{"id":1}]}');
  });

  it('asks again, with the same after, on an empty answer, a transport error and a 5xx, waiting 2 s', () => {
    const { run, calls } = runLoop([
      { code: '200', body: '{"actions":[]}' },
      { code: '000', body: '', transport: true },
      { code: '502', body: 'bad gateway' },
      { code: '200', body: '{"actions":[{"id":9}]}' },
    ]);
    expect(run.status).toBe(0);
    expect(calls.filter((l) => l.startsWith('sleep'))).toEqual(['sleep 2', 'sleep 2']);
    const urls = calls.filter((l) => l.includes('/api/actions')).map((l) => /after=\d+/.exec(l)![0]);
    expect(urls).toEqual(['after=0', 'after=0', 'after=0', 'after=0']);
  });

  it('stops on a 401, saying so, without asking again', () => {
    const { run, calls } = runLoop([{ code: '401', body: '{"error":"unauthorized"}' }]);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('401');
    expect(calls.filter((l) => l.includes('/api/actions'))).toHaveLength(1);
  });
});
