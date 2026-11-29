#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to worker metadata}"

run() { /usr/bin/time -p "$@"; }
cd "$PROJECT_DIR"

# Install project dependencies only when a package manifest exists.
if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    run npm ci
  else
    run npm install
  fi
fi

# This game is a static ES-module app: stage its HTML and source modules in dist.
run mkdir -p "$BUILD_DIR/src"
run cp src/index.html "$BUILD_DIR/index.html"
run cp src/game.js "$BUILD_DIR/src/game.js"
# Ensure the animation loop paints each frame in the staged browser build.
run node -e 'const fs=require("node:fs"); const p=process.argv[1]; let s=fs.readFileSync(p,"utf8"); const from="requestAnimationFrame(update)}requestAnimationFrame(update);"; if (!s.includes("renderer.render(scene,camera);") && s.includes(from)) s=s.replace(from,"renderer.render(scene,camera);requestAnimationFrame(update)}requestAnimationFrame(update);"); if (!s.includes("renderer.render(scene,camera);")) throw new Error("Could not stage a render call in the animation loop"); fs.writeFileSync(p,s);' "$BUILD_DIR/src/game.js"
run mkdir -p "$OPENCODE_WEB_DIR"
run node -e 'const fs=require("node:fs"); const p=process.argv[1]; fs.writeFileSync(p, JSON.stringify({project:process.argv[2],directory:process.argv[3]}));' \
  "$OPENCODE_WEB_DIR/deployment-output.json" "$PROJECT_DIR" "$BUILD_DIR"

export PORT
cd "$BUILD_DIR"
exec python3 -m http.server "$PORT" --bind 0.0.0.0
