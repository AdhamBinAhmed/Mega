#!/usr/bin/env bash
# Build the container image for Vercel's container runtime.
#
# The generated assets must exist in the build context before `docker build`
# runs, and they cannot be produced inside the image: the context is `mega-rs/`
# while the generators read `../app/globals.css` and `../node_modules/firebase`,
# both outside it. So they are generated here first, from the repo root.
#
#   ./mega-rs/build-image.sh [image-tag]
#
# Run from anywhere; paths are resolved relative to this script.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(cd "$here/.." && pwd)"
tag="${1:-mega-rs:latest}"

echo "==> repo root: $repo"

if [ ! -d "$repo/node_modules/firebase" ]; then
  echo "FATAL: node_modules/firebase is missing. Run 'npm install' in $repo first." >&2
  exit 1
fi

echo "==> vendoring the Firebase browser SDK (from the installed firebase package)"
node "$here/vendor-firebase.mjs"

echo "==> compiling Tailwind (using the repo's existing install)"
node "$here/build-tailwind.mjs"

# Verify before handing off, so a generator that silently produced nothing is
# caught here rather than inside the image.
for f in \
  "$here/crates/app/assets/css/tailwind.css" \
  "$here/crates/app/assets/js/firebase-app.js" \
  "$here/crates/app/assets/js/firebase-auth.js"
do
  if [ ! -s "$f" ]; then
    echo "FATAL: expected generated file is missing or empty: $f" >&2
    exit 1
  fi
  printf '    ok  %s (%s bytes)\n' "${f#"$here/"}" "$(wc -c <"$f" | tr -d ' ')"
done

if ! command -v docker >/dev/null 2>&1; then
  echo
  echo "Assets are ready, but docker is not on PATH."
  echo "Install Docker, then run:"
  echo "  docker build -f $here/Dockerfile.vercel -t $tag $here"
  exit 1
fi

echo "==> docker build -t $tag"
docker build -f "$here/Dockerfile.vercel" -t "$tag" "$here"

echo
echo "Built $tag. Smoke-test it with:"
echo "  docker run --rm -p 8080:80 \\"
echo "    -e NEXT_PUBLIC_FIREBASE_PROJECT_ID=\"\$NEXT_PUBLIC_FIREBASE_PROJECT_ID\" \\"
echo "    -e NEXT_PUBLIC_FIREBASE_API_KEY=\"\$NEXT_PUBLIC_FIREBASE_API_KEY\" \\"
echo "    $tag"
echo "then: curl -i http://localhost:8080/"
