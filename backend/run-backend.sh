#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ -f .env ]]; then
  export $(grep -v '^#' .env | xargs)
fi

php -S 0.0.0.0:8000 -t public