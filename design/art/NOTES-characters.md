# Chami Match — Character Portrait Art Notes

## 1. Session Status & Rate Limit

- **Stopped immediately on HTTP 429 (`RESOURCE_EXHAUSTED`)** on the very first image generation attempt (`aya-thinking.png`), without retrying or sleeping.
- **Exact error:**
  > `Encountered error in tool execution: image generation quota exceeded, try again later: transport error (ResourceExhausted, HTTP 429): You have exhausted your capacity on this model. Your quota will reset after 4h47m14s.: RESOURCE_EXHAUSTED (code 429): You have exhausted your capacity on this model. Your quota will reset after 4h47m14s.`
- **Stated quota reset time:** **`4h47m14s`** (recorded at `2026-12-07 01:48:43 +08:00` / `2026-12-06T17:48:43Z`, so quota should reset around `2026-12-07 06:36 +08:00` / `2026-12-06T22:36Z`). The window appears carried over from the pilot run in `design/art/pilot/gemini/NOTES.md` (~10 minutes earlier, which reported ~4h57m).
- **Note on Yanagi reference:** `src/components/YanagiBust.vue` did not exist in this workspace checkout (`design/story/README.md` section 2 and `src/components/AyaMascot.vue` were reviewed instead).

---

## 2. Deliverables & Attempt Counts

| Priority | Target File | Status | Attempts | References Used |
| :---: | :--- | :--- | :---: | :--- |
| Copy | `design/art/aya/aya-neutral.png` | **Done** (verified byte-identical copy from pilot, `1024×1024` PNG) | 0 (copied) | Copied from `design/art/pilot/gemini/aya-neutral.png` |
| Copy | `design/art/aya/aya-happy.png` | **Done** (verified byte-identical copy from pilot, `1024×1024` PNG) | 0 (copied) | Copied from `design/art/pilot/gemini/aya-happy.png` |
| 1 | `design/art/aya/aya-thinking.png` | **Done** (`1024×1024` RGB PNG, verified) | 4 total (Run 1: 1 failed HTTP 429; Run 2: 3 attempts — v1 initial edit, v2 brush fix, v3 extra-brush removal) | `design/art/pilot/gemini/aya-neutral.png`, `design/art/pilot/gemini/aya-happy.png` (v1), then chained edits v1 → v2 → v3 |
| 2 | `design/art/aya/aya-surprised.png` | **Remaining** (blocked by HTTP 429 in Run 2) | 1 (failed: HTTP 429) | `design/art/pilot/gemini/aya-neutral.png` |
| 3 | `design/art/yanagi/yanagi-neutral.png` | **Remaining** (not attempted; stopped on 429) | 0 | — |
| 4 | `design/art/yanagi/yanagi-warm.png` | **Remaining** (not attempted; stopped on 429) | 0 | — |
| 5 | `design/art/yanagi/yanagi-wistful.png` | **Remaining** (not attempted; stopped on 429) | 0 | — |

---

## 3. Exact Prompt Sent This Session

### `design/art/aya/aya-thinking.png` — Attempt 1 (failed: HTTP 429 `RESOURCE_EXHAUSTED`)

- **Tool:** Antigravity built-in `image-generator` subagent (`generate_image`)
- **AspectRatio:** `"1:1"`
- **ImagePaths:**
  1. `/Users/yukai/Projects/Personal/chami-match/design/art/pilot/gemini/aya-neutral.png`
  2. `/Users/yukai/Projects/Personal/chami-match/design/art/pilot/gemini/aya-happy.png`
- **Prompt:**

> Edit the first reference portrait illustration of Aya (using the second reference image only to confirm matching storybook anime cel-shading style, line weight, and palette) while keeping complete visual consistency with the first reference image: preserve the exact same head scale, body position, shoulders, framing and generous margins, warm espresso-brown ink linework (#3B2D26), subtle soft gouache shading, light cold-press watercolor paper grain texture, chestnut-brown short chin-length bob hair with parted bangs, slightly tilted oatmeal-linen painter's beret with taupe band and single tiny round brass pin on the viewer's left side of the beret, three-swatch brass hair clip (cream, muted golden ochre, soft slate-teal in that exact order) on her left side bangs (viewer's right side), tiny accidental slate-blue paint dab on her left cheek (viewer's right cheek), cream ribbed knit turtleneck sweater, olive-sage canvas studio apron with straps, small round brass buckles, front pocket, subtle muted ochre and terracotta paint smudges near the pocket, and completely plain, flat, uniform warm cream off-white background (~#FAF6EE) with zero vignettes, zero borders, and zero watermarks.
>
> Make ONLY these three changes from the first reference image:
> (1) Change her facial expression to a focused, earnest painter's squint judging color value: both warm amber-hazel eyes narrowed into observant, thoughtfully squinting almond shapes (looking slightly thoughtfully as if judging light and dark tones), slightly focused asymmetric eyebrows (one gently lowered in concentration, the other softly arched), subtle rosy cheeks, and a small quiet contemplative closed mouth.
> (2) Adjust her raised, natural, anatomically accurate five-fingered hand and the classic wooden watercolor paintbrush so she gently taps the rounded wooden back end of the brush handle lightly against her chin (on the viewer's left side of her chin), gripping the wooden handle naturally with clean, properly formed five fingers, with the brass ferrule and slate-blue paint-tipped bristles pointing downward-left away from her face.
> (3) In the clean empty warm-cream margin on the upper right beside her beret and temple (viewer's right side, comfortably inside the square frame), add a tiny, neat storybook-style thought bubble: one tiny round trailing cream bubble dot leading to a small simple cream thought bubble, both drawn in the same clean warm espresso-brown ink linework, containing ONLY three tiny solid round paint dots arranged neatly inside — muted terracotta, muted golden ochre, and soft slate-teal — with strictly no text, no letters, no numbers, no punctuation, no symbols, no garbled glyphs, and no watermarks anywhere.

---

## 4. Honest Consistency Assessment

- **Completed files (`design/art/aya/aya-neutral.png`, `design/art/aya/aya-happy.png`):** Verified visually and byte-for-byte identical to the approved pilot assets in `design/art/pilot/gemini/` (`1024×1024` RGB PNG). Both share consistent warm espresso-brown linework (`#3B2D26`), cel-shaded gouache rendering with soft paper grain, flat warm cream backgrounds (`~#F6F1E4`), identical framing/head scale, viewer's-left beret pin, viewer's-right 3-chip clip (`cream → ochre → slate-teal`), viewer's-right slate-blue cheek dab, olive-sage apron with ochre/terracotta smudges, and clean five-fingered hands with zero garbled glyphs.
- **Unfinished portraits:** Because image generation quota was already exhausted from the preceding pilot session, no new portraits could be produced or visually verified in Run 1.

---

## 5. Run 2 Log (`2026-12-07 06:45–06:48 +08:00` / `2026-12-06T22:45–22:48Z`)

### Status & Rate Limit
- **Completed this run:** `design/art/aya/aya-thinking.png` (`1024×1024` 8-bit RGB PNG, losslessly converted from JPEG via `sips -s format png`).
- **Stopped immediately on HTTP 429 (`RESOURCE_EXHAUSTED`)** on the 4th `generate_image` call of this quota window (`aya-surprised.png`, Attempt 1), without retrying or sleeping.
- **Exact error:**
  > `Encountered error in tool execution: image generation quota exceeded, try again later: transport error (ResourceExhausted, HTTP 429): You have exhausted your capacity on this model. Your quota will reset after 4h47m46s.: RESOURCE_EXHAUSTED (code 429): You have exhausted your capacity on this model. Your quota will reset after 4h47m46s.`
- **Stated quota reset time:** **`4h47m46s`** (observed at `2026-12-07 06:48:11 +08:00` / `2026-12-06T22:48:11Z` → resets around `2026-12-07 11:36 +08:00` / `2026-12-07T03:36Z`). Confirmed hard quota cap is **3 `generate_image` calls per ~5-hour window**.

### Prompts, References & Attempts (Run 2)

#### `design/art/aya/aya-thinking.png` — 3 attempts in Run 2 (succeeded on v3)

1. **Run 2, Attempt 1 (`aya_thinking_1796597180680.jpg`) — Re-rolled**
   - **AspectRatio:** `"1:1"`
   - **ImagePaths:**
     1. `/Users/yukai/Projects/Personal/chami-match/design/art/pilot/gemini/aya-neutral.png`
     2. `/Users/yukai/Projects/Personal/chami-match/design/art/pilot/gemini/aya-happy.png`
   - **Prompt:** Reused verbatim from Section 3 above.
   - **Visual check:** Nailed the squinting expression, asymmetric eyebrows, registration, beret pin, 3-swatch clip, cheek dab, outfit, flat cream background, and upper-right thought bubble with terracotta/ochre/slate-teal dots. However, drew **two crossed brushes** in her hand (keeping the original upward-left brush from `aya-neutral` while adding a second stick touching her chin).

2. **Run 2, Attempt 2 (`aya_thinking_v2_1796597219780.jpg`) — Re-rolled**
   - **AspectRatio:** `"1:1"`
   - **ImagePaths:** `[".../aya_thinking_1796597180680.jpg"]` (Run 2 Attempt 1 output)
   - **Prompt:**
     > Edit this portrait illustration of Aya to fix ONLY the paintbrushes in her hand: completely remove the second crossed brush so she holds ONLY ONE single straight wooden watercolor paintbrush in her natural five-fingered hand. The single straight paintbrush runs diagonally from her chin down through her fingers toward the lower-left: the smooth tapered wooden back end of the handle gently touches her chin (just below her lower lip), her clean five-fingered hand grips the middle of the wooden handle naturally, and the brass ferrule and slate-blue paint-tipped bristles are at the bottom-left end pointing downward-left (completely removing the extra brush stick and the extra brush bristles sticking up-left). Keep her exact face, squinting expression, eyebrows, mouth, rosy cheeks, slate-blue cheek paint dab, chestnut-brown bob hair, three-swatch brass hair clip (cream, ochre, slate-teal), oatmeal-linen beret with viewer's-left brass pin, upper-right thought bubble with three colored dots (terracotta, ochre, slate-teal), cream ribbed turtleneck sweater, olive-sage canvas apron with buckles and paint smudges, warm espresso-brown ink linework (#3B2D26), paper grain texture, framing, and plain flat warm cream background completely unchanged.
   - **Visual check:** Fixed the upright brush cleanly (tapered wooden handle touching chin, ferrule + slate-blue bristles pointing downward-left), but retained the second diagonal brush (now inverted with bristles pointing down-right over the apron).

3. **Run 2, Attempt 3 (`aya_thinking_v3_1796597261170.jpg` → `design/art/aya/aya-thinking.png`) — Approved**
   - **AspectRatio:** `"1:1"`
   - **ImagePaths:** `[".../aya_thinking_v2_1796597219780.jpg"]` (Run 2 Attempt 2 output)
   - **Prompt:**
     > Edit this portrait illustration of Aya to cleanly erase and completely remove ONLY the long diagonal paintbrush that slants from the empty cream background on the upper-left across her hand down to the lower-right over her apron pocket (removing both its upper-left wooden handle sticking out into the cream background and its lower-right handle, ferrule, and bristles over her green apron). Restore the plain flat warm cream background, her cream ribbed turtleneck sleeve, olive-sage apron strap, and green apron fabric cleanly where that diagonal brush was removed. Keep the OTHER single nearly-vertical paintbrush completely intact (the one whose tapered wooden tip touches her chin and whose ferrule and slate-blue bristles point downward below her hand), held naturally by her clean five-fingered hand so she is holding ONLY that one single paintbrush. Keep her face, squinting expression, hair, beret with viewer's-left pin, three-swatch hair clip, cheek paint dab, upper-right thought bubble with three dots, outfit, linework, paper grain, framing, and flat warm cream background completely unchanged.
   - **Visual check:** Cleanly erased the extra diagonal brush with zero ghosting or line artifacts. Single upright wooden paintbrush with tapered handle end tapped to chin and slate-blue bristles pointing downward-left, clean five-fingered hand anatomy, exact registration with `aya-neutral.png` and `aya-happy.png`, viewer's-left beret pin, viewer's-right 3-chip clip (`cream → ochre → slate-teal`), viewer's-right slate-blue cheek dab, neat upper-right thought bubble with three solid dots (terracotta, ochre, slate-teal) and zero text/glyphs, plain flat warm cream background. Converted via `sips -s format png` to `1024×1024` RGB PNG.

#### `design/art/aya/aya-surprised.png` — 1 attempt in Run 2 (failed: HTTP 429 `RESOURCE_EXHAUSTED`)

1. **Run 2, Attempt 1 — Failed (HTTP 429)**
   - **AspectRatio:** `"1:1"`
   - **ImagePaths:** `["/Users/yukai/Projects/Personal/chami-match/design/art/pilot/gemini/aya-neutral.png"]`
   - **Prompt:** Reused verbatim from `design/art/pilot/gemini/NOTES.md` (`aya-surprised.png` — Attempt 1):
     > Edit this portrait illustration of Aya while keeping complete visual consistency with the reference image: preserve the exact same head scale, body position, shoulders, framing and margins, warm espresso-brown ink linework, cel-shaded gouache shading, watercolor paper grain texture, chestnut-brown short bob hair, tilted oatmeal-linen beret with taupe band and single tiny round brass pin on the viewer's left side, three-swatch brass hair clip (cream, muted ochre, soft slate-teal) on the viewer's right side bangs, tiny slate-blue paint dab on her left cheek (viewer's right cheek), cream ribbed knit turtleneck, olive-sage canvas apron with straps, brass buckles, front pocket, subtle ochre and terracotta paint smudges, her natural anatomically clean hand holding the classic wooden watercolor paintbrush with slate-blue paint tip near her collar, and the completely plain flat uniform warm cream background. Make ONLY these changes: (1) Change her facial expression to cute, flustered wide-eyed surprise: wide startled amber-hazel eyes opened noticeably wider than the reference with slightly smaller focused irises so more white sclera shows, high raised startled eyebrows, slightly more pronounced warm rosy blush on her cheeks, and a small cute rounded open surprised mouth. (2) Add a single clean, small, cute anime-style translucent pale-blue teardrop sweat drop near her temple on the viewer's right side, positioned near the outer edge of her hair below the three-swatch clip and clearly separate from the slate-blue paint dab on her cheek so both read distinctly. Keep zero text, zero letters, zero borders, and zero watermarks anywhere.

### Remaining Queue After Run 2
1. `design/art/aya/aya-surprised.png`
2. `design/art/yanagi/yanagi-neutral.png`
3. `design/art/yanagi/yanagi-warm.png`
4. `design/art/yanagi/yanagi-wistful.png`
5. All 7 scenes under `design/art/scenes/` (`prologue.png`, `ch1-morning-sill.png`, `ch2-botanical-glasshouse.png`, `ch3-after-rain-alley.png`, `ch4-twilight-gallery.png`, `ch5-exhibition-opening.png`, `finale.png`)

---

## 6. Run 3 — Gemini API (2026-12-07, replaces Antigravity)

Switched from Antigravity's `generate_image` (3 calls / ~5 h) to the Gemini API
directly: model `gemini-3-pro-image`, `responseModalities: ["IMAGE"]`,
`imageSize: "2K"`, reference images passed as `inline_data`. Outputs downscaled
to 1024² PNG. Exact prompts are in `design/art/prompts-api/`.

| File | Attempts | Reference | Notes |
| :--- | :-: | :--- | :--- |
| `aya/aya-surprised.png` | 2 | `aya-neutral.png` | #1 dropped the slate-blue cheek dab; #2 adds an explicit registration + cheek-dab clause. Framing matches neutral (beret ≈0.49 of width, eyes ≈0.40 of height). |
| `yanagi/yanagi-neutral.png` | 1 | `aya-neutral.png` (style only) | Silver swept-back hair, round brass wire glasses, silver stubble, oatmeal shirt, moss-olive cardigan (#7A6E57, matches `YanagiBust.vue`), paint-stained cuff, palette knife. |
| `yanagi/yanagi-warm.png` | 1 | `yanagi-neutral` | Crescent-eye laugh, light flush. |
| `yanagi/yanagi-wistful.png` | 1 | `yanagi-neutral` | Soft bittersweet smile, holds the plain worn linen swatch book to his chest. |
