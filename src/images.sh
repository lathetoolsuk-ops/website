#!/bin/sh
# Makes smaller copies of the product photos (480px and 960px wide) so phones
# and thumbnails don't download the full 2560px originals. The originals keep
# their old addresses. Needs ImageMagick. Run after adding photos, then run
# `node src/build.js` (it uses the smaller copies automatically when they exist).
cd "$(dirname "$0")/../wp-content/uploads" || exit 1
find . -type f \( -name '*.jpg' -o -name '*.jpeg' \) ! -name '*-480w.*' ! -name '*-960w.*' | while read -r f; do
  ext="${f##*.}"; base="${f%.*}"
  for w in 480 960; do
    out="$base-${w}w.$ext"
    [ -f "$out" ] || convert "$f" -auto-orient -resize "${w}x>" -strip -interlace Plane -quality 78 "$out"
  done
done
