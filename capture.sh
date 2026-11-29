#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR for screenshot output}"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the worker runtime}"

run() { /usr/bin/time -p "$@"; }
run mkdir -p "$CAPTURE_DIR"

# The runtime capture harness manages its own browser and classifies temporary
# browser/navigation infrastructure failures with exit status 75.
export CAPTURE_STRICT=1
export CAPTURE_READY_SELECTOR="body"
run node "$RUNTIME_DIR/scripts/default-capture.mjs"
