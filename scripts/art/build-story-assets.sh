#!/usr/bin/env bash
# Builds the web story art in src/assets/story/ from the WebP masters in
# design/art/ (q92, generated with Gemini via scripts/art/gemini-image.ts;
# prompts in design/art/prompts-api/anime/).
# Needs ImageMagick 7 (`magick`) with WebP support. Re-run after replacing
# any master image; the outputs are committed.
set -euo pipefail
cd "$(dirname "$0")/../.."

src=design/art
out=src/assets/story
mkdir -p "$out/portraits" "$out/scenes"

# Portraits: a bust for cards (up to 168 CSS px, so 384 covers 2x) and a
# face crop for 40-56 px avatars. Crop boxes are in the 1024² masters and
# keep each character's head (and Aya's beret) centered.
bust() { magick "$1" -resize 384x384 -quality 80 "$2"; }
face() { magick "$1" -crop "$3" +repage -resize 128x128 -quality 82 "$2"; }

for e in neutral happy thinking surprised; do
  bust "$src/aya/aya-$e.webp" "$out/portraits/aya-$e.webp"
  face "$src/aya/aya-$e.webp" "$out/portraits/aya-$e-face.webp" 700x700+162+12
done
for e in neutral warm wistful; do
  bust "$src/yanagi/yanagi-$e.webp" "$out/portraits/yanagi-$e.webp"
  face "$src/yanagi/yanagi-$e.webp" "$out/portraits/yanagi-$e-face.webp" 640x640+180+10
done

# Scene banners: 1280 wide for desktop dialogs, 640 for phones.
for f in "$src"/scenes/*.webp; do
  name=$(basename "$f" .webp)
  magick "$f" -resize 1280x -quality 76 "$out/scenes/$name.webp"
  magick "$f" -resize 640x -quality 74 "$out/scenes/$name-640.webp"
done

du -sh "$out/portraits" "$out/scenes"
