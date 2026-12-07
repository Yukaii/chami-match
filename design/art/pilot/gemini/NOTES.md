# Aya Mascot Image-Generation Pilot — Notes

## 1. Tooling, Model & Capabilities

- **Harness / Subagent:** Antigravity built-in `image-generator` subagent, invoking its internal `generate_image` tool.
- **Image Model Name:** Not exposed in tool declarations or responses (internal Gemini/Imagen backend behind Antigravity's `generate_image` tool).
- **Output Format & Resolution:** `generate_image` natively writes opaque `1024×1024` sRGB `.jpg` files (`AspectRatio: "1:1"`). The final assets in this directory (`aya-neutral.png` and `aya-happy.png`) were losslessly converted from those `.jpg` outputs to `1024×1024` RGB `.png` via macOS `sips` (no resizing or retouching).
- **Transparent Backgrounds:** **Not supported natively.** `generate_image` outputs opaque JPEG without an alpha channel. To avoid fake checkerboards, prompts requested a plain, flat, uniform warm cream background (`#FAF6EE`). Measured corner pixels landed around `#F5F0E2`–`#F9F4E6` (matching tightly between images, with gentle cold-press paper grain).
- **Reference-Image Editing:** **Supported**, via the `ImagePaths` parameter on `generate_image`. Passing `aya-neutral` in `ImagePaths` preserved near-pixel-level registration across edits (beret pin relocation and the full `neutral → happy` expression/prop swap).
- **Quota / Rate Limit Note:** The optional 3rd expression (`aya-surprised.png`) failed on attempt 1 with `HTTP 429 RESOURCE_EXHAUSTED` (quota reset ~4h57m) after 3 total `generate_image` calls in this session (2 for `aya-neutral`, 1 for `aya-happy`). Production generation of a 4–6 expression sheet with re-rolls should account for this per-window limit.

---

## 2. Deliverables & Attempt Counts

| File | Status | Attempts | Notes |
| :--- | :--- | :---: | :--- |
| `aya-neutral.png` | Complete (`1024×1024` PNG) | **2** | Pass 1 nailed style, face, clip, outfit, and hand, but placed the beret brass pin on the viewer's right. Pass 2 used `ImagePaths` reference editing to move the pin cleanly to the viewer's left. |
| `aya-happy.png` | Complete (`1024×1024` PNG) | **1** | Single-shot reference edit (`ImagePaths` = Pass 2 of `aya-neutral`). Clean expression swap, swatch card, and anatomy on first try. |
| `aya-surprised.png` | Skipped (optional; blocked by quota) | **1 (failed: HTTP 429)** | Attempted via `ImagePaths` from `aya-neutral`; hit `RESOURCE_EXHAUSTED` before image output. Not retried. |

---

## 3. Exact Prompts Used

### `aya-neutral.png` — Pass 1 (initial generation)

Parameters: `AspectRatio: "1:1"`, no `ImagePaths`.

> Centered chest-up bust portrait illustration of an original anime-style character, a warm and earnest 20-year-old East Asian fine-arts university student in a gentle front three-quarter view, looking warmly toward the viewer with a calm, gentle closed-mouth smile. She has a warm chestnut-brown short chin-length bob haircut with soft parted bangs and gentle framing side locks. Wearing a slightly tilted oatmeal-linen painter's beret with a slightly darker taupe band and a single tiny round brass pin on the viewer's left side of the beret. On her left side bangs (viewer's right side), she wears a brass hair clip featuring three tiny square enamel paint chips in a neat row: cream, muted golden ochre, and soft slate-teal. She has expressive warm amber-hazel anime eyes with soft light reflections, subtle rosy cheeks, and one tiny accidental dab of slate-blue paint on her left cheek (viewer's right cheek). She wears a cream ribbed knit turtleneck sweater under a lived-in olive-sage canvas studio apron with darker sage straps, small round brass buckles at the apron bib straps, a front apron pocket, and faint subtle smudges of muted ochre and terracotta paint near the pocket. With one natural, anatomically accurate five-fingered hand, she gently holds a classic round wooden watercolor paintbrush upright near her collar and chest, featuring a warm brown wooden handle, brass ferrule, and a tiny tip of slate-blue paint on the bristles. Refined cel-shaded storybook anime illustration style with clean warm espresso-brown ink linework, subtle soft gouache shading, light cold-press watercolor paper grain texture, and cozy soft afternoon studio sunlight coming from the upper-left. Completely original character design. Generous even margin on all sides around the centered bust, especially plenty of empty space above the beret and beside the shoulders for circular avatar cropping. Set against a completely plain, flat, uniform warm cream off-white background with zero background objects, zero vignettes, zero borders, zero floating shapes, and strictly no text, no letters, no numbers, no logos, no color palette bars, and no watermarks.

### `aya-neutral.png` — Pass 2 (reference edit to fix beret pin placement)

Parameters: `AspectRatio: "1:1"`, `ImagePaths: [pass-1-output]`.

> Edit this illustration to move the single tiny round brass pin on the oatmeal-linen beret from the right side of the beret to the viewer's left side of the beret (just above the taupe band on the left side), completely removing the brass pin from the right side of the beret. Keep the character's face, expression, eyes, slate-blue paint dab on her cheek, chestnut-brown bob hair, three-swatch brass hair clip on the right side bangs, cream ribbed turtleneck, olive-sage canvas apron with brass buckles and subtle paint smudges, wooden watercolor paintbrush and hand, warm espresso-brown ink linework, watercolor paper grain texture, framing, and plain flat uniform warm cream background completely unchanged.

### `aya-happy.png` — Attempt 1 (reference edit from `aya-neutral`)

Parameters: `AspectRatio: "1:1"`, `ImagePaths: [aya-neutral-pass-2]`.

> Edit this portrait illustration of Aya while keeping complete visual consistency with the reference image: preserve the exact same head scale, body position, shoulders, framing and margins, warm espresso-brown ink linework, cel-shaded gouache shading, watercolor paper grain texture, chestnut-brown short bob hair, tilted oatmeal-linen beret with taupe band and single tiny round brass pin on the viewer's left side, three-swatch brass hair clip (cream, muted ochre, soft slate-teal) on the viewer's right side bangs, tiny slate-blue paint dab on her left cheek (viewer's right cheek), cream ribbed knit turtleneck, olive-sage canvas apron with straps, brass buckles, front pocket, subtle ochre and terracotta paint smudges, and completely plain flat uniform warm cream background. Make ONLY these two changes: (1) Change her facial expression to a joyful, cheerful expression with happy closed curved smiling eyes formed by clean upturned crescent arch eyelashes, gently lifted eyebrows, warm rosy blush on her cheeks, and a bright, delighted open-mouth smile. (2) Completely remove the wooden paintbrush and replace it so her raised, anatomically accurate five-fingered hand cheerfully holds up a small thick warm-cream rectangular watercolor paper paint swatch card near her collar and cheek, gripping the bottom edge of the card naturally. On the swatch card, display only a neat hand-painted soft slate-teal gouache color rectangle patch and a small crisp gold-foil five-pointed star stamp in the upper corner of the card, with strictly blank paper elsewhere on the card and zero text, zero letters, zero numbers, zero garbled symbols, no borders, and no watermarks anywhere.

### `aya-surprised.png` — Attempt 1 (reference edit from `aya-neutral`; failed with HTTP 429)

Parameters: `AspectRatio: "1:1"`, `ImagePaths: [aya-neutral-pass-2]`.

> Edit this portrait illustration of Aya while keeping complete visual consistency with the reference image: preserve the exact same head scale, body position, shoulders, framing and margins, warm espresso-brown ink linework, cel-shaded gouache shading, watercolor paper grain texture, chestnut-brown short bob hair, tilted oatmeal-linen beret with taupe band and single tiny round brass pin on the viewer's left side, three-swatch brass hair clip (cream, muted ochre, soft slate-teal) on the viewer's right side bangs, tiny slate-blue paint dab on her left cheek (viewer's right cheek), cream ribbed knit turtleneck, olive-sage canvas apron with straps, brass buckles, front pocket, subtle ochre and terracotta paint smudges, her natural anatomically clean hand holding the classic wooden watercolor paintbrush with slate-blue paint tip near her collar, and the completely plain flat uniform warm cream background. Make ONLY these changes: (1) Change her facial expression to cute, flustered wide-eyed surprise: wide startled amber-hazel eyes opened noticeably wider than the reference with slightly smaller focused irises so more white sclera shows, high raised startled eyebrows, slightly more pronounced warm rosy blush on her cheeks, and a small cute rounded open surprised mouth. (2) Add a single clean, small, cute anime-style translucent pale-blue teardrop sweat drop near her temple on the viewer's right side, positioned near the outer edge of her hair below the three-swatch clip and clearly separate from the slate-blue paint dab on her cheek so both read distinctly. Keep zero text, zero letters, zero borders, and zero watermarks anywhere.

---

## 4. Honest Self-Assessment

### Consistency Between `aya-neutral.png` and `aya-happy.png`

- **Overall verdict:** Exceptionally high—strong enough for production UI sprite swapping. Because `aya-happy.png` was produced by editing `aya-neutral.png` directly via `ImagePaths`, the silhouette, head/shoulder placement, line weight, shading temperature, and paper grain are nearly pixel-registered. Swapping between them in a UI avatar frame will feel like a clean visual-novel expression transition without jarring layout shifts.
- **Face & character identity:** Identical jawline, ear, nose placement, blush hatch style, and warm espresso-brown linework (`#3B2D26`). The slate-blue paint dab on her left cheek (viewer's right) stays identical in position, shape, and hue.
- **Hair & beret:** Individual bang locks, highlights, bob curve, oatmeal-linen beret weave, taupe band, and viewer's-left brass pin match almost 1:1. Minor deviation from the SVG placeholder: the beret omits the tiny top stem/stalk, which reads cleanly as a classic studio beret, though worth noting if strict SVG parity matters.
- **3-chip hair clip:** Identical placement on her left bangs (viewer's right), brass frame, and exact chip order (**cream → ochre → slate-teal**) in both images.
- **Outfit & apron details:** Ribbed cream turtleneck lines, olive-sage canvas apron, front pocket seam, viewer's-right brass buckle/rivet, and even the faint ochre/terracotta paint smudges near the front pocket carried over faithfully.
- **Colors & background:** Both backgrounds sit in the same warm cream band (`~#F6F1E4`, ~3–5 RGB steps warmer than `#FAF6EE` with soft paper grain). Inside a bordered circular or rounded-square portrait container on `#FAF6EE` paper, they will blend naturally; for dark mode or floating transparent cutouts, a post-process alpha cutout will be needed (the clean dark `#3B2D26` outer contour makes automated matting straightforward).

### Artifacts, Hands & Minor Caveats

- **Hands:** Closely inspected both hands at zoomed-in crop.
  - `aya-neutral.png`: Clean five-fingered right hand gripping the wooden brush handle (index, middle, ring, and pinky clearly delineated on the front; thumb naturally behind the handle).
  - `aya-happy.png`: Clean five-fingered right hand gripping the bottom of the swatch card (index finger across the front bottom edge, middle/ring/pinky curled naturally underneath, thumb behind the card). No extra fingers, fused joints, or distorted knuckles.
- **Text / watermark artifacts:** None in either image. The swatch card in `aya-happy.png` is completely free of garbled text or pseudo-glyphs.
- **Minor prompt drift:** In `aya-happy.png`, the prompt asked for the gold star stamp in an upper corner of the swatch card, whereas the model centered the 5-pointed gold star neatly above the painted slate-teal patch. Visually this actually improves readability at small avatar sizes (48–140px), so it was kept rather than re-rolled.
- **Framing for circular/rounded-square crop:** Generous margin above the beret and on both left/right sides. The torso meets the bottom edge cleanly (standard bust crop), so circular and rounded-square masks will frame her face, beret, clip, and held prop comfortably without cutting off the beret or swatch card.
- **Missing optional expression:** `aya-surprised.png` was not produced because the 4th image-generation call hit a ~5-hour `RESOURCE_EXHAUSTED` quota cap. Generating `surprised` and `thinking` via the same `ImagePaths` workflow from `aya-neutral.png` once quota resets should achieve the same level of consistency.
