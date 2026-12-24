# D-9 美術補件提示詞包（CH4 敵人四向 sprite 與空殼君王 P2／P3 立繪）

> 給：使用者／外部生圖 AI（貼上即用）
> 狀態：**2026-12-24 已交付並接入完成**——使用者已提供 `DUSKHOLLOW_CH4_Art_Pack.zip`（4 張 P0 全數到齊：`B4_HOLLOW_SOVEREIGN_P2.png`、`B4_HOLLOW_SOVEREIGN_P3.png`、`SPR_HOLLOW_SENTINEL.png`、`SPR_ECLIPSE_ACOLYTE.png`；筆記另存 `art/incoming/CH4_notes.md`／`CH4_MANIFEST.json`）。已後製成 `public/assets/art/boss/sovereign-p2.png`／`sovereign-p3.png` 與 `public/assets/art/sprites/hollowSentinel.png`／`eclipseAcolyte.png` 並接入：`BOSS_ART_MAX_PHASE` 四隻 Boss 全 3（空殼君王 P1–P3 每階段換圖）、`ACTOR_ATLASES` 13 筆（CH1–CH4 全部敵人專屬四向 atlas）、`ENEMY_TINTS` 清空、`ENEMY_ATLAS_ALIASES` 只餘 Boss fallback。**本文件保留作規格／提示詞參考**：4 張 P0 提示詞已完成任務，除非要出 `-v2` 微調，否則不需重跑；收件與 QA 紀錄見 [`ART_ASSETS.md`](./ART_ASSETS.md) §3 與 [`HANDOFF.md`](./HANDOFF.md) §0。
> 對應進度：D-9 第四章「無光王座」＋三結局＋CH4 美術補件（2026-12-24）
> **目前遊戲已可完整玩第一～四章與三結局，所有 Boss 皆有 P1–P3 立繪、所有 CH1–CH4 敵人皆用專屬四向 sprite**。第四章的空殼君王 P1 立繪由 `art/raw/B4_HOLLOW_SOVEREIGN.png` 後製接入（`public/assets/art/boss/sovereign-p1.png`），P2／P3 由本包後製接入；三個結局插畫由 `art/raw/KEY_ENDING_{REKINDLE,SHATTER,BEAR}.png` 後製接入（`public/assets/art/endings/ending-{rekindle,shatter,bear}.jpg`）。
> 這份文件原本列出 4 張 P0（2 張敵人四向 sprite 表＋2 張 Boss P2／P3 立繪）；現已全部收件。其他仍屬可選／未來補件：結算插畫 `KEY_CHAPTER_CLEAR_CH1..3`、`SPR_DROWNED-v2`／`SPR_FURNACE_KNIGHT-v2`／`B3_REGENT_P1..P3-v2` 等 `-v2` 微調，以及 `CH4_ENEMY_SHEET`／`CH4_PROPS_SHEET` 等 raw 後製延伸。
> 相關文件：[`ART_PROMPT_PACK_D8.md`](./ART_PROMPT_PACK_D8.md)（D-8 已交付的 8 張 P0＋相同規格與共用提示詞積木）、[`ART_MISSING_BRIEF.md`](./ART_MISSING_BRIEF.md)、[`ART_ASSETS.md`](./ART_ASSETS.md)、[`HANDOFF.md`](./HANDOFF.md) §0。

---

## 0. 先讀這 6 行

1. 全部輸出 **PNG**（不要 JPG／WebP），**不要自己去背、不要裁切、不要加框、不要加字**：照規格用「平面中性灰底 `#7A7A7A`」、滿版、無格線。
2. 圖上**絕對不能有文字、字母、數字、浮水印、可讀符文、UI、簽名、格線／格框**。
3. 生 Boss 階段變體時，**請把 P1 當參考圖**（image-to-image／character reference）以保持同一角色：`B4_HOLLOW_SOVEREIGN_P2/P3.png` ← 參考 `art/raw/B4_HOLLOW_SOVEREIGN.png`（或已後製的 `public/assets/art/boss/sovereign-p1.png`）。
4. 生敵人四向表時，可附風格／比例參考：`public/assets/art/sprites/knight.png`、`archivist.png`（現有 4×4 格式）、`art/raw/CH4_ENEMY_SHEET.png`（2×2 角色插畫，不是四向表，只作風格參考）。
5. 新圖一律放 **`art/incoming/`**，檔名照下表；不要覆蓋 `art/raw/` 或 `art/incoming/` 任何現有檔；同一張要改版用 `-v2`（例：`SPR_ECLIPSE_ACOLYTE-v2.png`）。交付後在 `art/incoming/notes.md` 或另附 `D9_notes.md` 補記工具／模型／seed／參考圖。
6. 16+ 尺度：陰森、骸骨、空殼、暮蝕怪物可以；**不要**噴血、斷肢、臟器、酷刑、性化角色、真實宗教符號、任何既有作品（尤其《暗黑破壞神》系列）的角色／標誌／地名／構圖。

---

## 1. 交付清單（4 張 P0）

| 優先 | 檔名（放 `art/incoming/`） | 用途 | 規格 | 參考圖 |
|---|---|---|---|---|
| **P0-1** | `B4_HOLLOW_SOVEREIGN_P2.png` | 空殼君王 The Hollow Sovereign 第 2 階段立繪 | Boss 規格（2048×2048、灰底 `#7A7A7A`、全身置中） | `art/raw/B4_HOLLOW_SOVEREIGN.png` |
| **P0-2** | `B4_HOLLOW_SOVEREIGN_P3.png` | 空殼君王 第 3 階段立繪（最終形態） | 同上 | 同上 |
| **P0-3** | `SPR_HOLLOW_SENTINEL.png` | 空殼哨衛（CH4 錐形近戰，hp 150） | 敵人四向表規格（2048×2048、灰底、4×4） | `knight.png`、`CH4_ENEMY_SHEET.png` |
| **P0-4** | `SPR_ECLIPSE_ACOLYTE.png` | 日蝕侍僧（CH4 圓形砸地重裝，hp 250） | 同上 | `archivist.png`、`CH4_ENEMY_SHEET.png` |
| P1（可選） | `KEY_CHAPTER_CLEAR_CH1.png`、`KEY_CHAPTER_CLEAR_CH2.png`、`KEY_CHAPTER_CLEAR_CH3.png` | 章節結算插畫（16:9；目前結算視窗用 Boss 立繪頭像） | 16:9、無文字、暗調 | 該章 Boss 立繪 |
| P1（可選 `-v2`） | `SPR_DROWNED-v2.png`（背面 R3–R4 道具改回雙手大砍刀）、`SPR_FURNACE_KNIGHT-v2.png`（縮小抬腿格 r1c4／r2c4 灰影）、`B3_REGENT_P1/P2/P3-v2.png`（冠頂煙霧多留 80 px 空白） | D-8 已收件項目的品質微調 | 同原規格 | 對應 D-8 原圖 |

> **不要重生**：CH1–CH4 地圖（16 張）、`VFX_SHEET_01/02`、`ICON_SHEET_MISSING_01`、`UI_CLASS_CRESTS`、`UI_TAB_ICONS`、`NPC_HUB_SPRITES`、`SPR_*` 既有 11 張 actor atlas、`B1_BELLWARDEN_P1–P3`、`B2/B3` 的 P1–P3、`KEY_ENDING_*`、音訊 65 檔。

---

## 2. 規格

### 2.1 Boss 階段立繪（`B4_HOLLOW_SOVEREIGN_P2.png`、`B4_HOLLOW_SOVEREIGN_P3.png`）

- **尺寸／格式**：1:1、**2048×2048 PNG**。
- **背景**：平面、均勻的中性中灰 **`#7A7A7A`**（不要漸層、不要暗角、不要場景、不要地面線）。腳底可以有柔和接觸陰影（後製會把灰底與淡陰影 Key 掉）。
- **構圖**：2:1 dimetric isometric，鏡頭俯角約 30–35°、yaw 45°；**單一全身角色、完整入鏡、置中**；四周與**頭頂（含王冠火焰／煙霧）／腳底各留至少 ~90 px 淨空**（P1 raw 的底部煙霧與紫色觸鬚可保留，但不要貼到畫布邊緣）；不要有其他角色、漂浮物遮住主體輪廓。
- **角色設定（P1 基準）**：空殼君王——灰白腐朽的無光之王，尖刺狀金色王冠中央鑲著餘燼寶石，紫羅蘭色雙眼，佈滿裂紋、透出餘燼橙光的鎏金重甲，纏繞鎖鏈，褐紅色破爛披風；右手（畫面左側）按著一柄劍尖朝下的斷誓巨劍，左臂（畫面右側）化為紫羅蘭色的幽魂觸鬚。
- **階段變體**：與 P1 同一角色、同一姿勢與比例、同一鏡頭；只改階段狀態。
  - **P2（鎧甲熔盡／王冠點燃）**：王冠與眼眶燃起紫羅蘭色靈焰；胸甲與肩甲的裂紋擴大、透出更亮的橙金火光；左臂的紫羅蘭幽魂觸鬚更加洶湧翻騰（仍留在畫布內）；巨劍劍身浮現紫金符文微光；鎖鏈末端微微飄起、周圍浮現紫色餘燼與灰燼雪。
  - **P3（無光王座／日蝕降臨）**：最終狂暴形態——王冠化為金白與紫白交織的烈焰光環；甲片半熔、裂縫流出金白帶紫的熾光；左臂化為更巨大的紫白光譜觸鬚（不要超出畫布）；斷誓巨劍周圍浮著數塊蓄光的劍刃碎片；背後浮現暗紫色日蝕光環（居中、柔和、不要蓋過主體輪廓）；腳邊灰燼雪盤旋上升。

### 2.2 敵人四向 sprite 表（`SPR_HOLLOW_SENTINEL.png`、`SPR_ECLIPSE_ACOLYTE.png`）

- **尺寸／格式**：1:1、**2048×2048 PNG**。
- **背景**：平面均勻灰 **`#7A7A7A`**；格與格之間不要格線、不要畫框，保持乾淨灰底分隔。
- **版面：4×4 共 16 格（等格）**：
  - **列＝面向（由上到下）**：第 1 列 右下（front-right）、第 2 列 左下（front-left）、第 3 列 右上（back-right）、第 4 列 左上（back-left）。
  - **欄＝動作（由左到右）**：idle A、idle B、walk A、walk B。
  - 每列同一角色、全身完整、比例一致、置中不跨格，腳底有柔和接觸陰影；每列的 idle A／B 可只有極小呼吸差異，walk A／B 是左右腳交替的兩格步態。四列的道具與左右手要一致（不要出現背面時武器換手或道具變成另一件）。

---

## 3. 共用提示詞積木（生圖時整段貼）

### 3.1 STYLE DNA（每張都先貼）

```text
Premium 2.5D dark-fantasy action RPG art for an original IP, 16+ gothic tone without gore. Painterly realism with a crisp pre-rendered game-asset finish; strong readable silhouettes, believable weathered materials, refined detail, heroic proportions with slightly elongated gothic forms. Palette: midnight indigo, eclipse black, cold silver, dry gold, gloam violet, obsidian black, charred iron grey, damp moss green, aged parchment, bone ivory, tarnished brass, ember amber and pale ember gold, with muted rust-crimson as a rare accent; corruption and enemy magic are ink-black with cold violet and pale cyan-violet glints. Lighting: cold pale eclipse key light from the upper-left, soft indigo-violet ambient fill, a few dry-gold ember accents, gentle ambient occlusion, clean cool rim light, deep readable shadows, never crushed black. Materials: blackened iron, cold silver plate, riveted brass, worn leather, tattered cloth, rough stone, charred wood, soot, wax, glass, ash, drifting pale embers. Original motifs only: eclipses, cracked crowns, broken oath-rings, bells, keys, ravens, candles, thorns, falling ash. Mood: solemn, mysterious, ominous, quietly heroic. Never glossy, plastic, cartoon, anime, chibi, pixel art, flat vector, photo, neon or cyberpunk. No text, letters, numbers, logos or watermarks.
```

### 3.2 鏡頭規則

**Boss 單一立繪（每次一張）**：

```text
[ISO-ASSET / SINGLE BOSS PORTRAIT] Isolated full-body game asset on a flat uniform neutral mid-gray background (#7A7A7A), 2:1 dimetric isometric projection, fixed camera pitched down about 30 to 35 degrees and yawed 45 degrees, one single complete figure fully inside the frame and centered, generous empty gray margin of at least 90 pixels above the highest crown/flame/smoke and below the feet/tendrils, consistent scale, soft contact shadow directly beneath, no scenery, no UI, no text, nothing cropped, no ground plane, no other characters or floating objects near the frame edges.
```

**敵人四向 sprite 表（4×4）**：

```text
[ISO-ASSET / 4x4 SPRITE SHEET] Isolated game asset on a flat uniform neutral mid-gray background (#7A7A7A), 2:1 dimetric isometric projection, fixed camera pitched down about 30 to 35 degrees and yawed 45 degrees, one single character in all 16 equal cells of a 4x4 grid (no visible grid lines or borders, clean gray gutters between cells): rows top-to-bottom are facings down-right, down-left, up-right, up-left; columns left-to-right are idle A, idle B, walk A, walk B. Identical character, costume, props and scale in every cell, complete full body fully inside each cell, feet never cropped, nothing crossing cell boundaries, soft contact shadow directly beneath the feet, no scenery, no UI, no text, no numbers, no frame.
```

### 3.3 負面提示詞 `NEG-SHEET`（每張都貼）

```text
text, letters, numbers, labels, runes, captions, UI, HUD, frame, border, cell borders, grid lines, scenery, ground plane, background objects, inconsistent character design, changing costume, changing weapon hand, missing props, changing scale, missing frames, extra limbs, cropped feet, cropped head, cropped crown, overlapping cells, misaligned grid, cartoon, anime, chibi, cute, pixel art, low-poly, flat vector, glossy plastic, neon, cyberpunk, sci-fi, lens flare, heavy bloom, oversaturated colors, crushed black shadows, gore, blood spray, exposed organs, dismemberment, photo, modern clothing, existing franchise characters, distorted anatomy, blurry, low resolution, watermark, signature.
```

---

## 4. 逐張 PROMPT（整段複製貼給生圖 AI）

### 4.1 空殼君王 The Hollow Sovereign — 第 2 階段：`B4_HOLLOW_SOVEREIGN_P2.png`

> 附參考圖：`art/raw/B4_HOLLOW_SOVEREIGN.png`（或 `public/assets/art/boss/sovereign-p1.png`）。同一角色：無光之王、尖刺金冠中央餘燼寶石、紫色雙眼、裂紋透出餘燼橙光的鎏金重甲、鎖鏈、褐紅破爛披風、右手（畫面左側）按著劍尖朝下的斷誓巨劍、左臂（畫面右側）化為紫羅蘭幽魂觸鬚。
> 階段主題：王冠點燃（The crown ignites）——紫焰與裂縫升級，但仍保持 P1 的姿勢與輪廓。

```text
[STYLE DNA] + [ISO-ASSET / SINGLE BOSS PORTRAIT]

THE CHARACTER — THE HOLLOW SOVEREIGN, PHASE 2 OF 3 (same character, same pose and composition as the reference image): the ashen undead king with a jagged gold crown now wreathed in cold violet spirit-flames, the ember gem blazing white-orange, violet eyes pouring brighter light, cracked gilt plate armour splitting wider with vivid orange-gold ember light across chest, shoulders and gauntlets, heavy chains lifting slightly at the ends with violet embers drifting around them, the ribcage-like chest furnace glowing hotter, the tattered brown-red cape singed at the hem with rising ash flakes, his right hand (viewer's left) resting on the point-down broken-oath greatsword whose blade now shows faint violet-gold rune glow (abstract light only, NO readable glyphs), his left arm (viewer's right) surging with wilder violet spectral tendrils that stay inside the frame. Clearly the same figure as phase 1, only more awakened and dangerous; complete figure with generous empty gray margin of at least 90 pixels above the crown flames and below the feet and tendrils.

[NEG-SHEET]
```

### 4.2 空殼君王 — 第 3 階段：`B4_HOLLOW_SOVEREIGN_P3.png`

> 同一參考圖；階段主題：無光王座／日蝕降臨（final phase）——半熔化的金白紫最終形態；仍是同一角色、姿勢與比例。

```text
[STYLE DNA] + [ISO-ASSET / SINGLE BOSS PORTRAIT]

THE CHARACTER — THE HOLLOW SOVEREIGN, FINAL PHASE 3 OF 3 (same character, same pose and composition as the reference image): the ashen king in full eclipse ascension — the jagged crown transformed into a blazing halo of gold-white and violet-white flame, eyes blazing pale violet-white, armour plates half-molten with thick white-gold light laced with violet pouring from every crack and dripping embers at the edges, the ribcage furnace blazing blinding gold-white, heavy chains floating around his shoulders, the tattered cape whipping upward in the heat, his right hand (viewer's left) on the point-down greatsword now wreathed in violet-gold fire with four or five glowing blade shards hovering close around the blade (inside the frame), his left arm (viewer's right) dissolving into larger luminous violet-white spectral tendrils (kept well inside the frame), a dark violet eclipse halo glowing softly behind the figure without hiding the silhouette, drifting ash and violet embers spiralling up from the ground. Still unmistakably the same character, silhouette and pose; complete figure with generous empty gray margin of at least 90 pixels above the crown flames and below the feet and wisps.

[NEG-SHEET]
```

### 4.3 空殼哨衛：`SPR_HOLLOW_SENTINEL.png`

> 遊戲內定位：CH4 寂靜長堤的近戰小怪（hp 150、錐形重斬 19 傷）。目前佔位是 knight atlas 加冷銀紫 tint；新圖出來後會取代它，所以請畫成**獨立的新角色**（不要照抄既有 `SPR_KNIGHT.png` 的造型，只參考它的格式與比例；體型可比 knight 略瘦高、少一點長戟、多一點無頭守衛的冷峻感）。
> 參考：`SPR_KNIGHT.png`（格式／比例）、`art/raw/CH4_ENEMY_SHEET.png`（風格參考）。

```text
[STYLE DNA] + [ISO-ASSET / 4x4 SPRITE SHEET]

THE CHARACTER — HOLLOW SENTINEL (single character in all 16 cells, same outfit, prop and scale): a headless undead sentinel in cold silver-grey plate armour, the empty gorget ringed with a faint violet eclipse glow where a head should be, asymmetrical pauldrons with dry-gold trim, a tattered eclipse-black tabard hanging from the belt, both gauntleted hands gripping one heavy silver-grey greatsword with a simple crossguard and a faint violet seam along the fuller (always the same two-handed grip in every facing), cracked breastplate with a thin cold-violet glow in the seams, soot and pale ash dusting the greaves, soft contact shadow at the feet. A clearly original creature, distinct from CH1 knight; row 1 facing down-right, row 2 down-left, row 3 up-right, row 4 up-left; columns idle A, idle B, walk A, walk B; full body, feet visible, consistent proportions, clean gray gutters.

[NEG-SHEET]
```

### 4.4 日蝕侍僧：`SPR_ECLIPSE_ACOLYTE.png`

> 遊戲內定位：CH4 空殼大教堂的重裝法系怪（hp 250、舉起蝕火砸地，地上出現圓形紫色警示圈）。目前佔位是 knight atlas 加暮蝕紫 tint；新圖出來後會取代它。請畫成獨立的新角色（參考 `SPR_ARCHIVIST.png` 的粗壯比例與 anchor 感覺，但造型換成日蝕祭司）。

```text
[STYLE DNA] + [ISO-ASSET / 4x4 SPRITE SHEET]

THE CHARACTER — ECLIPSE ACOLYTE (single character in all 16 cells, same outfit, prop and scale): a broad-shouldered, slightly hunched undead eclipse-priest in layered midnight-indigo and eclipse-black robes with a cracked dry-gold stole, a tall miter-like hood whose inner opening is a pitch-black void with one thin crescent of pale violet-white light (no face), long sleeves with frayed ash-grey cuffs, chains of small dark-iron eclipses and bone beads hanging from the waist, both hands cradling a heavy brass-and-obsidian eclipse censer (a dark sphere ringed by a brass crescent) that glows with contained white-violet corona light at its core, pale ash drifting around the hem. A clearly original creature, distinct from CH1 knight; row 1 facing down-right, row 2 down-left, row 3 up-right, row 4 up-left; columns idle A, idle B, walk A, walk B; full body, feet visible, consistent proportions, clean gray gutters.

[NEG-SHEET]
```

---

## 5. 交付前自查清單

- [ ] 圖上沒有任何文字、字母、數字、浮水印、可讀符文、UI、框線、格線。
- [ ] 不是卡通、動漫、Q 版、像素、低多邊形、塑膠玻璃感、霓虹賽博風；不是既有作品的任何角色／標誌／場景構圖。
- [ ] Boss 立繪：2048×2048 PNG、平面灰底 `#7A7A7A`、單一全身置中、**頭頂（含火焰／煙霧）與腳底各留 ≥90 px 淨空**、與 P1 同一角色／姿勢／比例、只改階段狀態。
- [ ] 敵人四向表：2048×2048 PNG、平面灰底、4×4 等格無格線、每格同一角色全身入鏡未切邊、列順序＝右下／左下／右上／左上、欄順序＝idle A／idle B／walk A／walk B、四列道具與左右手一致、腳底柔和陰影、無場景。
- [ ] 檔名與位置正確（`art/incoming/B4_HOLLOW_SOVEREIGN_P2.png` 等 4 個檔名，大小寫完全一致）；沒覆蓋任何既有檔。
- [ ] `art/incoming/notes.md` 或 `D9_notes.md` 已記下工具、模型版本、seed、參考圖與自評不滿意處。
- [ ] 16+ 尺度：無噴血、斷肢、臟器、性化；16+ 陰森感 OK。

## 6. 交付後（專案端處理，不用你做）

1. 把 `B4_HOLLOW_SOVEREIGN_P2/P3.png` 放進 `art/incoming/` → 在 `scripts/process-incoming-art.ps1 --boss` 的 `$optBoss` 加兩行（`B4_HOLLOW_SOVEREIGN_P2.png` → `sovereign-p2.png`、`..._P3.png` → `sovereign-p3.png`，CutGreyFigure 640×640 RGBA）→ 跑 `--boss` → 把 `src/app/assets.ts::BOSS_ART_MAX_PHASE.sovereign` 改為 `3`（HUD 血條、結算視窗、戰場立繪、音樂／字幕自動吃到）。
2. 把 `SPR_HOLLOW_SENTINEL.png`、`SPR_ECLIPSE_ACOLYTE.png` 放進 `art/incoming/` → 在 `--sprites` 的 `$optSprites` 加兩行（key `hollowSentinel`／`eclipseAcolyte`，不確定角落是否有雜點時可先看 2047,2047 與 0,2047 兩角，再決定是否加 `-CleanCorners`）→ 跑 `--sprites` → 在 `src/game/render/sprites.ts::ACTOR_ATLASES` 加兩筆（anchor 依 `atlas.json`；display 建議 hollowSentinel 142、eclipseAcolyte 144，再依實機截圖微調）、從 `ENEMY_ATLAS_ALIASES` 移除 `hollowSentinel`／`eclipseAcolyte`（`sovereign` 的 boss fallback 保留）、從 `ENEMY_TINTS` 移除兩者 → 更新 `GameScene.drawOverlay` 血條高度（目前 hollowSentinel 132／eclipseAcolyte 146）與 `onEnemyHitFx` lift（hollowSentinel 128／eclipseAcolyte 138）→ `sprites.test.ts` 更新 → `visual-qa` 驗收 → commit＋push。
