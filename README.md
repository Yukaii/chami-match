# Chami Match

語言：**繁體中文** | [English](README.en.md) | [日本語](README.ja.md)

**Chami Match** 是一款在瀏覽器中即可遊玩的免費色彩辨識與顏料混色訓練遊戲，專為繪師、設計師與任何想鍛鍊色感的人打造。

👉 **立即遊玩：[color.yukai.dev](https://color.yukai.dev)**

---

## 遊戲模式

Chami Match 提供 6 種循序漸進的色感訓練模式，所有色票都在純中灰無彩度（`R = G = B`）的觀色台上呈現，避免介面環境色干擾判斷：

| 模式             | 連結                                                    | 訓練重點                                                                                              |
| ---------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **標準模式**     | [/game](https://color.yukai.dev/game)                   | 使用 **HSV**、**RGB** 或 **OKLAB** 滑桿重現目標顏色；可自訂容差精度、黑白模式與盲調（關閉即時預覽）。 |
| **情境模式**     | [/context-game](https://color.yukai.dev/context-game)   | 在相近環境色的包圍下辨識中央色塊，克服「同時對比」錯覺。                                              |
| **亮度差異模式** | [/relative-game](https://color.yukai.dev/relative-game) | 估算兩個顏色之間的明度差距（1–100），鍛鍊素描明暗與對比敏感度。                                       |
| **圖片顏色模式** | [/image-game](https://color.yukai.dev/image-game)       | 從真實照片與畫室場景的標記點辨識實際色彩，訓練克服光線與色彩恆常性偏差。                              |
| **記憶模式**     | [/recall-game](https://color.yukai.dev/recall-game)     | 短暫觀察目標色票後憑記憶選回原色，減少記憶色偏移。                                                    |
| **調色模式**     | [/mix-game](https://color.yukai.dev/mix-game)           | 以真實顏料物理混色（Kubelka–Munk）為基礎，根據配方比例在腦中推算混色結果並調出對應顏色。              |

## 主要特色

- **畫室色票本與劇情（[/sketchbook](https://color.yukai.dev/sketchbook)）**：每答對一題即可收錄一塊色票，集滿 100 塊日常光色色票，與彩芽（Aya）及柳學姊一起推進 5 個畫室章節、閱讀色感筆記，解鎖畫師段位、每日 5 色練習、工作室印章與百色紀念明信片。
- **色覺友善與模擬濾鏡**：內建紅綠色覺友善配色模式（Protan-safe / Deutan-safe），並提供全畫室紅綠色盲模擬濾鏡（Protanopia / Deuteranopia）。
- **好友挑戰模式**：可依照當前設定建立限時挑戰，透過 6 碼邀請碼或邀請連結邀請朋友在共用排行榜上比拚最高連勝。
- **離線與 PWA 支援**：可安裝至桌面或手機主畫面離線遊玩；進度、紀錄與設定皆儲存在本機瀏覽器。
- **多語系介面**：支援繁體中文、簡體中文、English 與日本語，並提供淺色／深色（夜燈）畫室主題。

## 遊戲畫面

| 畫面         | 淺色模式                                                                                                       | 深色模式                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 首頁畫室     | <img src="./docs/screenshots/zh-TW/light/mobile/welcome.png" alt="Chami Match 首頁畫室（淺色）" width="260" /> | <img src="./docs/screenshots/zh-TW/dark/mobile/welcome.png" alt="Chami Match 首頁畫室（深色）" width="260" /> |
| 標準模式     | <img src="./docs/screenshots/zh-TW/light/mobile/game.png" alt="標準模式（淺色）" width="260" />                | <img src="./docs/screenshots/zh-TW/dark/mobile/game.png" alt="標準模式（深色）" width="260" />                |
| 情境模式     | <img src="./docs/screenshots/zh-TW/light/mobile/context-game.png" alt="情境模式（淺色）" width="260" />        | <img src="./docs/screenshots/zh-TW/dark/mobile/context-game.png" alt="情境模式（深色）" width="260" />        |
| 亮度差異模式 | <img src="./docs/screenshots/zh-TW/light/mobile/relative-game.png" alt="亮度差異模式（淺色）" width="260" />   | <img src="./docs/screenshots/zh-TW/dark/mobile/relative-game.png" alt="亮度差異模式（深色）" width="260" />   |
| 圖片顏色模式 | <img src="./docs/screenshots/zh-TW/light/mobile/image-game.png" alt="圖片顏色模式（淺色）" width="260" />      | <img src="./docs/screenshots/zh-TW/dark/mobile/image-game.png" alt="圖片顏色模式（深色）" width="260" />      |
| 記憶模式     | <img src="./docs/screenshots/zh-TW/light/mobile/recall-game.png" alt="記憶模式（淺色）" width="260" />         | <img src="./docs/screenshots/zh-TW/dark/mobile/recall-game.png" alt="記憶模式（深色）" width="260" />         |
| 調色模式     | <img src="./docs/screenshots/zh-TW/light/mobile/mix-game.png" alt="調色模式（淺色）" width="260" />            | <img src="./docs/screenshots/zh-TW/dark/mobile/mix-game.png" alt="調色模式（深色）" width="260" />            |
| 色票本       | <img src="./docs/screenshots/zh-TW/light/mobile/sketchbook.png" alt="色票本（淺色）" width="260" />            | <img src="./docs/screenshots/zh-TW/dark/mobile/sketchbook.png" alt="色票本（深色）" width="260" />            |

## 技術架構

- **前端（根目錄）**：Vue 3.5、TypeScript 6、Vite 8（Rolldown）、Tailwind CSS 4、Pinia、vue-router 5（檔案式路由）、vue-i18n 11、`@unhead/vue`、`spectral.js`（Kubelka–Munk 顏料混色）、`vite-plugin-pwa`，部署於 Cloudflare Workers Static Assets。
- **挑戰 API（`server/`）**：Hono + Zod 4 部署於 Cloudflare Workers，支援 Cloudflare KV（正式環境）與記憶體儲存（本機開發與測試）。

更多架構與 API 細節請參閱 [docs/](docs/README.md)。

## 本機開發

本專案使用 [Bun](https://bun.sh/) 管理套件、建置與執行測試（根目錄與 `server/` 為各自獨立的套件）：

```sh
# 安裝前端與 API 伺服器相依套件
bun install && bun install --cwd server

# 啟動前端開發伺服器（http://localhost:5173）
bun run dev

# 啟動挑戰 API 伺服器（http://localhost:8787，選用）
bun run --cwd server dev
```

### 檢查與測試

```sh
bun run check        # 執行完整 CI 檢查（lint、格式、建置、型別檢查與伺服器測試）
bun run lint:fix     # 自動修正 oxlint 問題
bun run format       # 使用 oxfmt 排版
```

## 致謝

本遊戲的原始靈感來自 [color-test](https://dream7fragment.itch.io/color-test)，特別感謝 [Fragment](https://www.facebook.com/Dream7Fragment) 的精彩創意。

## 授權條款

[MIT](LICENSE)
