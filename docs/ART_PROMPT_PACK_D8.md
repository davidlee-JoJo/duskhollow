# D-8 美術補件提示詞包（CH2／CH3 敵人四向 sprite 與 Boss P2／P3 立繪）

> 給：使用者／外部生圖 AI（貼上即用）
> 狀態：**2026-12-24 已交付並接入完成**——使用者已提供 `DUSKHOLLOW_D8_Art_Pack.zip`（8 張 P0 全數到齊：`B2_CURATOR_P2/P3.png`、`B3_REGENT_P2/P3.png`、`SPR_DROWNED.png`、`SPR_ARCHIVIST.png`、`SPR_SLAGHUSK.png`、`SPR_FURNACE_KNIGHT.png`），已後製成 `public/assets/art/boss/{curator,regent}-p{2,3}.png` 與 `public/assets/art/sprites/{drowned,archivist,slaghusk,furnaceKnight}.png` 並接入（`BOSS_ART_MAX_PHASE` 全 3、`ACTOR_ATLASES` 11 筆）。**本文件保留作規格／提示詞參考**：§1 的 P1（可選）與 CH4 後續補件可沿用同一套 STYLE DNA／鏡頭規則／負面詞；§4 的 8 張 P0 提示詞已完成任務，除非要出 `-v2` 修正（例：`SPR_DROWNED` R3–R4 道具連續性、`furnaceKnight` 抬腿後灰影、`B3_REGENT_P1/P2/P3` 頂端煙霧留白）否則不需重跑。收件與 QA 紀錄見 [`ART_ASSETS.md`](./ART_ASSETS.md) §3 與 [`HANDOFF.md`](./HANDOFF.md) §0。
> 對應進度：D-7 第二章、D-8 第三章＋D-8 美術補件（2026-12-24）
> 相關文件：[`ART_MISSING_BRIEF.md`](./ART_MISSING_BRIEF.md)（原始缺口規格與共用提示詞）、[`ART_ASSETS.md`](./ART_ASSETS.md)（已收件／已後製清單）、[`FULL_GAME_PLAN.md`](./FULL_GAME_PLAN.md)（第三章「爐心之下」、第二章「潮汐的收藏」設定）

---

> **交付狀態一覽（2026-12-24）**
> - ✅ P0-1～P0-8 全部已收件並接入（8/8）：`B2_CURATOR_P2.png`、`B2_CURATOR_P3.png`、`B3_REGENT_P2.png`、`B3_REGENT_P3.png`、`SPR_DROWNED.png`、`SPR_ARCHIVIST.png`、`SPR_SLAGHUSK.png`、`SPR_FURNACE_KNIGHT.png`。
> - ⬜ P1 可選仍未提供：`B2_CURATOR_P1-v2.png`、`B3_REGENT_P1-v2.png`、`KEY_CHAPTER_CLEAR_CH1..3.png`；以及尚未納入本包的 CH4 新敵人四向表／空殼君王 P1–P3 立繪。
> - 已知可選 `-v2` 改善點：`SPR_DROWNED` 背面 R3–R4 道具改回與正面一致的雙手大砍刀；`SPR_FURNACE_KNIGHT` 抬腿格（r1c4／r2c4）縮小後方灰影；`B3_REGENT` 系列（P1–P3）王冠頂端煙霧再留 ~80 px。其餘 P0 皆已通過 QA 並在遊戲中運作。

---

## 0. 先讀這 8 行

1. **目前遊戲已可完整玩第一、二、三章**；CH2／CH3 的 Boss 第一階段立繪已從 `art/raw/` 的既有 raw 圖後製接入（`B2_TIDEBOUND_CURATOR.png` → `boss/curator-p1.png`、`B3_MOLTEN_REGENT.png` → `boss/regent-p1.png`，視覺 QA 通過）。CH2／CH3 的新敵人目前是**重用 CH1 的 thrall／knight atlas 加顏色 tint 佔位**（潮溺者、沉海書吏、渣縛工、熔爐衛士），潮縛館長與熔鐵攝政的 P2／P3 階段目前**沿用 P1 立繪**。
2. 這份文件只列**現在還缺、補上會直接提升遊戲內畫面**的圖：**4 張敵人四向 sprite 表**＋**4 張 Boss P2／P3 立繪**（共 8 張，全部放 `art/incoming/`）。地圖（CH1–CH4 共 16 張）、VFX 2 張、物品圖示表、UI 圖示、音訊 65 檔**都已經有了，不要重生**。
3. 全部輸出 **PNG**（不要 JPG／WebP），**不要自己去背、不要裁切、不要加框、不要加字**：照規格用「平面中性灰底 `#7A7A7A`」、滿版、無格線。
4. 圖上**絕對不能有文字、字母、數字、浮水印、可讀符文、UI、簽名、格線／格框**。
5. 生 Boss 階段變體時，**請把對應的 P1 當參考圖**（image-to-image／character reference）以保持同一角色：
   - `B2_CURATOR_P2/P3.png` ← 參考 `art/raw/B2_TIDEBOUND_CURATOR.png`（或已後製的 `public/assets/art/boss/curator-p1.png`）
   - `B3_REGENT_P2/P3.png` ← 參考 `art/raw/B3_MOLTEN_REGENT.png`（或 `public/assets/art/boss/regent-p1.png`）
6. 生敵人四向表時，可附風格／比例參考：`public/assets/art/sprites/thrall.png`、`knight.png`（現有 4×4 格式）、`art/raw/CH2_ENEMY_SHEET.png`、`art/raw/CH3_ENEMY_SHEET.png`（2×2 角色插畫，不是四向表）。
7. 新圖一律放 **`art/incoming/`**，檔名照下表；不要覆蓋 `art/raw/` 或 `art/incoming/` 任何現有檔；同一張要改版用 `-v2`（例：`B2_CURATOR_P2-v2.png`）。交付後在 `art/incoming/notes.md` 補記工具／模型／seed／參考圖。
8. 16+ 尺度：陰森、骸骨、空殼、熔渣怪物可以；**不要**噴血、斷肢、臟器、酷刑、性化角色、真實宗教符號、任何既有作品（尤其《暗黑破壞神》系列）的角色／標誌／地名／構圖。

---

## 1. 交付清單（8 張）

| 優先 | 檔名（放 `art/incoming/`） | 用途 | 規格 | 參考圖 |
|---|---|---|---|---|
| **P0-1** | `B2_CURATOR_P2.png` | 潮縛館長 The Tidebound Curator 第 2 階段立繪 | Boss 規格（2048×2048、灰底 `#7A7A7A`、全身置中） | `art/raw/B2_TIDEBOUND_CURATOR.png` |
| **P0-2** | `B2_CURATOR_P3.png` | 潮縛館長 第 3 階段立繪 | 同上 | 同上 |
| **P0-3** | `B3_REGENT_P2.png` | 熔鐵攝政 The Molten Regent 第 2 階段立繪 | 同上 | `art/raw/B3_MOLTEN_REGENT.png` |
| **P0-4** | `B3_REGENT_P3.png` | 熔鐵攝政 第 3 階段立繪 | 同上 | 同上 |
| **P0-5** | `SPR_DROWNED.png` | 潮溺者（CH2 錐形近戰） | 敵人四向表規格（2048×2048、灰底、4×4） | `thrall.png`、`CH2_ENEMY_SHEET.png` BR 藤壺壯漢 |
| **P0-6** | `SPR_ARCHIVIST.png` | 沉海書吏（CH2 圓形砸地） | 同上 | `CH2_ENEMY_SHEET.png` TL 書吏、`knight.png` |
| **P0-7** | `SPR_SLAGHUSK.png` | 渣縛工（CH3 錐形近戰） | 同上 | `thrall.png`、`CH3_ENEMY_SHEET.png` TR 鐵匠 |
| **P0-8** | `SPR_FURNACE_KNIGHT.png` | 熔爐衛士（CH3 圓形砸地） | 同上 | `knight.png`、`CH3_ENEMY_SHEET.png` BL 熔爐魔像 |
| P1（可選） | `B2_CURATOR_P1-v2.png`、`B3_REGENT_P1-v2.png` | 若想替換 raw P1（目前兩張後製後可用；`regent-p1` 頭頂煙霧貼上緣有一點切到，見 §4 註記） | 同 Boss 規格 | 原 raw |
| P1（可選） | `KEY_CHAPTER_CLEAR_CH1.png`、`KEY_CHAPTER_CLEAR_CH2.png`、`KEY_CHAPTER_CLEAR_CH3.png` | 章節結算插畫（16:9，目前結算視窗用 Boss 立繪） | 16:9、無文字、暗調 | 該章 Boss 立繪 |

> **不要重生**：`MAP_CH1..4_*`（16 張）、`VFX_SHEET_01/02`、`ICON_SHEET_MISSING_01`、`UI_CLASS_CRESTS`、`UI_TAB_ICONS`、`NPC_HUB_SPRITES`、`SPR_*` 既有 7 張、`B1_BELLWARDEN_P2/P3`、音訊 65 檔。

---

## 2. 規格

### 2.1 Boss 階段立繪（`B2_CURATOR_P2/P3.png`、`B3_REGENT_P2/P3.png`）

- **尺寸／格式**：1:1、**2048×2048 PNG**。
- **背景**：平面、均勻的中性中灰 **`#7A7A7A`**（不要漸層、不要暗角、不要場景、不要地面線）。腳底可以有柔和接觸陰影（後製會把灰底與淡陰影 Key 掉）。
- **構圖**：2:1 dimetric isometric，鏡頭俯角約 30–35°、yaw 45°；**單一全身角色、完整入鏡、置中**；四周與**頭頂／腳底各留至少 ~80 px 淨空**（避免像 raw `B3_MOLTEN_REGENT` 那樣冠頂煙霧貼到畫布上緣被切）；不要有其他角色、漂浮物遮住主體輪廓。
- **階段變體**：與 P1 同一角色、同一姿勢與比例、同一鏡頭；只改階段狀態（裂縫／光焰／漂浮物／煙霧的增多）。P2 是「明顯升級」，P3 是「狂暴／最終形態」，但任何階段都必須一眼認得出是同一角色。
- **後製流程（我們做）**：`scripts/process-incoming-art.ps1 --boss` 會自動偵測 `art/incoming/` 的 `B2_CURATOR_P2/P3.png`、`B3_REGENT_P2/P3.png`，以 `CutGreyFigure` 去背縮成 `public/assets/art/boss/{curator,regent}-p{2,3}.png`（640×640 RGBA）；接著把 `src/app/assets.ts::BOSS_ART_MAX_PHASE` 的 `curator`／`regent` 改為 `3` 即完成接入（不需改其他程式）。

### 2.2 敵人四向 sprite 表（`SPR_DROWNED.png`、`SPR_ARCHIVIST.png`、`SPR_SLAGHUSK.png`、`SPR_FURNACE_KNIGHT.png`）

- **尺寸／格式**：1:1、**2048×2048 PNG**。
- **背景**：平面均勻灰 **`#7A7A7A`**（與 `SPR_BRIARHOUND.png` 等現有表相同）；格與格之間不要格線、不要畫框，保持乾淨灰底分隔。
- **版面：4×4 共 16 格（等格）**：
  - **列＝面向（由上到下）**：第 1 列 右下（front-right）、第 2 列 左下（front-left）、第 3 列 右上（back-right）、第 4 列 左上（back-left）。
  - **欄＝動作（由左到右）**：idle A、idle B、walk A、walk B。
  - 每格**同一角色、全身完整、比例一致、置中不跨格**，腳底有柔和接觸陰影；每列的 idle A／B 可只有極小呼吸差異，walk A／B 是左右腳交替的兩格步態。
- **後製流程（我們做）**：`scripts/process-incoming-art.ps1 --sprites` 已預留偵測這 4 個檔名，輸出 `public/assets/art/sprites/{drowned,archivist,slaghusk,furnaceKnight}.png`（1024×1024 RGBA、256 px cells）並把 anchor 寫進 `atlas.json`；之後我們把 `src/game/render/sprites.ts::ACTOR_ATLASES` 補上 4 筆、移除 `ENEMY_ATLAS_ALIASES` 對應 alias 即可（tint 佔位會自動停用）。

---

## 3. 共用提示詞積木（生圖時整段貼）

### 3.1 STYLE DNA（每張都先貼）

```text
Premium 2.5D dark-fantasy action RPG art for an original IP, 16+ gothic tone without gore. Painterly realism with a crisp pre-rendered game-asset finish; strong readable silhouettes, believable weathered materials, refined detail, heroic proportions with slightly elongated gothic forms. Palette: obsidian black, charred iron grey, cold slate blue, damp moss green, aged parchment, bone ivory, tarnished brass, dried gold, ember amber and pale ember gold, with muted rust-crimson as a rare accent; corruption and enemy magic are ink-black with cold violet and pale cyan glints. Lighting: cool pale key light from the upper-left, soft teal-violet ambient fill, warm amber pools from torches, candles and embers, gentle ambient occlusion, clean rim light, deep readable shadows, never crushed black. Materials: blackened iron, riveted brass, worn leather, aged parchment, rough stone, charred wood, wet moss, soot, wax, glass, ash. Original motifs only: twin-tailed embers, broken oath-rings, eclipses, bells, keys, ravens, candles, thorns, falling ash. Mood: solemn, mysterious, ominous, melancholic, quietly heroic. Never glossy, plastic, cartoon, anime, chibi, pixel art, flat vector, photo, neon or cyberpunk. No text, letters, numbers, logos or watermarks.
```

### 3.2 鏡頭規則

**Boss 單一立繪（每次一張）**：

```text
[ISO-ASSET / SINGLE BOSS PORTRAIT] Isolated full-body game asset on a flat uniform neutral mid-gray background (#7A7A7A), 2:1 dimetric isometric projection, fixed camera pitched down about 30 to 35 degrees and yawed 45 degrees, one single complete figure fully inside the frame and centered, generous empty gray margin of at least 80 pixels above the highest smoke/spike/crown and below the feet, consistent scale, soft contact shadow directly beneath, no scenery, no UI, no text, nothing cropped, no ground plane, no other characters or floating objects near the frame edges.
```

**敵人四向 sprite 表（4×4）**：

```text
[ISO-ASSET / 4x4 SPRITE SHEET] Isolated game asset on a flat uniform neutral mid-gray background (#7A7A7A), 2:1 dimetric isometric projection, fixed camera pitched down about 30 to 35 degrees and yawed 45 degrees, one single character in all 16 equal cells of a 4x4 grid (no visible grid lines or borders, clean gray gutters between cells): rows top-to-bottom are facings down-right, down-left, up-right, up-left; columns left-to-right are idle A, idle B, walk A, walk B. Identical character, costume and scale in every cell, complete full body fully inside each cell, feet never cropped, nothing crossing cell boundaries, soft contact shadow directly beneath the feet, no scenery, no UI, no text, no numbers, no frame.
```

### 3.3 負面提示詞 `NEG-SHEET`（每張都貼）

```text
text, letters, numbers, labels, captions, UI, HUD, frame, border, cell borders, grid lines, scenery, ground plane, background objects, inconsistent character design, changing costume, changing scale, missing frames, extra limbs, cropped feet, cropped head, overlapping cells, misaligned grid, cartoon, anime, chibi, cute, pixel art, low-poly, flat vector, glossy plastic, neon, cyberpunk, sci-fi, lens flare, heavy bloom, oversaturated colors, crushed black shadows, gore, blood spray, exposed organs, dismemberment, photo, modern clothing, existing franchise characters, distorted anatomy, blurry, low resolution, watermark, signature.
```

---

## 4. 逐張 PROMPT（整段複製貼給生圖 AI）

### 4.1 潮縛館長 The Tidebound Curator — 第 2 階段：`B2_CURATOR_P2.png`

> 附參考圖：`art/raw/B2_TIDEBOUND_CURATOR.png`（或 `public/assets/art/boss/curator-p1.png`）。同一角色：枯骨主教王、參差珊瑚王冠、青紫雙眼、覆滿藤壺的披肩、背後石聖匣、鎖鏈拖著的漂浮書籍、羽毛筆長矛、長袍下擺化成墨黑觸鬚（看不見腳）。
> 階段主題：索引翻頁（The index turns）——潮水與記憶之力開始外洩，但仍保持 P1 的姿勢與輪廓。

```text
[STYLE DNA] + [ISO-ASSET / SINGLE BOSS PORTRAIT]

THE CHARACTER — THE TIDEBOUND CURATOR, PHASE 2 OF 3 (same character, same pose and composition as the reference image): a towering skeletal bishop-king with a jagged crown of coral and barnacles, pale cyan-violet eyes now blazing with brighter cold tide-fire, a barnacle-encrusted mantle whose shells crack open with glowing cyan cracks, a stone reliquary behind the shoulders leaking pale teal spectral mist, three chained floating books fanned open and hovering higher around the figure with cold glowing page-light (abstract light only, NO readable glyphs), a long quill-spear blazing with pale cyan ghost-fire, the lower robe dissolving into darker ink-black smoke tendrils coiled with faint teal embers. Clearly the same figure as phase 1, only more awakened and dangerous; complete figure, generous gray margin above the crown and below the smoke.

[NEG-SHEET]
```

### 4.2 潮縛館長 — 第 3 階段：`B2_CURATOR_P3.png`

> 同一參考圖；階段主題：潮水沒頂（final phase）——狂暴、力量全開；仍是同一角色與姿勢。

```text
[STYLE DNA] + [ISO-ASSET / SINGLE BOSS PORTRAIT]

THE CHARACTER — THE TIDEBOUND CURATOR, FINAL PHASE 3 OF 3 (same character, same pose and composition as the reference image): the skeletal bishop-king in full tidal ascension — crown of coral and barnacles glowing white-cyan, eye sockets pouring bright pale cyan-white light, the stone reliquary behind the shoulders split open with radiant teal-white tide-fire, barnacle mantle drenched and dripping luminous brine, tattered robes swirling in a rising ring of spectral tide-water and ink-black tendrils around the base, seven chained floating books burning with cold cyan light like lanterns, the quill-spear blazing with a long plume of pale tide-fire, drifting cyan embers and ghostly water wisps rising around the figure. Still clearly the same character, silhouette and pose; complete figure, generous gray margin on all sides especially above the crown and below the swirling base.

[NEG-SHEET]
```

### 4.3 熔鐵攝政 The Molten Regent — 第 2 階段：`B3_REGENT_P2.png`

> 附參考圖：`art/raw/B3_MOLTEN_REGENT.png`（或 `public/assets/art/boss/regent-p1.png`）。同一角色：熔岩鎧甲之王、管風琴管排成的王冠、紫色雙眼、熔岩裂紋鎧甲、肋骨狀胸爐透出橙光、紅披風、右手（畫面左側）巨戰鎚、左手（畫面右側）黃銅香爐。
> 階段主題：鎧甲熔解（Its armour melts）——裂縫擴大、熔光外洩。
> **注意**：頭頂王冠與煙霧上方要留 ≥80 px 淨空（raw P1 的煙霧貼到了畫布上緣）。

```text
[STYLE DNA] + [ISO-ASSET / SINGLE BOSS PORTRAIT]

THE CHARACTER — THE MOLTEN REGENT, PHASE 2 OF 3 (same character, same pose and composition as the reference image): a tall molten-armoured undead king whose crown is formed from brass organ pipes, violet eyes now glowing hotter, heavy blackened plate armour splitting with wider glowing orange-white lava cracks across the shoulders, arms and chest, the ribcage-shaped furnace in his chest blazing brighter orange-gold, a tattered crimson cape singed at the hem with drifting embers, a huge warhammer in his right hand (viewer's left) with its head glowing like heated metal, a brass censer in his left hand (viewer's right) trailing brighter sparks and heat shimmer, embers and thin heat-haze rising around the figure. Clearly the same figure as phase 1, only melting and more dangerous; complete figure with generous empty gray margin of at least 80 pixels above the crown/smoke and below the feet.

[NEG-SHEET]
```

### 4.4 熔鐵攝政 — 第 3 階段：`B3_REGENT_P3.png`

> 同一參考圖；階段主題：心爐白熱（The Heartforge burns white-hot）——半熔化的白熱最終形態。

```text
[STYLE DNA] + [ISO-ASSET / SINGLE BOSS PORTRAIT]

THE CHARACTER — THE MOLTEN REGENT, FINAL PHASE 3 OF 3 (same character, same pose and composition as the reference image): the undead king fully white-hot overdrive — brass organ-pipe crown glowing yellow-white between the pipes, violet eyes burning pale gold-violet, armour plates half-molten with thick white-gold light pouring from every seam and dripping slag at the edges, the ribcage furnace blazing blinding white-yellow, crimson cape charred and whipping upward in the heat, his massive warhammer wreathed in orange-white flame, the brass censer in his other hand flaring with golden fire, a ring of floating embers, sparks and shimmering heat haze around the figure. Still unmistakably the same character, silhouette and pose; complete figure with generous empty gray margin of at least 80 pixels above the crown and below the feet.

[NEG-SHEET]
```

### 4.5 潮溺者：`SPR_DROWNED.png`

> 遊戲內定位：CH2 霧潮沼的近戰小怪（快速、寬弧重砍）。目前佔位是 thrall atlas 加青色 tint；新圖出來後會取代它，所以請畫成**獨立的新角色**（不要照抄既有 `SPR_THRALL.png` 的造型，只參考它的格式與比例）。
> 參考：`SPR_THRALL.png`（格式／大小）、`art/raw/CH2_ENEMY_SHEET.png` BR（藤壺壯漢的氣質）。

```text
[STYLE DNA] + [ISO-ASSET / 4x4 SPRITE SHEET]

THE CHARACTER — TIDE-DROWNED (single character in all 16 cells, same outfit and scale): a stocky drowned harbour husk, bloated grey-green skin dotted with barnacles and patches of pale salt crust, tattered oilskin coat and rope belt, tangled kelp in the beard and hair, barnacle-encrusted forearms, gripping a heavy rusted shipwright's cleaver in both hands, faint cold cyan glow in the eyes, dripping brine and a few wet barnacles at the feet. A clearly original creature, distinct from any existing sprite; row 1 facing down-right, row 2 down-left, row 3 up-right, row 4 up-left; columns idle A, idle B, walk A, walk B; full body, feet visible, consistent proportions, clean gray gutters.

[NEG-SHEET]
```

### 4.6 沉海書吏：`SPR_ARCHIVIST.png`

> 遊戲內定位：CH2 沉海書庫的重裝法系怪（舉起巨冊砸地，地上出現圓形警示圈）。目前佔位是 knight atlas 加青色 tint。
> 參考：`art/raw/CH2_ENEMY_SHEET.png` TL 書吏（氣質）、`SPR_KNIGHT.png`（粗壯比例與 anchor 參考）。

```text
[STYLE DNA] + [ISO-ASSET / 4x4 SPRITE SHEET]

THE CHARACTER — DROWNED ARCHIVIST (single character in all 16 cells, same outfit and scale): a hunched, broad-shouldered undead archive clerk in waterlogged dark teal-grey robes and a tattered tabard, round tarnished spectacles over cold cyan eye glints, ink-stained fingers, chains and scroll cases hanging from the belt, clutching an oversized waterlogged stone-bound ledger with both arms as if ready to slam it down, faint luminescent mold along the book's spine, wet hems and scattered pages at the feet. A clearly original creature, distinct from any existing sprite; row 1 facing down-right, row 2 down-left, row 3 up-right, row 4 up-left; columns idle A, idle B, walk A, walk B; full body, feet visible, consistent proportions, clean gray gutters.

[NEG-SHEET]
```

### 4.7 渣縛工：`SPR_SLAGHUSK.png`

> 遊戲內定位：CH3 燼脈礦坑的近戰小怪（寬弧重砍）。目前佔位是 thrall atlas 加橙紅 tint。
> 參考：`SPR_THRALL.png`（格式／大小）、`art/raw/CH3_ENEMY_SHEET.png` TR 鐵匠（熔渣氣質）。

```text
[STYLE DNA] + [ISO-ASSET / 4x4 SPRITE SHEET]

THE CHARACTER — SLAGBOUND (single character in all 16 cells, same outfit and scale): a gaunt undead miner husk whose lower torso and one shoulder are fused with cracked black furnace slag, faint orange ember seams glowing between the slag plates, soot-caked leather apron and broken miner's helmet, one arm ending in a heavy slag-crusted smelter cleaver, the other hand charred and ember-tipped, tiny sparks and ash flakes drifting off the shoulders, eyes like dim orange coals. A clearly original creature, distinct from any existing sprite; row 1 facing down-right, row 2 down-left, row 3 up-right, row 4 up-left; columns idle A, idle B, walk A, walk B; full body, feet visible, consistent proportions, clean gray gutters.

[NEG-SHEET]
```

### 4.8 熔爐衛士：`SPR_FURNACE_KNIGHT.png`

> 遊戲內定位：CH3 深爐工坊的重裝怪（舉起巨鎚砸地，地上出現圓形警示圈）。目前佔位是 knight atlas 加橙紅 tint。
> 參考：`art/raw/CH3_ENEMY_SHEET.png` BL 熔爐魔像（氣質）、`SPR_KNIGHT.png`（比例與 anchor 參考）。

```text
[STYLE DNA] + [ISO-ASSET / 4x4 SPRITE SHEET]

THE CHARACTER — FURNACE KNIGHT (single character in all 16 cells, same outfit and scale): a bulky undead sentinel cased in riveted boiler-plate armour, two short brass vent stacks rising behind the shoulders with faint heat shimmer, a round furnace grate in the chest plate glowing molten orange between the bars, blackened iron gauntlets welded around a massive anvil-headed sledgehammer, glowing orange seams along the pauldrons and greaves, soot and tiny embers flaking from the joints, heavy planted stance. A clearly original creature, distinct from any existing sprite; row 1 facing down-right, row 2 down-left, row 3 up-right, row 4 up-left; columns idle A, idle B, walk A, walk B; full body, feet visible, consistent proportions, clean gray gutters.

[NEG-SHEET]
```

---

## 5. 交付前自查清單

- [ ] 圖上沒有任何文字、字母、數字、浮水印、可讀符文、UI、框線、格線。
- [ ] 不是卡通、動漫、Q 版、像素、低多邊形、塑膠玻璃感、霓虹賽博風；不是既有作品的任何角色／標誌／場景構圖。
- [ ] Boss 立繪：2048×2048 PNG、平面灰底 `#7A7A7A`、單一全身置中、**頭頂與腳底各留 ≥80 px 淨空**、與 P1 同一角色／姿勢／比例、只改階段狀態。
- [ ] 敵人四向表：2048×2048 PNG、平面灰底、4×4 等格無格線、每格同一角色全身入鏡未切邊、列順序＝右下／左下／右上／左上、欄順序＝idle A／idle B／walk A／walk B、腳底柔和陰影、無場景。
- [ ] 檔名與位置正確（`art/incoming/B2_CURATOR_P2.png` 等 8 個檔名，大小寫完全一致）；沒覆蓋任何既有檔。
- [ ] `art/incoming/notes.md` 已記下工具、模型版本、seed、參考圖與自評不滿意處。
- [ ] 16+ 尺度：無噴血、斷肢、臟器、性化；16+ 陰森感 OK。

## 6. 交付後（專案端處理，不用你做）

1. 跑 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-incoming-art.ps1 --boss` → 產生 `public/assets/art/boss/{curator,regent}-p{2,3}.png`（640×640 RGBA）。
2. 跑 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-incoming-art.ps1 --sprites` → 產生 `public/assets/art/sprites/{drowned,archivist,slaghusk,furnaceKnight}.png`（1024×1024 RGBA）並更新 `atlas.json`。
3. 程式接入（約 10 分鐘）：`src/app/assets.ts::BOSS_ART_MAX_PHASE` 的 `curator`／`regent` 改 `3`（Boss 血條、Boss 戰場立繪、結算視窗與音樂／字幕全部自動吃到）；`src/game/render/sprites.ts` 新增 4 個 `ACTOR_ATLASES` 條目（anchor 以 `atlas.json` 為準）、移除 `ENEMY_ATLAS_ALIASES` 的 4 個 alias 與 `ENEMY_TINTS` 的 4 個 tint；測試更新後 push，Actions 部署完成即生效。
