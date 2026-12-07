# Story art v2 — Japanese TV-anime style (2026-12-07)

Replaces the earlier watercolor-storybook masters. The look uses thin fine lineart,
light, slightly desaturated pastel cel colors and anime eyes (`_style.txt`).
All images were made with `scripts/art/gemini-image.ts` (`gemini-3-pro-image`, 2K).

How the set was produced. Order matters, because each step anchors the next:

1. **Bold pop pilot.** `aya-neutral-bold-pilot.txt` with `_style.txt`'s
   first draft (thick outlines, saturated). The old watercolor master went in
   as the design reference and a text-only pop render as the style reference.
   Result: `design/art/pilot/pop-bold-aya-neutral.webp`. The user asked for
   thinner lines, lighter colors and a more Japanese-anime feel, so:
2. **Aya neutral.** The bold pilot was restyled with `aya-neutral.txt`, which
   locks design and framing. This image is the style anchor for everything else.
3. **Aya expressions.** `_edit-preamble.txt` + `aya-<expr>.txt`, editing the
   neutral master (single reference) so framing stays identical for swaps.
4. **Yanagi neutral.** `yanagi-neutral.txt` creates a new character, Yanagi
   Shiori (a senpai about 22, rewritten from the old male professor). Aya
   neutral is the single reference, for rendering and framing only. Her
   expressions are edits of it, as in step 3.
5. **Scenes.** `_scene.txt` (+ `scene-<name>.txt`) produced a bold pop pass from
   the old watercolor scenes, then `_restyle.txt` softened each one against the
   Aya neutral master. Scenes must stay free of people and text. The Ch2 pot
   must stay close to neutral grey, because the chapter's illusion depends on it.

A reference image pulls both design *and* rendering toward itself. To change
the style, pass a separate style reference and say which image controls what.
