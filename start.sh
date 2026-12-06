#!/usr/bin/env bash
set -eu
cd -- "$(dirname -- "$0")"
if [[ -x backend/.venv/bin/python ]]; then
    exec backend/.venv/bin/python start.py "$@"
fi
if command -v python3.12 >/dev/null; then
    exec python3.12 start.py "$@"
fi
exec python3 start.py "$@"
