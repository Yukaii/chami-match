# Chami Match

Language: [繁體中文](README.md) | **English** | [日本語](README.ja.md)

**Chami Match** is a free, browser-based color perception and real pigment mixing training game built for artists, designers, and anyone sharpening their eye for color.

👉 **Play now: [color.yukai.dev](https://color.yukai.dev)**

---

## Game Modes

Chami Match offers 6 focused training modes, all presented on an achromatic Neutral Viewing Mat (`R = G = B`) so studio chrome never biases your color judgment:

| Mode                      | Link                                                    | What it trains                                                                                                                |
| ------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Standard Mode**         | [/game](https://color.yukai.dev/game)                   | Match target colors using **HSV**, **RGB**, or **OKLAB** sliders with configurable tolerance, B/W mode, and blind-mix toggle. |
| **Contextual Mode**       | [/context-game](https://color.yukai.dev/context-game)   | Identify the center swatch surrounded by distracting hues to overcome simultaneous contrast illusions.                        |
| **Value Difference Mode** | [/relative-game](https://color.yukai.dev/relative-game) | Estimate the brightness gap between two colors on a 1–100 scale to build strong value perception.                             |
| **Image Color Mode**      | [/image-game](https://color.yukai.dev/image-game)       | Sample and match real colors from photographs and studio scenes despite lighting shifts and color constancy.                  |
| **Recall Mode**           | [/recall-game](https://color.yukai.dev/recall-game)     | Memorize a swatch before it flips away, then select the exact match from memory to curb memory-color drift.                   |
| **Paint Mixing Mode**     | [/mix-game](https://color.yukai.dev/mix-game)           | Predict real subtractive pigment mixes (Kubelka–Munk) from paint recipes in your head, then dial in the resulting hue.        |

## Highlights

- **Swatch Book & Studio Story ([/sketchbook](https://color.yukai.dev/sketchbook))**: Collect 100 everyday swatches as you play, follow Aya and Yanagi-senpai through 5 story chapters with color-perception notes, earn painter ranks and studio stamps, complete daily 5-swatch rituals, and generate a 100-hue postcard.
- **Color Vision Accessibility**: Includes red–green color-blind-safe palettes (Protan-safe / Deutan-safe) plus a studio-wide vision simulation lens (Protanopia / Deuteranopia).
- **Friend Challenges**: Create time-limited challenges with your current settings and share a 6-character code or invite link to compete for the highest winning streak on a shared leaderboard.
- **Offline PWA**: Installable as a standalone web app with offline support; progress, history, and preferences stay locally on your device.
- **Multilingual & Themed**: Supports Traditional Chinese, Simplified Chinese, English, and Japanese, with light paper and dark desk-lamp studio themes.

## Screenshots

| Screen                | Light                                                                                                              | Dark                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Studio Home           | <img src="./docs/screenshots/en/light/mobile/welcome.png" alt="Chami Match Studio Home (Light)" width="260" />     | <img src="./docs/screenshots/en/dark/mobile/welcome.png" alt="Chami Match Studio Home (Dark)" width="260" />     |
| Standard Mode         | <img src="./docs/screenshots/en/light/mobile/game.png" alt="Standard Mode (Light)" width="260" />                  | <img src="./docs/screenshots/en/dark/mobile/game.png" alt="Standard Mode (Dark)" width="260" />                  |
| Contextual Mode       | <img src="./docs/screenshots/en/light/mobile/context-game.png" alt="Contextual Mode (Light)" width="260" />        | <img src="./docs/screenshots/en/dark/mobile/context-game.png" alt="Contextual Mode (Dark)" width="260" />        |
| Value Difference Mode | <img src="./docs/screenshots/en/light/mobile/relative-game.png" alt="Value Difference Mode (Light)" width="260" /> | <img src="./docs/screenshots/en/dark/mobile/relative-game.png" alt="Value Difference Mode (Dark)" width="260" /> |
| Image Color Mode      | <img src="./docs/screenshots/en/light/mobile/image-game.png" alt="Image Color Mode (Light)" width="260" />         | <img src="./docs/screenshots/en/dark/mobile/image-game.png" alt="Image Color Mode (Dark)" width="260" />         |
| Recall Mode           | <img src="./docs/screenshots/en/light/mobile/recall-game.png" alt="Recall Mode (Light)" width="260" />             | <img src="./docs/screenshots/en/dark/mobile/recall-game.png" alt="Recall Mode (Dark)" width="260" />             |
| Paint Mixing Mode     | <img src="./docs/screenshots/en/light/mobile/mix-game.png" alt="Paint Mixing Mode (Light)" width="260" />          | <img src="./docs/screenshots/en/dark/mobile/mix-game.png" alt="Paint Mixing Mode (Dark)" width="260" />          |
| Swatch Book           | <img src="./docs/screenshots/en/light/mobile/sketchbook.png" alt="Swatch Book (Light)" width="260" />              | <img src="./docs/screenshots/en/dark/mobile/sketchbook.png" alt="Swatch Book (Dark)" width="260" />              |

## Tech Stack

- **Frontend (root)**: Vue 3.5, TypeScript 6, Vite 8 (Rolldown), Tailwind CSS 4, Pinia, vue-router 5 (file-based routing), vue-i18n 11, `@unhead/vue`, `spectral.js` (Kubelka–Munk pigment mixing), and `vite-plugin-pwa`, deployed to Cloudflare Workers Static Assets.
- **Challenge API (`server/`)**: Hono + Zod 4 on Cloudflare Workers, backed by Cloudflare KV in production and an in-memory store for local dev and tests.

See [docs/](docs/README.md) for architecture notes and API documentation.

## Local Development

This project uses [Bun](https://bun.sh/) as its package manager, script runner, and test runner (root and `server/` are separate packages):

```sh
# Install frontend and API dependencies
bun install && bun install --cwd server

# Start the frontend dev server (http://localhost:5173)
bun run dev

# Start the optional Challenge API locally (http://localhost:8787)
bun run --cwd server dev
```

### Verification

```sh
bun run check        # Run the full CI suite (oxlint, oxfmt, build, vue-tsc, server typecheck & tests)
bun run lint:fix     # Auto-fix oxlint issues
bun run format       # Format with oxfmt
```

## Credits

This game is inspired by [color-test](https://dream7fragment.itch.io/color-test). Special thanks to [Fragment](https://www.facebook.com/Dream7Fragment) for the original idea.

## License

[MIT](LICENSE)
