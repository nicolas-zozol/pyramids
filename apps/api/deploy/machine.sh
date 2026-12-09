#!/usr/bin/env bash
# Package deploy of app api: replaces the api container on the machine of an environment.
# Sent by deploy.sh as the payload of one SSM send-command.
#
# Design: features/api-deploy/api-deploy.design.md
# Requirements: R-APIDEPLOY-43, R-APIDEPLOY-44, R-APIDEPLOY-45, R-APIDEPLOY-46, R-APIDEPLOY-47, R-APIDEPLOY-48, R-APIDEPLOY-61, R-APIDEPLOY-62, R-APIDEPLOY-63
set -euo pipefail

fail() { echo "$1: $2" >&2; exit 1; }

start_api() {
  docker run -d --name api --restart unless-stopped -p 127.0.0.1:7317:8080 \
    --log-opt max-size=10m --log-opt max-file=3 \
    -e DATABASE_URL -e CORS_ORIGINS -e PORT=8080 "$1" >/dev/null
}

abort_start() {
  echo "ready: $1" >&2
  docker logs --tail 50 api >&2 2>&1 || true
  docker rm -f api >/dev/null 2>&1 || true
  if [ -n "$previous" ]; then
    start_api "$previous" || echo "rollback: $previous did not restart" >&2
  fi
  exit 1
}

main() {
  exec </dev/null
  LOCK_FILE=${LOCK_FILE:-/var/lock/robusta-api-deploy.lock}
  READY_TIMEOUT=${READY_TIMEOUT:-60}
  PROXY_RETRY_DELAY=${PROXY_RETRY_DELAY:-10}
  PROXY_SITE=${PROXY_SITE:-/usr/local/bin/robusta-proxy-site}
  previous=""

  missing=""
  for tool in aws docker curl jq base64 flock; do
    command -v "$tool" >/dev/null 2>&1 || missing="$missing $tool"
  done
  [ -z "$missing" ] || fail tools "missing:$missing"
  [ -x "$PROXY_SITE" ] || fail tools "robusta-proxy-site is absent: the association robusta-$ENVIRONMENT-proxy is not applied"

  exec 9>"$LOCK_FILE"
  flock -x 9

  registry=${IMAGE%%/*}
  aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$registry" >/dev/null \
    || fail login "ECR refused the login on $registry"
  docker pull -q "$IMAGE" >/dev/null || fail pull "$IMAGE cannot be pulled"
  echo "pulled $IMAGE"

  param=$(aws ssm get-parameter --name "$SSM_PARAMETER" --with-decryption --query Parameter.Value --output text --region "$REGION") \
    || fail parameter "$SSM_PARAMETER cannot be read"
  DATABASE_URL=$(printf '%s' "$param" | jq -er 'select(all(.host, .port, .db, .user, .password; . != null and . != "")) | "postgres://\(.user | @uri):\(.password | @uri)@\(.host):\(.port)/\(.db)"' 2>/dev/null) \
    || fail parameter "$SSM_PARAMETER lacks one of host, port, db, user, password"
  unset param
  export DATABASE_URL CORS_ORIGINS

  previous=$(docker inspect --format '{{.Config.Image}}' api 2>/dev/null || true)
  docker rm -f api >/dev/null 2>&1 || true
  start_api "$IMAGE" || abort_start "docker run failed"

  waited=0
  while true; do
    [ "$(docker inspect --format '{{.State.Running}}' api 2>/dev/null)" = true ] || abort_start "the container stopped before answering"
    if curl -s -o /dev/null --max-time 2 http://127.0.0.1:7317/; then break; fi
    [ "$waited" -lt "$READY_TIMEOUT" ] || abort_start "no answer within ${READY_TIMEOUT}s"
    sleep 1
    waited=$((waited + 1))
  done
  echo "answering on 127.0.0.1:7317"

  attempts=0
  while true; do
    attempts=$((attempts + 1))
    code=0
    cause=$(printf '%s {\n\treverse_proxy 127.0.0.1:7317\n}\n' "$DOMAIN" | "$PROXY_SITE" put robusta-build 2>&1 >/dev/null) || code=$?
    [ "$code" -ne 0 ] || break
    if [ "$code" -eq 3 ] && [ "$attempts" -lt 6 ]; then
      sleep "$PROXY_RETRY_DELAY"
      continue
    fi
    fail proxy "robusta-proxy-site exited $code: $cause"
  done
  echo "site deposited for $DOMAIN"

  answer=$(curl -s -o /dev/null --max-time 5 -H "Host: $DOMAIN" -w '%{http_code} %{redirect_url}' http://127.0.0.1:80/) || answer=""
  case "$answer" in
    3??\ https://*) ;;
    *) fail redirect "Host $DOMAIN on 127.0.0.1:80 gave '${answer:-no answer}', not a redirect to https" ;;
  esac

  echo "deployed $TAG"
}

main
