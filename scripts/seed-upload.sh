#!/bin/bash
# Uploads the seed photos to R2 and loads scripts/.seed/seed.sql into D1.
# Usage: scripts/seed-upload.sh --local   (or --remote, once, on an empty database)
set -euo pipefail
target="${1:?Pass --local or --remote}"
cd "$(dirname "$0")/.."
for file in scripts/.seed/photos/p*.jpg; do
  name=$(basename "$file")
  [[ "$name" == *-original.jpg ]] && continue
  npx wrangler r2 object put "aperture-co-media/photos/$name" --file="$file" --content-type=image/jpeg "$target" >/dev/null
  echo "uploaded photos/$name"
done
npx wrangler d1 execute aperture-co "$target" --file=scripts/.seed/seed.sql
