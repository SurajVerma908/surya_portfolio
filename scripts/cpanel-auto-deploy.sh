#!/usr/bin/env bash
set -Eeuo pipefail

APP_ROOT=/home/trikabii/suryaportfolioweb
SOURCE_ROOT="$APP_ROOT/.deploy-source"
STATE_ROOT="$APP_ROOT/.deploy-state"
LOCK_FILE="$STATE_ROOT/deploy.lock"
REPOSITORY=https://github.com/SurajVerma908/surya_portfolio.git
BRANCH=main
NODE_ENV_ACTIVATE=/home/trikabii/nodevenv/suryaportfolioweb/server/22/bin/activate

mkdir -p "$STATE_ROOT"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  exit 0
fi

if [[ ! -d "$SOURCE_ROOT/.git" ]]; then
  if [[ -e "$SOURCE_ROOT" ]]; then
    printf 'Deployment source path exists but is not a Git checkout: %s\n' "$SOURCE_ROOT" >&2
    exit 1
  fi
  git clone --quiet --single-branch --branch "$BRANCH" "$REPOSITORY" "$SOURCE_ROOT"
fi

git -C "$SOURCE_ROOT" fetch --quiet origin "$BRANCH"
git -C "$SOURCE_ROOT" merge --ff-only --quiet FETCH_HEAD
target_revision=$(git -C "$SOURCE_ROOT" rev-parse HEAD)

if [[ -f "$STATE_ROOT/deployed-revision" ]] &&
  [[ "$(<"$STATE_ROOT/deployed-revision")" == "$target_revision" ]]; then
  exit 0
fi

for manifest in package.json package-lock.json; do
  if ! cmp -s "$SOURCE_ROOT/server/$manifest" "$APP_ROOT/server/$manifest"; then
    printf 'Deployment stopped: server/%s changed; update production dependencies manually first.\n' "$manifest" >&2
    exit 1
  fi
done

if [[ ! -f "$NODE_ENV_ACTIVATE" ]]; then
  printf 'Node environment activation script not found: %s\n' "$NODE_ENV_ACTIVATE" >&2
  exit 1
fi
set +u
source "$NODE_ENV_ACTIVATE"
set -u
node_bin=$(node -p 'process.execPath')
npm_cli="$(dirname "$node_bin")/npm"
if [[ ! -x "$npm_cli" ]]; then
  printf 'npm CLI was not found beside the active Node binary: %s\n' "$npm_cli" >&2
  exit 1
fi

frontend_fingerprint=$(
  sha256sum "$SOURCE_ROOT/frontend/package.json" "$SOURCE_ROOT/frontend/package-lock.json" |
    sha256sum | cut -d ' ' -f 1
)
if [[ ! -d "$SOURCE_ROOT/frontend/node_modules" ]] ||
  [[ ! -f "$STATE_ROOT/frontend-dependencies" ]] ||
  [[ "$(<"$STATE_ROOT/frontend-dependencies")" != "$frontend_fingerprint" ]]; then
  (cd "$SOURCE_ROOT/frontend" && "$npm_cli" ci --include=dev --no-audit --no-fund)
  printf '%s\n' "$frontend_fingerprint" > "$STATE_ROOT/frontend-dependencies.tmp"
  mv "$STATE_ROOT/frontend-dependencies.tmp" "$STATE_ROOT/frontend-dependencies"
fi

if [[ ! -x "$SOURCE_ROOT/frontend/node_modules/.bin/vite" ]]; then
  printf 'Frontend dependencies installed without Vite; refusing to deploy an incomplete build.\n' >&2
  exit 1
fi

(cd "$SOURCE_ROOT/frontend" &&
  RAYON_NUM_THREADS=1 VITE_SITE_URL=https://www.jayabageshwarischool.site ./node_modules/.bin/vite build)
if [[ ! -s "$SOURCE_ROOT/frontend/dist/index.html" ]]; then
  printf 'Frontend build did not produce frontend/dist/index.html.\n' >&2
  exit 1
fi

git -C "$SOURCE_ROOT" archive "$target_revision" server/src server/package.json server/package-lock.json |
  tar -xf - -C "$APP_ROOT"
mkdir -p "$APP_ROOT/frontend/dist" "$APP_ROOT/server/tmp"
cp -a "$SOURCE_ROOT/frontend/dist/." "$APP_ROOT/frontend/dist/"
printf '%s\n' "$target_revision" > "$APP_ROOT/server/tmp/restart.txt"
printf '%s\n' "$target_revision" > "$STATE_ROOT/deployed-revision.tmp"
mv "$STATE_ROOT/deployed-revision.tmp" "$STATE_ROOT/deployed-revision"
printf 'Deployed %s to %s\n' "$target_revision" "$APP_ROOT"
