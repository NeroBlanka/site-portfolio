#!/bin/bash
cd "$(dirname "$0")/.."
exec php -S "0.0.0.0:${PORT:-8090}" -t .
