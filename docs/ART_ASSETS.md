# 美術資產清單（art/raw → public/assets/art）

> 更新：**2026-12-29（D-26 聲光強化 I：4 張新單體加法 VFX `vfx/vfx-{crit,dodge,gloam-vortex,guard-aegis}.png`；22 檔語音旁白 `vo_ch{1..4}_intro_{zh,en}.mp3`／`vo_ending_{rekindle,shatter,bear}_{zh,en}.mp3`／`vo_boss3_{bellwarden,curator,regent,sovereign}_{zh,en}.mp3`；8 檔自製合成 SFX `sfx_{crit,loot_legendary,loot_set,heartbeat,env_thunder,env_anvil,env_bell,env_drip}.wav`；`public/assets/audio/` 88→**118** 檔、`SFX` 57→**65**、VO 10→**32**；詳 §3.12／§5.8）**；D-20 E 視聽加碼：4 張章節結算插畫 `art/clear/ch1..4.jpg`；3 張新裂隙底板 `maps/map-rift-{tide,forge,eclipse}.jpg`；4 張單體加法 VFX `vfx/vfx-{meteor,lightning,holy,elite-aura}.png`；ACE-Step `music_ending.ogg`＋3 首章節環境音 `amb_ch{2,3,4}_{marsh,forge,ash}.ogg`；Voice Stack 4 位 Boss 中英開場語音共 8 檔；ffmpeg 合成精英音效 2 檔；`public/assets/audio/` 74→**88** 檔、`MUSIC_TRACKS` 15、`AMBIENT_TRACKS` 6、`SFX` 57；詳 §3.11／§5.7）**；D-19 打磨套裝：items 35／props 6／loot 4 共 45 張 PNG→WebP（4.64→0.56 MB，§3.10）；`vfx-01/02` 既有貼圖接入 12 個乾淨格（§3.10）；章節樞紐底圖沿用 `maps/map-ch{1..4}-hub.jpg`（§3.10）；ACE-Step 生成 CH2–4 六首 118.8 s 配樂 `music_ch{2,3,4}_{explore,boss}.ogg`，公開音檔 74 檔／`MUSIC_TRACKS` 14，未經人耳試聽（§5.6））；D-18 場景道具／掉落物／UI 圖示全透明去背生成：ComfyUI Z-Image-Turbo 生成 18 張透明 PNG——`props/` 6 張（`prop-pillar`／`prop-brazier`／`prop-rubble`／`prop-chest-closed`／`prop-chest-open`／`prop-fallen-hero`）、`loot/` 4 張（`loot-gold`／`loot-emberDust`／`loot-shard`／`loot-gloamResidue`）、`ui/` 8 張（`icon-pause`／`icon-arrow`／`icon-voice`＋`rarity-{common,magic,rare,legendary,set}`）；新 `scripts/process-d18-art.ps1`（白底 flood-fill 去背／連通域清雜點／erode 去白邊／premultiplied bicubic 縮放／bottom anchor 0.96）；HUD 暫停／箭頭／喇叭與背包稀有度 mark 改 raster；場景寶箱／石柱／火盆／石堆／倒地勇者／地面掉落物（金幣堆、3 材料、物品圖示框）全部改吃透明生成圖，原向量只留缺檔 fallback；raw 在 ignored `art/incoming/generated/{scene,loot,ui}/`（`z-image-turbo_00066_.png`–`00142_.png`，共 77 張，不進 repo）；詳 §3.9；正常遊玩頁面 0 個 SVG（僅 `ItemGlyph` 防禦 fallback 保留 SVG））**；D-17 全物品／材料／動作圖示：ComfyUI Z-Image-Turbo 生成 27 個新 256×256 PNG（24 缺圖基底＋`emberDust`／`shard`／`gloamResidue`；`items/` 8→35 檔）＋`ui/action-dodge.png`／`action-potion.png`（HUD 閃避／藥水改 raster）；新 `scripts/process-d17-icons.ps1` 去白邊／bbox 裁切放大／底色正規化 #16161b；raw 在 ignored `art/incoming/generated/items/`（`z-image-turbo_00014_.png`–`00065_.png`，不進 repo）；詳 §3.8；殘留 SVG 只剩語意字形 `RarityMark`／`PauseIcon`／`ArrowIcon`／`VoiceIcon` 與 `ItemGlyph` fallback）**；D-16 灰燼試煉場專屬底板：ComfyUI Z-Image-Turbo 生成 `maps/map-proving.jpg`（§3.7，maps 17→18 張、`PROVING_ARENA_PLATE`、raw 最終選用 `z-image-turbo_00013_.png`；前兩批實機 QA WARN 後重生；raw 全在 ignored `art/incoming/generated/art/`，不進 repo；D-16 無新增音訊）**；D-15 自製生成素材：ComfyUI Z-Image-Turbo 生成裂隙底板 `maps/map-rift-void.jpg`（§3.6，maps 16→17 張、`RIFT_ARENAS` 10 模組）、ACE-Step 1.5 生成裂隙配樂 `audio/music_rift.ogg`、Voice Stack BlueMagpie-TTS 生成標題序章朗讀 `audio/vo_title_zh.mp3`／`vo_title_en.mp3`（§5.5，`public/assets/audio/` 65→68 檔）；raw 生成原檔在 ignored `art/incoming/generated/`，不進 repo）**；2026-12-24（D-8 第三章／D8 Art Pack、D-9 第四章＋三結局／raw B4 P1＋KEY_ENDING、CH4 Art Pack 4 張皆已接入，見 §0／§3.2–§3.5；全 Boss P1–P3、CH1–CH4 敵人專屬 atlas；D-10 終局系統（暮蝕裂隙＋重宣誓約）、D-11（暮蝕鍛造＋裂隙擴充）、D-12（詞綴昇華＋背景分頁暫停音樂）、D-13（全螢幕初始標題畫面＋現代模式單一化；沿用既有 `title-bg.jpg`／`emblem.jpg`）與 D-14（暮蝕鎖定重鑄）皆無新增美術／音訊素材——D-10 裂隙 6 模組重用 `maps/map-ch{1,2,3,4}-a.jpg`／`map-ch4-b.jpg`／`map-ch4-boss.jpg`，D-11 再擴充為 9 模組（+`ch1-b`／`ch2-b`／`ch3-b` 的 `map-ch1-b.jpg`／`map-ch2-b.jpg`／`map-ch3-b.jpg`）與 7 詞綴，全部沿用已接入的 Boss P1–P3 立繪、`ACTOR_ATLASES` 13 張 atlas 與既有 7 配樂／3 環境／55 音效）**；2026-12-23（D-4 灰燼堡樞紐完成：`npc/{mara,orrin,oldPell,elowen}.png`、`maps/map-ch1-hub.jpg`、`ui/tab-*.png` 8 張已接入，見 §3.5；**D-5 第一章接入：`maps/map-ch1-a.jpg`（泣松林底圖）、`maps/map-ch1-b.jpg`（沉鐘禮拜堂冷色遮罩氛圍底圖）、`maps/map-ch1-boss.jpg`（鳴鐘塔底圖）、`boss/bellwarden-p1..p3.png`（鳴鐘守 3 階段立繪／Boss 血條頭像）、`sprites/briarhound.png`／`sprites/shrike.png`（棘犬／屍鴉 atlas）**；**D-6 音訊接入：`DUSKHOLLOW_Audio_Pack.zip` 65 檔經 `scripts/process-audio.ps1` 輸出到 `public/assets/audio/` 並接入 `Sfx.ts`／`AudioDirector`，見 §5（5.1–5.3 收件與驗證、5.4 接入紀錄）**；§3.1–3.4 為 2026-12-21 下午 Missing Art Pack 31 張之後製、QA 與偏差）
> 原始檔：`art/raw/`（由 `DUSKHOLLOW_Launch_Art_Pack.zip` 解壓，**56 張 PNG ＋ MANIFEST.json，原檔未修改**）；外部新圖在 `art/incoming/`（由 `DUSKHOLLOW_Missing_Art_Pack.zip` 解壓，**31 張 PNG ＋ notes.md ＋ MANIFEST.json**；其後 **D8 Art Pack 8 張**＋`D8_notes.md`／`D8_MANIFEST.json`、**CH4 Art Pack 4 張**＋`CH4_notes.md`／`CH4_MANIFEST.json`，原檔皆未修改；2026-12-24 更新）
> 後製輸出：`public/assets/art/`（僅去背／裁切／縮放／JPEG 壓縮，未重繪、未加文字）
> 來源與授權：所有原圖均由使用者以外部 AI 生成（raw：規格見 `docs/ART_PROMPT_PACK.md`；incoming：Gemini Image Generation 2K，見 `art/incoming/notes.md` 與 `MANIFEST.json`）；無第三方或既有作品素材。後製由本專案腳本完成（`scripts/process-incoming-art.ps1`、`scripts/process-p2d-art.ps1` 等），無額外授權限制。
> 視覺 QA：由 `visual-qa` 子代理逐張檢查（結論見下表與 §3）。
> 缺少的圖（原圖包沒有、需外部生圖）與可貼提示詞另見 [`ART_MISSING_BRIEF.md`](./ART_MISSING_BRIEF.md)（第一包缺失素材、D8 Art Pack 8 張、D9 raw 後製（B4 P1／KEY_ENDING）、CH4 Art Pack 4 張皆已到齊並完成後製；配樂／音效 65 檔另於 2026-12-23 收件、明細見 §5；**目前已無阻塞性缺圖**，只剩可選 `-v2` 微調、章節結算插畫 `KEY_CHAPTER_CLEAR_CH1..3`、世界地圖／自訂游標／NPC 表情／PWA 圖示等 P2 選配項）。

## 1. 已後製並接入遊戲的資產

### 1.1 P2C 以前既有（沿用）

| 輸出檔（`public/assets/art/`） | 原始資產 ID | 原始尺寸 | 輸出尺寸 | 用途 | 備註 |
|---|---|---|---|---|---|
| `title-bg.jpg` | `W0_KEY_TITLE_BG` | 2720×1530 | 1920×1080 JPEG q82（約 283 KB） | 初始標題畫面背景（D-13 `TitleScreen` 全螢幕 cover）與開始選單背景（`StartDialog`；左側深色漸層遮罩由程式疊加） | 視覺 QA：通過（無文字、16:9、左側適合疊字；D-13 `visual-qa` 初始畫面 PASS） |
| `emblem.jpg` | `EMBLEM` | 2048×2048 | 512×512 JPEG q86（約 40 KB） | 初始標題畫面與開始選單徽記（圓形裁切＋`mix-blend-mode: screen`） | 視覺 QA：通過（無文字、近黑底；D-13 `visual-qa` PASS） |
| `key-class-ironbound.jpg` | `KEY_CLASS_IRONBOUND` | 1817×2272 | 480×600 JPEG q82（約 61 KB） | 技能／天賦面板標頭立繪（鐵誓者）；角色選擇職業卡與存檔格縮圖 | 視覺 QA：通過 |
| `env-ch1-a.jpg` | `ENV_CH1_A` | 2720×1530 | 1920×1080 JPEG q80 | **尚未接入**（預留 D-5 泣松林場景／章節插圖） | 視覺 QA：有條件通過（斜俯視非嚴格 2:1、不可平鋪；只宜作背景板） |
| `env-ch1-hub.jpg` | `ENV_CH1_HUB` | 2720×1530 | 1920×1080 JPEG q80 | **尚未接入**（預留 D-4 灰燼堡樞紐背景） | 尚未逐張 QA |
| `skills/rivingArc.jpg` | `SKILL_SHEET_IRONBOUND`（左上格） | 2048×2048 原表 | 256×256 JPEG q88 | HUD 技能列、技能面板（裂地弧光） | 3×2 切片，裁切框 (x=16, y=268, side=718) |
| `skills/bulwarkAdvance.jpg` | 同上（中上格） | 同上 | 256×256 JPEG q88 | 壁壘推進 | 裁切框 (662, 264, 712) |
| `skills/oathfireBrand.jpg` | 同上（右上格） | 同上 | 256×256 JPEG q88 | 誓火烙印 | 裁切框 (1342, 298, 700) |
| `skills/cinderSweep.jpg` | 同上（左下格） | 同上 | 256×256 JPEG q88 | 灰燼橫掃 | 裁切框 (13, 1081, 700) |
| `skills/unbroken.jpg` | 同上（中下格） | 同上 | 256×256 JPEG q88 | 不屈壁壘 | 裁切框 (660, 1083, 720) |
| `skills/gravebreaker.jpg` | 同上（右下格） | 同上 | 256×256 JPEG q88 | 墓破 | 裁切框 (1316, 1091, 716) |

鐵誓者技能圖示六張已由 `visual-qa` 逐張複檢：無切邊、置中良好、無鄰格混入、四角底色一致（≈ #18171D），可直接放在深色 UI。`SKILL_SHEET_IRONBOUND` 寬 2048 無法被 3 整除，以上裁切框避開跨格。

### 1.2 本輪新增（P2D）

重新產生方式：`powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-p2d-art.ps1 --gl --ci --portraits`（原圖不動）。

| 輸出檔（`public/assets/art/`） | 原始資產 ID（格位） | 原始尺寸 | 輸出尺寸 | 用途 | 裁切框（x, y, side／原圖 2048×2048） |
|---|---|---|---|---|---|
| `key-class-gloamhunter.jpg` | `KEY_CLASS_GLOAMHUNTER` | 1817×2272 | 480×600 JPEG q82（約 57 KB） | 角色選擇職業卡、存檔格縮圖、暮獵人技能面板立繪 | 全幅等比縮放（無裁切） |
| `key-class-cinderweaver.jpg` | `KEY_CLASS_CINDERWEAVER` | 1817×2272 | 480×600 JPEG q82（約 59 KB） | 角色選擇職業卡、存檔格縮圖、燼術師技能面板立繪 | 全幅等比縮放（無裁切） |
| `skills/piercingShot.jpg` | `SKILL_SHEET_GLOAMHUNTER` r0c0 | 2048×2048 | 256×256 JPEG q88（13.7 KB） | 穿霧箭 | (71, 321, 591) |
| `skills/fanOfThorns.jpg` | 同上 r0c1 | 同上 | 256×256 JPEG q88（17.4 KB） | 棘扇連射 | (736, 341, 570) |
| `skills/huntersMark.jpg` | 同上 r0c2 | 同上 | 256×256 JPEG q88（17.4 KB） | 獵印 | (1383, 321, 589) |
| `skills/smokeVeil.jpg` | 同上 r1c0 | 同上 | 256×256 JPEG q88（11.7 KB） | 暮幕 | (73, 1179, 589) |
| `skills/venomFlask.jpg` | 同上 r1c1 | 同上 | 256×256 JPEG q88（17.1 KB） | 腐毒瓶 | (733, 1163, 594) |
| `skills/riftVolley.jpg` | 同上 r1c2 | 同上 | 256×256 JPEG q88（13.4 KB） | 裂隙箭雨 | (1364, 1145, 623) |
| `skills/emberBolt.jpg` | `SKILL_SHEET_CINDERWEAVER` r0c0 | 2048×2048 | 256×256 JPEG q88（11.0 KB） | 燼火彈（基本攻擊；BuildDialog 基本攻擊卡圖示） | (84, 390, 592) |
| `skills/kindle.jpg` | 同上 r0c1 | 同上 | 256×256 JPEG q88（14.0 KB） | 引燃 | (720, 389, 564) |
| `skills/frostveilNova.jpg` | 同上 r0c2 | 同上 | 256×256 JPEG q88（17.2 KB） | 霜幕新星 | (1372, 380, 603) |
| `skills/ashenWard.jpg` | 同上 r1c0 | 同上 | 256×256 JPEG q88（13.7 KB） | 灰燼護幕 | (54, 1076, 585) |
| `skills/meteorSigil.jpg` | 同上 r1c1 | 同上 | 256×256 JPEG q88（14.1 KB） | 隕星法陣 | (713, 1072, 607) |
| `skills/gloamRift.jpg` | 同上 r1c2 | 同上 | 256×256 JPEG q88（13.6 KB） | 暮蝕裂隙 | (1382, 1080, 592) |

**切片對應（已由 `visual-qa` 對照 `docs/ART_PROMPT_PACK.md` 逐格確認）**：
- `SKILL_SHEET_GLOAMHUNTER`（3×2，row-major）：r0c0 穿霧箭（青藍箭貫穿三環）、r0c1 棘扇連射（5 箭扇形＋荊棘）、r0c2 獵印（破碎圓環印記＋兜帽幽影）、r1c0 暮幕（斗篷化煙）、r1c1 腐毒瓶（綠瓶碎裂）、r1c2 裂隙箭雨（天空裂隙落箭）→ 全部正確。
- `SKILL_SHEET_CINDERWEAVER`（3×2，row-major）：r0c0 燼火彈（火球）、r0c1 引燃（螺旋符文＋金火花；六選一略抽象但可辨）、r0c2 霜幕新星（青藍冰晶爆發）、r1c0 灰燼護幕（破裂石盾內火焰＋灰燼）、r1c1 隕星法陣（隕石砸環形石地）、r1c2 暮蝕裂隙（紫黑＋橙金漩渦）→ 與企劃順序一致。
- ⚠️ **順序陷阱**：`SKILL_SHEET_CINDERWEAVER` 的 6 格是「普攻 Ember Bolt ＋ 5 主動技能」；第一版腳本只傳 5 個名稱，導致 5 張圖示整體錯位一格（真 Gloam Rift 被寫成 `.jpg`）。現已修正為 6 個名稱全傳並刪除雜檔、重新輸出（`emberBolt / kindle / frostveilNova / ashenWard / meteorSigil / gloamRift`）。

**視覺 QA 結論（`visual-qa` 子代理）**：見下方「§1.3 QA 紀錄」。

### 1.3 QA 紀錄（P2D，2026-12-21）

- **立繪**：`key-class-gloamhunter.jpg` 與 `key-class-cinderweaver.jpg` 皆為全幅等比縮放、無裁切（與 raw 縮放比對 NCC≈0.98／0.98）；暮獵人跪姿弩手（兜帽、弩機、箭袋、斗篷、雙靴）與燼術師（法杖火炬、頭部、火焰手勢、腰燈、長袍下襬）完整入鏡，四周留白充足，**適合作 480×600 面板立繪**。
- **技能圖示（共三輪 QA，最終 12／12 PASS）**：
  1. **第一輪**：Cinderweaver 匯出檔整體錯位一格（5 個名稱對 6 格 → 真 Gloam Rift 被寫成 `.jpg`）；已改為 6 個名稱全傳（`emberBolt` 首位）並刪除雜檔。
  2. **第二輪**（修正錯誤後）：10／12 PASS；`emberBolt` 右側火焰尾被切 ~23px（稀疏取樣投影漏掉細火焰尾，區塊右界提前結束）、`ashenWard` 左側孤立火星被切（脫離主體的 run 被丟棄）。其餘 10 張尖端／微光已不再被切。
  3. **修正**：`Analyze` 改為**逐像素**欄／列投影（不再稀疏取樣），把所有內容 run 依「最小間隙優先」合併到剛好 3×2 區塊（漂浮火星、火焰尾併入最近圖案），再於區塊內以全解析度、低門檻（色差平方 > 16²）掃 bbox；正方形邊長＝bbox 最長邊＋2×12px padding、以 bbox 中心裁切。
  4. **第三輪（最終複檢）**：**12／12 PASS**。逐張與 raw 裁切窗比對 NCC 0.9952–0.9995、內容與檔名 100% 相符；`emberBolt` 右側火焰尾與 `ashenWard` 左側火星完整入鏡；其餘 10 張無回歸；無鄰格混入（`ashenWard` 框右緣距鄰格 77px、`meteorSigil` 距左右鄰格 87／86px）；裁切窗外殘留最多為 1px 的 dist 25 微光；四角底色落在 (22–25, 21–24, 27–30)＝#17161C–#18181E 深炭色（`piercingShot` 左下青光、`venomFlask` 右上煙霧屬局部溢色），無背景變亮。
  5. **備註**：新腳本以左上角像素作背景參考（#1F1C18／#1E191A）而非平均值（#18171D）；實測匯出檔底色與對比未受影響（門檻 16 大於差異 8.8）。`gloamRift` 內層柔和框中心偏移 (−1.0, −0.5)px；`ashenWard`／`meteorSigil` 也經覆核為視覺置中。

## 2. 已驗收但尚未後製／接入的資產

> 2026-12-21 交接前已由 `visual-qa` 子代理完成重點 raw 逐張視覺 QA（第一章＋通用圖示＋UI＋三職業 TURN，共 24 張）：**全部可用、無一張需要重生**（僅 3 個小偏差，見下）。逐資產觀察、判定與用途見 [`ART_MISSING_BRIEF.md`](./ART_MISSING_BRIEF.md) §2（本表為摘要）；其餘第二～四章場景／Boss／結局圖等屬後續章節插畫，使用前再逐張 QA。
>
> **本輪更新（2026-12-21 下午）**：外部 `DUSKHOLLOW_Missing_Art_Pack.zip` 已送達 `art/incoming/` 並完成後製，見 **§3**。其中 `B1_BELLWARDEN`（raw）已去背為 `boss/bellwarden-p1.png`（與 incoming 的 P2／P3 同規格）；8 個缺的物品圖示由 `ICON_SHEET_MISSING_01` 補齊後製；`ICON_SHEET_WEAPONS`／`ARMOR_JEWELRY`／`CONSUMABLES`／`LEGENDARIES`／`SET_EMBLEMS` 5 張 raw 與 `NPC_CORE_PORTRAITS`、`CH1_ENEMY_SHEET`、`CH1_PROPS_SHEET`、`CH1_ENEMY_SHEET`、`ENV_CH1_*`、`KEY_LOADING_CH1` 等 raw **仍未後製**（本輪優先處理新圖包；raw 仍可用，屬後續選配）。

| 資產 | 驗收結論 | 備註 |
|---|---|---|
| `NPC_CORE_PORTRAITS` | 可用 | 2×2 半身像（TL Mara／TR Orrin／BL Old Pell／BR Sister Elowen），象限對齊乾淨、無文字；**背景為深色棚景油畫**（非灰底）→ 裁 4 張頭像作 D-4 對話頭像。 |
| `CH1_ENEMY_SHEET` | 可用 | 2×2 素灰底＋軟影：空殼奴／棘犬／屍鴉／墓縛騎士；全身、無文字，朝向未統一 → 直接去背作敵人立繪／圖鑑。 |
| `B1_BELLWARDEN` | 可用 | 單一全身 Boss 居中完整、四周留白約 100–170px、素灰底＋腳邊紫煙 → 去背作 D-5 Boss 立繪／血條頭像。 |
| `CH1_PROPS_SHEET` | 可用 | 4×2 共 8 件順序吻合（枯松／荊棘／墓碑／殘拱門；手推車／火盆／殘長椅／旗幡）；素灰底。**拱門與手推車略微跨格 → 需手動 bbox 裁切**。 |
| `ENV_CH1_HUB` | 可用 | 2:1 近似正等角俯視村莊據點、無地平線／角色／文字 → D-4 樞紐背景或選單底圖（非嚴格正交；`env-ch1-hub.jpg` 已輸出未接入，接入前驗收轉檔）。 |
| `ENV_CH1_B` | 有條件可用 | 2:1 等角廢棄禮拜堂內部、無角色／文字；透視略強於 HUB → 場景底圖（格線對位僅近似）。 |
| `ENV_CH1_BOSS` | 有條件可用 | 2:1 等角圓形高台（巨鐘木架、4 火盆、紫裂紋）**浮於雲霧** → Boss Arena／介紹底圖；**不適合當可走平面地圖**。 |
| `ENV_CH1_A` | 有條件通過 | 見上表；繪景式斜俯視，只宜作背景板（`env-ch1-a.jpg` 已輸出未接入）。 |
| `KEY_LOADING_CH1` | 可用 | 16:9 繪畫風景，左側約 45% 安靜暗調可疊字、無文字 → 載入／章節插圖、結算背景。 |
| `ENV_CH2–4_*`、`B2–B4_*`、其他 NPC 肖像／結局圖等 Wave 1–5 raw | 未逐張 QA（不屬本次缺口、不用重生） | 後續章節插畫／立繪層級；使用前先 `visual-qa` 驗收後製輸出。 |
| `CHR_IRONBOUND_TURN`、`CHR_GLOAMHUNTER_TURN`、`CHR_CINDERWEAVER_TURN` | 只宜作生圖參考 | 2×2 實為「前 3/4 左／右、後 3/4 左／右」，**不是標準四向**（缺正／側／純背）；不透明灰底（暮獵人／燼術師另帶軟影／光暈）→ 不裁為遊戲 sprite，只作 P0-A 參考圖。 |
| `ICON_SHEET_WEAPONS` | 可用 | 4×2 深黑灰底：大劍／戰鎚／塔盾／鴉羽長弓；連弩／箭袋／焦黑法杖／聖物提燈。8/8 無文字；連弩略越格未重疊 → 深底需亮度轉 alpha，裁 256×256。 |
| `ICON_SHEET_ARMOR_JEWELRY` | 可用（注意裁切） | 4×2：頭盔／胸甲／護手／長靴；皮帶／斷環護符／金戒／銀戒。**下排物件集中在格內偏上、下方大片留白 → 依 bbox 裁切**。 |
| `ICON_SHEET_CONSUMABLES` | 可用 | 4×2：紅治療藥瓶／綠淨化藥瓶／餘燼粉袋／鬼鐵碎片；幽影殘渣瓶／誓約石／火漆卷軸／羽翼鑰匙。8/8 無文字。 |
| `ICON_SHEET_LEGENDARIES` | 可用 | 4×2：鐘首戰鎚／塔盾／連弩／鴉翼長弓；提燈／黑曜法杖／爐心胸甲／虛空皇冠（**實為頭盔造型**，可暫代「餘燼冠冕」）。**缺 3 件本作傳奇（誓約者指環／烙印者護手／最後餘燼墜）＋傳奇精華等 8 圖示** → 見 `ART_MISSING_BRIEF.md` §5.1（`ICON_SHEET_MISSING_01.png`）。 |
| `ICON_SHEET_SET_EMBLEMS` | 可用（**實為 3×2**） | 非 4×2！上排鐵砧＋翼環／羽翼燃燒塔盾／荊棘烏鴉；下排箭貫日蝕盾／提燈波浪／灰翼燃燒日蝕＋書。6/6 無文字。 |
| `UI_PANEL_FRAME` | 可用 | 2336×1752 正面對稱面板（鉚釘鐵框＋金羽角飾＋深色皮革空白）；**外框貼齊畫布無留白**（9-slice 需注意）。 |
| `UI_ORB_FRAME` | 可用 | 素灰底、圓形球框直徑約 1700px 置中、中央半透暗玻璃空白 → 去背。 |
| `UI_SKILL_SOCKET` | 可用 | 素灰底、八角石鐵技能框約 310–1730px 置中、深色裂紋中心 → 去背。 |
| `UI_MATERIAL_SWATCHES` | 可用 | 2×2 無間距材質（羊皮紙／鉚釘鐵板／深棕皮革／板岩＋苔蘚）；**皮革含斜向高光漸層，非嚴格可平鋪** → 切 4 張 1024px。 |

## 3. 外部 Missing Art Pack 後製、QA 與接入（2026-12-21 下午）

### 3.1 收件與後製方式

- **收件**：`DUSKHOLLOW_Missing_Art_Pack.zip`（專案根目錄）→ 解壓至 `art/incoming/`：**31 張 PNG ＋ `notes.md` ＋ `MANIFEST.json`**（共約 164.9 MB；`art/raw/` 56 張原圖未動）。`notes.md` 記錄：Gemini Image Generation 2K、2026-12-21 06:47 UTC；P0 10 張（三職業 4×4、NPC 2×2、4 張 CH1 地圖、空殼奴／墓縛騎士 4×4）＋ P1-1～P1-6 共 21 張（缺的物品圖示表、棘犬／屍鴉 4×4、鳴鐘守 P2／P3、VFX 2 張、職業徽記、分頁圖示、CH2–4 地圖 12 張）；**不含音訊與 P1-7／P2 可選項**。
- **後製腳本**：`scripts/process-incoming-art.ps1`（原圖不動；輸出 `public/assets/art/`）。重產：`powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-incoming-art.ps1 --all`（可單獨 `--sprites`／`--npc`／`--boss`／`--icons`／`--vfx`／`--ui`／`--maps`；必須用 `-File` 呼叫，`& script --all` 會把 `--all` 當成 `-Root` 位置參數）。
  - **灰底 `#7A7A7A` 圖（sprites／NPC／Boss）**：每格以 10px 邊框環中位數估背景色 → 以 max-channel 差做 alpha ramp（`lo=15, hi=38`，可去掉腳底外圍淡灰陰影暈，避免裁切框切出「灰色長方形」；較強腳底陰影保留為半透明）+ un-premultiply 去灰邊。每張表所有格共用同一 union-bbox 裁切框（pad 8px／NPC 14px）與腳底錨點，再雙線性縮至 256（NPC 384）cell。4×4 → 1024×1024 RGBA atlas；2×2 NPC → 768×768 atlas + 4 張各自以內容 bbox 置中的 384px 單圖。輸出後以數值檢查 atlas 格邊 alpha：多數為 0（詳 §3.4）。
  - **深底 `#15151A`／`#17161C` 圖（ICON_SHEET_MISSING_01、UI_CLASS_CRESTS、UI_TAB_ICONS）**：以「連通元件（核心閾值 58，8 連通，≥120px）依質心分配到名義格 → 每格在核心 bbox ±160px 且不超過與鄰格核心 bbox 中點的視窗內，用較低閾值 46 重新掃 bbox（涵蓋細鏈／暗指尖）→ 等比例縮放使內容最多佔輸出 86%、內容中心對齊畫布中心 → 貼到統一深炭底板 #16161B」輸出（icons 256×256、crests 256×256、tabs 128×128）。**不可用等分格線硬切**（多張表內容跨名義格線），也不可用單純投影切（會把跨欄小 fragment 併錯格或被隔壁列內容汙染）。
  - **VFX（純黑底加法）**：等格 4×4（每格 512 → 256）直接縮成 1024×1024 RGB atlas（不加 alpha，保留原黑底構圖）。
  - **地圖**：2720×1530 PNG → 1920×1080 JPEG q82 放 `public/assets/art/maps/`。

### 3.2 輸出清單（`public/assets/art/`，新增共約 19.5 MB）

| 子資料夾 | 檔案 | 尺寸／格式 | 來源（`art/incoming/` 或 raw） | 接入狀態 |
|---|---|---|---|---|
| `sprites/` | `ironbound.png`、`gloamhunter.png`、`cinderweaver.png`、`thrall.png`、`knight.png`、`briarhound.png`、`shrike.png`、**`drowned.png`、`archivist.png`、`slaghusk.png`、`furnaceKnight.png`（D-8 補件新增）**、**`hollowSentinel.png`、`eclipseAcolyte.png`（CH4 美術包新增）** | 各 1024×1024 RGBA（4×4 cells 256） | Missing Art Pack：`SPR_IRONBOUND`、`SPR_GLOAMHUNTER`、`SPR_CINDERWEAVER`、`SPR_THRALL`、`SPR_KNIGHT`、`SPR_BRIARHOUND`、`SPR_SHRIKE`；**D8 Art Pack：`SPR_DROWNED`、`SPR_ARCHIVIST`、`SPR_SLAGHUSK`、`SPR_FURNACE_KNIGHT`（2048×2048 → 1024×1024，`--sprites -CleanCorners`）**；**CH4 Art Pack：`SPR_HOLLOW_SENTINEL`、`SPR_ECLIPSE_ACOLYTE`（2048×2048 → 1024×1024，`--sprites -CleanCorners`）** | **已接入** `GameScene`：三職業玩家與所有 CH1–CH4 敵人（空殼奴／墓縛騎士／棘犬／屍鴉／潮溺者／沉海書吏／渣縛工／熔爐衛士／空殼哨衛／日蝕侍僧）用專屬 sprite；`ENEMY_TINTS` 清空、`ENEMY_ATLAS_ALIASES` 只餘 curator／regent／sovereign → knight（Boss fallback） |
| `sprites/` | `atlas.json` | JSON（cols/rows/cell/anchorX/anchorY） | 上述 13 張 actor atlas + npc-hub（共 14 筆） | 文件／對照用；TS 端常數同步於 `src/game/render/sprites.ts`（`ACTOR_ATLASES` 13 筆，anchor 與 atlas.json 一致；CH4：hollowSentinel 0.5/0.9584、eclipseAcolyte 0.4989/0.9949） |
| `sprites/npc-hub.png` | 768×768 RGBA（2×2 cells 384） | `NPC_HUB_SPRITES`（TL 瑪拉／TR 奧林／BL 佩爾／BR 艾洛溫） | 仍未使用（D-4 樞紐改用 `npc/` 4 張單圖；此 2×2 atlas 保留備用） |
| `npc/` | `mara.png`、`orrin.png`、`oldPell.png`、`elowen.png` | 各 384×384 RGBA（各自內容置中） | 同上 | **已接入（D-4）**：`HubView` 4 位 NPC 站點圖＋`HubDialog` 對話框立繪（`npcArtUrl(id)`） |
| `boss/` | `bellwarden-p1..p3.png`、`curator-p1..p3.png`、`regent-p1..p3.png`、**`sovereign-p1..p3.png`（D-9＋CH4 美術包）**（共 12 檔） | 各 640×640 RGBA | bellwarden：`art/raw/B1_BELLWARDEN.png`＋`B1_BELLWARDEN_P2/P3`；curator-p1／regent-p1：raw `B2_TIDEBOUND_CURATOR.png`／`B3_MOLTEN_REGENT.png`（D-8）；**curator-p2/p3＝`B2_CURATOR_P2/P3.png`、regent-p2/p3＝`B3_REGENT_P2/P3.png`（D8 Art Pack，D-8 補件 `--boss` 後製）**；**sovereign-p1＝raw `B4_HOLLOW_SOVEREIGN.png`（D-9 `--boss` 後製，431,525 B）；sovereign-p2/p3＝`B4_HOLLOW_SOVEREIGN_P2/P3.png`（CH4 Art Pack，`--boss` 後製，465,178／557,376 B；CutGreyFigure cleanCorners）** | **已接入**：`src/app/assets.ts::BOSS_ART_MAX_PHASE = { bellwarden: 3, curator: 3, regent: 3, sovereign: 3 }`，`bossArtSrc(boss, phase)` 依 `BOSS_ART_MAX_PHASE` clamp；Boss 血條頭像、結算視窗、戰場立繪（`GameScene` texture key `boss-<id>-p<phase>`；`preload` 共載 12 張）皆讀同一來源；四隻 Boss 每階段換圖 |
| `endings/` | `ending-rekindle.jpg`、`ending-shatter.jpg`、`ending-bear.jpg`（D-9 新增，共 3 檔） | 各 1600×900 JPEG q85（約 215–229 KB） | raw `KEY_ENDING_{REKINDLE,SHATTER,BEAR}.png`（2720×1530，D-9 新增 `--endings` 後製） | **已接入**：`assets.ts::endingArtUrl(id)`（`art/endings/ending-<id>.jpg`）；`EndingDialog` 三選一卡片／確認頁／結果頁大圖、Old Pell 圖鑑「結局收藏」縮圖 |
| `items/`（D-15 前既有） | **8 檔**：`oathkeepersBand.png`、`brandbearersGauntlets.png`、`lastEmberPendant.png`、`cinderCirclet.png`、`legendaryEssence.png`、`oathHalberd.png`、`woodBuckler.png`、`sunKiteShield.png` | 各 256×256 PNG（不透明深炭底板 #16161B；內容四邊留白 ≥15px；55–123 KB） | `ICON_SHEET_MISSING_01`（4×2，row-major 同檔名順序；Missing Art Pack） | **已接入** `ItemIcon`（`src/ui/icons.tsx`）：背包格、裝備槽、物品提示表頭、材料列「傳奇精華」；D-17 後這 8 檔位元組未變 |
| `items/`（D-17 生成，非 incoming） | **27 檔新**（`items/` 共 **35 檔**）：`ashenBlade.png`、`bellMaul.png`、`copperBand.png`、`emberDust.png`、`emberLantern.png`、`emberSash.png`、`emberScepter.png`、`emberSignet.png`、`emberTreads.png`、`gloamResidue.png`、`gloamTalisman.png`、`hideBelt.png`、`ironCuirass.png`、`ironGreaves.png`、`ironGrips.png`、`ironSallet.png`、`ironSword.png`、`leatherGloves.png`、`oathbuckle.png`、`oathplate.png`、`paddedHauberk.png`、`scoutBoots.png`、`shard.png`、`towerShield.png`、`travelerCharm.png`、`warMaul.png`、`wardenGreathelm.png`（其餘 8 檔見上列） | 各 256×256 PNG（50,457–114,794 B；底色正規化至 #16161b＝22,22,27） | ComfyUI `image_z_image_turbo`（本機；1024×1024、steps 10、batch 1、多 seed；raw `art/incoming/generated/items/z-image-turbo_00014_.png`–`00065_.png`；後製 `scripts/process-d17-icons.ps1`；選用 raw 見 §3.8） | **已接入（D-17）**：`assets.ts::ITEM_ART_IDS` 8→35；`ItemIcon`（背包格 39／裝備槽 9／Orrin 商店／Old Pell 倉庫）、`ItemTooltipContent` 表頭 `<img>`、`InventoryDialog` 錢包 4 材料 chip（含燼塵／碎片／暮蝕殘渣）；`ItemGlyph` 僅保留為載入失敗 fallback；`visual-qa` 最終 256 圖示全 PASS、實機背包截圖 PASS |
| `ui/`（D-17 生成，非 incoming） | `action-dodge.png`、`action-potion.png`（2 檔） | 各 256×256 PNG（`action-dodge.png` 121,455 B；`action-potion.png` 76,302 B） | ComfyUI `image_z_image_turbo`（本機；raw 00065／00050；`scripts/process-d17-icons.ps1`：dodge 全畫布縮 256＋色彩正規化；potion auto-frame 裁切） | **已接入（D-17）**：`assets.ts::ActionIconId`／`actionIconUrl(id)`；`Hud.tsx` `.slot--dodge` 改 `<img className="slot__art">`、`PotionBelt` 4 格改 `<img className="belt-slot__art">`（`global.css` 未滿淡化去色、`.is-full` 全彩）；`visual-qa` HUD 截圖二輪 PASS |
| `props/`（D-18 生成，非 incoming） | 6 檔：`prop-pillar.png`、`prop-brazier.png`、`prop-rubble.png`、`prop-chest-closed.png`、`prop-chest-open.png`、`prop-fallen-hero.png` | 各 512×512 透明 PNG（Format32bppArgb；182–406 KB；內容底部位於 96% 高度＝`PROP_ANCHOR_Y 0.96`） | ComfyUI `image_z_image_turbo`（本機；1024×1024 白底、steps 10；raw 在 ignored `art/incoming/generated/scene/z-image-turbo_*.png`；`scripts/process-d18-art.ps1` 去背；選用 raw 見 §3.9） | **已接入（D-18）**：`src/game/render/sceneArt.ts` `SCENE_PROPS`（texture key `prop-<id>`、display：pillar 230／brazier 116／rubble 118／chest 76／fallen 128、anchorY 0.96）；`GameScene.preload` 載入、`drawWorld` 以 y-sort sprite 畫障礙物／寶箱（`.opened` 換 `chest-open`）／倒地勇者，`textures.exists` 缺檔時退回原 `drawObstacle`／`drawChest`／`drawFallenHero` 向量 |
| `loot/`（D-18 生成，非 incoming） | 4 檔：`loot-gold.png`（192×192）、`loot-emberDust.png`、`loot-shard.png`、`loot-gloamResidue.png`（各 128×128） | 透明 PNG（14,560–44,861 B） | ComfyUI `image_z_image_turbo`（raw 在 ignored `art/incoming/generated/loot/`；`scripts/process-d18-art.ps1` 去背；選用 raw 見 §3.9） | **已接入（D-18）**：`sceneArt.ts` `LOOT_ART`／`materialLootArtId`；`GameScene.drawLoot` 以 pooled `lootSprites`（depth 2002–2003）畫金幣堆、材料圖示（上下浮動）、掉落物品用 `item-art-<id>` 預載的 35 張 item 圖示＋稀有度色框；缺 texture 時退回原向量金幣／菱形／rarity pips |
| `ui/`（D-18 生成，非 incoming） | 8 檔：`icon-pause.png`、`icon-arrow.png`、`icon-voice.png`（各 128×128）＋`rarity-common.png`、`rarity-magic.png`、`rarity-rare.png`、`rarity-legendary.png`、`rarity-set.png`（各 64×64） | 透明 PNG（3,778–19,517 B） | ComfyUI `image_z_image_turbo`（raw 在 ignored `art/incoming/generated/ui/`；`scripts/process-d18-art.ps1` 去背；選用 raw 見 §3.9） | **已接入（D-18）**：`assets.ts::UiIconId`／`uiIconUrl(id)`／`RarityMarkId`／`rarityIconUrl(rarity)`；`icons.tsx` `UiGlyphIcon` 讓 `PauseIcon`／`ArrowIcon`／`VoiceIcon` 改 `<img className="ui-glyph">`，移除未使用的 `CrestIcon`／`SkillIcon`／`DodgeIcon`／`PotionIcon` SVG；`ItemTooltip.tsx::RarityMark` 改 `<img>`（移除 5 個稀有度 SVG）；`ItemGlyph` 僅保留為 item 圖載入失敗 fallback；`global.css` `.ui-glyph` 與 img `object-fit: contain` |
| `vfx/` | `vfx-01.png`、`vfx-02.png` | 各 1024×1024 RGB（4×4 cells 256，純黑底加法用） | `VFX_SHEET_01`、`VFX_SHEET_02` | 未接入（待 D-6／特效貼圖整合） |
| `ui/` | `crest-ironbound.png`、`crest-gloamhunter.png`、`crest-cinderweaver.png` + 對應 `-dim.png` 3 張 | 各 256×256 PNG | `UI_CLASS_CRESTS`（3×2：上排亮色、下排暗色） | **已接入**：HUD 左上職業徽記（`classCrestUrl`）、角色建立職業卡片小徽記 |
| `ui/` | `tab-skills.png`、`tab-talents.png`、`tab-attributes.png`、`tab-inventory.png`、`tab-quests.png`、`tab-codex.png`、`tab-save.png`、`tab-settings.png` | 各 128×128 PNG | `UI_TAB_ICONS`（4×2 row-major） | **已接入**：BuildDialog 3 個分頁圖示（skills／talents／attributes）＋ **D-4 `HubView` 按鈕**（`tab-inventory` 背包、`tab-skills` 技能、`tab-settings` 暫停）與 **`HubDialog`**（`tab-quests` Mara 誓約紀錄、`tab-inventory`／`tab-codex` Old Pell 分頁）；`tab-save` 仍未使用（存檔面板在 PauseDialog 內無圖示） |
| `maps/` | `map-ch1-hub.jpg`、`map-ch1-a.jpg`、`map-ch1-b.jpg`、`map-ch1-boss.jpg` 及 `ch2-*`、`ch3-*`、`ch4-*` 共 16 張 | 各 1920×1080 JPEG q82（327–509 KB） | `MAP_CH{1..4}_{HUB,A,B,BOSS}`（2720×1530） | **已接入**：`map-ch1-hub.jpg`（D-4 `HubView` 背景）；`ch1-a`／`ch1-b`（D-5，`ch1-b` 0.44 冷色遮罩氛圍底）／`ch1-boss`；**`ch2-a`（D-7，shade 0.34）／`ch2-b`（D-7，QA WARN → 0.46 深青 `0x06141c` 遮罩氛圍底）／`ch2-boss`（D-7，shade 0.28）**；**`ch3-a`（D-8，shade 0.32）／`ch3-b`（D-8，shade 0.3）／`ch3-boss`（D-8，shade 0.3＋暖黑 `0x120a08` 遮罩）**；**`ch4-a`（D-9，shade 0.42＋午夜靛藍 `0x0a0e1e`）／`ch4-b`（D-9，shade 0.3＋`0x0d1024`）／`ch4-boss`（D-9，shade 0.42＋蝕黑 `0x0b0a12`；`MAP_CH4_A`／`MAP_CH4_BOSS` WARN 以重遮罩作氛圍底）**；未接入：`map-ch2-hub.jpg`、`map-ch3-hub.jpg`、`map-ch4-hub.jpg` 共 3 張（見 §3.4 地圖 QA 選用建議） |
| `maps/`（D-15 生成，非 incoming） | `map-rift-void.jpg`（D-15 新增 1 檔；`maps/` 當時累計 17 張，D-16 後共 **18 張**） | 1920×1080 JPEG q3、**271,606 B** | ComfyUI `image_z_image_turbo`（本機；seed 426818815；raw 在 ignored `art/incoming/generated/art/z-image-turbo_00006_.png`；見 §3.6） | **已接入（D-15）**：`RIFT_ARENA_PLATES['rift-void']`（shade 0.24、`0x0b0818`）；`mapArtUrl('rift-void')`；`GameScene` texture key `chapter-map-rift-void`；裂隙 `RIFT_ARENAS` 第 10 模組 `rift-void`（`ARENA_RIFT_VOID`）；`visual-qa` PASS |
| `maps/`（D-16 生成，非 incoming） | `map-proving.jpg`（1 檔；`maps/` 累計 **18 張**） | 1920×1080 JPEG q3、**268,781 B** | ComfyUI `image_z_image_turbo`（本機；3 批 6 候選 `z-image-turbo_00008_.png`–`00013_.png`，seed 20261228／20261229／20261230；最終選用 `00013_.png`＝2,812,538 B；raw 在 ignored `art/incoming/generated/art/`；見 §3.7） | **已接入（D-16）**：`PROVING_ARENA_PLATE = { mapId:'proving', shade:0.28, shadeColor:0x0b0a10 }`（`src/content/proving.ts`）；`mapArtUrl('proving')`；`GameScene` texture key `chapter-map-proving`；`applyZoneVisuals` proving 分支（缺檔 fallback 程序化 `arenaPlate`）；`visual-qa` raw／後製／實機皆 PASS |

### 3.3 視覺 QA 結論（`visual-qa` 子代理）

**A. 原圖（`art/incoming/` 2048/2720 母圖之預覽）**

- **4×4 角色／敵人 sprite（7 張）**：全部皆 4×4 等格、16 格非空、無文字、四向列順序正確（右下／左下／右上／左上）、欄位為 idle A/B＋walk A/B。
  - PASS：`SPR_GLOAMHUNTER`（最穩定）、`SPR_THRALL`（淡紫眼在縮圖不明顯；列 1/2 行走欄變化小）、`SPR_KNIGHT`（鎧甲偏亮鋼灰；苔蘚／紫眼不明顯；長戟多格貼近格界）、`SPR_BRIARHOUND`（部分格地面陰影為大片斜向抹痕）、`SPR_IRONBOUND`（性別表現偏中性；部分劍尖貼近格界）。
  - WARN：`SPR_CINDERWEAVER`（**列 4 為列 3 水平鏡像**→背面左上時法杖／提燈換到另一手；列 1/2 面向差異小）、`SPR_SHRIKE`（4 欄實為振翅循環相位；每格散落灰色碎羽雜點；各格大小不一致；部分翼尖貼界）。
- **`NPC_HUB_SPRITES`（2×2）WARN**：四位皆全身、可辨識且無互疊：TL 瑪拉（兜帽年長女性；手持彎頭木杖，**燈籠構造不明顯**）、TR 奧林（扛鎚鐵匠；鎚頭偏小）、BL 佩爾（圓眼鏡、卷軸筒、黑鐵鑰匙）、BR 艾洛溫（酒紅頭紗、黃銅香爐；**乳白雙眼在縮圖無法確認**）；灰底有暗角非平塗。
- **`B1_BELLWARDEN_P2`／`_P3` PASS**：與 raw P1 同角色；P2 裂縫加大、紫霧外洩；P3 鐘口碎裂、碎片與鎖鏈浮空、紫白強光；底部黑紫煙霧貼近底緣（~15–25px）。
- **raw `B2_TIDEBOUND_CURATOR.png`／`B3_MOLTEN_REGENT.png` 後製裁切檢查（D-8）**：`visual-qa` 確認兩張皆為灰底（123／124）可去背全身 figure、構圖與 CH2／CH3 設定相符 → `--boss` 產出 `boss/curator-p1.png`（bbox (192,84)-(1843,1980)，524 KB）與 `boss/regent-p1.png`（bbox (206,0)-(1668,1995)，485 KB）；後製輸出去背 QA：`curator-p1.png` **PASS**（無灰暈、無切邊、框景佳）；`regent-p1.png` **可用（WARN）**（角色本體完整，僅 raw 冠頂煙霧本身貼畫布上緣，被切約 10px；如需完美可補 `B3_REGENT_P1-v2.png`）。raw `CH2_ENEMY_SHEET.png`（2×2：TL undead scribe／TR mossy hound／BL floating brass lantern／BR barnacle brute）與 `CH3_ENEMY_SHEET.png`（2×2：TL lava-cracked hound／TR undead smith with hammer／BL furnace golem／BR ember moth）為 2×2 角色插畫、非四向 sprite，經 QA 僅作生圖參考（見 `docs/ART_PROMPT_PACK_D8.md`）。
- **D8 Art Pack 4×4 敵人表（4 張，2026-12-24 `visual-qa`）**：全部 16/16 格填滿、乾淨灰底、無文字／格線／浮水印、無跨格；四向列順序正確（右下／左下／右上／左上）、C1–C2 idle 幾乎相同、C3–C4 行走步態明確、比例穩定、皆為原創且非 CH1 thrall／knight 複製。
  - PASS：`SPR_ARCHIVIST`（步行抬腳清楚；小註：腰間卷軸／紙張在 R3↔R4 左右互換、紙張數 1–3 張變動）、`SPR_SLAGHUSK`（R3–R4 步幅大；小註：R4 砍刀多被臀部遮住）、`SPR_FURNACE_KNIGHT`（步態清楚；小註：R3–R4 鎚手／煙囪左右鏡像、煙霧貼近上緣、鎚子距格界 ~20px）。
  - WARN：`SPR_DROWNED`——R3–R4（背面）由正面 R1–R2 的雙手大砍刀變成單手砍刀＋另一手短棍，道具連續性不連續；四向順序與步態本身正確。
- **D-9 raw 空殼君王與結局插畫（2026-12-24 `visual-qa`）**：`B4_HOLLOW_SOVEREIGN.png`、`KEY_ENDING_REKINDLE.png`、`KEY_ENDING_SHATTER.png`、`KEY_ENDING_BEAR.png`、`KEY_LOADING_CH4.png` 全部 **PASS**——無文字／水印／既有 IP；B4 為無光之王立繪（灰白腐朽、尖刺金冠鑲餘燼寶石、紫羅蘭雙眼、裂紋透餘燼橙光鎏金重甲、鎖鏈、褐紅破布披風、右（畫面左）手按劍尖朝下斷誓巨劍、左臂化紫羅蘭幽魂觸鬚）；Rekindle＝晨曦中燃燒高塔與見證人群、Shatter＝日蝕下長劍刺入火壇迸裂、Bear＝孤身戴冠坐於王座胸前燃焰遠方城鎮寒微晨光。後製：`sovereign-p1.png` 深底合成 **PASS**（無灰暈／破洞／切邊，紫色觸鬚完整，底部淡灰霧氣如地面煙塵；raw 畫布右下角 (2047,2047) 單顆雜點不影響輸出，corner alpha 0）；`ending-{rekindle,shatter,bear}.jpg` 三張縮圖／彩色檢查 PASS。
- **CH4 Art Pack raw（4 張，2026-12-24 `visual-qa`，全圖目視＋像素取樣）**：全部 2048×2048、無文字／水印／UI／框線、無可讀符文、灰底均勻可去背（P2/P3 邊框均值 121.6、四角 160px 均值 120–123 無暗角；兩張表灰底 127–128≈`#808080`）、無跨格切邊。
  - `B4_HOLLOW_SOVEREIGN_P2.png` **WARN（主要內容 OK）**：與 P1 同角色同姿勢（剪影 IoU 0.947）、內容 bbox x 263–1690／y 48–2004（左／右／下留白 263／357／43px，與 P1 幾乎一致）、階段升級明顯（紫羅蘭靈焰王冠、紫眼、橙金裂縫更亮更廣、紫焰觸鬚更洶湧、巨劍淡紫金微光）；小偏差：頭頂靈焰留白 48px 較 P1（108px）緊但未切邊、「鎖鏈末端飄起」不明顯（仍垂鏈）、(2047,2047) 暗像素 (92,91,87) 與 P1 raw (96,95,91) 同為系統性 1px 邊角瑕疵（後製已清）。
  - `B4_HOLLOW_SOVEREIGN_P3.png` **WARN（效果齊備）**：背後暗紫日蝕光環、金白紫白烈焰冠、半熔金白紫裂光甲、鎖鏈浮空、紫金白焰巨劍、更大紫白觸鬚、灰燼盤旋；與 P1 IoU 0.829／與 P2 0.850（差異來自光環／浮鏈／觸鬚／劍焰擴張）；bbox x 260–1689／y 27–2005（左／右／下 260／358／42px 與 P1 一致）；小偏差：頂端烈焰 y=27（留白 27px 為四張最緊，未切邊）、無法明確數出 4–5 塊獨立浮空劍刃（呈現斷裂／烈焰分段感）、(2047,2047)=(85,86,81) 同 1px 邊角瑕疵（後製已清）。
  - `SPR_HOLLOW_SENTINEL.png` **WARN（版面／去背優異）**：4×4 16 格全滿（fg 48.9k–55.0k px）、無格線（格間 512/1024/1536 灰階 128.1–128.9）、無跨格切邊（bbox 21–489，劍尖側最小邊距 21–23px）、四向列順序正確（r0 右下、r1 左下、r2 右上背視、r3 左上背視；劍尖方向吻合）、欄位正確（c0/c1 idle 近似、c2/c3 步態交替）、比例穩定（高 418–433 ±3.5%）、灰底均勻、孤立雜點 0、四角乾淨；原創（無頭冷銀板甲＋空頸環紫焰、不對稱乾金肩甲、日蝕黑破裙、重型銀灰巨劍、胸甲冷紫裂光）；全圖下待確認：背向列 r2/r3 呈扛劍於肩（正面列腰前斜持，高度不同）、背向頭部像銀色後腦甲、肩甲左右鏡像；r0 idle A/B 差異 MAD 8.29 略大（目視近似）。後製深底預覽判 **PASS**（見下）。
  - `SPR_ECLIPSE_ACOLYTE.png` **WARN（版面極佳）**：4×4 16 格全滿（fg 56.7k–61.1k px）、無格線（126.7–127.5）、無跨格切邊（bbox 34–485，左右邊距 ≥87px、下緣 26–35px）、四向列順序正確（r0 右下正面彎月面罩／香爐胸前、r1 左下、r2 右上、r3 左上背影＋金披帶）、欄位正確（c0/c1 idle 相同、c2/c3 步行袍襬擺動）、比例穩定（高 436–449 ±3%）、四列道具一致（雙手捧黃銅黑曜石日蝕香爐，暗球＋黃銅新月環＋白紫光暈）、高尖帽兜漆黑＋單彎月、乾金披帶、原創；小偏差：腰側是小鈴鐺（2–3 顆帶鈴舌）＋鑰匙／垂飾而非小日蝕徽＋骨珠鍊、走路步幅較細（walk MAD 3.84–4.93 vs idle 2.35–4.51）。
- **CH4 Art Pack 後製與實機（2026-12-24 第二輪 `visual-qa` 深底預覽＋截圖）**：空殼君王 P1／P2／P3 深底並排 **PASS**（同角色同姿勢同比例、對齊無跳動；頭頂含 P3 光環無切邊、腳底／劍尖／觸鬚／鎖鏈完整；P3 浮空劍刃未見獨立刀但烈焰劍／光環已達階段效果；三張腳底灰塵底圈為原畫刻意效果、深底略灰亮非去背殘留）；`hollowSentinel.png` **PASS**（劍尖距格邊 20–30px 未切；無灰邊方塊／破洞／格線／雜點；四向大致正確——R2 較近純左側面可接受；道具／左右手一致；原創非 CH1 knight）；`eclipseAcolyte.png` **PASS**（兜帽尖距上緣 25–30px 未切；無灰邊／破洞／格線；深色兜帽與香爐紫白光點為刻意光效；四向、欄位、雙手捧香爐、金披帶一致；原創）；實機 ch4-boss P2／P3 **PASS**（立繪、縮圖、字幕、血條正常；P2 約玩家 1.5 倍、P3 1.7–1.8 倍）；ch4-a 新敵人 **PASS**（哨衛約玩家 1.3–1.5 倍、侍僧相近；無灰底方塊／白邊／破洞；WARN 為測試擺位：滿血哨衛依設計不顯示血條、右側敵人重疊遮擋、屍鴉被移出鏡頭）。
- **D8 Art Pack Boss P2／P3 對照（2026-12-24 `visual-qa`，3×2 深底對照圖）**：Curator P1/P2/P3 與 Regent P1/P2/P3 **全部 PASS**——P2／P3 與 P1 同角色、同姿勢、同比例（±5%）、無灰邊／缺塊／切邊。Curator P2：藤壺裂縫發青光、3 本漂浮書、青焰羽毛筆；P3：王冠青白火焰、白熱羽毛筆、更多熾燃書頁（小註：P2 頭頂右上方那本發光書在 P3 改成王冠火焰羽流，屬外觀變異）。Regent P2：熔岩裂縫擴大、胸爐更亮、戰鎚面與香爐發光；P3：風琴管王冠全燃、白熱熔甲、戰鎚包焰、香爐與餘燼帶；**戰鎚在畫面左、香爐在畫面右（與 P1 一致）**；P2／P3 最頂端煙霧貼近 raw 畫布上緣（王冠本身留白充足，非切邊）。
- **D8 Art Pack 後製 atlas 去背 QA（`visual-qa`，深底合成預覽）**：`drowned.png` **PASS**（r4c4 斧刃距左界 ~2px 未切邊；無灰邊／破洞）、`archivist.png` **PASS**（r3–r4 頭頂距上界 ~4px；青眼完整）、`slaghusk.png` **PASS**（餘燼細點與柔灰地影為原畫；橘焰完整）、`furnaceKnight.png` **WARN**（r1c4／r2c4 抬腿後方保留較大片原畫接觸灰影，疑似灰底殘留——非灰底方塊、胸焰與蒸氣完整；實機截圖未見灰邊）。
- **`VFX_SHEET_01` PASS（附註）**：16 格無跨格；灰煙／塵土類 5 格偏中灰，純加法混合下偏弱、宜改 screen 或帶 alpha 使用。
- **`VFX_SHEET_02` WARN**：16 格中 8 格貼近／碰到格界，**來源表 (1,1) 箭尾在整張圖最左緣已被硬切**；另有 3 格內容與清單小偏差（完整大雪花、紫電放射、金日芒）。本專案輸出保留等格構圖，未另行修補。
- **`ICON_SHEET_MISSING_01` PASS**：4×2、8/8 順序完全正確（誓約者指環／烙印者護手／最後餘燼墜／餘燼冠冕／傳奇精華／誓約戟／木圓盾／日紋鳶盾）；小偏差：誓約戟的發光斷環紋在刃面而非柄身。
- **`UI_CLASS_CRESTS` WARN**：3×2、6 格對應正確（上排亮／下排暗）；鐵誓者**亮版戒環閉合、暗版斷開**（不一致）；鐵誓者與暮獵人都以羽翼為主輪廓、辨識度偏弱；c1／c2 翼飾在來源幾近相接。
- **`UI_TAB_ICONS` PASS**：4×2、8/8 順序正確（交叉劍／荊棘環／四芒星／背包／卷軸／書本／鑰匙／齒輪）；兩列內容向畫布中線靠攏（需按內容置中而非均分格）；鑰匙特別細長。
- **16 張地圖（`MAP_CH1..4_{HUB,A,B,BOSS}`）**：全部無角色／生物／UI／文字／水印、無外框；俯角多在 35–45°（CH2_BOSS≈31°、CH1_BOSS≈35.5°、CH2_HUB≈37° 最接近 2:1）。

| 地圖 | 判定 | 重點 |
|---|---|---|
| `MAP_CH1_HUB` | PASS | 灰燼堡廣場：中央偏左石爐、右側鐵匠鋪、上緣望塔、左下木門；可走約 30–35%，俯角偏陡（40–45°）；適合 D-4 樞紐底圖 |
| `MAP_CH1_A` | PASS | 泣松林：最空曠（50–55%），外圍拱門／墓碑／倒木／荊棘 |
| `MAP_CH1_B` | **FAIL** | 禮拜堂：**四角大片純黑非滿版**（主體僅佔中央 70–75%）、長軸斜置、被柱／長椅／鐵鏈／水道分割；不建議直接疊格線（需遮罩或重製） |
| `MAP_CH1_BOSS` | PASS | 鳴鐘塔：圓形平台約 35.5°、4 火盆、上緣偏左巨鐘；中央乾淨約 45–50%，僅需圓形 walk mask |
| `MAP_CH2_HUB` | PASS | 鹽霧鎮港口：大片平整木板廣場（50–55%），俯角約 37° |
| `MAP_CH2_A` | PASS | 霧潮沼：中央菱石＋四向木橋（略對稱），橋面窄 |
| `MAP_CH2_B` | WARN | 沉海書庫：圓形大廳外四角有小片純黑（3–6%）、中央被四段水池環帶切碎（乾淨約 30–35%） |
| `MAP_CH2_BOSS` | PASS（本批最佳） | 沉讀深淵：俯角≈31°、滿版、圓形台面乾淨（22–30%） |
| `MAP_CH3_HUB` | PASS | 燼門關：地板自帶約 1.8:1 黃銅菱形格；左上熔岩流道略侵入 |
| `MAP_CH3_A` | PASS | 燼脈礦坑：可走 50–55%，主礦車軌道斜穿中央（貼地裝飾） |
| `MAP_CH3_B` | PASS | 深爐工坊：最對稱菱形石台＋熔岩護城河，**疊 2:1 格線首選** |
| `MAP_CH3_BOSS` | PASS（附註） | 心爐王座：圓形平台≈1.84:1、右上有心爐鍋爐；地面同心圓與菱形格線不和諧，宜圓形遮罩 |
| `MAP_CH4_HUB` | WARN | 最後壁壘：**營火坑在院地中央偏右、地圖桌在院內左上**，真正乾淨可走僅約 30–34% 且不對稱 |
| `MAP_CH4_A` | WARN（滿版格線 FAIL） | 寂靜長堤：可走面為斜向帶狀橋面（40–45%），左上／右下各約 18–22% 為雲霧與橋拱，6 座石像（2 座內推） |
| `MAP_CH4_B` | PASS（附註） | 空殼大教堂：中殿平坦、星芒軸向對齊 2:1（但地面橢圓≈2.2:1 略扁）；場內長椅需列障礙 |
| `MAP_CH4_BOSS` | WARN | 灰燼王座：圓台佳，但上緣王座／斷柱佔位，地面橙色裂隙與紫電為畫死特效、易與動態預警混淆、並有偽符文環 |

> 疊 2:1 格線／角色最適合排序：**CH3_B → CH3_HUB → CH4_B → CH3_A → CH2_BOSS → CH1_BOSS → CH2_HUB → CH1_A → CH1_HUB**。`CH1_B` 最不適合直接當可玩底板（D-5 沉鐘禮拜堂若用此圖需以深色遮罩蓋黑角，或先以程式繪製底板替代）。

**B. 後製切片 QA（去背／切圖輸出）**

- **灰底去背圖（class atlases、enemy atlases、npc individuals、boss phases；D-8 補件的 `curator-p2/p3`、`regent-p2/p3`、`drowned`／`archivist`／`slaghusk`／`furnaceKnight` 見上兩段）**：以深色棋盤格合成預覽逐張檢查 → **全部 PASS／可用**：無明顯灰暈、破洞或內容切邊；燼術師法杖光暈、暮獵人斗篷、屍鴉羽毛、棘犬荊棘、鳴鐘守 P1–P3 王冠／鎚子／底部煙霧皆完整；NPC 4 張置中全身。備註：棘犬保留較大片腳底灰影；騎士長戟在部分格貼近格邊（少數儲存格邊界殘留 alpha ≤ 64/255 的微光，非內容切邊；`thrall`／`briarhound` 各 1 格、`shrike` 1 格邊界殘留 ≤ 28/255）。經調整 `lo=15, hi=38` 後，戰鬥畫面 QA 回報的「空殼奴腳下淺灰方塊／條狀」已消除（重測截圖無方塊）。
- **深底切片（items／crests／tabs）**：共 3 輪重切（1. 投影切 → 2. 區塊夾範圍導致切邊 → 3. 連通元件＋中點界線 refinement + 固定底板 + 內容中心對齊）。最終數值檢查（輸出檔內容 bbox 對比底板）：
  - `items/*.png`（8 張）：四邊留白最小 **15px**（多數 18–64px），內容尺寸 ≤ 222×226（256 格）；僅兩格 WARN 註記：`lastEmberPendant` 左側有原圖自帶的垂掛鏈飾（被 QA 讀成殘片）、`oathHalberd` 右緣弧形為刃部裝飾（經連通元件座標確認皆位於各自原圖名義格內，非鄰格混入）；`cinderCirclet` 內容較扁（視覺置中良好）。
  - `ui/crest-*.png`（6 張）：**PASS**，留白 ≥18px，6 格完整、底色一致；下排暗色版偏暗，適合未選中態。
  - `ui/tab-*.png`（8 張）：**PASS**，留白 ≥8px（128 格），完整、置中、無混入；`tab-save` 鑰匙本體細長（內容約 49×110）。
- **實際接入驗證**：inventory 以匯入測試存檔（8 件新基底在背包＋5 件裝備中）檢視 → 13 張 `img.item-icon` 全部 `naturalWidth=256`、無 console error；BuildDialog 3 個分頁圖示、HUD 職業徽記、角色選擇職業卡徽記皆載入正常。`visual-qa` 截圖 QA：技能面板 WARN（未選中分頁圖示偏暗／外框風格不一，已可讀）、背包 PASS（傳奇精華小圖示可辨、與前四項純色條風格略異）、戰鬥畫面精靈整合在修正去背後重測正常。

### 3.4 已知偏差與待辦（新圖包）

1. `SPR_CINDERWEAVER` 第 4 列是第 3 列鏡像（背面左上的法杖／提燈在另一手）→ 遊戲中左上背面行走時會看到法器換邊；不影響可玩性，若要完美需重繪或改以第 3 列代替第 4 列（目前未改）。`SPR_DROWNED`（D8）背面 R3–R4 亦有道具不連續（雙手大砍刀 → 單手砍刀＋短棍）與 `SPR_FURNACE_KNIGHT` R3–R4 鎚手／煙囪左右鏡像，程度輕微、不影響可玩性，可待 `-v2` 補件。
2. `SPR_SHRIKE` 各格大小略有差異、有碎羽雜點；4 欄以「振翅循環」播放（`enemyFrame(..., flying=true)` 依時間輪播 0–3 欄）。
3. `VFX_SHEET_02` 來源表 (1,1) 箭尾在來源最左緣被切、8/16 格貼邊；`VFX_SHEET_01` 灰煙／塵土在加法混合下偏弱 → 接入特效系統時需逐格挑選與混合模式調整（`vfxArtUrl('01'|'02')` 已備）。
4. 地圖：`MAP_CH1_B` FAIL（黑角、斜置）；`CH2_B`／`CH4_HUB`／`CH4_A`／`CH4_BOSS` WARN（見上表）。**D-4 已用 `MAP_CH1_HUB`（PASS）作為樞紐背景（`env-ch1-hub.jpg` 仍未用）**；D-5 泣松林用 `MAP_CH1_A`，Boss 場用 `MAP_CH1_BOSS`，禮拜堂先程式底板或遮罩 `MAP_CH1_B`。
5. 缺失素材狀態：**配樂／音效已於 2026-12-23 收件**（`DUSKHOLLOW_Audio_Pack.zip` → `art/incoming/audio/` 65 檔＋`README.md`＋`MANIFEST.json`；收件、獨立驗證、風險與 D-6 接入紀錄見 **§5**，已驗證並已於 D-6 接入）。**`DUSKHOLLOW_D8_Art_Pack.zip` 已於 2026-12-24 收件並接入（8 張 P0）**：`B2_CURATOR_P2/P3.png`、`B3_REGENT_P2/P3.png`、`SPR_DROWNED.png`、`SPR_ARCHIVIST.png`、`SPR_SLAGHUSK.png`、`SPR_FURNACE_KNIGHT.png`（2048×2048 PNG，Gemini Image Generation 2K；zip 39.97 MB 保留根目錄，PNG 在 `art/incoming/` 被 gitignore、不入庫；`D8_notes.md`／`D8_MANIFEST.json` 入庫）。**D-9 已由 raw 後製接入**：`B4_HOLLOW_SOVEREIGN.png` → `boss/sovereign-p1.png`（`--boss`）、`KEY_ENDING_{REKINDLE,SHATTER,BEAR}.png` → `endings/ending-{rekindle,shatter,bear}.jpg`（新 `--endings`）。**`DUSKHOLLOW_CH4_Art_Pack.zip` 已於 2026-12-24 收件並接入（4 張 P0 全數到齊）**：`B4_HOLLOW_SOVEREIGN_P2.png`、`B4_HOLLOW_SOVEREIGN_P3.png`、`SPR_HOLLOW_SENTINEL.png`、`SPR_ECLIPSE_ACOLYTE.png`（各 2048×2048 PNG，Gemini Image Generation 2K，seed 未提供；zip 18.29 MB 保留根目錄，PNG 在 `art/incoming/` 被 gitignore、不入庫；`CH4_notes.md`／`CH4_MANIFEST.json` 入庫）。**已全部後製並接入**（`boss/sovereign-p2/p3.png`、`sprites/hollowSentinel.png`／`eclipseAcolyte.png`；`BOSS_ART_MAX_PHASE.sovereign = 3`、`ACTOR_ATLASES` 13 筆、`ENEMY_TINTS = {}`）。**目前沒有阻塞性的缺圖**；僅剩可選／未來補件：章節結算插畫 `KEY_CHAPTER_CLEAR_CH1..3`、`SPR_DROWNED-v2` 修正 R3–R4 道具、`SPR_FURNACE_KNIGHT-v2` 縮小抬腿灰影、`B3_REGENT_P1/P2/P3-v2` 冠頂煙霧留白、世界地圖、自訂游標、NPC 表情、PWA 圖示；交付方自評想替換的擬聲類音效（`sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt`）可用 `-v2` 補件。若日後再補圖，`scripts/process-incoming-art.ps1` 的 `--boss`／`--sprites`（支援 `-CleanCorners`）／`--endings` 加檔名即可。
6. raw 56 張的既有缺口仍在：`NPC_CORE_PORTRAITS` 胸像、`CH1_PROPS_SHEET`、`ICON_SHEET_WEAPONS/ARMOR_JEWELRY/CONSUMABLES/LEGENDARIES/SET_EMBLEMS`、`ENV_CH1_*`、`KEY_LOADING_CH1` 尚未後製（本輪只後製了新圖包 + raw `B1_BELLWARDEN` 以配對 P2/P3）。目前背包中非 8 件新基底的物品仍顯示 SVG 圖示。

### 3.5 D-4～D-9 接入紀錄（2026-12-23～24，含 CH4 美術包）

- **新增接入（無重新後製；沿用 `scripts/process-incoming-art.ps1` 既有輸出）**：
  - `maps/map-ch1-hub.jpg` → `src/ui/HubView.tsx` 背景（`mapArtUrl('ch1-hub')`）：以 16:9 `.hub__frame` 等比例置中（`width: min(100vw, 177.78vh)`），`background-size: cover`，疊 `.hub__shade` 深色漸層＋徑向暗角讓 DOM 可讀；無格線、無遮罩可走區（樞紐是 DOM 站點場景，角色不在地圖上行走）。
  - `npc/{mara,orrin,oldPell,elowen}.png`（4 張 384px）→ `HubView` 的 4 個 NPC 站點按鈕（`npcArtUrl(id)`、`object-fit: contain`、CSS idle 浮動 ±4px 可由 `prefers-reduced-motion` 關閉）與 `HubDialog` 標頭 92×104 立繪框（全圖 contain，未裁頭肩）。站點百分比座標（`src/content/hub.ts::HUB_NPCS`）：瑪拉 19%/44%、奧林 76%/52%、老佩爾 64%/78%、艾洛溫 37%/64%（以 16:9 底圖為準；`translate(-50%, -76%)`）。`visual-qa` 截圖：艾洛溫正好站在中央石爐旁、奧林在右側鐵匠舖前、瑪拉在左側攤位、老佩爾在右下方，與地圖景物相符；名牌不遮住人物或重要元素。
  - `ui/tab-{inventory,quests,codex,skills,settings}.png` → 樞紐頂部按鈕（背包／技能／暫停）、Mara 誓約紀錄標題（quests）、Old Pell 分頁（inventory／codex）；連同 BuildDialog 的 skills／talents／attributes，8 張分頁圖示僅 `tab-save.png` 尚未使用。
  - `ItemTooltip` 新增「淬煉 +N」區塊（`inv.refineBonus`）與 `itemName` 的 `+N` 後綴——純 DOM／文字，未新增圖像資產。
- **D-5／D-6／D-7 已接入**：`boss/bellwarden-p1..p3.png`、`maps/map-ch1-a.jpg`／`map-ch1-b.jpg`（遮罩氛圍底）／`map-ch1-boss.jpg`、`sprites/briarhound.png`／`shrike.png`、`maps/map-ch2-a.jpg`／`map-ch2-b.jpg`（0.46 遮罩氛圍底）／`map-ch2-boss.jpg`、65 個音訊檔（§5.4）。
- **D-8 新增接入（2026-12-24，第三章）**：
  - `maps/map-ch3-a.jpg`（燼脈礦坑，shade 0.32）、`maps/map-ch3-b.jpg`（深爐工坊，shade 0.3）、`maps/map-ch3-boss.jpg`（心爐王座，shade 0.3＋暖黑 `0x120a08` 遮罩）→ `GameScene.preload`／`applyZoneVisuals` 讀 `CHAPTER_ZONES`。
  - `boss/curator-p1.png`、`boss/regent-p1.png`（640×640 RGBA，由 raw `B2_TIDEBOUND_CURATOR.png`／`B3_MOLTEN_REGENT.png` 經 `process-incoming-art.ps1 --boss` 後製）→ `assets.ts::BOSS_ART_MAX_PHASE`（bellwarden 3／curator 1／regent 1）、`bossArtSrc(boss, phase)`；`Hud` Boss 血條頭像（`.boss-bar[data-boss='curator'|'regent']` 主題）、`ChapterClearDialog` 結算立繪、`GameScene` 戰場立繪（`boss-<id>-p<phase>`，P2／P3 未交付時 clamp 到 P1）。
  - CH2／CH3 新敵人（`drowned`／`archivist`／`slaghusk`／`furnaceKnight`）與 `regent` 無新 atlas → `ENEMY_ATLAS_ALIASES`（thrall／knight）＋`ENEMY_TINTS`（青／橙）重配色佔位；`BOSS_PHASE_TINTS` 僅在無立繪時作為 fallback（regent `[0xd98a5a, 0xff9a4a, 0xffd27a]`）。`CH2_ENEMY_SHEET.png`／`CH3_ENEMY_SHEET.png`（raw 2×2 插畫）與 `CH2_PROPS_SHEET.png`／`CH3_PROPS_SHEET.png`（raw 4×2）未後製、僅作生圖參考。
  - **仍未使用的既有後製素材（D-8 結尾當時）**：`sprites/npc-hub.png`（2×2 atlas，改以 4 張單圖取代）、`env-ch1-hub.jpg`（改以 `map-ch1-hub.jpg` 作背景）、`maps/map-ch2-hub.jpg`、`maps/map-ch3-hub.jpg` 與 `map-ch4-*` 共 **6 張**、`vfx/vfx-01..02.png`（D-6～D-8 選配未做）。（D-9 已接入 `map-ch4-{a,b,boss}.jpg`，見下；剩 `map-ch2-hub.jpg`／`map-ch3-hub.jpg`／`map-ch4-hub.jpg`、`vfx`、`npc-hub.png`、`env-ch1-hub.jpg` 未用。）
- **D-8 美術補件接入（2026-12-24，`DUSKHOLLOW_D8_Art_Pack.zip`）**：
  - `boss/curator-p2.png`（518,819 B）、`curator-p3.png`（570,888 B）、`regent-p2.png`（518,674 B）、`regent-p3.png`（565,669 B）→ `--boss` `CutGreyFigure`（640×640 RGBA、pad 0.05；bbox 與 crop 見 HANDOFF §2.2）。`src/app/assets.ts::BOSS_ART_MAX_PHASE` 改 `{ bellwarden: 3, curator: 3, regent: 3 }` → HUD Boss 血條頭像、`ChapterClearDialog` 結算立繪（phase 3）、`GameScene` 戰場立繪（每階段換圖）全部自動吃到（`Hud.tsx`／`ChapterClearDialog.tsx`／`GameScene.bossTexKey` 原本即通用）。
  - `sprites/drowned.png`（851,963 B）、`archivist.png`（1,108,776 B）、`slaghusk.png`（933,115 B）、`furnaceKnight.png`（1,017,720 B）→ `--sprites -CleanCorners`（1024×1024 RGBA）；`atlas.json` anchors：drowned (0.4902, 0.9573)、archivist (0.5, 0.9943)、slaghusk (0.4989, 0.9945)、furnaceKnight (0.5, 0.9954)。`src/game/render/sprites.ts::ACTOR_ATLASES` 加 4 筆（display drowned 102／archivist 144／slaghusk 102／furnaceKnight 146）、`ENEMY_ATLAS_ALIASES` 縮為 `{ curator: 'knight', regent: 'knight' }`、`ENEMY_TINTS = {}`；`GameScene.drawOverlay` 血條高／`onEnemyHitFx` lift 微調（見 HANDOFF §1.4）。
  - **角落雜訊處理**：D8 的 DROWNED／ARCHIVIST／FURNACE_KNIGHT raw 在整張畫布 (2047,2047) 各有一顆深色雜點（CH1 `SPR_THRALL` 在 (0,2047) 也有，但既有表未重產以維持位元組不變）。`process-incoming-art.ps1` 的 `BuildGreyAtlas` 新增 `cleanCorners`（`Export-SpriteSheet -CleanCorners`）：先以內側鄰像素覆蓋四角再 key；僅套用於 4 張選配表，結果 16 格 0 格邊 alpha 外露、anchor 回到 ~0.5；既有 7 張 atlas SHA-256 不變。
  - **D-8 當時 CH4 仍未提供**：CH4 敵人四向 sprite 與空殼君王 Boss P2／P3 立繪（其後 2026-12-24 已由 `DUSKHOLLOW_CH4_Art_Pack.zip` 補齊並接入，見下）。
- **D-9 新增接入（2026-12-24，第四章＋三結局；全部由 `art/raw/` 後製，無新 incoming）**：
  - `scripts/process-incoming-art.ps1 --boss` 新增 raw `B4_HOLLOW_SOVEREIGN.png` → `boss/sovereign-p1.png`（640×640 RGBA，431,525 B；bg 123、bbox (286,108)-(2047,2047)、crop (0,0,side=2048)；raw (2047,2047) 單顆雜點不影響輸出）。`assets.ts::BOSS_ART_MAX_PHASE` 加 `sovereign`（D-9 先 1；CH4 美術包後 = 3）；`GameScene.preload`／`applyZoneVisuals` 讀 `CHAPTER_ZONES`；`Hud.tsx` 血條 `.boss-bar[data-boss='sovereign']` 紫色主題；`ChapterClearDialog` 結算立繪、`GameScene` 戰場立繪皆走同一 `bossArtSrc`。
  - 新 `--endings`：raw `KEY_ENDING_{REKINDLE,SHATTER,BEAR}.png`（2720×1530）→ `art/endings/ending-{rekindle,shatter,bear}.jpg`（1600×900 q85；220,526／234,648／220,817 B）。`assets.ts::endingArtUrl(id)`；`src/ui/EndingDialog.tsx`（三選一卡片、確認頁、結果頁大圖）、`HubDialog` Old Pell 圖鑑「結局收藏」縮圖。
  - `maps/map-ch4-a.jpg`（寂靜長堤，shade 0.42＋午夜靛藍 `0x0a0e1e` 遮罩氛圍底——`MAP_CH4_A` WARN 斜向帶狀橋面／前景巨大雕像，`visual-qa` 判可接受）、`maps/map-ch4-b.jpg`（空殼大教堂，shade 0.3＋`0x0d1024`）、`maps/map-ch4-boss.jpg`（灰燼王座，shade 0.42＋蝕黑 `0x0b0a12` 遮罩——`MAP_CH4_BOSS` WARN 橙裂／偽符文環以重遮罩壓掉）→ `CHAPTER_ZONES`。
  - CH4 新敵人 `hollowSentinel`／`eclipseAcolyte`（D-9 當時）無新 atlas → `ENEMY_ATLAS_ALIASES`（knight）＋`ENEMY_TINTS`（`0xc8c6e8`／`0x9a7ce0`）重配色佔位（**CH4 美術包後已改專屬 atlas、`ENEMY_TINTS = {}`，見下**）；`sovereign` alias＋`BOSS_PHASE_TINTS.sovereign` 僅無立繪 fallback；`GameScene` 血條高（hollowSentinel 132／eclipseAcolyte 146）、命中 lift（128／138）、影子 scale 1.25（CH4 美術包後沿用）。`CH4_ENEMY_SHEET.png`／`CH4_PROPS_SHEET.png`（raw）仍未後製、僅作生圖參考。
- **D-9 CH4 美術包接入（2026-12-24，`DUSKHOLLOW_CH4_Art_Pack.zip` 18.29 MB）**：
  - **收件**：4 PNG（`B4_HOLLOW_SOVEREIGN_P2.png` 4,964,630 B、`B4_HOLLOW_SOVEREIGN_P3.png` 5,186,606 B、`SPR_HOLLOW_SENTINEL.png` 4,189,862 B、`SPR_ECLIPSE_ACOLYTE.png` 3,946,808 B；各 2048×2048、24bpp RGB；SHA-256 與 zip 內一致、無覆蓋）複製到 `art/incoming/`；`notes.md`／`MANIFEST.json` 另存 `CH4_notes.md`／`CH4_MANIFEST.json` 入庫（PNG 原圖與 zip 不入庫）。
  - `--boss`（`CutGreyFigure` 加 cleanCorners 重載；B4 三階段皆清角）→ `boss/sovereign-p2.png`（465,178 B；bg 121、bbox (286,52)-(1687,2002)、crop (0,0,side=2048)）、`sovereign-p3.png`（557,376 B；bg 121、bbox (285,27)-(1686,2002)、crop (0,0,side=2048)）；`sovereign-p1.png` 重跑不變（431,525 B）。`BOSS_ART_MAX_PHASE` 改 `{ bellwarden: 3, curator: 3, regent: 3, sovereign: 3 }` → `GameScene.preload` 自動多載 2 張（共 12 張），`Hud` 血條頭像／`ChapterClearDialog`／戰場立繪自動每階段換圖（無 UI 程式改動）。
  - `--sprites -CleanCorners` → `sprites/hollowSentinel.png`（830,707 B；union (21,53)-(489,485)、crop (13,27,side=485)、anchor 0.5/0.9584）、`sprites/eclipseAcolyte.png`（881,226 B；union (87,34)-(418,484)、crop (20,26,side=467)、anchor 0.4989/0.9949）；1024×1024 RGBA、16 格 0 格邊 alpha 外露；`atlas.json` 加 2 筆（14 筆含 npc-hub）；既有 11 張 atlas 位元組不變。`ACTOR_ATLASES` 加 2 筆（display hollowSentinel 142／eclipseAcolyte 144）、`ENEMY_ATLAS_ALIASES` 移除兩者（只餘 `curator`／`regent`／`sovereign` → `knight`）、`ENEMY_TINTS = {}`；`GameScene` 血條高／lift／shadowScale 沿用 D-9 數值（只改註解）；`sprites.test.ts` 更新期望。
  - **偏差／備註**：P3 頂端火焰留白 27px、P2 48px（皆未切邊；勿再用更緊裁切）；P2 鎖鏈末端飄起不明顯、P3 無明確 4–5 塊獨立浮空劍刃；侍僧腰飾小鈴鐺＋鑰匙、步幅較細；哨衛背向列扛劍姿勢與正面不同、R2 近純左側面；兩張表灰底 ~128（非 122）；三張立繪腳底灰塵底圈為原畫刻意效果。以上皆為非阻塞小偏差，可接受或日後 `-v2`。
- **未新增後製偏差**：沿用 §3.3–3.4 已記錄的偏差（`NPC_HUB_SPRITES` 瑪拉燈籠不明顯、艾洛溫乳白瞳未確認；`MAP_CH1_HUB` 俯角偏陡 40–45°、可走區約 30–35%——作為 DOM 背景不影響可玩性；`MAP_CH1_B` FAIL 等）。D-9 新增：`MAP_CH4_A` 前景巨大雕像在畫面下方略柔、`MAP_CH4_BOSS` 左側畫死橙裂在重遮罩下仍隱約可見——皆經 `visual-qa` 判為可接受氛圍；`sovereign-p1` 腳底保留原畫淡灰霧氣（如地面煙塵）。CH4 美術包新增：`sovereign-p2/p3` 腳底刻意灰塵底圈、P3 頂端烈焰緊貼上緣前 27px、P3 無獨立浮空劍刃、P2 鎖鏈未飄起、侍僧腰飾與步幅小偏差（見上）。
- **未後製 raw 仍不變**：`NPC_CORE_PORTRAITS`（可作日後更精緻的 NPC 對話胸像）、`CH1_PROPS_SHEET`、5 張 raw 物品圖示表、`ENV_CH1_*`、`KEY_LOADING_CH1`、UI 套件等（選配，不阻塞 D-5）。

### 3.6 D-15 生成素材：ComfyUI `map-rift-void.jpg`（2026-12-28；本機 MCP 工具）

> 原始生成檔在 `art/incoming/generated/art/`（本機、`.gitignore` 已加 `art/incoming/generated/`、**不入庫**）；後製輸出在 `public/assets/art/maps/`。

| 輸出檔（`public/assets/art/`） | 來源／工具 | 生成規格 | 輸出尺寸／大小 | 用途 | 後製 |
|---|---|---|---|---|---|
| `maps/map-rift-void.jpg` | ComfyUI 0.50.0 `image_z_image_turbo`（本機 RTX 4080 SUPER；原創 prompt） | 1920×1088、steps 10、batch 2、seed **426818815**；候選 `z-image-turbo_00006_.png`（2,550,816 B）**選用**／`00007_.png`（2,567,706 B）未採用 | 1920×1080 JPEG q3、**271,606 B** | 暮蝕裂隙 `rift-void` 專屬底板（`RIFT_ARENA_PLATES['rift-void']`；`mapArtUrl('rift-void')`；`GameScene` texture key `chapter-map-rift-void`，疊 24% 深紫遮罩 `0x0b0818`） | `crop=1920:1080:0:4`（去掉頂部 4px、維持 16:9）→ JPEG q3 |

- **Prompt（D-15 實際送入，原創；英文摘要）**：*"The Gloam Rift" — vast dark-fantasy arena on a floating black-obsidian platform, dimetric three-quarter top-down game background, wide flat central stone floor with a faint rune-carved violet oath ring, four obsidian pillars and two braziers with ember-orange flames at the corners, cracks glowing warm ember gold, deep purple-black abyss and violet mist below, distant broken spires, cold moonlight rim light, painterly epic style, high detail, no characters, no creatures, no text, no UI, no watermark, no border.* Negative：characters, creatures, people, monsters, text, letters, readable runes, watermark, UI, HUD, frame, border, logo, bright sky. 全部為專案原創描述，未引用既有作品／IP。
- **候選 QA（`visual-qa`）**：兩張皆無文字／水印／UI／角色；選用 #00006（平台完整置中、中央平坦石板地與紫色誓約環清晰、紫黑深淵＋橙金裂縫與火盆史詩感強）；#00007 未採用（平台底部與兩側被裁切、下方兩隻大烏鴉易誤認為單位）。
- **後製輸出 QA（`visual-qa`）**：**PASS**——仍銳利、紫霧漸層無色帶／色塊／壓縮偽影、平台完整、無文字生物 UI。
- **接入**：`content/rift.ts` `RIFT_ARENAS` 9→10（+`'rift-void'`；`RiftRunSchema` 自動接受）＋`RIFT_ARENA_PLATES = { 'rift-void': { mapId:'rift-void', shade:0.24, shadeColor:0x0b0818 } }`；`sim/arena.ts` 新增 `ARENA_RIFT_VOID`（32×26；4 根虛空石柱 `void-pillar-{nw,ne,sw,se}`、2 塊中央浮石 `void-shard-{w,e}`、2 火盆 `void-brazier-{w,e}` 共 8 障礙；7 出生點；`playerStart (16,20.4)`；`chestPos (25.2,21.2)`）＋`arenaForZone('rift-void')`；`GameScene.ts` `preload` 依 `RIFT_ARENA_PLATES` 載入底板（URL 走 `mapArtUrl(plate.mapId)`），`applyZoneVisuals('rift')` 先查 `RIFT_ARENA_PLATES[run.arenaId]`，無則沿用 `CHAPTER_ZONES[run.arenaId]`＋shade +0.06。實機截圖 `visual-qa` **PASS**（底板鋪滿無接縫、右上紫誓約環／橙金裂縫／右下火盆與深淵霧可見、HUD 與波次橫幅清楚；小觀察：角色略小、暗袍在紫地板對比稍弱、左側黑柱偏重，可接受）。
- **偏差／限制**：AI 底板非精確對齊可走邊界（沿用所有章節底板慣例）；`ARENA_RIFT_VOID` 的 8 障礙為手動布局非依圖描邊；`rift-void` 為 10 模組之一（`rollRiftRun` 均等，約 10%）；角色小／暗袍對比弱為既有 sprite 比例與配色，未改角色美術。

### 3.7 D-16 生成素材：ComfyUI `map-proving.jpg`（2026-12-28；灰燼試煉場專屬底板）

> 使用者指示：「灰燼試煉場是不是沒有專用的地圖圖檔，請幫我生成使用漂亮的圖檔」。原程式：`ARENA`（32×26，4 柱／2 火盆／2 碎石）＋`ArenaArt.ts::createArenaCanvas()` 程序化底板，`applyZoneVisuals` 對 proving 隱藏 backdrop。原始生成檔全在 `art/incoming/generated/art/`（本機、ignored、不入庫）；後製輸出在 `public/assets/art/maps/`。

| 輸出檔（`public/assets/art/`） | 來源／工具 | 生成規格 | 輸出尺寸／大小 | 用途 | 後製 |
|---|---|---|---|---|---|
| `maps/map-proving.jpg` | ComfyUI 0.50.0 `image_z_image_turbo`（本機 RTX 4080 SUPER；原創 prompt） | 1920×1088、steps 10、batch 2；3 批 6 候選（seed 20261228 `00008`／`00009`、20261229 `00010`／`00011`、20261230 `00012`／`00013`）；最終選用 **`z-image-turbo_00013_.png`**（2,812,538 B） | 1920×1080 JPEG q3、**268,781 B** | 灰燼試煉場 `proving` 專屬底板（`PROVING_ARENA_PLATE`；`mapArtUrl('proving')`；`GameScene` texture key `chapter-map-proving`，疊 28% 暗色遮罩 `0x0b0a10`） | `crop=1920:1080:0:4` → JPEG q3 |

- **Prompt 演進（D-16 實際送入，原創；英文摘要）**：
  - Batch 1（seed 20261228）：`Top-down dimetric three-quarter view dark fantasy game arena plate, "The Ashen Proving Grounds": a wide ancient stone trial courtyard in the shadow of a ruined keep, a large flat open central floor of weathered basalt flagstones with a huge circular ember-gold inlaid sigil and faint carved ritual ring at its center, four colossal weathered stone pillars standing at the four corners of the fighting floor (upper-left, upper-right, lower-left, lower-right), two tall iron braziers with glowing orange ember flames at the north and south edges of the courtyard, small piles of broken rubble, cracked stone and pale ash on the left and right flanks, low broken stone balustrade and ruined arches around the perimeter, drifting pale ash motes and warm ember sparks in the air, dark smoky mountains and a distant fortress silhouette under a cold slate-blue dusk sky, dramatic pools of warm orange firelight contrasting with cool blue-grey stone shadows, painterly epic dark-fantasy digital painting, crisp architectural detail, atmospheric depth, symmetrical composition centered on the empty arena floor, wide 16:9 background plate, no characters, no creatures, no people, no monsters, no text, no letters, no words, no readable runes, no UI, no HUD, no watermark, no border, no frame.`
  - Batch 2（seed 20261229）：改 `High aerial dimetric three-quarter top-down view ... entire rectangular trial courtyard seen from far above and slightly angled ... broad, flat, open central courtyard paved with weathered dark grey basalt flagstones ... a small understated ember-gold inlaid circular sigil (only about one-tenth of the image width) inlaid flat at the very center of the floor, no fire in the center, no central brazier; four weathered stone pillars spaced far apart at the outer corners ... two small iron braziers with dim orange embers at the far north and south outer edges, modest piles of broken rubble at the far left and right outer edges, low ruined stone balustrade and broken arches around the perimeter, dark abyss and cold violet-grey mist beyond the outer walls at the image edges, no sky, no horizon; cool slate-blue stone shadows with restrained warm orange rim light ... plenty of empty flat stone floor for combat, no characters ...`
  - Batch 3（seed 20261230）：再強化 `ancient circular stone trial courtyard seen from far above, broad open flat center of weathered dark grey-blue basalt flagstones, a subtle inlaid antique-gold circular sigil ring lying flat on the stone at the center, completely empty and clear at the very center, no brazier, no fire, no flame, no statue and no object in the middle of the arena; four weathered stone pillars placed far apart around the outer rim of the courtyard, small unlit iron bowls with tiny dim ember glows at the far outer edges only, modest piles of broken rubble at the far left and right outer rim, low ruined stone balustrade and broken arches around the outer perimeter, dark abyss and cold violet-grey mist beyond the walls at the image edges, no sky, no horizon; cool slate-blue stone, restrained warm orange rim light only at the edges ... plenty of empty flat stone floor for combat, no characters ...`
- **候選 QA（`visual-qa` 子代理；全部 raw 1920×1088）**：
  - `z-image-turbo_00008_.png`（2,988,931 B；Batch 1）：**WARN**——斜俯視圓形遺跡，但上方約 1/4 為夜景與遠景偏風景感；中央符陣偏小（x700–1250、y490–760）、前景兩根大柱侵入戰鬥區；約 5 座火盆與石柱環列、頂中石柱被上緣切斷；無人物、文字或水印。
  - `z-image-turbo_00009_.png`（2,917,377 B；Batch 1）：**PASS（raw）**——菱形等距俯視平台、無地平線、構圖完整；中央大片平坦石板、符陣（x680–1240、y470–760）居中、前端裂痕不影響使用；四角與周邊火盆石柱、後方拱門；無人物、文字、UI、水印；底角略貼下緣（y≈1088）、前景兩根石柱僅在邊緣；冷灰藍石＋暖橙光。→ cropped 1920×1080 JPEG q3 342,845 B 後製 QA **PASS**（銳利、無色帶方塊、平台完整）。→ **實機 QA WARN**：相機視野只看到底板中央約 24% 寬×36% 高，巨大符陣塞滿畫面、頂部巨大符文與「第 1 波」標題干擾、中央背景火焰過亮搶視線、左右碎石向量陰影圈過大像貼圖。未採用。
  - `z-image-turbo_00010_.png`（2,793,549 B；Batch 2）：**WARN**——斜俯視長方形石庭、中央平坦，但小符陣（約 940,520）內含中等大小火焰、地面反光略花、拱門甕座與右下拱門被下緣切斷、約 4 火盆；無角色／文字／水印。未採用。
  - `z-image-turbo_00011_.png`（2,828,635 B；Batch 2）：**PASS（raw）**——高位俯視圓形場地、構圖置中；中央大片暗灰石板平坦、符陣約 300px、中央火盆小；四角墩柱、6 小火盆、頂中拱門；無角色／文字／水印；底牆僅貼下緣；冷灰藍＋暖橙點光偏暗沉穩。→ cropped 266,067 B。→ **實機 QA WARN**：中央火盆被放得太大（直徑約 230px）、玩家 (16,13) 看起來像站在火裡易誤判為危險地形、金符陣仍佔滿畫面有些搶眼、左右碎石陰影圈突兀。未採用。
  - `z-image-turbo_00012_.png`（2,908,666 B；Batch 3）：**WARN**——高位俯視圓形石庭、中央平坦無火與雕像，但金符陣約 590px（31% 寬）、線條粗且亮壓在中央區內搶戲、地面裂紋反光略花、僅 3 根石柱、下緣牆裁切多、右下綠苔；無角色／文字／水印。未採用。
  - **`z-image-turbo_00013_.png`（2,812,538 B；Batch 3）：最終選用 PASS**——高位俯視置中圓形石庭；中央空曠平坦無火無發光物；符陣約 640px（33% 寬）但細線低調、中心留空；四角柱、周邊未燃火盆、暖橙微光、頂中拱門內有暗雕像（非中央）；底牆完整貼下緣；無角色／文字／水印；暗冷灰藍調佳。
- **後製輸出 QA（`visual-qa`）**：**PASS**——銳利、無色帶或方塊偽影、無文字／角色／水印；頂部中央與底部中央拱門略貼邊緣、整體裁切完整。
- **實機 QA（`visual-qa`，912×686 CSS／1140×858）**：**PASS**——中央平坦無火無發光物、玩家 (565,265) 站立自然；暗藍灰奇幻調性佳；HUD／波次文字清晰；無接縫、裁切或壓縮異常；小觀察：左右碎石下向量陰影圈略大，可接受。
- **接入**：`src/content/proving.ts` `ProvingArenaPlate`／`PROVING_ARENA_PLATE = { mapId:'proving', shade:0.28, shadeColor:0x0b0a10 }`；`GameScene.preload` 載 `chapter-map-proving`（`mapArtUrl('proving')`）、`create` 以 proving 底板初始化 backdrop（fallback `chapter-map-ch1-a`）、`applyZoneVisuals` proving 分支顯示底板＋28% 遮罩（缺檔退回 `ARENA_TEXTURE_KEY` 程序化底板）；`sprites.test.ts` 加 `mapArtUrl(PROVING_ARENA_PLATE.mapId)` 斷言。樞紐 sim 也解析為 `proving`，但 `<HubView>` 以 `map-ch1-hub.jpg` 全屏覆蓋，不影響樞紐畫面。
- **偏差／限制**：AI 底板非精確對齊 `ARENA` 障礙（4 柱／2 火盆／2 碎石為既有手動布局；沿用章節底板慣例，圖上地標與向量障礙不保證像素對位；碎石的遊戲向量陰影圈在深色石面上略顯眼）；生成圖中央符陣仍約佔 33% 寬（實機只看到中央 24%×36%，但細線低調、中心留空）；挑圖必須兼看 raw 與實機（3 批 6 候選才過關）；raw 僅在本機 ignored `art/incoming/generated/art/`（`00008`–`00013`，clone 無法直接重產；prompt／seed 已記錄於本節）；目前 `proving` 底板為固定，城鎮／章節 hub 仍用 `map-ch1-hub.jpg`。

### 3.8 D-17 生成素材：ComfyUI 全物品／材料／動作圖示（2026-12-28）

> 使用者指示：「我看到遊戲內還有不少圖片是用SVG呈現 可以全部都幫我生成精美圖片替換掉嗎」。原況：`ITEM_ART_IDS` 只有 8 個（7 基底＋`legendaryEssence`），其餘 24 基底＋3 材料在背包／裝備／提示框／商店／倉庫顯示 `ItemGlyph` SVG 線稿；HUD SPACE 閃避與 4 格藥水也是 SVG。D-17 將上述全部換成 ComfyUI 生成 PNG（既有 8 張不動）。原始生成檔全在 `art/incoming/generated/items/`（本機、ignored、不入庫）；輸出在 `public/assets/art/items/` 與 `public/assets/art/ui/`。

| 輸出（`public/assets/art/`） | 生成工具／規格 | 選用 raw（`z-image-turbo_*.png`） | 備註 |
|---|---|---|---|
| `items/<id>.png` 27 檔（24 基底＋3 材料） | ComfyUI 0.50.0 `image_z_image_turbo`；1024×1024、steps 10、batch 1、多 seed（20261231–20261461）；`scripts/process-d17-icons.ps1` 後製 | ironSword 00022／warMaul 00051／ashenBlade 00052／bellMaul 00053／emberScepter 00028／towerShield 00064／emberLantern 00029／ironSallet 00030／wardenGreathelm 00031／paddedHauberk 00023／ironCuirass 00032／oathplate 00033／leatherGloves 00054／ironGrips 00035／scoutBoots 00036／ironGreaves 00055／emberTreads 00038／hideBelt 00039／oathbuckle 00040／emberSash 00041／travelerCharm 00042／gloamTalisman 00043／copperBand 00044／emberSignet 00045／emberDust 00062／shard 00061／gloamResidue 00059 | 256×256 PNG、50,457–114,794 B、底色正規化 #16161b；既有 8 檔未變、共 35 檔 |
| `ui/action-dodge.png` | 同上（skill-style 全畫布）；raw 00065 | 1024→256 bicubic＋色彩正規化 | 121,455 B；HUD SPACE 閃避；初版 00049 壓暗後 HUD 太暗已淘汰 |
| `ui/action-potion.png` | 同上（item-icon 風 auto-frame）；raw 00050 | Thr 42、fill 0.78 | 76,302 B；HUD 4 格藥水；空格以 CSS opacity/grayscale 表示 |

- **Prompt 模板（最終版；全部原創）**：
  - 裝備類：`Hand-painted dark fantasy RPG inventory object painted on a full-bleed uniform charcoal-black background, one single {OBJ}, centered, filling about three quarters of the frame with a small even dark margin on every side, nothing cropped, soft even studio light, matte hand-painted brushstrokes, semi-realistic painted material texture, muted dark palette with warm bronze and gold accents, no glow, no halo, no aura, no light rays, no white outline, no bright edge, no sticker border, no frame, no border, no text, no letters, no numerals, no symbols, no signature, no logo, no watermark, no UI, no character, no hands, not flat vector, not 3D render`
  - 材料類：`Hand-painted dark fantasy still-life painting, {OBJ}, centered, flat uniform charcoal-black background, soft even studio light, matte painterly brushwork, semi-realistic painted texture, muted dark palette, clean dark surroundings, no sticker border, no bright outline, no glow, no halo, no frame, no border, no card, no text, no letters, no numerals, no symbols, no signature, no logo, no watermark, no UI, no character, no hands, not flat vector, not 3D render`
  - 動作 dodge：`Square dark fantasy action skill icon painting, bold high-contrast composition readable at small size: a hooded rogue in dark leather armor lunging low in a swift sideways dodge roll, the rolling figure outlined by bright warm ember-gold rim light, a large sweeping arc of bright golden-white dust and ember sparks trailing behind from left to right, pale smoke, dark charcoal-black background with subtle vignette, thick painterly brushwork, semi-realistic hand-painted game art, vivid golden highlights, strong clear silhouette, centered action, no text, no letters, no watermark, no frame, no border, no UI`
  - 各 `{OBJ}` 摘要：ironSword（風化鐵長劍、斜 45°、ember-gold oath ring pommel）／warMaul（雙面巨錘、古銅箍、木柄）／ashenBlade（灰燼闊劍、裂縫橙光、焦黑古銅護手）／bellMaul（裂紋古銅鐘形錘頭）／emberScepter（爪鑲發光餘燼石、扭鐵杖）／towerShield（**tall rectangular iron pavise：straight vertical sides、straight flat top/bottom edge、no pointed tip、no teardrop／kite shape**、鉚釘古銅框、餘燼誓約環徽）／emberLantern（鐵籠餘燼核心、提把、古銅花絲）／ironSallet（弧形面罩縫、古銅眉帶、小盔脊）／wardenGreathelm（tall steel greathelm、T 面罩、古銅脊）／paddedHauberk（interlocking chain rings＋quilted charcoal-brown padded fabric、古銅扣）／ironCuirass（layered steel plates、古銅邊、誓約環徽）／oathplate（黑鋼＋古銅花絲＋發光誓約紋）／leatherGloves（交叉深棕皮手套、古銅鉚釘）／ironGrips（鋼護手、指節片）／scoutBoots（皮長靴、扣帶）／ironGreaves（**only lower-leg shin guards and knee plates, no torso/shoulder/helmet/figure**）／emberTreads（黑鐵戰靴、鞋底餘燼縫線）／hideBelt（盤好的皮帶＋重古銅扣）／oathbuckle（大古銅誓約圓扣）／emberSash（暗布皮腰帶、發光餘燼織線）／travelerCharm（古銅羅盤護符＋皮繩）／gloamTalisman（黑銀黑曜石護符、紫蝕寶石、古銅爪座）／copperBand（鍛銅戒、刻線）／emberSignet（古銅印戒、餘燼印石、暗鐵環）／emberDust（古銅碗盛金橙燼塵、碗內微光）／shard（斜放黑曜石晶片、內部金橙紋）／gloamResidue（暗紫黑水晶簇、紫餘燼、紫霧）／dodge（兜帽盜賊低身翻滾＋金白弧光）／potion（軟木塞圓底玻璃瓶、紅橙治療藥水、古銅頸環）。
- **Prompt 教訓**：① prompt 中的 `70%`／`80%`／`65%` 等百分比字樣會被 Z-Image-Turbo 直接畫成「%」符號或模糊文字（emberDust／shard／gloamResidue 多次變成折扣徽章）；改為 `about three quarters of the frame` 後消失。② `rim light on edges` 會變成整圈橘色貼紙光暈；改 `soft even studio light`、`no glow`。③ 深底物件常伴白紙邊／白框／卡片框（仍可靠 prompt `full-bleed uniform charcoal-black background` 降低，但後製會再裁切）。④ 材料類用 `icon` 一詞易生成方框卡片，改用 `still-life painting`。⑤ `towerShield` 需明寫 `tall rectangular pavise, straight flat top and bottom edges, no pointed tip, no kite shape`，否則會變箏形盾。⑥ `ironGreaves` 需明寫 only shin/knee plates、no torso/shoulder/helmet/figure，否則生成全身盔甲。⑦ 小尺寸 HUD 圖不可壓暗（`action-dodge` 初版 gain 0.86 在 HUD 幾乎全黑）。
- **後製（`scripts/process-d17-icons.ps1`，新；可重跑）**：raw 目錄 `art/incoming/generated/items`；對每個 id：① 邊緣掃描（列／欄需 ≥55% 暗像素）切除白紙邊／白框，得 inner rect；② 以內縮 14／34px 暗環像素平均估底色；③ 內容 = 非近白（r,g,b>205 且 max-min<28 略過）且與底色差 > thr（預設 42；`gloamTalisman` 48、`emberDust` 72）的欄／列計數 ≥ max(2,0.4% 短邊) → bbox；④ 正方形 side = max(bw,bh)/0.78，clamp inner 短邊，再 / zoom（`gloamTalisman` 1.3），以 bbox 中心裁切並 clamp 在 inner rect 內；⑤ `Graphics.DrawImage`（HighQualityBicubic）縮至 256×256，超出 inner 部分填底色；⑥ 全圖 RGB × gain（`gloamTalisman` 1.18；`action-dodge` 1.0）；⑦ 四角 6×6 平均偏移至 (22,22,27)＝#16161b；⑧ PNG 儲存。`action-dodge` 不走 auto-frame（整張 1024→256）。
- **生成／淘汰紀錄**：raw `z-image-turbo_00014_.png`–`00065_.png` 共 52 張（本機 ignored）。淘汰原因包含：橘色貼紙光暈（00025／00027）、粗白貼紙輪廓（00026／00034）、白框白底（00043 初版後改用其暗卡裁切；00046／00047／00048 有「%」符號／方框）、物件偏小（00030–00033／00035–00038 以裁切放大處理）、全身盔甲（00037）、箏形盾（00019／00063）、白紙邊（00051–00059，後製切除即可用）、SPACE 圖太暗（00049）。最終 00064（塔盾）、00043（gloamTalisman Zoom/Gain）、00062（emberDust）、00065（dodge）等版本通過 `visual-qa`。
- **QA 結果**：
  - raw／後製 256 逐張：`visual-qa` 多輪（測試 3 張→修正 prompt→分 3 批檢查最終 256＋修正清單→修正後 re-check）；最終 27 張新 item＋dodge／potion 全 **PASS**。
  - 實機背包截圖：**PASS**——39 背包＋9 裝備＋4 錢包材料圖示清晰、與既有 8 張 `ICON_SHEET_MISSING_01` 風格協調、tooltip 表頭圖示正常；小提醒：左下傷害加成／燃燒加成列底部略被裁切為既有版面，非 D-17 造成。
  - 實機 HUD（灰燼試煉場）：首輪 **WARN**——SPACE 閃避圖縮小後近乎全黑（僅淡金弧光）；重生 `action-dodge`（00065 高對比金弧＋兜帽身影）後二輪 **PASS**（金弧與身影清楚、4 格紅色藥水清楚、HUD 無溢出）。
  - DOM 檢查：背包 `.inv-item__art img` 39／`.equip-slot__icon img` 9／`.wallet-chip__icon` 4＝52 張圖示 0 broken；背包 SVG 只剩 49 個 `RarityMark`（改版前 86 個）；HUD 10 張 `<img>` 全載入、SVG 只剩 `PauseIcon` 1 個。
- **限制**：AI 厚塗圖示與既有 8 張（原 `ICON_SHEET_MISSING_01`）筆觸略有差異，實機縮圖下協調；`RarityMark`（5 種稀有度小形狀）、`PauseIcon`／`ArrowIcon`／`VoiceIcon`、`ItemGlyph`（fallback）仍保留 SVG 語意字形；raw 僅在本機 ignored，clone 無法直接重產未執行的素材（prompt 模板、選用 raw 對應表與後製腳本已記錄／入庫）；`ITEM_ART_IDS` 與 35 檔 PNG 為寫死／glob 斷言，未來新增物品基底需同步補圖與測試。

### 3.9 D-18 生成素材：ComfyUI 場景道具／掉落物／UI 圖示透明去背（2026-12-28）

> 使用者指示：「我看遊戲場景內 寶箱 石頭 火堆 看起來都還是SVG 你再找找還有沒有其他是SVG的 都一起換成精美圖示」。原況：場景的寶箱（`GameScene.drawChest`）、石柱／火盆／石堆（`drawActors.drawObstacle`）、倒地勇者（`drawFallenHero`）、地面掉落物（`drawLoot` 的向量金幣橢圓／材料菱形／rarity pips）都是 Phaser Graphics 向量繪圖（視覺上像 SVG）；UI 仍剩 `RarityMark` 5 個 SVG 小形狀與 `PauseIcon`／`ArrowIcon`／`VoiceIcon` 3 個 SVG 字形（D-17 保留的語意字形）。D-18 全部改為 ComfyUI `image_z_image_turbo` 生成的透明 PNG（raw 在 ignored `art/incoming/generated/{scene,loot,ui}/`，只在本機、不入庫），並保留原向量作缺檔 fallback。

| 輸出（`public/assets/art/`） | 尺寸／位元組 | 選用 raw（`z-image-turbo_*.png`） | 用途／備註 |
|---|---|---|---|
| `props/prop-pillar.png` | 512×512，255,563 B | `scene\00067` | 斷裂石柱（灰藍石材、同心圓頂刻槽、古銅誓約環、青苔）；原向量柱 172×150px → 生成圖 230px（高約 210px） |
| `props/prop-brazier.png` | 512×512，182,119 B | `scene\00090` | 三腳鐵火盆＋滿焰；`tol=46 / erode=2 / lightCut=225 / satCut=32 / minArea=300` 去火焰奶白邊；場景加 1.8% 火焰脈動與原地面暖光 |
| `props/prop-rubble.png` | 512×512，231,799 B | `scene\00087` | 青苔石堆＋中央餘燼；低矮寬版（118px） |
| `props/prop-chest-closed.png` | 512×512，385,886 B | `scene\00093` | 深木鐵箍寶箱（關閉、古銅鎖環）；與 open 同朝向配對 |
| `props/prop-chest-open.png` | 512×512，405,626 B | `scene\00095` | 同款打開寶箱（掀蓋＋內部金橙光） |
| `props/prop-fallen-hero.png` | 512×512，237,700 B | `scene\00131` | 倒地勇者（暗鋼甲＋破披風＋紅腰帶＋完整劍刃＋圓盾）；`tol=24 / erode=1 / minArea=4000 / lightCut=150 / satCut=55 / holes=false`；`lightCut=95` 雖清更多灰影但會吃劍刃與盔甲高光已否決；實機另補 `drawShadow(0.72)` contact shadow |
| `loot/loot-gold.png` | 192×192，44,861 B | `loot\00101` | 金幣堆（單一主體、深棕粗描邊）；`tol=30 / erode=2 / holes=true` 挖掉金幣間白底殘留 |
| `loot/loot-emberDust.png` | 128×128，16,383 B | `loot\00105` | 橙金發光燼塵堆；`minArea=3000` 只留主堆 |
| `loot/loot-shard.png` | 128×128，14,560 B | `loot\00107` | 斜放青綠水晶碎片；`erode=3` 去薄荷白邊 |
| `loot/loot-gloamResidue.png` | 128×128，24,535 B | `loot\00110` | 紫黑暮蝕水晶簇（紫羅蘭亮核） |
| `ui/icon-pause.png` | 128×128，19,517 B | `ui\00080` | 青銅金雙直條暫停鈕（`erode=3`；`minArea=1000` 保留兩根分離直條） |
| `ui/icon-arrow.png` | 128×128，12,118 B | `ui\00083` | 深棕鐵質右箭頭＋古銅邊；用於橘色主 CTA（深色在亮底清楚） |
| `ui/icon-voice.png` | 128×128，15,608 B | `ui\00142` | 透明底字形（無徽章底）：金象牙喇叭＋兩道淡紫聲波＋粗深紫外框（`minArea=500` 保留分離聲波；bbox 633×523 自動裁切）。v1 00084 聲波太暗、v2 00137 紫框徽章版 18px 偏重，皆未採用 |
| `ui/rarity-common.png` | 64×64，6,275 B | `ui\00071` | 圓形銀灰鐵珠（單圈粗黑邊） |
| `ui/rarity-magic.png` | 64×64，5,758 B | `ui\00073` | 藍寶石菱形（深藍粗框） |
| `ui/rarity-rare.png` | 64×64，5,415 B | `ui\00118` | 金色雙菱形（大金框＋深棕凹槽＋中央金寶石，10–18px 可辨識內環） |
| `ui/rarity-legendary.png` | 64×64，3,778 B | `ui\00124` | 橙色四角星餘燼寶石（恰好 4 角、指向上下左右、深棕粗框 28px） |
| `ui/rarity-set.png` | 64×64，5,098 B | `ui\00079` | 綠色三峰皇冠寶石＋金邊 |

- **Prompt 模板（全部原創；白底隔離以便去背）**：
  - 場景道具：`Hand-painted dark fantasy RPG game scene prop sprite, {OBJ}, viewed from a slightly elevated isometric game camera, the entire object fully visible and centered with generous empty margin around it, isolated on a flat solid pure white background, no cast shadow, no ground plane, no ground tile, no grass blades poking out, no frame, no border, no card, no text, no letters, no numbers, no symbols, no watermark, no UI, matte hand-painted brushstrokes, semi-realistic painted material texture, muted dark palette with warm bronze and gold accents, soft even studio light, not flat vector, not 3D render`（pillar 另寫 `showing the round top face`；rubble 強調低矮石堆＋青苔＋古銅碎片＋餘燼裂縫；brazier 為三腳鐵火盆＋橙金火焰＋`no smoke`；chest 為深橡木＋重鐵箍＋古銅誓約鎖環，open 版寫掀蓋＋內部金橙光；fallen-hero 多次強調 `no ground/shadow/grass/debris` 仍無法完全避免）。
  - 掉落物：`Hand-painted dark fantasy RPG game loot icon, centered, filling most of the frame with a small even white margin, bold clean readable silhouette, isolated on a flat solid pure white background, no cast shadow, no ground plane, no frame, no border, no card, no text, no letters, no numbers, no symbols, no watermark, no UI, no aura, soft even studio light, not flat vector, not 3D render`（gold 為一堆舊金幣＋散幣；emberDust 為發光橙金粉堆＋火星；shard 為單一斜放青綠水晶碎片；gloamResidue 為三顆紫黑黑曜石晶簇＋紫內光）。
  - UI 圖示：`Hand-painted game UI rarity badge icon, centered, filling most of the frame with a small even white margin, bold clean silhouette, thick dark outline, rich painted gem facets, isolated on a flat solid pure white background, no cast shadow, no frame, no border, no text, no letters, no numbers, no symbols, no watermark, no UI, no aura, soft even studio light, not flat vector, not 3D render`（legendary 額外寫 `exactly four points pointing up, down, left and right`、`no five-pointed/six-pointed/eight-pointed star, no compass rose`）；暫停／箭頭／喇叭用 `Hand-painted dark fantasy game UI icon`＋粗深色外框。
- **Prompt／生成教訓**：① 白底隔離對深色道具很乾淨（pillar 4 張全無陰影／地板／外框，可直接 flood-fill 去背），但 **fallen-hero 即使寫 `no shadow/no ground/shadow/no grass/no debris` 仍反覆生成身下灰褐投影與草葉碎屑**（00098–00100、00120–00123、00131–00134 皆有）；00131 靠 `minArea=4000` 清草葉碎點，但 `lightCut=95` 會讓邊界 flood-fill 沿高光侵入（**劍刃幾乎被吃光**、肩甲／胸甲／膝甲打出透明破洞），所以最終保留 `lightCut=150 / satCut=55 / holes=false` 完整主體版（近看仍有少量灰影，實機 1x 深底可接受；已補地面陰影）。② 火焰與青綠水晶邊緣易留 2–3px 白／米白描邊：brazier 用 `tol=46 / erode=2 / lightCut=225 / satCut=32` 大幅改善（焰舌夾縫底部仍有極少奶白，1x 難以察覺）、loot-shard 用 `erode=3`。③ `keepLargest` 只留最大連通元件會把暫停的兩根直條（icon-pause）與喇叭的兩道聲波（icon-voice）吃掉 → 改用 `keepLargest=false`＋`minArea` 保留多個合法元件。④ 金幣堆內封閉的白底間隙無法由邊界 flood-fill 清除 → 加 `holes=true` 對近白像素做封閉挖空（punch 規則固定用 `tol+8 / 235 / 22`，避免誤挖金屬高光；但仍不適合與低 `lightCut` 併用）。⑤ Z-Image-Turbo 對「star／compass star」會生成 5／6／8 角星：legendary 經 4 輪（00076 六角、00077 五角、00113–00116 八角、00124 才成功四角、00125–00130 其他角數失敗）才拿到恰好四角。⑥ 寶箱 closed／open 無 img2img 對照，靠相同物件描述＋同 seed 群組生成後由 `visual-qa` 挑最相像的一對（00093＋00095）。⑦ 角色／道具尺寸以 `visual-qa` 實機截圖微調（`sceneArt.ts` 的 `display`）。⑧ UI「game UI icon」prompt 會讓喇叭被畫成紫色圓角徽章底（00135–00138）：00137 雖 64px 漂亮但 18px 在深紫按鈕上「方塊中又有方塊」偏重；改成 `floating alone as a single small glyph ... no badge, no tile, no circle, no rounded square, no background panel` 才拿到 00139–00142 透明字形（00142 最佳：喇叭＋正好 2 道聲波；00140 喇叭最漂亮但 3 道弧、00139 像收音機、00141 雜亂）。
- **後製（`scripts/process-d18-art.ps1`，新；可重跑，raw 不動）**：C# GDI+ 內嵌 `D18Art.Export`：① 取四角 16×16 平均估白底色（約 254）；② 從影像四邊 BFS flood-fill 背景（與底色最大通道差 ≤ `tol`，或亮低飽和 `min>=lightCut` 且 `max-min<=satCut`）；③ `holes=true` 時再 punch 封閉近白像素；④ 前景連通域 BFS，保留所有面積 ≥ `minArea` 的元件（或 `largest=true` 只留最大）；⑤ `erode` 次 4 鄰侵蝕去白邊，取 bbox；⑥ 建 `Format32bppPArgb` 來源（透明像素 RGB=0，避免縮放白邊滲色），以 `HighQualityBicubic`＋`WrapMode.TileFlipXY` 畫入正方形畫布（`avail = size - 2*padPx`、`scale=min(avail/bw, avail/bh)`；`align='bottom'` 時 content 底部對齊 `size-padPx`＝錨點 0.96、`center` 置中）；⑦ 讀回 premultiplied 轉 straight-alpha `Format32bppArgb` 存 PNG。腳本內含 raw→輸出對應表（selected raws 如上）。
- **生成／淘汰紀錄**：D-18 raw `z-image-turbo_00066_.png`–`00142_.png` 共 **77 張**（本機 ignored；`generated/scene/` 27 檔、`loot/` 12 檔、`ui/` 38 檔）。淘汰例：pillar 00066／68／69（等距感弱或柱頭金珠／草葉突起）；rubble 00086（中央金色游標狀碎片）／00088（金棒雜物）；brazier 00089（分離火舌像括號）／00091（頂部煙霧）；chest-closed 00092／00094 與 open 00095 朝向不合或滿版，00096 右偏、00097 有木板與黑帶瑕疵；fallen-hero 00098／00099 缺盾，00100 有盾但灰影與碎屑最多，00120–00123 無盾／多草屑，00131 有盾＋劍＋紅腰帶且碎點最少；loot-gold 00102／00103 有分離小幣，emberDust 00104 無發光火星／00106 黑斑，shard 00108 為完整晶柱／00109 為三晶簇（與 gloamResidue 重複），gloamResidue 00111 過暗／00112 糊；rarity-common 00070 雙圈小尺寸易糊、magic 00072 外框弱、rare 00074／00075 內環不清（00117 白色間隙去背消失、00118 深棕凹槽最佳）、legendary 00076／00077／00113–00116／00125–00130 角數錯（00124 才成功四角）、set 00078 金邊較細；icon-pause 00081 下方多一橢圓塊、arrow 00082 多左側直條（⇥）、voice 00084 聲波深紫在深底幾乎看不見、00085 結構解體、00135–00138 紫框徽章版（00137 最佳但 18px 偏重）、00139–00141 透明字形但造型／弧數不佳（00139 像收音機、00140 三道弧、00141 雜亂三道弧）、**00142 透明底金喇叭＋正好兩道亮紫聲波（獲選）**。
- **接入與 UI／場景改動**：
  - `src/app/assets.ts`：`UiIconId`／`uiIconUrl`（`art/ui/icon-<id>.png`）、`RarityMarkId`／`rarityIconUrl`（`art/ui/rarity-<rarity>.png`）。
  - `src/ui/icons.tsx`：新增 `UiGlyphIcon`（`<img className="ui-glyph …">`）；`PauseIcon`／`ArrowIcon`／`VoiceIcon` 改回傳 `<img src={uiIconUrl(id)}>`；刪除未被引用的 `CrestIcon`／`SkillIcon`／`DodgeIcon`／`PotionIcon` SVG；`ItemGlyph`（item 圖載入失敗 fallback）保留唯一 SVG。
  - `src/ui/ItemTooltip.tsx`：`RarityMark` 改 `<img className="rarity-mark rarity-mark--<rarity> …" src={rarityIconUrl(rarity)}>`（移除 5 個 SVG 形狀）。
  - `src/styles/global.css`：新增 `.ui-glyph`、`.btn__arrow`／`.btn__icon`／`.title-screen__voice-icon` img `display:block; object-fit:contain`、`.rarity-mark` `object-fit:contain; user-select:none`。
  - 新 `src/game/render/sceneArt.ts`：`PROP_ANCHOR_Y=0.96`、`SCENE_PROPS`（6 props：key／file／display／anchorY）、`propArtUrl`、`LOOT_ART`（4 loot）、`lootArtUrl`、`materialLootArtId`、`itemLootTextureKey`。
  - `src/game/render/GameScene.ts`：`preload` 載入 6 props＋4 loot＋35 個 `item-art-<id>` 圖示；`placeSceneImage`（放入 `actorSprites` 共用 y-sort／`usedSprites` 隱藏）與 `placeLootImage`（pooled `lootSprites`，未使用即 destroy 防漏）；`drawWorld` 障礙物依 kind 挑 `pillar`／`brazier`／`rubble`（brazier 加脈動）、寶箱依 `sim.chest.opened` 換 `chest-closed`／`chest-open`、倒地勇者改放 `prop-fallen-hero`（depth 1990）；`drawLoot` 金幣堆／材料圖示／掉落物 `item-art-<baseId>`＋稀有度外框（depth 2002–2003；pips 僅缺 texture fallback）；`textures.exists` 皆保留原 `drawObstacle`／`drawChest`／`drawFallenHero`／向量 loot fallback；dev hook 新增 `scene: () => this`（DEV only，供 `snapCamera`／除錯）。
  - `src/game/render/sprites.test.ts`：新增第 6 個測試「addresses D-18 generated scene props, ground loot cutouts and UI glyph / rarity icons」：`SCENE_PROPS` 6 ids／unique key／file／URL／anchorY 0.96／display>60；`public/assets/art/props/*.png` glob 6 檔；`LOOT_ART` 4 ids／glob 4 檔／`materialLootArtId` 映射（含 legendaryEssence→null）／`itemLootTextureKey('ironSword')==='item-art-ironSword'`；`uiIconUrl` 3 檔、`rarityIconUrl` 5 檔與 glob 檔數。
- **QA 結果**：
  - 場景道具 raw：pillar 4 張（00067 首選 9/10：同心圓頂刻槽、冷藍板岩、零雜物）；rubble 00087（9/10）、brazier 00090（9/10）、chest-closed 00093＋chest-open 00095 配對（8.5/10；同朝向、鐵箍木紋一致）、fallen-hero 00131（7/10，四張中最佳：盾／劍／紅腰帶清楚，但仍有少量灰影與草葉，靠後製清理）。
  - UI／loot raw：rarity common 00071／magic 00073／rare 00118（9/10，勝 00075）／legendary 00124（9.5/10，恰好四角）／set 00079；icon pause 00080／arrow 00083；voice 00084 透明但聲波太暗、00137 徽章版 9/10 但 18px 偏重、00140（8/10 三道弧）／00139（收音機）／00141（雜亂）淘汰、**00142（8.5/10，透明底金喇叭＋兩道亮紫聲波＋粗深紫外框）獲選**；loot gold 00101／emberDust 00105／shard 00107／gloamResidue 00110（8.5–9/10）。
  - 透明去背預覽（深底）：pillar／chest-closed／chest-open／rubble／loot-gloamResidue 通過；首輪 WARN 修正：icon-pause 只剩一根（keepLargest bug→改 minArea 保留兩根）、icon-voice 只剩喇叭（同 bug→保留兩道聲波）、brazier 火焰白邊（改 tol46/erode2/lightCut225/satCut32，第二輪確認大改善但焰舌夾縫仍有極少奶白）、loot-shard 白邊（erode 3）、loot-gold 封閉白底殘留（holes=true + erode 2）、loot-emberDust 鋸齒碎點（minArea 3000 + erode 2）、rarity erode 2；fallen-hero 00131 試過 `lightCut=95 / holes=true` 清灰影但**劍刃被吃光＋盔甲高光破洞**而否決，最終用完整主體版 `tol24/erode1/minArea4000/lightCut150/satCut55/holes=false`（已補地面陰影）；icon-voice 最終 00142 透明字形（標題截圖待最終 QA）。
  - 實機截圖（`visual-qa`，912×686 CSS／dpr 1.25）：標題（舊 voice 00084）PASS；背包 PASS（10px 稀有度 mark 可辨、0 SVG）；石柱＋火盆 PASS；關閉寶箱＋石堆 PASS；打開寶箱＋掉落物首輪 WARN（右框 icon 過黑、紫晶過大、物件重疊）→ 已加掉落裝備暖色 14% 提亮、縮小材料（gloamResidue 24／emberDust 28／shard 26）、`GameSim` 散佈 0.65／0.95／1.15，最終重截待確認；倒地勇者 PASS（完整主體版＋橢圓地面陰影；去背預覽近看仍有少量灰影）。
- **限制**：AI 透明去背非真 alpha 生成，邊緣以 flood-fill＋erode＋premultiplied bicubic 處理；fallen-hero（00131 完整主體版）近看仍有少量灰褐陰影與披風白點（實機 1x 深底可接受）；brazier 焰舌夾縫底部仍有極少量奶白（1x 幾乎不可見）；場景道具大小為固定 `display`，未依 `ob.height`／`footRadius` 縮放（同 kind 共用 sprites）；寶箱 closed／open 為兩張獨立生成圖，非像素級同一模型；掉落物品改用 35 張既有 item 圖示（深色方底）＋稀有度色框＋暖色提亮，非透明；icon-voice 00142 喇叭口內側有一條多餘深紫捲線（18px 不可見）；raw 只在 ignored `art/incoming/generated/{scene,loot,ui}/`（`00066`–`00142`，共 77 張），clone 無法直接重產（prompt、raw 對應表與後製腳本已入庫）；`ItemGlyph` fallback 仍為 SVG（正常遊玩不顯示，實機頁面 0 個 SVG）；`vfx-01..02` 仍未接入；Lighthouse 本輪未重跑（新增 18 透明 PNG 約 1.87 MB；GameScene 另預載 35 張 item PNG 約 2.85 MB）。

### 3.10 D-19 打磨套裝：WebP 轉檔、VFX 接入、章節樞紐底圖（2026-12-28）

> D-19 **無新生成圖片**。三項美術／視聽資產工作：F2 既有物品／道具／掉落物 PNG→WebP；D1 把既有 `vfx-01.png`／`vfx-02.png` 接入戰鬥事件；B3 把既有章節樞紐底圖接進 `HUB_PLATES`。音訊（D2 六首配樂）見 §5.6。

**(1) F2 WebP 轉檔（`scripts/convert-art-webp.ps1`，新）**

| 目錄 | 來源 | 輸出 | 設定 | 體積 |
|---|---|---|---|---|
| `public/assets/art/items/` | 35 張 PNG | 35 張 `.webp` | ffmpeg libwebp `-q:v 92`（有 alpha） | 2,845,686 B → 315,572 B |
| `public/assets/art/props/` | 6 張透明 PNG | 6 張 `.webp` | `-q:v 92` | 1,698,693 B → 218,776 B |
| `public/assets/art/loot/` | 4 張透明 PNG | 4 張 `.webp` | `-q:v 90` | 100,339 B → 22,328 B |
| **合計** | **45 張 PNG** | **45 張 WebP** | | **4,644,718 B → 556,676 B（12%）** |

- 腳本以暫存 `%TEMP%\opencode\ffmpeg.exe`（libwebp；非專案依賴）；`-CheckOnly` 不需 ffmpeg 即可檢查輸出數與殘留 PNG。轉檔後工作樹移除原 PNG（可從 git 歷史回溯）；D-17／D-18 後製腳本仍輸出 PNG，重跑後需再執行本腳本。
- `warMaul`（D-17 最暗者之一）套 `eq=gamma=1.28:brightness=0.015:saturation=1.03` 提亮（mean luma 22.6 → 約 34）；其餘 34 張原色轉檔。
- 程式同步：`assets.ts::itemArtUrl`、`render/sceneArt.ts`（`file` 改 `.webp`）、`render/sprites.test.ts` glob 只認 `.webp` 且期待 items 35／props 6／loot 4 檔、不得殘留同名 PNG。dev 實測背包 53 張 item WebP 0 broken、0 張 item PNG、0 SVG；`visual-qa` PASS（無壓縮塊；2×2 大格 warMaul 清晰、亮度適中）。
- 未轉檔：大型 PNG（`sprites/` 11.2 MB、`boss/` 5.92 MB、`vfx/` 3.3 MB）本輪不動。

**(2) D1 VFX 接入（沿用 `vfx/vfx-01.png`／`vfx-02.png`，無新素材）**

> 兩張皆 1024×1024 RGB 4×4 格、黑底加法貼圖。`visual-qa` 逐格檢視後只選 12 個乾淨格（無硬切邊／灰底）；其餘格（vfx-01 #5 四邊硬切且非純黑、#12 左緣硬切；vfx-02 #0／#1 左緣切、#8 四邊暗暈被切且偏暗、#9 上下硬切、#12 上下尾端被切）不使用。新 `src/game/render/vfxArt.ts`（`VFX_FRAMES`／`vfxAtlasLoadList`）＋`GameScene` 以 ADD blend sprites（depth 2002、grow 1.16、alpha×(1−t²)、同時上限 48）播放；showcase 截圖 `visual-qa` PASS（6 特效無黑底方塊、亮度協調；低度觀察 frostRing 偏大、fireSmoke 偏白）。

| 鍵 | 貼圖格 | 用途範例 |
|---|---|---|
| `goldBurst` | vfx-01 #3 | 一般敵人死亡（104ms） |
| `fireRing` | vfx-01 #4 | cinder-sweep／meteor-impact／Boss forge 攻擊 |
| `fireSmoke` | vfx-01 #8 | 重裝敵人死亡（150ms） |
| `groundSlam` | vfx-01 #13 | 重擊／敵人砸地／隕石落地 |
| `goldShockwave` | vfx-01 #14 | 命中回饋／一般 Boss 攻擊 |
| `arcaneRing` | vfx-01 #15 | 升級／裂隙清關 |
| `acidSplash` | vfx-02 #2 | venom-cloud／Boss tide 攻擊 |
| `frostRing` | vfx-02 #4 | frost-nova／Boss toll 攻擊 |
| `violetBurst` | vfx-02 #10 | brand-detonate／mark-burst／Boss eclipse 攻擊 |
| `healRing` | vfx-02 #13 | 藥水治療 |
| `lootDust` | vfx-02 #14 | 稀有掉落拾取（92ms） |
| `goldFlare` | vfx-02 #15 | 傳奇／套裝拾取（124ms）／升級／Boss 倒下（280ms）／裂隙清關 |

- 另有開箱（goldShockwave）、Boss 金色死亡環（金環＋金耀）等；VFX sprite 於 `resetRunState`／`onShutdown` 全部 destroy；全為單格 sprite（非序列動畫），以縮放＋淡出呈現，是既有向量特效的加法疊圖。

**(3) B3 章節樞紐底圖（沿用既有 `maps/map-ch{1..4}-hub.jpg`，無新生成）**

- 四張底圖皆 1920×1080、無文字／水印（ch1 自 D-4 使用；ch2–4 自 D-19 接入）。`content/hub.ts::HUB_PLATES` 以章節進度選圖（`sim/hub.ts::activeHubPlateId` 取最遠已解鎖未通關章節，四章全通關留 ch4、重宣誓約回 ch1），每張有獨立的 `hub.plate.*` eyebrow／title／subtitle 與 4 個 NPC 站位（`npcPos`）。
- `visual-qa` 以 130×170px 覆蓋框檢視四張圖 NPC 站位不遮主視覺；dev 實測只截 ch1 灰燼堡（cycle 2 存檔），ch2–4 未逐一實機截圖。

### 3.11 D-20 E 視聽加碼：章節結算插畫、新裂隙底板、單體加法 VFX（2026-12-29）

> 本機 ComfyUI `image_z_image_turbo`（steps 10、batch 1）生成；raw 原檔全部在 ignored `art/incoming/generated/art/`（`z-image-turbo_00143_.png`–`00167_.png` 中實際使用／淘汰紀錄見下，**不入庫**）。後製以暫存 `ffmpeg.exe`（裁切 / JPEG q3 / 縮放 512 / 色階去黑底）。全部原創、無文字／角色／UI／水印；raw 與成品皆經 `visual-qa` 檢視。

**(1) 章節結算插畫（4 張，`public/assets/art/clear/`）**

| 輸出 | 尺寸／大小 | raw（`art/incoming/generated/art/`） | seed | prompt 摘要 | 備註 |
|---|---|---|---|---|---|
| `clear/ch1.jpg` | 1280×720／97,082 B | `z-image-turbo_00143_.png` | 350804119 | 鳴鐘禮拜堂戰後黎明：破鐘、拱門、長椅、晨光、遠處灰燼堡 | 無人物／文字；小保留：破鐘吊架略怪、右側少量碎片 |
| `clear/ch2.jpg` | 1920×1080／251,448 B | `z-image-turbo_00154_.png`（1920×1088 → crop 1920×1080） | 498650031 | 沉海書庫退潮：暗色調厚塗、淹水石地、半浸書本／珊瑚、遠處小鎮燈火 | 第一版 00144 偏亮卡通已淘汰；00154 PASS |
| `clear/ch3.jpg` | 1280×720／181,688 B | `z-image-turbo_00145_.png` | 1326273297 | 心爐王座戰後：冷卻熔流、鎖鏈／齒輪／鐵砧、通向山間晨光的拱門 | PASS；小保留：右側鎖鏈末端略不自然、左緣齒輪被裁半 |
| `clear/ch4.jpg` | 1280×720／129,732 B | `z-image-turbo_00164_.png` | 1367267534 | 地下灰燼王座廳：黑曜石王座、座前初火、地面金色裂隙、洞頂晨光 | 00146／00155 因十字架／彩窗／平塗風淘汰；00164 PASS（初火面積偏小、岩塊偏幾何） |

- 接入：`app/assets.ts::chapterClearArtUrl(id)`（`art/clear/<id>.jpg`）；`ui/ChapterClearDialog.tsx` 於 header 上方新增 `.chapter-clear__banner-wrap > img.chapter-clear__banner`（16:7、max-height 190px／短視窗 132px、object-fit cover、載入失敗隱藏）；`global.css` 另設 CH2 `object-position: 50% 5%`（保留月亮＋拱門）與 CH4 `object-position: 50% 72%`＋`filter: brightness(1.15) contrast(1.03)`（保留王座＋初火＋地面金裂縫）；其餘 `50% 50%`。實機 912×686 截圖（ch1／ch2／ch4）：banner 800×132、Dialog 不需滾動、文字正常；修正後 CH2／CH4 橫幅主體可辨。
- 未使用 raw：00144（CH2 首版偏亮卡通）、00146（CH4 首版十字架／彩窗／無王座）、00155（CH4 十字架殘留）、00165（CH4 平塗風＋網格背景）。

**(2) 新裂隙底板（3 張，`public/assets/art/maps/`）**

| 輸出 | 大小 | raw | seed | prompt 摘要 | 備註 |
|---|---|---|---|---|---|
| `maps/map-rift-tide.jpg` | 197,847 B | `z-image-turbo_00166_.png`（1920×1088 → crop 1920×1080） | 473900772 | 溺水柱廊：高位俯視圓形海石競技場、青綠退潮淹水廢墟、4 座火盆 | 00147／00156／00157／00167 淘汰（無火盆／過多柱／中央積水雜物）；00166 WARN：8 個立柱元素、底牆微裁、中央少量圓形雜片（縮小後不影響） |
| `maps/map-rift-forge.jpg` | 399,993 B | `z-image-turbo_00148_.png`（crop 1920×1080） | 397504195 | 熔爐聖所：高位俯視黑石圓形競技場、外圈熔岩、火盆環繞 | PASS（極佳）；底部入口門略貼下緣 |
| `maps/map-rift-eclipse.jpg` | 197,036 B | `z-image-turbo_00163_.png`（crop 1920×1080） | 1618016334 | 日蝕聖所：高位俯視灰白大理石圓形競技場、兩側哥德廢墟、日蝕天空、紫焰火盆 | 00149 孤立圓盤／00158–00159 方形測試／00162 拱門裁切淘汰；00163 PASS（輕微底牆貼邊、紫色調偏強） |

- 接入：`content/rift.ts` `RIFT_ARENAS` 10→**13**（+`rift-tide`／`rift-forge`／`rift-eclipse`）＋`RIFT_ARENA_PLATES`（shade 0.24–0.26）；`game/sim/arena.ts` 新增 `ARENA_RIFT_TIDE`／`ARENA_RIFT_FORGE`／`ARENA_RIFT_ECLIPSE`（4 角柱＋2 碎塊＋左右火盆、7 出生點、玩家起點 (16,20.4)、寶箱 (25.2,21.2)）＋`arenaForZone`；`GameScene.preload` 自動載入 `RIFT_ARENA_PLATES`、`applyZoneVisuals('rift')` 依 `run.arenaId` 顯示；`rift.test.ts` 更新 13 模組 list、新增 3 張底板走位測試、200 次 roll 覆蓋 13 模組；`sprites.test.ts` `publicMaps` 18→21。
- 注意：新增 3 個模組會改變 `rollRiftRun` 的固定種子分佈（既有測試只斷言包含與覆蓋，未斷言特定 attempt 的 arena）。

**(3) 單體加法 VFX（4 張，`public/assets/art/vfx/`，512×512 PNG）**

| 輸出 | 大小 | raw | seed | prompt 摘要 | 後製／備註 |
|---|---|---|---|---|---|
| `vfx-meteor.png` | 270,259 B | `z-image-turbo_00150_.png` | 1575717132 | 單一斜向隕石拖尾、橙白火頭、煙燼 | `scale=480:480,pad=512:512:16:16:black`（四周留 16px 黑邊，修掉尾焰貼左上角）；PASS |
| `vfx-lightning.png` | 265,517 B | `z-image-turbo_00151_.png` | 1226459276 | 單一垂直紫白閃電、分叉 | `scale=512`；PASS（折線略幾何） |
| `vfx-holy.png` | 368,327 B | `z-image-turbo_00161_.png` | 248652832 | 單一金色神聖光環衝擊波、同心金環 | 00152／00160 因非黑底或光芒觸邊淘汰；`colorlevels=rimin=0.04:gimin=0.04:bimin=0.04,scale=512`；PASS（保守的環形而非放射光芒；邊界 max 14–17） |
| `vfx-elite-aura.png` | 231,613 B | `z-image-turbo_00153_.png` | 1572985202 | 俯視金紫圓形精英光環、菱形寶石裝飾 | `colorlevels=rimin=0.09:gimin=0.09:bimin=0.09,scale=512` 去灰底；PASS；**供 D-21 A1 精英怪系統使用（尚未接到敵人）** |

- 接入：`render/vfxArt.ts` `VFX_SINGLE_IDS`（meteor／lightning／holy／elite-aura）、`VFX_SINGLE_PX=512`、`vfxSingleTextureKey`、`vfxAtlasLoadList` 回傳 2 張 atlas＋4 張單體；`VFX_FRAMES` 新增 `meteorTrail`／`lightningStrike`／`holyBurst`／`eliteAura`；`GameScene.spawnVfxFrame` 支援單體貼圖（base scale 以 512 計算）。
- 事件接入：`meteor-impact` → `meteorTrail`（+ 既有 groundSlam／fireRing）；`potion` → `holyBurst`（+ healRing）；`boss-strike` eclipse → `lightningStrike`（+ violetBurst）；`boss-defeated` → `holyBurst`（+ goldFlare／arcaneRing）。`eliteAura` 與精英音效已隨包上線，待 D-21 A1 精英怪系統啟用。dev showcase 截圖 `visual-qa`：4 個新 VFX 無黑底方塊、亮度協調、不遮 HUD。
- 注意：`VFX_FRAMES` 型別改為 `Record<VfxFrameId, VfxFrameDef>`（欄位 `sheet?`／`frame?`／`single?` 可選），`sprites.test.ts` 更新為 6 個 load entry、32 個既有格＋4 個單體 frame、並斷言 6 個 VFX 檔存在。最終 `visual-qa`：ch1／ch3／三張裂隙底板／lightning／holy／elite aura／章節截圖／戰鬥 4 VFX 截圖 PASS；ch2／ch4 橫幅裁切 WARN 已由 per-chapter `object-position`（＋CH4 提亮）修正；`vfx-meteor` 尾端貼邊 WARN 已用 480＋16px pad 修正。

### 3.12 D-26 聲光強化 I：4 張單體加法 VFX（2026-12-29）

> 本機 ComfyUI `image_z_image_turbo`（steps 10、1024×1024、batch 1）生成；raw 在 ignored `art/incoming/generated/art/d26/`（`z-image-turbo_00168_.png`–`00172_.png`，不入庫）。後製以暫存 `ffmpeg.exe`：色階去黑底 → 縮放 512×512（crit 縮 460＋pad 26px 安全邊）→ 線性提亮／降亮或 curves 伽瑪；`visual-qa` 逐張像素量測＋目視複檢（首版 dodge 偏左硬切 FAIL、vortex 過暗 WARN、guard 過曝風險、crit 貼邊，皆已修正後 **4 張 PASS**）。

| 輸出（`public/assets/art/vfx/`） | 大小 | raw | seed | prompt 摘要 | 後製／QA |
|---|---|---|---|---|---|
| `vfx-crit.png` | 253,685 B | `z-image-turbo_00168_.png` | 260101 | 金白放射星芒衝擊閃光、鑽石狀尖芒、純黑底 | `colorlevels` 0.05 → `scale=460`＋`pad=512:26:black`；PASS（置中、留邊 26–35px、無裁切） |
| `vfx-dodge.png` | 307,812 B | `z-image-turbo_00172_.png`（00169 淘汰：偏左＋左緣硬切） | 260112 | 冷白冰藍環狀風旋／氣流弧，中央空心，四周留黑邊 | `colorlevels` 0.05 → `scale=512`；PASS（置中 +0.6px、留白 10%、無硬切；空心可套角色） |
| `vfx-gloam-vortex.png` | 396,065 B | `z-image-turbo_00170_.png` | 260103 | 紫紅／青綠漩渦、上方俯視、純黑底 | `colorlevels` 0.07 → curves 分通道伽瑪提亮（r 0.3/0.40·1/0.84、g 0.3→0.2/0.44·1/0.88、b 0.3/0.46·1/0.86）→ `scale=512`；PASS（平均亮度 33.3、p90 119、≥150 5.6%、無通道打頂、置中無裁切） |
| `vfx-guard-aegis.png` | 318,334 B | `z-image-turbo_00171_.png` | 260104 | 金色圓形聖盾符文環＋盾徽、正面、純黑底 | `colorlevels` 0.06 → `lutrgb ×0.85` 降亮 → `scale=512`；PASS（maxChannel 227、無過曝、置中留白 7–8%） |

- 接入：`render/vfxArt.ts` `VFX_SINGLE_IDS` 4→**8**（+crit／dodge／gloam-vortex／guard-aegis）、`VFX_FRAMES` +critStar／dodgeTrail／gloamVortex／guardAegis、`vfxAtlasLoadList()` 6→**10**；`sprites.test.ts` 更新 8 單體／10 張 VFX 檔存在。
- 事件接入：暴擊（`onEnemyHitFx` ev.crit → critStar＋`sfx_crit`＋hitStop 0.03）、翻滾（`dodge` → dodgeTrail）、格擋（`guard` → guardAegis）、暮蝕裂隙（`rift-open` ev.radius → gloamVortex，display = radius×96 至少 120）；dev showcase 以 4 個 frame 同屏截圖 `visual-qa` 檢查加法混合無黑底方塊。

## 4. 後製原則（延續）

1. **原圖不動**：`art/raw/` 只新增、不覆蓋、不刪除；`art/incoming/` 原圖同樣不覆蓋（新版用 `-v2` 檔名）。
2. 產出放 `public/assets/art/`，以程式執行時可用的路徑（`assetUrl('art/...')`／`skillArtUrl(id)`，尊重 Vite `base: './'`）。
3. 圖上不畫可讀文字；所有文字由 DOM 呈現。
4. 新後製的資產要補進本表（ID、來源、尺寸、裁切框、用途、QA 結論）。
5. 技能表切片規則：先找投影空白帶分塊，再於區塊內全解析度取 bbox；**名稱清單必須與原表格數一致**（見 §1.2 順序陷阱）。
6. 角色／場景若要正式替換灰盒，先以 `visual-qa` 子代理檢查，並保留「不等待美術」原則：系統功能永遠可獨立開發與測試。

---

## 5. 音訊：外部音訊包收件、驗證與接入（2026-12-23；D-6 已接入）

> 需求清單與交付規格：[`AUDIO_BRIEF.md`](./AUDIO_BRIEF.md)；交付方逐檔說明：`art/incoming/audio/README.md`；機器可讀清單：`art/incoming/audio/MANIFEST.json`。

### 5.1 收件

- `DUSKHOLLOW_Audio_Pack.zip`（專案根目錄，27.33 MB）→ 解壓至 `art/incoming/audio/`：**67 檔／27.83 MB**＝**65 個音訊檔（27.76 MB）**＋`README.md`＋`MANIFEST.json`；原檔保留、未修改（zip 也保留在專案根目錄）。
- **配樂 7 首**（`music_*.ogg`，21.94 MB）：`music_title`、`music_hub`、`music_ch1_explore`、`music_boss_bellwarden`、`music_ch1_chapel`、`music_ch1_boss_p3`、`music_victory`。
- **音效 55 檔**（`sfx_*.wav`，3.24 MB）：`AUDIO_BRIEF.md` §2.1 技能 11、§2.2 Boss／新敵人 6、§2.3 樞紐 UI 13（含 `sfx_footstep_1..4`）、§3 既有 25 合成事件 1:1 替換 25。
- **環境 loop 3 首**（`amb_*.ogg`，2.58 MB）：`amb_hub_embers`、`amb_ch1_wind`、`amb_ch1_chapel`。

| 類別 | 數量 | 格式 | 來源／授權（交付方揭露） | 狀態 |
|---|---:|---|---|---|
| 配樂 `music_*.ogg` | 7 | OGG Vorbis q7、48 kHz 立體聲（178–224 kbps 實測） | AI 生成：ACE-Step 1.5 `acestep-v15-turbo`（MIT 模型）＋交付方後製（4 s 等功率交叉淡化循環、loudnorm、Vorbis 編碼）；prompt 專案原創、無既有作品引用；可商用；prompt／seed 記於 `MANIFEST.json` | **已收件驗證、未接入** |
| 音效 `sfx_*.wav` | 55 | WAV PCM 16-bit、48 kHz、單聲道 | 交付方 Node.js 程式化 DSP 合成（無錄音／取樣／素材庫）；專案原創（CC0 等效） | **已收件驗證、未接入** |
| 環境 `amb_*.ogg` | 3 | OGG Vorbis q6、48 kHz 立體聲（40.000 s） | 交付方程式化 DSP 合成；專案原創（CC0 等效） | **已收件驗證、未接入** |

### 5.2 專案端獨立驗證（2026-12-23）

- **完整性**：zip 解壓到暫存目錄後與 `art/incoming/audio/` 逐檔比對 SHA-256 → **67/67 相同**、0 缺、0 多；`MANIFEST.json` 的 65 筆音訊與磁碟 65 檔檔名完全對應。`MANIFEST.json` 標示 `audio_file_count: 65`、`counts: {music:7, sfx:55, ambient:3}`。
- **音效 55 檔（Node 直接解析 WAV PCM）**：全部 RIFF/WAVE、PCM、16-bit、48 kHz、單聲道；**峰值全部 −3.00 dBFS、0 削波樣本**；時長 0.09–3.40 s（皆在清單建議範圍）；開頭靜音最長 11.38 ms（< 20 ms）；DC 偏移 ≤ −121 dBFS；RMS −25.3 ～ −13.2 dBFS（無靜音檔）；data chunk 無餘數。
- **OGG 10 檔（Node 解析 Ogg 頁／Vorbis header＋Chromium `decodeAudioData` 實際解碼）**：全部 Ogg Vorbis、48 kHz、立體聲、整檔完整解碼；時長 150.00／150.00／170.00／150.00／150.00／110.00／70.00 s（配樂）與 40.00 s ×3（環境），與 `MANIFEST.json` 相符；解碼樣本峰值：`music_title` −1.18、`music_hub` −1.16、`music_ch1_explore` −1.23、`music_boss_bellwarden` −3.11、`music_ch1_chapel` −1.27、`music_ch1_boss_p3` −1.49、`music_victory` −1.24 dBFS；環境 −8.42／−9.09／−8.42 dBFS（與交付方 true-peak 一致；**LUFS −15／−22 為交付方 loudnorm 數據，本專案端未獨立重測**）。
- **循環邊界**：解碼後首尾樣本跳變 `music_ch1_chapel` −34.3 dBFS、`music_boss_bellwarden` −22.8 dBFS（為局部步進的 2.9–3.8 倍，與交付方 README 自述一致；D-6 建議 loop 時加 5–10 ms 增益交叉淡化）；其餘配樂 ≤ −52 dBFS、環境 loop ≤ −41 dBFS。`music_victory` 為 0.35 s 淡入／3.2 s 淡出的單次曲，不循環。
- **未經人耳試聽**：交付方與本專案端皆只做自動化驗證（格式／時長／峰值／解碼／邊界）；D-6 接入前後仍須在瀏覽器實聽一輪，尤其是配樂聽感與擬聲類音效（交付方自評：`sfx_shrike_cry`、`sfx_briarhound_bite`、`sfx_hurt` 為合成近似，最可能想替換；`music_ch1_boss_p3` 為另行生成、與 boss 曲不保證同主題動機；`music_victory` 僅 70 s；環境 loop 非現場錄音）。
- **接入狀態**：**D-6 已完成接入**（見 §5.4）；以上驗證數據為接入前的素材驗證紀錄。

### 5.3 待辦（D-6）— 已完成（2026-12-23）

1. ~~新增 `scripts/process-audio.ps1` 把 65 檔輸出到 `public/assets/audio/`~~ → **已完成**：只複製 65 個媒體檔、不複製交付方 README／MANIFEST、結尾檢查 65 檔＋SHA-256，可加 `-CheckOnly`。
2. ~~`Sfx.ts` 外部音效載入＋缺檔 fallback 合成；新增事件名與映射~~ → **已完成**：55 事件（既有 25 合成 fallback＋新增 30），`sfxFileName()` camelCase→`sfx_<snake>.wav`，解鎖後 `decodeAudioData` 預載 55/55，`AudioBufferSourceNode` 播放。
3. ~~音樂／環境播放器＋場景切換＋音量分軌~~ → **已完成**：`musicScenes.ts`＋`AudioDirector.ts`（8 場景、7 配樂／3 環境、交叉淡化、熱接縫 6 ms ramp、`music_victory` 單次回落）；`Settings` 加 `masterVolume`／`sfxVolume`／`musicVolume`（0–100，`migrateSettings` 舊設定補 100）＋暫停選單三滑桿。
4. ~~接上 D-5 新事件與 D-4 樞紐 UI 音效~~ → **已完成**（技能 11、Boss 4、新敵人 2、樞紐／UI、腳步 4 變體、`boss-telegraph` 字幕同步）；尚未做：`vfx/vfx-01..02.png` 接入、人耳實聽混音調校。

### 5.4 接入紀錄（D-6，2026-12-23）

- **輸出**：`scripts/process-audio.ps1` → `public/assets/audio/` 65 檔（27.76 MB；`music_*.ogg` 7、`amb_*.ogg` 3、`sfx_*.wav` 55；SHA-256 與 `art/incoming/audio/` 相同；`README.md`／`MANIFEST.json` 留在收件區）。**原檔未修改**。
- **程式**：`src/app/assets.ts`（`audioUrl(name)`＝`assetUrl('audio/' + name)`、`MUSIC_TRACKS`、`AMBIENT_TRACKS`）；`src/game/audio/Sfx.ts`（`LEGACY_SFX_NAMES` 25＋`NEW_SFX_NAMES` 30、`SFX_NAMES` 55、`sfxFileName`、`SFX_TRIM`、預載與播放、fallback 合成、音量）；`src/game/audio/musicScenes.ts`（路由表、`SEAM_FADE_SECONDS=0.006`）；`src/game/audio/AudioDirector.ts`（音樂／環境播放器）；`src/game/audio/audio.test.ts`（6 測試）。
- **實測**：解鎖前 0 載入；首次手勢後 `sfxLoaded 55/55`、`sfxFailed []`；音樂場景 `title→hub→ch1-a→ch1-b→ch1-boss→ch1-boss-p3→victory→hub` 皆載入成功；音量 60／100／35 同步 localStorage 並於重整後保留；console 無 error／warning；Lighthouse（dev 樞紐）100／100／100。
- **仍待**：**人耳實聽**（配樂聽感、SFX 與 BGM 相對音量、`SFX_TRIM` 微調、擬聲類品質）；`vfx-01..02` 貼圖接入（選配）；未接 `visibilitychange` 暫停音樂。
- **公開 repo 清理（2026-12-24）**：`art/incoming/audio/README.md` 第 19 行的內部 ACE-Step Gradio 端點（tailnet 主機）已改為「（內部端點位址已移除）」，本機與公開 repo `davidlee-JoJo/duskhollow` 同步；舊 Git 歷史已改寫並把舊 repo 設為 Private（`duskhollow-archive`）。原始 `DUSKHOLLOW_Audio_Pack.zip` 未修改、未入庫。65 個音訊檔本體未變（SHA-256 仍與交付時一致）。

### 5.5 D-15 生成音訊：ACE-Step `music_rift.ogg`＋Voice Stack TTS 標題序章（2026-12-28）

> 本機 MCP 工具生成（ACE-Step 1.5／Voice Stack BlueMagpie-TTS）；raw 原檔在 `art/incoming/generated/audio/` 與 `art/incoming/generated/voice/`（`.gitignore` 排除、只在本機、**不入庫**），`art/incoming/audio/` 交付包 65 檔保持不變。D-15 當時 `public/assets/audio/` **68 檔**＝55 SFX WAV＋8 配樂 OGG（交付 7＋`music_rift`）＋3 環境 OGG＋2 TTS VO MP3（**D-19 後為 74 檔／14 配樂，見 §5.6**）。D-15 時 `audio.test.ts` 同步（公開音檔 68、`MUSIC_TRACKS` 8、VO 2）。

**(1) `music_rift.ogg`（裂隙專屬配樂）**

| 項目 | 內容 |
|---|---|
| 生成工具 | 本機 `acestep` MCP（ACE-Step 1.5；MIT）`generate_music`；task id `2fd58509-352c-4de1-a3e3-a7eee3700e82`、seed **1631986217**、batch 1、steps 8、`audio_duration` 120、`vocal_language:'unknown'`、BPM 72、key `D Minor`、4/4、wav |
| Prompt／caption（原創） | `dark fantasy ambient orchestral battle theme, slow brooding 72 BPM, D minor, 4/4, low strings, distant choir pads, ominous pulses, subtle orchestral percussion, void-like reverb, instrumental — original score for a floating abyssal rift arena, 120 seconds`；`lyrics:''`（純器樂） |
| Raw | `art/incoming/generated/audio/acestep_20261228-102802.wav`（46,080,088 B、48 kHz stereo float、120.00 s；−14.38 LUFS／TP −0.99／LRA 12.6；尾段 118.948–120 s 靜音）＋`.json` metadata（本機 ignored） |
| 後製 | ffmpeg：`-t 118.8`、`volume=-0.62dB`、`afade=t=in:st=0:d=0.25`、`afade=t=out:st=118.4:d=0.4`、`-ar 48000 -ac 2 -c:a libvorbis -q:a 5`（暫存 `ffmpeg.exe`，非專案依賴） |
| 輸出 | `public/assets/audio/music_rift.ogg`：**118.80 s**、48 kHz 立體聲 Vorbis ~147 kbps、**2,188,255 B**；量測 **−14.99 LUFS／TP −1.52 dBTP／LRA 12.2** |
| 接入 | `src/app/assets.ts` `MUSIC_TRACKS` +`'music_rift'`（8 首）；`src/game/audio/musicScenes.ts` `TrackSpec.generated?: boolean`、`MUSIC_SPECS.music_rift = { file:'music_rift.ogg', loop:true, seamFade:false, generated:true }`、`MUSIC_SCENES.rift.music = 'music_rift'`（ambient 仍 `amb_ch1_wind`；首領 P3 仍 `ch1-boss-p3`）。`AudioDirector` 未改。 |
| 授權／備註 | ACE-Step 1.5（MIT）生成器樂＋本專案後製；prompt／seed 已記錄；無第三方取樣。**未經人耳試聽**（僅量測 LUFS／TP、Vorbis 解碼、`audio()` `musicTracksLoaded` 成功）；118.8 s 非無縫 loop（首 0.25 s 淡入、尾 0.4 s 淡出，非 6 ms 熱接縫；`seamFade:false`）。 |

**(2) `vo_title_zh.mp3`／`vo_title_en.mp3`（標題 TTS 序章朗讀）**

| 項目 | 內容 |
|---|---|
| 生成工具 | 本機 `voice` MCP（Voice Stack BlueMagpie-TTS）`tts`：model `bluemagpie-tts`、voice **David**、speed 0.9、48 kHz mono MP3（另試 `default` 聲音候選未採用） |
| 文字（原創，與 `title.tagline` 呼應） | zh：「初火將熄，暮淵無光。餘燼未熄，誓約仍在灰燼中低語。承誓者，踏入暮淵吧。」／en：「The First Hearth gutters, and the Dusk grows cold. The last ember still whispers in the ash. Oathbearer, enter the Dusk.」 |
| Raw | `art/incoming/generated/voice/vo_title_zh_v1.mp3`（180,333 B、7.49 s、−19.22 LUFS）／`vo_title_en_v1.mp3`（272,493 B、11.33 s、−20.04 LUFS）；`vo_title_zh_default.mp3` 未採用；本機 ignored |
| 後製 | ffmpeg：zh `volume=1dB,alimiter=limit=0.84:attack=5:release=60`／en `volume=1.5dB,alimiter=limit=0.84:attack=5:release=60`，`-ar 48000 -ac 1 -c:a libmp3lame -b:a 128k` |
| 輸出 | `public/assets/audio/vo_title_zh.mp3`（**7.49 s**、48 kHz mono MP3 128 kbps、**120,237 B**；**−17.15 LUFS／TP −0.68 dBTP**）／`vo_title_en.mp3`（**11.33 s**、**181,677 B**；**−17.64 LUFS／TP −0.43 dBTP**） |
| 驗證 | `tools.voice.transcribe` ASR 校驗：zh 可辨識大部分（同音字「暮淵→墓淵」「餘燼→于禁」「承誓者→城市者」等）、en 可辨識；**未經人耳試聽**。 |
| 接入 | 新 `src/game/audio/voice.ts`：`titleVoiceFile(locale)`（`en` → `vo_title_en.mp3`、其餘 → `vo_title_zh.mp3`）；`VoiceOver`（`setEnabled`／`setVolume(0–100)`／`play(file, onState)`／`stop`／`isPlaying`；`new Audio(audioUrl(file))` HTMLAudioElement，事件 `ended`／`error` 回報 `false`；無 `Audio` 的 Node 安全 no-op）；singleton `voiceOver`。`App.tsx`：`voicePlaying` state、`handleToggleTitleVoice`（播放／停止切換；`handleTitleEnter` 與 sound 關閉時停止）、`voiceOver.setEnabled(sound)`／`setVolume(masterVolume)`、unmount cleanup。`TitleScreen.tsx`：CTA 旁「聆聽序章／停止朗讀」副按鈕（`VoiceIcon`、`aria-pressed`、`.is-playing` 紫框紫底）、global Enter／Space 在按鈕聚焦時 return、`onEnterRef`、`setTimeout(0)` 回焦 CTA。locale `title.voice`／`title.voiceStop`；`global.css` `.title-screen__actions`／`__voice`／`__voice-icon`。 |
| 授權／備註 | Voice Stack BlueMagpie-TTS 本機合成（AI 生成語音、非真人錄音；無第三方聲音克隆）；不自動播放、只在標題畫面手動點按鈕；無獨立語音量分軌（跟隨總開關與主音量）；無逐字字幕。日後商業發行前需再檢視各生成模型（ComfyUI workflow 模型、BlueMagpie-TTS、ACE-Step）授權條款。 |

### 5.6 D-19 生成音訊：ACE-Step CH2–4 六首探索／首領配樂（2026-12-28）

> 本機 `acestep` MCP（ACE-Step 1.5，MIT）`generate_music` 生成 6 首 120 s 器樂；raw 在 ignored `art/incoming/generated/music/`（6 對 FLAC＋JSON，**不入庫**；JSON metadata 含本機服務端點，勿抄入 repo 或文件）。`art/incoming/audio/` 交付包 65 檔不變。輸出後 `public/assets/audio/` **74 檔**＝55 SFX WAV＋14 配樂 OGG（交付 7＋D-15 `music_rift`＋D-19 六首）＋3 環境 OGG＋2 TTS VO MP3；`assets.ts::MUSIC_TRACKS` 14；`audio.test.ts` 同步（公開音檔 74、`music_.*\.ogg` 14、generated 7 首＝`music_rift`＋六首）。**六首均未經人耳試聽**（僅 ffmpeg 解碼／LUFS／TP 量測與單元測試）。

| 輸出 | raw（`generated/music/acestep_20261228-`） | seed（task id 前 8 碼） | prompt 摘要 | BPM／Key | 後製 gain | LUFS／TP | 大小 |
|---|---|---|---|---|---|---|---|
| `music_ch2_explore.ogg` | 155153 | 2627880030（1933eb91） | dark fantasy ambient orchestral, drowned marsh & sunken library, low cello drone, distant wordless choir pads, music box celesta, soft harp, wet cavern reverb | 74／D Minor | +0.5 dB | −15.6／−0.5 | 2,080,599 B |
| `music_ch2_boss.ogg` | 155224 | 2081481855（4517d849） | dark fantasy boss battle orchestral, tidebound curator, urgent low strings ostinato, pounding war drums, dark brass swells, eerie choir, churning water | 138／D Minor | −1.21 dB | −15.0／−2.3 | 2,348,876 B |
| `music_ch3_explore.ogg` | 155253 | 3493931264（020b06b3） | dark fantasy industrial orchestral, ember forge mines, low brass drone, distant anvil strikes, pulsing bass strings, furnace rumble | 84／C Minor | −1.42 dB | −14.9／−2.4 | 2,241,328 B |
| `music_ch3_boss.ogg` | 155319 | 3825943979（7e7bb0ff） | dark fantasy boss battle orchestral, molten regent forge, pounding anvil percussion, aggressive low brass, tremolo strings, dark choir shouts | 148／C Minor | −1.78 dB | −15.0／−2.5 | 2,391,393 B |
| `music_ch4_explore.ogg` | 155352 | 2429946422（33683bfa） | dark fantasy gothic ambient orchestral, sunless throne & ash cathedral, pipe organ drone, cold high strings, sparse distant bells, hushed choir, ashen wind | 66／E Minor | +0.02 dB | −15.0／−0.8 | 2,310,174 B |
| `music_ch4_boss.ogg` | 155423 | 1017837803（35563ea6） | dark fantasy final boss orchestral, hollow sovereign, full wordless choir, pipe organ, heavy timpani & war drums, dark brass fanfare, driving strings | 150／E Minor | −1.93 dB | −15.2／−3.2 | 2,310,853 B |

- 共通：`audio_duration:120`、`inference_steps:8`、`batch_size:1`、`vocal_language:'unknown'`、`lyrics:''`、wav/flac 48 kHz stereo；raw FLAC 為 48 kHz 立體聲。
- 後製指令（暫存 `ffmpeg.exe`，非專案依賴）：`ffmpeg -t 118.8 -af "volume=<gain>dB,afade=t=in:st=0:d=0.25,afade=t=out:st=118.4:d=0.4" -ar 48000 -ac 2 -c:a libvorbis -q:a 5`（ch2_explore 以 TP ≤ −0.5 限制 gain 為 +0.5 dB）；輸出 118.8 s、約 −15 LUFS、共 13.69 MB。
- 接入：`src/app/assets.ts` `MUSIC_TRACKS` 8→14；`src/game/audio/musicScenes.ts` `MUSIC_SPECS` 六首 `{ loop:true, seamFade:false, generated:true }`，`MUSIC_SCENES` ch2-a／ch2-b→`music_ch2_explore`、ch2-boss／ch2-boss-p3→`music_ch2_boss`（ch3／ch4 類推）；環境音仍 `amb_ch1_*` 三個 loop（CH2–4 無專屬環境音）；`AudioDirector` 未改。
- 授權／備註：ACE-Step 1.5（MIT）生成器樂＋本專案後製；prompt／seed 已記錄；無第三方取樣。118.8 s 首 0.25 s 淡入／尾 0.4 s 淡出，**非無縫 loop**（`seamFade:false`）。CH2–4 每章僅一首 explore＋一首 boss（a／b 共用 explore、Boss P3 共用 boss）。**尚未人耳試聽**（D-15 `music_rift` 亦同）。

### 5.7 D-20 生成音訊：結局配樂、章節環境音、Boss 開場語音、精英音效（2026-12-29）

> 本機 `acestep` MCP（ACE-Step 1.5）生成配樂／環境音、`voice` MCP（Voice Stack BlueMagpie-TTS）生成 Boss 開場語音；精英音效以 ffmpeg 合成（原創、無第三方取樣）。raw 在 ignored `art/incoming/generated/music/`、`generated/voice/`（**不入庫**；ACE-Step metadata JSON 含本機端點，勿抄入 repo／文件）。`public/assets/audio/` **88 檔**＝57 SFX WAV（交付 55＋D-20 生成 2）＋15 配樂 OGG（交付 7＋D-15 1＋D-19 6＋D-20 1）＋6 環境 OGG（交付 3＋D-20 3）＋10 語音 MP3（D-15 2＋D-20 8）；`MUSIC_TRACKS` 15、`AMBIENT_TRACKS` 6、`SFX_COUNT` 57；`audio.test.ts` 同步（公開音檔 88、music 15、amb 6、vo 10、sfx 57、generated music 8 首）。**D-20 新增音訊皆未經人耳試聽**（與 D-15／D-19 相同）。

**(1) 結局配樂 `music_ending.ogg`（ACE-Step 1.5）**

| 項目 | 內容 |
|---|---|
| Raw | `acestep_20261229-081117.flac`（10,047,057 B；seed **3779337525**；task `29297147-d582-43a3-a685-1f9c3477dee0`；120 s、72 BPM、D Major、4/4、steps 8、batch 1）＋`.json` |
| Prompt（原創） | `dark fantasy emotional orchestral finale, bittersweet and hopeful resolution after a long trial, warm strings and solo cello, gentle choir pads, harp arpeggios, soft timpani swells, rising to a luminous final chord then settling into embers and quiet, 72 BPM, D major, instrumental, original score` |
| 後製 | `-t 118.8`、`volume=0.3dB`、`afade=t=in:st=0:d=0.25`、`afade=t=out:st=118.4:d=0.4`、`-ar 48000 -ac 2 -c:a libvorbis -q:a 5` |
| 輸出 | `music_ending.ogg`：118.80 s、48 kHz 立體聲 Vorbis、**2,186,950 B**、−15.0 LUFS／TP −0.7 dBTP |
| 接入 | `MUSIC_TRACKS` 加 `music_ending`；`MUSIC_SPECS.music_ending = { loop:true, seamFade:false, generated:true }`；`MUSIC_SCENES.ending = { music:'music_ending', ambient:null }`；`musicSceneFor` `MusicSceneInput` 新增 `endingOpen?: boolean`（優先於 victoryOpen，僅 playing 階段）；`App.tsx` 傳入 `endingOpen`（結局對話框開啟時切換；離開回樞紐即回 hub 曲） |

**(2) 章節環境音（3 首，`amb_ch{2,3,4}_*`，ACE-Step 1.5）**

| 輸出 | raw（`generated/music/`） | seed／task | prompt 摘要 | 後製 gain | 時長／大小 | LUFS／TP |
|---|---|---|---|---|---|---|
| `amb_ch2_marsh.ogg` | `acestep_20261229-081153.flac` | 1087723177／15c58bb5-5b27-4035-a6c0-31a657e0cede | 夜間淹水沼澤：細雨打黑水、滴落洞窟回音、蘆葦低風、深 drone、無旋律 | −0.7 dB | 40.00 s／787,122 B | −14.4／−1.7 |
| `amb_ch3_forge.ogg` | `acestep_20261229-081214.flac` | 3334946071／fac00104-1d8f-4080-bbef-e27754a31f07 | 地下餘燼鍛爐：低爐鳴、遠處規律鐵砧、煤火與蒸汽、低頻機械嗡鳴 | +0.4 dB | 40.00 s／734,235 B | −14.7／−0.9 |
| `amb_ch4_ash.ogg` | `acestep_20261229-081238.flac` | 820600765／28fcb447-43af-49ed-9a39-a0dc2baf42d4 | 冷灰風掠過廢棄教堂、漂浮灰燼、遠處低鐘、空心管風琴 drone | +0.3 dB | 40.00 s／800,838 B | −16.2／−0.8 |

- 共通生成參數：`audio_duration:60`、steps 8、batch 1、FLAC 48 kHz stereo、器樂；後製 `-ss 10 -t 40`、`volume=<gain>dB`、`afade=t=in:st=0:d=0.35`、`afade=t=out:st=39.65:d=0.35`、`-ar 48000 -ac 2 -c:a libvorbis -q:a 5`。**非無縫 loop**（首尾各 0.35 s 淡入淡出；與交付的 3 首 40 s 無縫環境音不同）。
- 接入：`AMBIENT_TRACKS` 加 3 首、`AMBIENT_SPECS` 3 首 `{ loop:true, seamFade:false, generated:true }`；`MUSIC_SCENES` ch2-a／ch2-b→`amb_ch2_marsh`、ch3-a／ch3-b→`amb_ch3_forge`、ch4-a／ch4-b→`amb_ch4_ash`（Boss 場景 ambient 仍 null；rift 仍 `amb_ch1_wind`）。`AudioDirector` 未改（ambient 仍 ×0.7）。

**(3) Boss 開場語音（8 檔，`vo_boss_<boss>_{zh,en}.mp3`，Voice Stack BlueMagpie-TTS）**

| Boss | 語系 | raw（`generated/voice/`） | 輸出（大小／時長） | 文字／字幕 key | 最終 LUFS／TP |
|---|---|---|---|---|---|
| bellwarden | zh | `vo_boss_bellwarden_zh_v1.mp3` | `vo_boss_bellwarden_zh.mp3`（43,437 B／2.69 s） | 鐘聲已為你而鳴，承誓者。／`boss.bellwarden.intro` | −17.5／−0.6 |
| bellwarden | en | `vo_boss_bellwarden_en_v1.mp3` | `vo_boss_bellwarden_en.mp3`（38,061 B／2.35 s） | The bell tolls for you, Oathbearer. | −18.0／−1.7 |
| curator | zh | `vo_boss_curator_zh_v1.mp3` | `vo_boss_curator_zh.mp3`（49,197 B／3.05 s） | 沉入書庫，成為我的館藏吧。 | −17.5／−1.8 |
| curator | en | `vo_boss_curator_en_v1.mp3` | `vo_boss_curator_en.mp3`（66,477 B／4.13 s） | Sink into the archive. Become my collection. | −18.0／−2.8 |
| regent | zh | `vo_boss_regent_zh_v1.mp3` | `vo_boss_regent_zh.mp3`（36,141 B／2.23 s） | 熔爐永不熄滅！ | −16.1／−1.5 |
| regent | en | `vo_boss_regent_en_v1.mp3` | `vo_boss_regent_en.mp3`（33,453 B／2.06 s） | The forge never dies! | −15.1／−1.3 |
| sovereign | zh | `vo_boss_sovereign_zh_v1.mp3` | `vo_boss_sovereign_zh.mp3`（41,517 B／2.57 s） | 餘燼……也將歸於虛無。 | −16.5／−1.8 |
| sovereign | en | `vo_boss_sovereign_en_v1.mp3` | `vo_boss_sovereign_en.mp3`（56,109 B／3.48 s） | Even embers... must return to nothing. | −17.4／−0.4 |

- 生成：Voice Stack BlueMagpie-TTS、voice `David`、speed zh 0.9（regent 0.95／sovereign 0.88）、en 0.9（regent 0.95／sovereign 0.88）；後製 `volume=1dB`（zh）／`1.5dB`（en）＋`alimiter=limit=0.84:attack=5:release=60`、`-ar 48000 -ac 1 -c:a libmp3lame -b:a 128k`。
- 接入：`voice.ts::bossVoiceFile(boss, locale)`；`sim/types.ts` 新增事件 `{ type:'boss-spawn'; boss; pos }`，`GameSim.spawnBoss` 發射一次；`GameScene` 收到時顯示 `boss.<id>.intro` 字幕（沿用 `.boss-subtitle` 2.6 s 自動清除）並以既有 `voiceOver.play` 播當前語系檔案；zh/en locale 各新增 4 條 `boss.*.intro`。dev 實測進入 ch1-boss 顯示字幕「鐘聲已為你而鳴，承誓者。」且請求 `vo_boss_bellwarden_zh.mp3` 200；console 0 error（除 favicon）。
- 限制：語音不經 WebAudio、跟隨總音量（沿用 `VoiceOver` 的 master volume、不另設語音量）；不自動 ducking 音樂；**未經人耳試聽**（僅量測 LUFS／TP，未做 ASR）。Rift 回聲王沿用同一 Boss 語音／台詞。

**(4) 精英音效（2 檔，ffmpeg 合成 WAV）**

| 輸出 | 大小／時長 | 合成方式 | LUFS／TP | 狀態 |
|---|---|---|---|---|
| `sfx_elite_spawn.wav` | 144,078 B／1.50 s | 低頻 52/104 Hz 正弦＋粉紅噪音掃頻、淡出 | −26.7／−12.9 | 已入 `GENERATED_SFX_NAMES` 與 `Sfx` 預載（57/57）；**尚未觸發**（待 D-21 A1 精英怪） |
| `sfx_elite_surge.wav` | 110,478 B／1.15 s | aevalsrc 上升雙音＋白噪音高通爆點 | −13.5／−0.9 | 同上 |

- 接入：`Sfx.ts` 新增 `GENERATED_SFX_NAMES = ['eliteSpawn','eliteSurge']`（公開 WAV，不放 `art/incoming/audio/`）；`SFX_NAMES` 57、`SFX_COUNT` 57；`SFX_TRIM` 1.0／0.95；`audio.test.ts` 更新 57 事件與 88 檔計數，新增 D-20 測試（結局路由、環境音路由、8 檔語音、2 檔精英 SFX）。

### 5.8 D-26 生成音訊：22 檔語音旁白＋8 檔自製合成 SFX（2026-12-29）

> Voice Stack BlueMagpie-TTS（voice `David`）生成 22 檔旁白；raw 在 ignored `art/incoming/generated/voice/d26/`（`vo_*.mp3`，不入庫），後製輸出到 `public/assets/audio/`。8 檔新 SFX 為本專案原創、確定性 Node DSP 合成（48 kHz 單聲道 16-bit WAV、峰值 −3 dBFS，raw 副本在 ignored `art/incoming/generated/audio/d26/`）。`art/incoming/audio/` 交付包 65 檔不變。輸出後 `public/assets/audio/` **118 檔**＝65 SFX WAV（交付 55＋D-20 2＋D-26 8）＋15 配樂 OGG＋6 環境 OGG＋32 語音 MP3（D-15 2＋D-20 8＋D-26 22）；`MUSIC_TRACKS` 15、`AMBIENT_TRACKS` 6、`SFX_COUNT` 65；`audio.test.ts` 同步（公開音檔 118、music 15、amb 6、vo 32、sfx 65、generated music 8）。**語音與新 SFX 皆未經人耳試聽**（僅檔案／單元測試／解碼與實際載入驗證）。

**(1) 語音旁白（22 檔，`vo_*.mp3`）**

| 類別 | 檔名 | 文字／字幕 key | 大小 |
|---|---|---|---|
| 章節開場 ×4×2 | `vo_ch{1,2,3,4}_intro_{zh,en}.mp3` | `chapter.intro.ch{1..4}` | zh 106,029／135,597／165,165／143,661 B；en 160,173／190,125／214,317／208,941 B |
| 結局旁白 ×3×2 | `vo_ending_{rekindle,shatter,bear}_{zh,en}.mp3` | 語音內容與結局全文呼應（結局全文即字幕） | zh 191,661／185,901／165,933 B；en 218,541／252,717／243,501 B |
| Boss P3 台詞 ×4×2 | `vo_boss3_{bellwarden,curator,regent,sovereign}_{zh,en}.mp3` | `boss.<id>.phase3` | zh 48,045／56,493／92,589／53,805 B；en 45,357／73,389／42,669／56,493 B |

- 生成參數：voice `David`、`language` zh／en、speed 章節 0.95／結局 0.9／Boss P3 0.92；後製 `volume=1dB`（zh）／`1.5dB`（en）＋`alimiter=limit=0.84:attack=5:release=60`、`-ar 48000 -ac 1 -c:a libmp3lame -b:a 128k`。
- 接入：`voice.ts` 新增 `chapterIntroVoiceFile`／`endingVoiceFile`／`bossPhase3VoiceFile`、`VoiceOver.setActiveListener`／`isVoiceActive`；`GameScene` 首次進入 ch1-a／ch2-a／ch3-a／ch4-a 播章節旁白＋字幕（8.5 s，每場景一次），Boss 進 P3 播 `vo_boss3_*`＋字幕（4.8 s）；`EndingDialog` 確認結局時播 `vo_ending_*`（結局全文即字幕，離開即停）；`AudioDirector` 新增音樂／環境獨立 bus 與 voice ducking（`VOICE_DUCK_FACTOR = 0.38`，約 −8.4 dB）；`App` 傳入 `ambientVolume`／`voiceVolume`（voice = master × voice%）；`Settings` 新增 `ambientVolume`／`voiceVolume`／`subtitles`（localStorage additive；HUD 字幕開關與 narration durationMs）。

**(2) 自製合成 SFX（8 檔，`sfx_*.wav`）**

| 檔名 | 大小／時長 | 合成方式 | 接入 |
|---|---|---|---|
| `sfx_crit.wav` | 40,364 B／0.42 s | 高頻金屬 ping（1860→2480 Hz＋泛音）＋高通瞬態＋低頻 thump | 暴擊命中（0.05 s 節流；hitStop 0.03） |
| `sfx_loot_legendary.wav` | 120,044 B／1.25 s | 四音上行和弦鐘聲（1046–2093 Hz）＋高頻微光噪音 | 傳奇拾取 |
| `sfx_loot_set.wav` | 91,244 B／0.95 s | 雙音金綠鐘聲（784／1175 Hz） | 套裝拾取 |
| `sfx_heartbeat.wav` | 96,044 B／1.00 s | 雙低頻 thump（64→42 Hz，0.02 s／0.30 s） | 生命 < 28% 心跳（1.05 s 間隔） |
| `sfx_env_thunder.wav` | 326,444 B／3.40 s | 低通噪音滾動雷聲＋起始爆裂 | CH2 雨天 cue＋螢幕閃電 |
| `sfx_env_anvil.wav` | 163,244 B／1.70 s | 非諧金屬泛音鐵砧（622–3175 Hz） | CH3 熱霧 cue |
| `sfx_env_bell.wav` | 345,644 B／3.60 s | 五個泛音＋拍頻的遠鐘 | CH4 灰燼／CH1 霧 cue |
| `sfx_env_drip.wav` | 110,444 B／1.15 s | 三連回音水滴（1680→920 Hz） | CH1 霧氣 cue |

- 接入：`Sfx.ts` `GENERATED_SFX_NAMES` 2→**10**、`SFX_COUNT` 65、新增 `SFX_TRIM`／`SFX_DEDUPE_MS`（同事件去重）／`SFX_PITCH_VARIATION`＋`sfxPitchRate`（命中／拾取等 ±3–6% 變調）、`unlock` 建立 `DynamicsCompressorNode`（threshold −16／knee 14／ratio 6）作 SFX 限幅；`content/weather.ts` `WEATHER_CUES` 定義各章節隨機 one-shot（CH1 9–24 s、CH2 雷電 7–14 s、CH3 鐵砧 6–11 s、CH4 遠鐘 9–16 s），`GameScene.updateWeather` 計時播放＋`weatherFlash` 螢幕閃白（`drawScreenFx`）。
