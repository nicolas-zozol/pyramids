#!/usr/bin/env bash
# Package deploy of app ninja: builds the commit, pushes it to the ECR and replaces the ninja container
# of the production through one SSM send-command (machine.sh).
#
# Design: features/ninja-epic/ninja-deploy/ninja-deploy.design.md
# Requirements: R-NINJADEPLOY-01, R-NINJADEPLOY-02, R-NINJADEPLOY-03, R-NINJADEPLOY-04, R-NINJADEPLOY-05, R-NINJADEPLOY-41
set -euo pipefail

DEPLOY_DIR=$(cd "$(dirname "$0")" && pwd)
ACCOUNT=869935097969
REGION=eu-west-3
REPOSITORY=robusta-build/ninja
export AWS_PROFILE=${AWS_PROFILE:-869935097969_AdministratorAccess}
export AWS_DEFAULT_REGION=$REGION
POLL_DELAY=${DEPLOY_POLL_DELAY:-3}

log() { echo "$*" >&2; }
usage_error() { log "deploy.sh: $*"; exit 2; }
failure() { log "deploy.sh: $*"; exit 1; }

[ "$#" -eq 1 ] || usage_error "usage: deploy.sh prod"
env_name=$1
[ "$env_name" = prod ] || usage_error "unknown environment '$env_name', expected prod"
env_file="$DEPLOY_DIR/env/$env_name.env"
[ -f "$env_file" ] || usage_error "$env_file is missing"

MACHINE_TAG="" SSM_PARAMETER="" AUTH_SSM_PARAMETER="" DOMAIN="" REQUIRED_BRANCH=""
line_re='^([A-Z_]+)=(.*)$'
while IFS= read -r line || [ -n "$line" ]; do
  case "$line" in '' | '#'*) continue ;; esac
  [[ $line =~ $line_re ]] || usage_error "$env_file: '$line' is not KEY=value"
  value=${BASH_REMATCH[2]}
  case "${BASH_REMATCH[1]}" in
    MACHINE_TAG) MACHINE_TAG=$value ;;
    SSM_PARAMETER) SSM_PARAMETER=$value ;;
    AUTH_SSM_PARAMETER) AUTH_SSM_PARAMETER=$value ;;
    DOMAIN) DOMAIN=$value ;;
    REQUIRED_BRANCH) REQUIRED_BRANCH=$value ;;
    *) usage_error "$env_file: unknown key ${BASH_REMATCH[1]}" ;;
  esac
done < "$env_file"

matches() { [[ $2 =~ $1 ]]; }
host_re='([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}'
matches '^[A-Za-z0-9._-]+$' "$MACHINE_TAG" || usage_error "$env_file: invalid MACHINE_TAG"
matches '^/[A-Za-z0-9._/-]+$' "$SSM_PARAMETER" || usage_error "$env_file: invalid SSM_PARAMETER"
matches '^/[A-Za-z0-9._/-]+$' "$AUTH_SSM_PARAMETER" || usage_error "$env_file: invalid AUTH_SSM_PARAMETER"
matches "^$host_re\$" "$DOMAIN" || usage_error "$env_file: invalid DOMAIN"
matches '^[A-Za-z0-9._/-]+$' "$REQUIRED_BRANCH" || usage_error "$env_file: invalid REQUIRED_BRANCH"

repo=$(cd "$DEPLOY_DIR" && git rev-parse --show-toplevel 2>/dev/null) || usage_error "$DEPLOY_DIR is not in a git repository"
cd "$repo"
git update-index -q --refresh || true
git diff-index --quiet HEAD -- || usage_error "tracked files are modified: commit or stash them"
current_branch=$(git symbolic-ref --short -q HEAD || true)
[ "$current_branch" = "$REQUIRED_BRANCH" ] || usage_error "$env_name deploys from $REQUIRED_BRANCH only, HEAD is '${current_branch:-detached}'"

account=$(aws sts get-caller-identity --query Account --output text 2>/dev/null) \
  || usage_error "no AWS session: run aws sso login --profile $AWS_PROFILE"
[ "$account" = "$ACCOUNT" ] || usage_error "AWS account $account, expected $ACCOUNT: run aws sso login --profile $AWS_PROFILE"

aws ecr describe-repositories --repository-names "$REPOSITORY" >/dev/null 2>&1 \
  || failure "ECR repository $REPOSITORY is absent (manual step of the story)"
instances=$(aws ec2 describe-instances \
  --filters "Name=tag:Name,Values=$MACHINE_TAG" "Name=instance-state-name,Values=running" \
  --query 'Reservations[].Instances[].InstanceId' --output text) || failure "describe-instances failed"
set -- $instances
[ "$#" -eq 1 ] || failure "$# running instances tagged Name=$MACHINE_TAG, expected exactly 1"
instance_id=$1

tag=$(git rev-parse --short=12 HEAD)
registry="$ACCOUNT.dkr.ecr.$REGION.amazonaws.com"
image="$registry/$REPOSITORY:$tag"

image_published() { aws ecr describe-images --repository-name "$REPOSITORY" --image-ids "imageTag=$tag" >/dev/null 2>&1; }

if image_published; then
  log "image $tag is already in the ECR: no build"
else
  build_dir=$(mktemp -d)
  trap 'rm -rf "$build_dir"' EXIT
  git archive HEAD | tar -x -C "$build_dir"
  aws ecr get-login-password | docker login --username AWS --password-stdin "$registry" >&2 \
    || failure "docker login on $registry failed"
  if ! (cd "$build_dir" && docker buildx build --platform linux/arm64 --provenance=false --sbom=false \
    -f apps/ninja/Dockerfile --push -t "$image" . >&2); then
    image_published || failure "build or push of $image failed"
    log "push of $tag failed, but the tag is published: continuing"
  fi
fi

payload=$(
  printf "ENVIRONMENT='%s'\nIMAGE='%s'\nTAG='%s'\nREGION='%s'\nSSM_PARAMETER='%s'\nAUTH_SSM_PARAMETER='%s'\nDOMAIN='%s'\n" \
    "$env_name" "$image" "$tag" "$REGION" "$SSM_PARAMETER" "$AUTH_SSM_PARAMETER" "$DOMAIN"
  cat "$DEPLOY_DIR/machine.sh"
)
encoded=$(printf '%s' "$payload" | base64 | tr -d '\n')
parameters="{\"commands\":[\"echo $encoded | base64 -d | bash\"],\"executionTimeout\":[\"900\"]}"
log "sending $tag to $instance_id"
command_id=$(aws ssm send-command --instance-ids "$instance_id" --document-name AWS-RunShellScript \
  --parameters "$parameters" --query Command.CommandId --output text) || failure "send-command failed"

while true; do
  result=$(aws ssm get-command-invocation --command-id "$command_id" --instance-id "$instance_id" --output json 2>/dev/null) || result=""
  status=$(printf '%s' "$result" | jq -r '.Status // empty' 2>/dev/null || true)
  case "$status" in
    Success | Failed | Cancelled | TimedOut | DeliveryTimedOut | ExecutionTimedOut | Undeliverable | Terminated | InvalidPlatform | AccessDenied | LimitExceeded) break ;;
  esac
  sleep "$POLL_DELAY"
done

printf '%s' "$result" | jq -j '.StandardOutputContent // ""' >&2
printf '%s' "$result" | jq -j '.StandardErrorContent // ""' >&2
code=$(printf '%s' "$result" | jq -r '.ResponseCode // -1')
[ "$status" = Success ] && [ "$code" = 0 ] || failure "the machine reported $status, exit code $code"
printf '%s\n' "$tag"
