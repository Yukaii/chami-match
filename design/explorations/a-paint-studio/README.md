# Direction A — Paint Studio (暖陽畫室)

An explorable visual, interaction, sound, and mascot direction for **Chami Match**. Open [`index.html`](./index.html) directly in any modern browser to explore live 390px mobile and 1280px desktop screens, mix colors on the perception-safe neutral mat, test all 7 Web Audio studio sounds, and inspect the original mascot sheet.

---

## 1. Design Rationale

**Why "Paint Studio" fits a color-perception training game:**

1. **Intrinsic Metaphor Alignment**: Mixing HSV/RGB/OKLAB channels to match a target chip *is* gouache color mixing. Framing Chami Match as a sunlit art-school workbench turns a cold utility form into a tactile craft ritual—without inventing sci-fi or arcade metaphors that compete with color judgment.
2. **Fixes the Desktop Void**: The current app traps desktop players inside a single centered ~500px column. A Paint Studio desk naturally expands to a **3-column workbench at 1280px**:
   - **Left rail**: Studio partner (Aya), live contextual guidance, and a visible **Session Palette Strip** (past rounds pinned as mini swatch pairs instead of hidden inside a modal).
   - **Center stage**: The calibrated **Neutral Viewing Mat** + mixing sliders.
   - **Right rail**: Precision target, quick studio tools, and exhibition milestone notes.
3. **Warmth Without Visual Fatigue**: Color training requires long, focused visual sessions. Low-chroma linen, cold-press cream paper, and muted terracotta/sage create an inviting environment that feels cozy and game-like while letting the user's *target colors* remain the most chromatic thing on screen.
4. **Emotional Loop & Retention**: Turning matched swatches into pieces of Aya's spring exhibition (**《一百種日常光色》 / "100 Hues of Everyday Light"**) gives streaks and first-try matches meaningful progression beyond raw numbers.

---

## 2. Perception-Safety Architecture (Hard Requirement)

In the current UI, saturated magenta-pink (`bg-pink-600`, `#DB2777`) toolbar buttons and hearts sit directly above the color swatches. By **simultaneous contrast**, saturated magenta shifts adjacent neutral or yellow-green swatches toward green/yellow and biases human color estimation.

Direction A enforces a strict **two-zone chromatic firewall**:

| Zone | Allowed Chroma | Purpose |
| :--- | :--- | :--- |
| **Outer Studio Frame** (desk linen, paper cards, side rails, top nav, mascot, CTAs) | Low-to-moderate warm studio hues (`#F2EBE0`, `#A64D2F`, `#43614B`) | Personality, warmth, narrative, affordances |
| **Neutral Viewing Mat** (the container holding Target & Guess swatches) | **Strictly 0% chroma** (`HSL S = 0%`) | Unbiased color matching |

### How the Neutral Viewing Mat Works
- **Calibrated Achromatic Surround**: Swatches sit inside a thick recessed matboard in **Munsell ~N8.5 Light Neutral (`#D9D9D9`)**, with a single-tap toggle to **Munsell N5 Mid Neutral (`#808080`)**—mirroring professional Munsell/Pantone viewing booths so players matching very light pastel colors can switch to N5 mid-gray for clean contrast.
- **Spatial Isolation Buffer**: Minimum `20px` neutral gray margin on mobile (`24px–28px` on desktop) separates swatches from the outer studio frame. No warm paper borders, terracotta accents, or mascot graphics touch the swatches.
- **High-Contrast Achromatic Labels**: Swatch tags (`正確顏色` / `你的選擇`, hex/HSV readouts, Δ badge) sit inside neutral `#EFEFEF` pills with `#2B2B2B` graphite text (**12.1:1 contrast**), staying fully readable on both N8 and N5 mats.
- **Eye-Safe Error Feedback**: On a miss, the UI **never flashes bright red** inside or next to the mat (which would disrupt retinal chromatic adaptation). Instead, it displays a compact graphite `Δ` badge, a gentle outer-card shake, and a soft paper-crumple sound.
- **Cross-Mode Compatibility**:
  - *Standard / Recall / Relative*: Swatches live directly inside the Neutral Viewing Mat.
  - *Contextual*: The intentional distracting surround sits *inside* the mat with an explicit "Contextual Illusion Zone" caption so the player understands the surround is part of the puzzle.
  - *Image*: The target photo is matted on N8/N5 gray like a gallery print, with color option chips arrayed cleanly along the neutral bottom edge.

---

## 3. Design Tokens

### Color Palette & WCAG AA Verification

| Token | Hex | Usage | Contrast Check |
| :--- | :--- | :--- | :--- |
| `--desk-wood` | `#E7DBC9` | Outer studio desk accents / subtle frames | Surface |
| `--desk-linen` | `#F2EBE0` | App canvas background (linen weave) | Surface |
| `--paper-cream` | `#FAF6EE` | Cold-press paper cards & panels | Surface |
| `--paper-warm` | `#F4EDE1` | Recessed card wells, secondary fills | Surface |
| `--paper-edge` | `#DFD4C3` | 1px paper card borders & dividers | Decorative |
| `--ink-primary` | `#2C2623` | Primary headings, labels, body text | **13.8:1** on `#FAF6EE` (AAA) |
| `--ink-secondary` | `#5C5149` | Descriptions, secondary labels | **7.1:1** on `#FAF6EE` (AAA) |
| `--ink-muted` | `#6E635A` | Captions, metadata | **5.4:1** on `#FAF6EE` (AA) |
| `--terracotta` | `#A64D2F` | Primary CTA (`開始`, `提交`), active border | **5.3:1** with `#FFFFFF` (AA) |
| `--terracotta-hover` | `#8F4025` | Primary CTA hover | **6.6:1** with `#FFFFFF` (AA) |
| `--sage` | `#43614B` | Secondary CTA (Challenges), portfolio fill | **6.7:1** with `#FFFFFF` (AA) |
| `--ochre` | `#9C6821` | Gold-stamp text & milestone badges | **4.8:1** on `#FAF6EE` (AA) |
| `--ochre-gold` | `#C99438` | Gold-foil stamp gradient & celebration ring | Decorative |
| `--mat-n8` | `#D9D9D9` | Default Neutral Viewing Mat (0% chroma) | **9.6:1** with `#2B2B2B` |
| `--mat-n5` | `#808080` | Mid-gray Neutral Viewing Mat (0% chroma) | Pair with `#EFEFEF` pills |
| `--mat-pill-bg` | `#EFEFEF` | Neutral label pills inside mat | **12.1:1** with `#2B2B2B` |
| `--mat-ink` | `#2B2B2B` | All text inside the Neutral Viewing Mat | AAA on pill & N8 |

### Typography Scale
- **Display / UI Headings**: `"Zen Maru Gothic", "Noto Sans TC", system-ui, sans-serif` — friendly rounded studio stroke endings that harmonize with Traditional Chinese, Japanese, and Latin copy.
- **Editorial Accent (English numerals/eyebrows)**: `"Fraunces", Georgia, serif`.
- **Body / Copy**: `"Noto Sans TC", "PingFang TC", "Hiragino Sans", system-ui, sans-serif`.
- **Color Readouts / Δ Metrics**: `"JetBrains Mono", ui-monospace, monospace` with `font-variant-numeric: tabular-nums`.
- **Scale**: Hero Title `38px / 1.1` (Mobile `26px`) · Section/Mode Title `24–26px` · Card Header `16–18px` · Body `14–15px` · Micro/Tape Labels `11–12px`.

### Radii, Spacing & Shadows
- **Radii**: Swatch chips `10px` · Buttons `12px` · Paper cards `16px` · Neutral Viewing Mat `18px` · Pills/Sliders `999px`.
- **Spacing**: `4px` base grid; card padding `16–20px` (mobile `12–16px`); mobile tap targets strictly **`≥ 44px × 44px`** (primary CTAs `50–52px` tall).
- **Shadows** (directional warm upper-left studio sunlight, tinted `#2C2623` rather than cold black):
  - Paper card: `0 2px 8px rgba(44, 38, 35, 0.08), 0 1px 2px rgba(44, 38, 35, 0.06)`
  - Tactile 3D studio button: `0 3px 0 #7A361F, 0 5px 12px rgba(44, 38, 35, 0.16)` (compresses to `1px` bottom lip on `:active`).

---

## 4. Component & Responsive Notes

- **Welcome Screen**:
  - *390px Mobile*: Compact top bar → Aya mini portfolio banner → horizontal swatch carousel with 44px prev/next buttons & dots → 52px primary Start button → 2×2 secondary studio grid (Challenges, Quick Start, Settings, About).
  - *1280px Desktop*: Left column (`330px`) Aya portrait + Ch.2 progress + recent 6-chip strip; Center (`1fr`) displays all 5 modes simultaneously as physical gouache swatch tabs above an expanded detail card; Right column (`280px`) Challenge friends leaderboard preview + Studio Shelf tools.
- **Standard Mode Gameplay**:
  - *390px Mobile*: Eliminates the current empty middle gap. Compact nav + stats → Aya mini strip with 5 clay hearts (strictly outside the mat) → Neutral Viewing Mat with N8/N5 toggle & square side-by-side swatches → HSV/RGB/OKLAB ceramic pills → 3 dynamic-gradient pigment sliders (`44px` hit height each) → full-width 50px Submit CTA.
  - *1280px Desktop*: Left rail (`278px`) live reactive Aya portrait + scrollable **Session Palette Strip**; Center (`1fr`) top wood-rail nav + clay hearts + generous Neutral Viewing Mat + mixing tray; Right rail (`252px`) precision/color-space card + quick tools + exhibition milestone note.
- **Dynamic Slider Tracks**: Unlike the current `BaseSlider.vue` where Saturation always goes `#808080 → #0000FF` regardless of hue, Paint Studio updates `S` and `V` (and `R/G/B`) track gradients live from the current mixed color—directly teaching color space intuition.

---

## 5. Motion & Game Feel Spec

All animations respect `@media (prefers-reduced-motion: reduce)` by collapsing transform motion to instant opacity/state updates (`0.01ms`).

| Interaction | Motion Behavior | Duration | Easing |
| :--- | :--- | :--- | :--- |
| **Button Press** | `translateY(2px)`, tactile 3D bottom lip collapses from `3px` → `1px` | `110ms` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| **Mode Card Select** | Lifts `translateY(-4px)`, terracotta border & warm shadow appear | `180ms` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| **Slider Drag** | Ceramic thumb scales `1 → 1.16` with soft charcoal halo; guess swatch updates smoothly (`80ms`) | `90ms` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| **Submit (Pending)** | Brief tactile press; immediate evaluation with zero artificial stall | `110ms` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| **Correct Match (First Try)** | Gold-foil stamp scales `1.6 → 0.92 → 1.0` (`rotate(-6deg)`); 16 gouache paper confetti flakes drift down (`1.5s`); Aya switches to `happy` | `380ms` stamp / `1500ms` petals | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| **Miss** | Outer Aya/status card shakes horizontally (`±6px → ±3px → 0`, neutral mat stays still!); lost heart shrinks & fades (`opacity: 0.28`) | `320ms` shake / `420ms` heart | `ease-out` / `cubic-bezier(0.22, 1, 0.36, 1)` |
| **Combo Milestone (5 / 10 / 20)** | Streak pill highlights in warm ochre-gold; portfolio progress bar smoothly fills (`360ms`) | `360ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |

---

## 6. Sound Spec (100% Web Audio API Synthesis)

Zero audio files, zero network fetches. `AudioContext` initializes lazily on the first user gesture and respects a persistent `preferences.soundMuted` toggle.

| Sound | Trigger | Web Audio Synthesis Recipe |
| :--- | :--- | :--- |
| **Brush Swish** (`畫筆輕刷`) | Slider drag (throttled `≥95ms`), mode swipe | `140ms` pink-weighted noise buffer → `BiquadFilter(bandpass, Q=1.8)` sweeping `620Hz → 1850Hz → 920Hz`, soft attack `28ms`, peak gain `0.11`. |
| **Wooden Tap** (`木盒輕敲`) | All buttons, mode selection | `Oscillator(triangle)` pitching `385Hz → 188Hz` over `48ms` (gain `0.18 → 0.001`) layered with a `20ms` bandpass noise transient at `1350Hz` (`Q=2.5`, gain `0.07`). |
| **Ceramic Clink** (`陶碟微響`) | HSV/RGB/OKLAB switch, N8/N5 mat toggle | Two pure `sine` partials at `2150Hz` (gain `0.075`, decay `95ms`) and `3290Hz` (gain `0.035`, decay `65ms`). |
| **Glass Jar Chime** (`玻璃水杯清鳴`) | Standard correct match | 4 staggered `sine` notes (`C5 523.25`, `E5 659.25`, `G5 783.99`, `D6 1174.66`, `45ms` apart) each paired with an inharmonic glass bell partial (`×2.756`, gain `0.022`, `180ms` decay). |
| **Gold Stamp Fanfare** (`金箔印章`) | First-try match | Warm wooden stamp thump (`sine 165Hz → 78Hz`, `80ms`) followed at `+60ms` by a 5-note ascending glass arpeggio (`C5 → E5 → G5 → B5 → C6`, `55ms` stagger, `520ms` decay). |
| **Paper Crumple** (`紙張輕皺`) | Miss / wrong guess | 4 micro-burst `55ms` noise grains staggered at `0 / 36 / 82 / 125ms` through `bandpass` filters (`2400 / 1750 / 2900 / 1500Hz`, `Q=2.2`) + soft warm low `triangle` drop (`235Hz → 165Hz`, `180ms`). |
| **Studio Windchime** (`畫室風鈴`) | 5 / 10 / 20 streak milestone | Brush swish lead-in + pentatonic chime cascade (`G5 → A5 → B5 → D6 → G6`, `65ms` stagger, `650ms` decay). |

---

## 7. Original Mascot & Story Hook

### Character Sheet — 林彩芽 (Lín Cǎiyá) / Aya Lin
- **Role**: Second-year Gouache & Painting student at **日和美術學院 (Hiyori Art Academy)**.
- **Personality**: Earnest, gently observant, warmly encouraging, slightly scatterbrained about paint smudges on her own cheek. Treats the player as an equal studio partner rather than a student being graded.
- **Backstory**:
  > 彩芽是日和美術學院油畫與水粉科的二年級生，正為了春季系展《一百種日常光色》收集生活中最細微的色彩切片。她有一雙敏銳的眼睛，卻總在獨自調色時陷入完美主義的猶豫，於是邀請你成為她的「畫室調色搭檔」。每當你成功還原一塊目標色票，她就會把那抹顏色拓印進作品集的色票頁裡，從清晨窗台的光影、雨後青苔到黃昏的柑橘雲霞，一點一滴拼出整場展覽。
- **Visual Traits & Palette**:
  - Warm chestnut-espresso short bob (`#5C4338`) with a signature **3-chip gouache swatch brass hair clip** (cream `#FAF6EE`, ochre `#D9A043`, slate-teal `#5C9391`).
  - Tilted **oatmeal-linen painter's beret** (`#DBD0BE`, band `#9F8C74`) with a tiny brass studio pin (`#C99D5B`).
  - Warm amber-hazel anime eyes (`#7E5533`) and one tiny accidental **slate-blue gouache dab (`#5C7F9C`)** on her left cheek.
  - Cream ribbed turtleneck (`#F6F0E5`) under a worn **olive-sage canvas apron** (`#6E806A`) with subtle ochre/coral smudges near the pocket.
- **4 Expressions** (rendered as inline SVG in `index.html`):
  1. `neutral` — Calm studio ready, wooden paintbrush resting near collar.
  2. `happy` — Curved `^ ^` smiling eyes, holding up a gold-starred matched swatch chip with warm sparkles.
  3. `surprised` — Wide startled eyes, tiny sweat drop, supportive hint when the player misses.
  4. `thinking` — Classic painter's squint to judge value, brush handle tapped to chin with mini color-dot thought bubble (active while dragging sliders).

### Exhibition Story Progression (`《一百種日常光色》`)
Every successful round stamps the matched color into Aya's portfolio sketchbook (derived directly from existing `store.history` wins—no server needed!). First-try wins earn a **Gold Foil Stamp (★)**:

| Chapter | Theme (zh-TW / EN) | Unlock Threshold | Reward / Studio Touch |
| :--- | :--- | :--- | :--- |
| **Ch. 1** | 晨光窗台 / Morning Sill | `0–9` matched swatches | Soft daylight introduction dialogue |
| **Ch. 2** | 午後植物園 / Botanical Glasshouse | `10–24` matched swatches | Botanical sketchbook header + sage tape accent |
| **Ch. 3** | 雨後巷弄 / After-Rain Alley | `25–49` matched swatches | Unlocks N5 Mid-Gray mat calibration tip from Aya |
| **Ch. 4** | 暮色畫廊 / Twilight Gallery | `50–79` matched swatches | Unlocks golden-hour studio desk warmth badge |
| **Ch. 5** | 個展開幕 / Exhibition Opening | `80–100` matched swatches | Full 100-swatch gallery wall view + shareable Curated Palette Postcard |

### Production Image-Generation Prompt
> Original anime-style game mascot character sheet of "Aya", a warm, earnest 20-year-old Japanese/Taiwanese fine-arts university student in a sunlit gouache studio. Warm chestnut-brown short bob hair with soft parted bangs; wearing a slightly tilted oatmeal-linen painter's beret (#DBD0BE) with a tiny brass pin, and a signature brass hair clip featuring three miniature square gouache paint swatch chips (cream, muted ochre, soft slate-teal). Expressive warm amber-hazel anime eyes, gentle rosy cheeks, and one tiny accidental dab of slate-blue gouache paint on her left cheek. Wearing a cream ribbed knit turtleneck (#F6F0E5) under a lived-in olive-sage canvas studio apron (#6E806A) with brass buckles, subtle muted ochre and terracotta paint smudges near the front pocket, holding a wooden round watercolor brush. Art style: refined cel-shaded storybook anime illustration with warm espresso-brown ink linework (#3B2D26), soft watercolor/gouache paper grain texture, cozy afternoon studio lighting, clean transparent or neutral warm cream background. Four bust expression panels: (1) calm gentle smile holding brush, (2) joyful curved-eye cheer holding up a gold-stamped color swatch chip, (3) cute flustered wide-eyed surprise with a tiny sweat drop, (4) thoughtful painter's squint tapping brush handle to chin. Completely original character design, no text, no watermarks, no existing franchise styles.

---

## 8. Implementation Notes (Vue 3 + Tailwind CSS 4)

The existing architecture (`Pinia` + `vue-router` file-based pages + Tailwind CSS 4 + `vue-i18n`) can adopt Direction A incrementally without breaking any persisted localStorage keys (`sessions`, `preferences`, `history`, `deviceId`, `challengeServerUrl`):

1. **Theme & Tokens (`src/style.css` / Tailwind v4 `@theme`)**:
   - Define `--color-studio-linen`, `--color-studio-paper`, `--color-studio-terracotta`, `--color-studio-sage`, `--color-mat-n8`, `--color-mat-n5` via Tailwind CSS 4 `@theme`.
   - For dark-theme users (`App.vue` currently defaults to `dark`), introduce a **"Late-Night Studio Lamp" dark variant** (warm walnut desk `#231F1D`, charcoal paper `#2D2825`, while keeping the **Neutral Viewing Mat strictly achromatic `#404040` / `#808080`**, 0% saturation).
2. **New Shared Wrapper (`src/components/NeutralViewingMat.vue`)**:
   - Wraps `<ColorBlock>` pairs in `src/pages/game.vue` (and other mode pages) with the 0%-chroma matboard, N8/N5 toggle, and high-contrast neutral labels.
   - Fix the known cold-load `/game` crash at the same time by ensuring `store.initGameMode()` / `startNewRound()` guards `store.randomColor` before mounting `ColorBlock.vue`.
3. **Desktop 3-Column Layout (`src/components/StudioWorkbench.vue`)**:
   - Responsive CSS grid (`grid-cols-1 lg:grid-cols-[278px_1fr_252px]`) wrapping gameplay pages: on mobile (`<lg`), left/right rails collapse into the compact Aya mini-strip and toolbar buttons; on desktop (`>=lg`), they expand into Aya's studio partner card, live **Session Palette Strip** (reading directly from `store.lastTriesOfEachRound`), and precision/milestone sidebar.
4. **Welcome Page (`src/pages/index.vue`)**:
   - Replace the single narrow `max-w-md` column with a responsive 3-zone grid on `lg+`. Keep `vue3-carousel` (or a lighter native CSS scroll-snap carousel) on mobile, and render all 5 `store.gameModes` as clickable swatch tabs on desktop.
5. **Upgraded `BaseSlider.vue`**:
   - Add optional `:trackGradient` prop so `src/pages/game.vue` passes live dynamic `S`/`V`/`R`/`G`/`B` gradients.
   - Increase hit wrapper to `min-h-11` (`44px`) and replace `ring-pink-400` active ring with a neutral charcoal ceramic thumb ring.
6. **Toolbar & HealthBar (`Toolbar.vue`, `HealthBar.vue`)**:
   - Swap neon `bg-pink-600` pills for neutral paper/graphite stat pills; style `PhHeart` in matte terracotta (`#B85D3B`) placed above the Neutral Viewing Mat rather than touching swatches.
7. **Audio Composable (`src/composables/useStudioAudio.ts`)**:
   - Port the `StudioAudio` Web Audio synthesizer directly into a lightweight TS composable; store `soundMuted: boolean` as a new optional field inside `store.preferences` (preserving existing keys with default `false`).
8. **Mascot & Portfolio (`src/components/AyaMascot.vue`, `src/composables/usePortfolio.ts`)**:
   - Compute Exhibition Chapter progress purely as a derived getter from `store.history` (`wasSuccess === true` count + first-try gold stamps), requiring zero schema migration!
   - Add new narrative & hint keys to all three i18n files (`en.json`, `zh-TW.json`, `ja.json`).

---

## 9. Risks, Trade-Offs & Costs

- **Art Production Cost**: While clean vector SVGs work well for an MVP, commissioning polished hand-painted anime bust illustrations (4–6 expressions, transparent PNG/WebP at 2×/3×) requires either a dedicated illustrator (~$300–$800 for a bust expression sheet) or careful curated generation + manual cleanup to guarantee character consistency across expressions.
- **Warm Light Default vs. Existing Dark Default**: `src/App.vue` currently defaults to dark mode (`localStorage.getItem("theme") || "dark"`). "Sunlit Paint Studio" shines brightest in light mode; we should either make light mode the default for new users (keeping existing users' saved preference intact) and craft a cohesive "Evening Desk Lamp" dark palette so dark-mode users aren't left with an awkward mismatch.
- **i18n Copy Maintenance**: Mascot dialogue lines, exhibition chapter titles, and directional miss hints add ~35–45 new strings that must be authored naturally in all 3 supported locales (`zh-TW`, `en`, `ja`) to keep Aya's personality consistent.
- **Scope Discipline**: Keep the Exhibition Portfolio strictly derived from existing `store.history` in v1 (progress bar + collected swatch grid + gold stamps) rather than building a complex story dialogue engine upfront.
