# Story Scene Illustrations — Production Notes

## 1. Status & Quota Summary

- **Tooling:** Antigravity built-in `image-generator` subagent (`generate_image`), passing `/Users/yukai/Projects/Personal/chami-match/design/art/pilot/gemini/aya-neutral.png` via `ImagePaths` as style reference only.
- **Completed scenes:** **0 / 7**
- **Remaining scenes:** **7 / 7** (`prologue.png`, `ch1-morning-sill.png`, `ch2-botanical-glasshouse.png`, `ch3-after-rain-alley.png`, `ch4-twilight-gallery.png`, `ch5-exhibition-opening.png`, `finale.png`)
- **Quota status:** Hit `HTTP 429 RESOURCE_EXHAUSTED` on the very first call (`prologue.png`, attempt 1) — continuing the quota window exhausted during the earlier pilot (`design/art/pilot/gemini/NOTES.md`). Stopped immediately without retrying.
- **Reset time stated in error:** `4h47m15s` (observed at `2026-12-06T17:48:43Z` / `2026-12-07 01:48:43 +08:00` → resets around `2026-12-06 22:36 UTC` / `2026-12-07 06:36 +08:00`).
- **Verbatim error:**
  > `Encountered error in tool execution: image generation quota exceeded, try again later: transport error (ResourceExhausted, HTTP 429): You have exhausted your capacity on this model. Your quota will reset after 4h47m15s.: RESOURCE_EXHAUSTED (code 429): You have exhausted your capacity on this model. Your quota will reset after 4h47m15s.`

---

## 2. Scene Checklist & Attempts

| # | Target File (`design/art/scenes/`) | Chapter / Concept | Status | Aspect Ratio & Size | Attempts | No-Text / No-People Check |
| :-: | :--- | :--- | :--- | :--- | :-: | :--- |
| 1 | `prologue.png` | Prologue — Studio supply cabinet & dusty swatch book | Blocked (HTTP 429) | Requested `16:9` (no output generated) | 1 (failed: 429) | Pending generation |
| 2 | `ch1-morning-sill.png` | Ch. 1 *Morning Sill* — Value before hue | Not attempted (stopped on 429) | Planned `16:9` | 0 | Pending generation |
| 3 | `ch2-botanical-glasshouse.png` | Ch. 2 *Botanical Glasshouse* — Simultaneous contrast | Not attempted (stopped on 429) | Planned `16:9` | 0 | Pending generation |
| 4 | `ch3-after-rain-alley.png` | Ch. 3 *After-Rain Alley* — Color constancy | Not attempted (stopped on 429) | Planned `16:9` | 0 | Pending generation |
| 5 | `ch4-twilight-gallery.png` | Ch. 4 *Twilight Gallery* — Chromatic adaptation | Not attempted (stopped on 429) | Planned `16:9` | 0 | Pending generation |
| 6 | `ch5-exhibition-opening.png` | Ch. 5 *Exhibition Opening* — Memory color drift / opening wall | Not attempted (stopped on 429) | Planned `16:9` | 0 | Pending generation |
| 7 | `finale.png` | Finale — Completed swatch wall & postcard | Not attempted (stopped on 429) | Planned `16:9` | 0 | Pending generation |

---

## 3. Exact Prompt Used (Attempted)

### 1. `prologue.png` — Attempt 1 (failed with HTTP 429)

- **Parameters:** `AspectRatio: "16:9"`, `ImagePaths: ["/Users/yukai/Projects/Personal/chami-match/design/art/pilot/gemini/aya-neutral.png"]`
- **Prompt:**

> Using the reference image strictly for art style only (do NOT draw any person, girl, face, hand, or character from the reference image), create a wide horizontal storybook anime background illustration of a quiet art-academy studio wooden supply cabinet and shelves, completely empty of people. Centered in the middle horizontal band on a warm honey-brown wooden shelf, a dusty old oatmeal-linen cloth-bound swatch book is pulled halfway out and opened flat, showing cream watercolor pages filled with a neat grid of small hand-painted gouache color squares—most squares pale and faded nearly blank with age, a few still holding soft muted slate-blue, golden ochre, olive-sage, and dusty terracotta tints, with strictly blank margins and no numbers or writing. Around the shelf sit cozy studio art supplies: plain glass jars holding wooden paintbrushes, ceramic bowls, stacked unlabeled wooden paint boxes, rolled paper, and blank cloth-bound sketchbooks with completely plain unadorned spines. Soft slanting daylight streams across the wooden cabinet, illuminating delicate floating dust motes in warm calm air. Refined cel-shaded storybook anime background style matching the reference image's clean warm espresso-brown ink linework (#3B2D26), soft gouache shading, light cold-press watercolor paper grain texture, and warm harmonious studio palette. Wide 16:9 banner composition with key details comfortably inside the middle horizontal band. Strictly zero people, zero characters, zero faces, zero hands. Strictly zero text, zero letters, zero numbers, zero book titles, zero labels, zero signage, zero watermarks, zero borders.

---

## 4. Queued Prompts for Next Run (After Quota Reset)

All queued prompts below share the same reference setup (`ImagePaths: ["/Users/yukai/Projects/Personal/chami-match/design/art/pilot/gemini/aya-neutral.png"]`, `AspectRatio: "16:9"` with fallback to `"1:1"` keeping the focal subject inside the middle horizontal band).

### 2. `ch1-morning-sill.png` (*Morning Sill* — Value Before Hue)

> Using the reference image strictly for art style only (do NOT draw any person, girl, face, hand, or character from the reference image), create a wide horizontal storybook anime background illustration of a quiet fine-art studio wooden windowsill at early morning, completely empty of people. Low golden morning sunlight streams sharply from the left through multi-paned wooden studio windows, casting dramatic, crisp, high-contrast light and deep warm-cool shadow patterns across the sill and workbench to embody value before hue. Centered in the middle horizontal band on the sunlit sill: a clear glass water jar tinted faintly with brush rinse, several wooden watercolor brushes resting beside a ceramic dish, an open small cream sketchbook with soft abstract tonal pencil-and-gouache washes (no readable text or numbers), and an oatmeal-linen painter's beret draped casually over the corner of a wooden stool nearby. Subtle soft morning greenery outside the window, bathed in luminous bright highlights versus calm, deep shadowed undersides. Refined cel-shaded storybook anime background style matching the reference image's clean warm espresso-brown ink linework (#3B2D26), soft gouache shading, light cold-press watercolor paper grain texture, and warm calm studio palette. Wide 16:9 banner composition with key details inside the middle horizontal band. Strictly zero people, zero characters, zero faces, zero hands. Strictly zero text, zero letters, zero numbers, zero labels, zero signage, zero watermarks, zero borders.

### 3. `ch2-botanical-glasshouse.png` (*Botanical Glasshouse* — Simultaneous Contrast)

> Using the reference image strictly for art style only (do NOT draw any person, girl, face, hand, or character from the reference image), create a wide horizontal storybook anime background illustration of the sunlit interior of an art-academy botanical glasshouse, completely empty of people. Dappled afternoon sunlight filters through iron-framed glass panes onto lush, layered tropical and leafy potted plants in vivid, luminous leaf-greens, emerald, and sunlit chartreuse filling the surrounding background and sides. Centered in the middle horizontal band on a weathered wooden potting table in the foreground sits a simple, unglazed plain neutral-gray ceramic pot surrounded closely by vibrant green foliage so the neutral gray visually appears subtly warm and faintly rosy against the vivid green surround (illustrating simultaneous contrast). Beside the pot rest a small plain linen cloth and a wooden paintbrush. Calm, airy, warm atmosphere. Refined cel-shaded storybook anime background style matching the reference image's clean warm espresso-brown ink linework (#3B2D26), soft gouache shading, light cold-press watercolor paper grain texture, and cohesive gouache palette. Wide 16:9 banner composition with focal pot and foliage inside the middle horizontal band. Strictly zero people, zero characters, zero faces, zero hands. Strictly zero text, zero letters, zero numbers, zero plant tags, zero labels, zero signage, zero watermarks, zero borders.

### 4. `ch3-after-rain-alley.png` (*After-Rain Alley* — Color Constancy)

> Using the reference image strictly for art style only (do NOT draw any person, girl, face, hand, or character from the reference image), create a wide horizontal storybook anime background illustration of a quiet, narrow residential Taiwanese-Japanese campus side alley right after a spring rain shower, completely empty of people. Damp weathered brick walls, stone steps, wooden eaves, potted ferns along the doorway, and glistening wet stone pavement stretch gently into the distance under soft overcast post-rain light. In the lower-middle horizontal band, a wide clear rain puddle on the dark damp pavement reflects a luminous slate-blue clearing sky; the seemingly muted rainy grays of wet stone and shadowed walls subtly reveal rich cool slate-blues in the shadows and gentle warm terracotta and ochre undertones on the damp brick (illustrating color constancy). No signage, no shopboards, no house numbers, no license plates. Calm, peaceful, atmospheric. Refined cel-shaded storybook anime background style matching the reference image's clean warm espresso-brown ink linework (#3B2D26), soft gouache shading, light cold-press watercolor paper grain texture, and tasteful muted gouache palette. Wide 16:9 banner composition with puddle and alley focal depth in the middle horizontal band. Strictly zero people, zero characters, zero faces, zero hands. Strictly zero text, zero letters, zero numbers, zero street signs, zero posters, zero labels, zero watermarks, zero borders.

### 5. `ch4-twilight-gallery.png` (*Twilight Gallery* — Chromatic Adaptation)

> Using the reference image strictly for art style only (do NOT draw any person, girl, face, hand, or character from the reference image), create a wide horizontal storybook anime background illustration of a small, cozy art-academy exhibition gallery at golden hour twilight, completely empty of people. Everything in the room is bathed in rich, enveloping warm amber-gold sunset light streaming through tall windows and glowing softly from warm brass gallery lamps, turning cream walls golden-honey and nudging shadowed gray corners toward subtle cool blue-violet (illustrating chromatic adaptation). Centered in the middle horizontal band sits a worn olive-brown fabric armchair with the open oatmeal-linen cloth-bound swatch book resting gently on its seat, showing neat tiny grids of colored gouache squares on cream pages (abstract paint squares only, no text or numbers). Around the quiet room stand wooden display easels and blank empty wood picture frames leaning neatly against the warm plaster wall in preparation for an exhibition. Warm, nostalgic, tranquil atmosphere. Refined cel-shaded storybook anime background style matching the reference image's clean warm espresso-brown ink linework (#3B2D26), soft gouache shading, light cold-press watercolor paper grain texture, and rich golden-hour gouache palette. Wide 16:9 banner composition with the armchair and open swatch book inside the middle horizontal band. Strictly zero people, zero characters, zero faces, zero hands. Strictly zero text, zero letters, zero numbers, zero placards, zero labels, zero signage, zero watermarks, zero borders.

### 6. `ch5-exhibition-opening.png` (*Exhibition Opening*)

> Using the reference image strictly for art style only (do NOT draw any person, girl, face, hand, or character from the reference image), create a wide horizontal storybook anime background illustration of a bright, welcoming small art-academy gallery on spring exhibition opening day, completely empty of people. Stretching across the middle horizontal band is a long warm off-white plaster gallery wall displaying a neat, harmonious horizontal grid of many small uniformly framed hand-painted gouache color swatches in subtle, natural everyday hues—morning creams, soft sage greens, rain slate-blues, warm ochres, dusty rose, and twilight amber—with strictly blank cream mats and zero labels or placards. Warm gallery track lights and bright spring daylight from tall windows illuminate the wood floorboards. Near the open wooden gallery doorway on one side stands a ceramic vase of fresh spring wildflowers and soft greenery. Joyful, calm, airy, and inviting. Refined cel-shaded storybook anime background style matching the reference image's clean warm espresso-brown ink linework (#3B2D26), soft gouache shading, light cold-press watercolor paper grain texture, and balanced warm gouache palette. Wide 16:9 banner composition with the framed swatch grid centered in the middle horizontal band. Strictly zero people, zero characters, zero faces, zero hands. Strictly zero text, zero letters, zero numbers, zero gallery signs, zero posters, zero labels, zero watermarks, zero borders.

### 7. `finale.png` (*Finale*)

> Using the reference image strictly for art style only (do NOT draw any person, girl, face, hand, or character from the reference image), create a wide horizontal storybook anime background illustration looking from the open wooden doorway into the warm, peaceful art-academy gallery in soft late-afternoon golden light, completely empty of people. Across the sunlit background wall stretches the completed grid of small framed everyday gouache color swatches glowing gently in slanting afternoon beams. Centered in the lower-middle foreground on a small warm wooden entryway table rests a single thick cream watercolor postcard decorated only with a tiny neat grid of soft abstract color squares and a small gold star motif (strictly zero text, zero letters, zero numbers), beside a small ceramic bud vase with a single sprig of spring blossoms. The whole scene conveys the quiet, glowing satisfaction of a finished, heartfelt studio project. Refined cel-shaded storybook anime background style matching the reference image's clean warm espresso-brown ink linework (#3B2D26), soft gouache shading, light cold-press watercolor paper grain texture, and warm luminous gouache palette. Wide 16:9 banner composition with the foreground table postcard and background swatch wall both comfortably visible inside the middle horizontal band. Strictly zero people, zero characters, zero faces, zero hands. Strictly zero text, zero letters, zero numbers, zero labels, zero signage, zero watermarks, zero borders.

---

## 5. Run 3 — Gemini API (2026-12-07)

All 7 scenes generated via the Gemini API (`gemini-3-pro-image`, 16:9, 2K) with
the section 3/4 prompts verbatim, 1 attempt each. References: `aya-neutral.png`
(style) for all; ch1–finale also got the approved prologue as a second style
reference. Downscaled to 2000×1116 PNG. No people, no glyphs. Minor: ch1's open
sketchbook has abstract line marks (not readable text); finale's postcard has
blank address lines and a gold star. ch3 reads slightly heavier/cooler in
linework, which suits the rain.
