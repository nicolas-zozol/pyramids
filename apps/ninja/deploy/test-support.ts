/**
 * Shell doubles of aws, docker, curl, flock and robusta-proxy-site for the deploy specs.
 *
 * Design: features/ninja-epic/ninja-deploy/ninja-deploy.design.md
 * Requirements: R-NINJADEPLOY-141
 */
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const COUNT = `count() { n=0; [ -f "$S/$1.n" ] && n=$(cat "$S/$1.n"); n=$((n+1)); echo $n > "$S/$1.n"; echo $n; }`;

const AWS = String.raw`#!/bin/bash
S="$FAKE_DIR"
echo "aws $*" >> "$S/journal"
${COUNT}
case "$1 $2" in
  "sts get-caller-identity")
    [ -f "$S/sso.expired" ] && { echo "Error when retrieving token from sso" >&2; exit 255; }
    if [ -f "$S/account" ]; then cat "$S/account"; else echo 869935097969; fi ;;
  "ecr describe-repositories")
    [ -f "$S/ecr.absent" ] && { echo "RepositoryNotFoundException" >&2; exit 254; }
    echo '{}' ;;
  "ecr describe-images")
    tag=$(echo "$*" | sed 's/.*imageTag=\([^ ]*\).*/\1/')
    grep -qx "$tag" "$S/published" 2>/dev/null || { echo "ImageNotFoundException" >&2; exit 254; }
    echo '{}' ;;
  "ecr get-login-password") echo token-ecr ;;
  "ec2 describe-instances")
    if [ -f "$S/instances" ]; then cat "$S/instances"; else echo i-0abc; fi ;;
  "ssm send-command")
    [ -f "$S/send.fail" ] && { echo "AccessDenied" >&2; exit 255; }
    echo "$*" > "$S/send-command.args"
    echo cmd-1 ;;
  "ssm get-command-invocation")
    n=$(count invocation)
    if [ "$n" -eq 1 ]; then echo "InvocationDoesNotExist" >&2; exit 254; fi
    if [ -f "$S/invocation.json" ]; then cat "$S/invocation.json"; else
      echo '{"Status":"Success","ResponseCode":0,"StandardOutputContent":"deployed x\n","StandardErrorContent":""}'
    fi ;;
  "ssm get-parameter")
    case "$*" in
      *ninja-auth*)
        [ -f "$S/auth.fail" ] && { echo "ParameterNotFound" >&2; exit 254; }
        cat "$S/auth-param.json" ;;
      *)
        [ -f "$S/ssm.fail" ] && { echo "ParameterNotFound" >&2; exit 254; }
        cat "$S/param.json" ;;
    esac ;;
  *) echo "unexpected aws $*" >&2; exit 99 ;;
esac
`;

const DOCKER = String.raw`#!/bin/bash
S="$FAKE_DIR"
echo "docker $*" >> "$S/journal"
case "$1" in
  login)
    cat > /dev/null
    [ -f "$S/login.fail" ] && { echo "login denied" >&2; exit 1; }
    echo "Login Succeeded" ;;
  pull)
    [ -f "$S/pull.fail" ] && { echo "pull denied" >&2; exit 1; }
    echo pulled ;;
  inspect)
    case "$*" in
      *Config.Image*)
        if [ -f "$S/previous.image" ]; then cat "$S/previous.image"; else echo "No such object: ninja" >&2; exit 1; fi ;;
      *State.Running*)
        if [ -f "$S/container.stopped" ]; then echo false; else echo true; fi ;;
    esac ;;
  rm) ;;
  run)
    echo "$DATABASE_URL" >> "$S/database-urls"
    echo "$AUTH_PASSWORD" >> "$S/auth-passwords"
    echo "$AUTH_TOKEN" >> "$S/auth-tokens"
    echo started ;;
  logs) echo "container log line" ;;
  buildx)
    tag=$(echo "$*" | sed 's/.*-t [^:]*:\([^ ]*\).*/\1/')
    pwd > "$S/build.cwd"
    [ -f apps/ninja/Dockerfile ] && touch "$S/build.context.ok"
    [ -f "$S/push.race" ] && echo "$tag" >> "$S/published"
    [ -f "$S/push.fail" ] && { echo "push failed" >&2; exit 1; }
    echo "$tag" >> "$S/published"
    echo built ;;
  *) echo "unexpected docker $*" >&2; exit 99 ;;
esac
exit 0
`;

const CURL = String.raw`#!/bin/bash
S="$FAKE_DIR"
echo "curl $*" >> "$S/journal"
case "$*" in
  *127.0.0.1:7318/api/health*)
    [ -f "$S/ready.fail" ] && exit 7
    if [ -f "$S/health.503" ]; then printf '503'; else printf '200'; fi
    exit 0 ;;
  *127.0.0.1:80/*)
    host=$(echo "$*" | sed 's/.*Host: \([^ ]*\).*/\1/')
    if [ -f "$S/redirect.none" ]; then printf '200 '; else printf '301 https://%s/' "$host"; fi ;;
esac
exit 0
`;

const FLOCK = String.raw`#!/bin/bash
echo "flock $*" >> "$FAKE_DIR/journal"
exit 0
`;

const PROXY = String.raw`#!/bin/bash
S="$FAKE_DIR"
echo "robusta-proxy-site $*" >> "$S/journal"
${COUNT}
cat > "$S/site.conf"
n=$(count proxy)
rc=0
if [ -f "$S/proxy.codes" ]; then
  rc=$(sed -n "$n"p "$S/proxy.codes")
  [ -z "$rc" ] && rc=$(tail -n 1 "$S/proxy.codes")
fi
[ "$rc" -ne 0 ] && cat "$S/proxy.stderr" >&2
exit $rc
`;

const SCRIPTS: Record<string, string> = {
  aws: AWS,
  docker: DOCKER,
  curl: CURL,
  flock: FLOCK,
  'robusta-proxy-site': PROXY,
};

export interface Fakes {
  bin: string;
  state: string;
  /** Environment for a spawned script: the doubles first on PATH. */
  env(extra?: Record<string, string>): Record<string, string>;
  /** Journal of the doubles, one line per call. */
  journal(): string;
  read(name: string): string;
  has(name: string): boolean;
  /** Writes a scenario file of the state folder. */
  put(name: string, content?: string): void;
}

/** A fresh folder of doubles; `without` leaves some tools off the PATH. */
export function createFakes(without: string[] = []): Fakes {
  const root = mkdtempSync(join(tmpdir(), 'ninja-deploy-fakes-'));
  const bin = join(root, 'bin');
  const state = join(root, 'state');
  mkdirSync(bin);
  mkdirSync(state);
  for (const [name, script] of Object.entries(SCRIPTS)) {
    if (without.includes(name)) continue;
    writeFileSync(join(bin, name), script);
    chmodSync(join(bin, name), 0o755);
  }
  writeFileSync(join(state, 'journal'), '');
  const restricted = without.some((name) => name !== 'robusta-proxy-site');
  return {
    bin,
    state,
    env: (extra = {}) => ({
      PATH: restricted ? bin : `${bin}:${process.env.PATH ?? ''}`,
      HOME: root,
      FAKE_DIR: state,
      ...extra,
    }),
    journal: () => readFileSync(join(state, 'journal'), 'utf8'),
    read: (name) => readFileSync(join(state, name), 'utf8'),
    has: (name) => existsSync(join(state, name)),
    put: (name, content = '') => writeFileSync(join(state, name), content),
  };
}
