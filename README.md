# 《暮淵：餘燼之誓》DUSKHOLLOW: Oath of the Last Ember

原創 2.5D 等距暗黑奇幻 ARPG（桌面瀏覽器、單機、16+、預設繁體中文可切換語言）。

> **線上試玩（GitHub Pages）**：<https://davidlee-jojo.github.io/duskhollow/> — 建議使用桌面版 Chrome／Edge（鍵鼠操作）；首次點擊畫面或按鍵後會解鎖音訊（瀏覽器 autoplay policy）。原始碼：<https://github.com/davidlee-JoJo/duskhollow>。

> 目前階段：**P1 戰鬥原型、P2A 戰鬥縱深、P2B 戰利品／背包／裝備、P2C 進度／存檔／任務基礎，以及 P2D 的 D-0～D-9 全部完成（第一～四章與三結局可完整遊玩，主線完結）**——D-0 職業抽象＋投射物、D-1 暮獵人、D-2 燼術師、D-3 角色建立與選擇、D-4 灰燼堡樞紐、**D-5 第一章流程（泣松林 → 沉鐘禮拜堂 → 鳴鐘守 Boss → 章節結算；新敵人棘犬／屍鴉；4 條章節任務）**、**D-6 音訊接入（65 個外部音訊檔：配樂 7／音效 55／環境 loop 3 → `public/assets/audio/`；55 事件音效＋fallback；音樂／環境播放器；主／音效／音樂音量分軌；Boss 字幕；使用者已實聽確認音效無問題）**、**D-7 第二章流程（霧潮沼 → 沉海書庫 → 潮縛館長 Boss → 章節結算；新敵人潮溺者／沉海書吏；`BossDef` 資料驅動 Boss；4 條 `q.ch2.*` 任務）**、**D-8 第三章流程（燼脈礦坑 → 深爐工坊 → 熔鐵攝政 Boss → 章節結算；新敵人渣縛工／熔爐衛士；`forge` 爐壓 hazard；潮縛館長／熔鐵攝政 P1 立繪由 raw 後製接入；4 條 `q.ch3.*` 任務；第三章 gate 需通關第二章）**、**D-8 美術補件（`DUSKHOLLOW_D8_Art_Pack.zip` 8 張 P0：潮縛館長／熔鐵攝政 P2–P3 立繪＋潮溺者／沉海書吏／渣縛工／熔爐衛士專屬四向 atlas，三隻 Boss 全 3 階段立繪、所有 CH1–CH3 敵人專屬 sprite）**、**D-9 第四章流程＋三結局（寂靜長堤 → 空殼大教堂 → 灰燼王座・空殼君王 Boss → 章節結算 → 三結局復燃／碎火／承火 → 結局收藏；新敵人空殼哨衛／日蝕侍僧；`eclipse` 日蝕印記 hazard；`sovereign-p1.png` 與三張結局插畫由 raw 後製接入；4 條 `q.ch4.*` 任務；第四道 gate；Old Pell 圖鑑「結局收藏」）**、**CH4 美術補件（`DUSKHOLLOW_CH4_Art_Pack.zip` 4 張 P0：空殼君王 P2／P3 立繪＋空殼哨衛／日蝕侍僧專屬四向 atlas；四隻 Boss 全 P1–P3 每階段換圖、CH1–CH4 全部敵人專屬 sprite）**。美術：Missing Art Pack 31 張＋D8 Art Pack 8 張＋CH4 Art Pack 4 張＋raw 空殼君王／結局插畫已後製並接入角色／敵人 atlas、8 物品圖示、徽記、分頁圖示、樞紐背景與 NPC、**第一～四章地圖（`map-ch1-*`、`map-ch2-a/b/boss`、`map-ch3-a/b/boss`、`map-ch4-a/b/boss` 共 16 張；`ch1-b`／`ch2-b`／`ch3-boss`／`ch4-a`／`ch4-boss` 為遮罩氛圍底）、鳴鐘守／潮縛館長／熔鐵攝政／空殼君王全 P1–P3 立繪（12 張）、三張結局插畫（`art/endings/ending-{rekindle,shatter,bear}.jpg`）、棘犬／屍鴉／潮溺者／沉海書吏／渣縛工／熔爐衛士／空殼哨衛／日蝕侍僧 atlas（`ACTOR_ATLASES` 13 筆）**。**下一階段：終局系統（暮蝕裂隙／三輪難度）、VFX 貼圖、章節獨立樞紐、平衡與可選 `-v2` 美術微調**。美術清單見 `docs/ART_ASSETS.md`（§3 新圖包、§5 音訊），音訊清單見 `docs/AUDIO_BRIEF.md`，交接見 `docs/HANDOFF.md`。

## 快速開始

需求：Node.js 22+、npm。

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm test           # 204 個單元測試（Vitest，15 個測試檔）
npm run typecheck  # TypeScript strict 檢查
npm run build      # 型別檢查＋production build（dist/）
npm run preview    # 預覽 production build（http://127.0.0.1:4173）
```

首次進入會看到標題畫面（`title-bg.jpg` 背景與 `emblem.jpg` 徽記）；按 **Enter** 或點「開始遊戲」進入**角色選擇**：三個存檔格（顯示職業、角色名、等級、金幣、最佳波次與任務）、建立新角色（職業／外觀名／難度）或載入既有角色。建立或載入後會先抵達**灰燼堡樞紐**：點選瑪拉、奧林、老佩爾、艾洛溫交談（委託／商店與淬煉／倉庫與圖鑑／治療、重置配點與傳送），再從底部傳送門或艾洛溫的傳送點前往**灰燼試煉場**戰鬥，或進入**第一章：泣松林 → 沉鐘禮拜堂 → 鳴鐘塔（鳴鐘守 Boss）→ 章節結算**；通關第一章後解鎖**第二章：霧潮沼 → 沉海書庫 → 沉讀深淵（潮縛館長 Boss）→ 章節結算**；通關第二章後解鎖**第三章：燼脈礦坑 → 深爐工坊 → 心爐王座（熔鐵攝政 Boss）→ 章節結算**；通關第三章後解鎖**第四章：寂靜長堤 → 空殼大教堂 → 灰燼王座（空殼君王 Boss）→ 章節結算 → 三結局抉擇（復燃／碎火／承火）與結局收藏**；在任何戰鬥區按 **Esc** 開啟暫停（含音量分軌與「返回灰燼堡」），進出樞紐與章節結算都會自動存檔。

## 開發與部署（GitHub Pages）

- **自動部署**：push 到 `main`（或手動觸發 `Deploy to GitHub Pages` workflow）→ `.github/workflows/deploy.yml` 以 Node 22 執行 `npm ci` → `npm run build` → 上傳 `dist/` → 部署 GitHub Pages（約 45–60 秒）。試玩網址：<https://davidlee-jojo.github.io/duskhollow/>。
- **推送前**：`npm run typecheck`、`npm test`（204 tests／15 檔）、`cmd /c "npm run build"` 全綠；CI 只跑 build，**不跑測試**。
- **Repo 內容**：`.gitignore` 排除根目錄 3 個交付 zip（約 475 MB）、`art/incoming/*.png` 原始 31 張圖（約 165 MB）、`art/raw/*`、`node_modules/`、`dist/`；已入庫的是 `src/`、`docs/`、`scripts/`、`public/assets/`（後製美術＋65 音訊）與 `art/incoming/audio/`（音訊原檔，測試依賴它）。新 clone 要重跑 `scripts/process-incoming-art.ps1` 需自備原圖／zip。
- **敏感資訊**：`art/incoming/audio/README.md` 的內部 ACE-Step 端點已改為「（內部端點位址已移除）」；**請勿**在 repo 任何檔案加入內部主機位址、MCP 端點、token 或密鑰。
- **更新流程**：`git add -A && git commit -m "..." && git push` → `gh run list --repo davidlee-JoJo/duskhollow --limit 3` 確認 `success` → 開線上站確認。詳 `docs/HANDOFF.md` §3.4 與交接文件 [`docs/NEXT_SESSION_PROMPT.txt`](docs/NEXT_SESSION_PROMPT.txt)。

## 操作一覽

| 動作 | 現代模式（預設） | 經典模式 |
|---|---|---|
| 移動 | `W A S D` | 左鍵點擊地面／按住跟隨；`Shift`＋左鍵原地攻擊 |
| 基本攻擊 | 左鍵（朝游標；遠程職業發射投射物） | 左鍵點擊敵人（自動追擊至射程內攻擊） |
| 技能槽（4 槽） | 右鍵＝RMB 槽｜`Q`｜`E`｜`R`（技能由各職業裝載決定） | 相同 |
| 翻滾 | `Space`（2 充能、短暫無敵、可取消攻擊收招） | 相同 |
| 藥水 | `1`–`4`（每鍵消耗一格，4 格，冷卻 1.1 秒） | 相同 |
| 技能／誓約／天賦／屬性 | `K`（或 HUD「技能」按鈕） | 相同 |
| 背包與裝備 | `I`（或 HUD「背包」按鈕；開啟時模擬暫停） | 相同 |
| 暫停／設定／存檔 | `Esc` | 相同 |

**背包鍵盤操作**：聚焦物品後 `Space`／`Enter` 拿起 → 方向鍵移動游標 → `Space`／`Enter` 放下 → `Esc` 取消（再按 `Esc` 關閉背包）。也可用滑鼠／觸控筆拖放（Pointer Events）。物品提示與裝備比較使用原生 Popover。

## 目前已實作內容

- **架構**：Vite 8＋TypeScript strict＋Phaser 4.3（渲染、鏡頭、場景呈現）＋React 19（HUD、面板、對話框）；固定 60Hz 純 TypeScript 模擬與渲染分離，可在 Node 直接測試。Zod 驗證內容與存檔。
- **三職業（ClassKit 資料驅動，`src/content/classes/`）**：鐵誓者（誓火 Oathfire）、暮獵人（專注 Focus）、燼術師（燼能 Ember）。每個 kit 自帶資源規則、基本攻擊、技能定義、誓約變體、2 條天賦分支（各 10 節點）與預設裝載；`BuildState.classId` 真正分支，`normalizeBuild` 依職業驗證/修復。
- **鐵誓者 Ironbound**（基本攻擊：鐵誓斬）：裂地弧光、壁壘推進、墓破、誓火烙印、灰燼橫掃、不屈壁壘；24 個誓約變體；天賦「鐵壁」「餘燼裁決」。
- **暮獵人 Gloamhunter**（基本攻擊：暮弩射擊，弩矢投射物、命中 +5 專注）：穿霧箭（直線穿透、對獵印目標返還專注）、棘扇連射（扇形 5 箭、同目標遞減）、獵印（單體標記易傷、擊殺刷新暮幕冷卻）、暮幕（翻躍＋煙霧＋隱蔽，敵人無法起手攻擊）、腐毒瓶（毒霧疊毒）、裂隙箭雨（3 波箭雨、引爆獵印）；24 個誓約變體；天賦「霧行者」「棘牙」。專注每秒 +6（脫戰 +6）。
- **燼術師 Cinderweaver**（基本攻擊：燼火彈，投射物、附加引燃層數並回復燼能）：引燃（引爆引燃層數、返還燼能、引爆霜寒並凍結）、霜幕新星（自身霜環減速、對已霜寒者凍結）、灰燼護幕（吸收護盾＋近身灼燒）、隕星法陣（延遲落下、對燃燒地面目標加傷、留下燃燒地面）、暮蝕裂隙（吸引漩渦持續傷害）；20 個誓約變體（5 主動技能 × 4）；天賦「燼心」「霜幕」。燼能每秒 +2（脫戰 3 秒後 +6）。
- **投射物系統**：`ProjectileState[]`（弩矢、穿霧箭、棘扇箭、毒瓶拋射、燼火彈），每步以 `distanceToSegment` 掃掠碰撞、穿透計數、同施放多次命中衰減表、投射物事件與 `GameScene` 繪製（拖尾、落點、飛行弧線）。另有持續區狀態：毒霧、煙霧、暮蝕裂隙、隕星預警、箭雨區、灰燼護幕。
- **4 槽裝載**：RMB／Q／E／R 從各職業技能中選 4 個，重複選擇自動交換，持久化於存檔；HUD 動態讀取裝載與資源名稱。
- **誓約變體**：每個主動技能在 3 級與 5 級各二選一（鐵誓者 24、暮獵人 24、燼術師 20），全部有效果。
- **天賦**：每職業 2 條分支各 10 節點（含機制型天賦，全部接入模擬）。
- **等級與屬性**：擊殺獲得經驗（上限 30 級；每級 +1 技能點、+1 天賦點、+2 屬性點）；力量／靈巧／體魄／意志 4 屬性實際影響傷害、暴擊、生命與資源上限；升級橫幅與音效；HUD 等級徽章與經驗條。
- **角色建立與選擇**：標題 → 角色選擇（3 格存檔顯示職業立繪、名字、等級、金幣、最佳波次、任務）→ 建立角色（三職業卡片＋角色名＋三檔難度：行者／守誓者／暮蝕行者，難度實際縮放敵人生命／傷害與經驗／金幣）或載入；覆蓋／刪除皆有巢狀確認對話框；在空的手動存檔格建立新角色時，會先把原自動存檔角色備份到其他空存檔格。
- **灰燼堡樞紐（D-4）**：DOM 樞紐場景（`map-ch1-hub.jpg` 背景＋4 位 NPC 站姿站點，全部原生按鈕／`<dialog>`，鍵盤可完成、適量 live region）＋ 4 位 NPC 對話框服務：**瑪拉**（可重複委託：接受 → 在試煉場擊殺／清波／開箱累積 → 回報領獎；並列出試煉場誓約紀錄）、**奧林**（8 格貨架商店：每件限購、可花 25 金幣更新貨物；出售背包裝備；淬煉 +1～+5 不失敗，武器提高基底傷害%、其餘提高護甲）、**老佩爾**（倉庫存入／取出，上限 40 件；圖鑑骨架：怪物／傳奇／故事，依遭遇、持有與劇情解鎖）、**艾洛溫**（免費治療與補滿藥水／翻滾、重置配點前三次免費之後 50／100／… 金幣、傳送點）。樞紐 ↔ 灰燼試煉場雙向傳送（底部傳送門／艾洛溫／暫停選單「返回灰燼堡」），進出樞紐即 `requestSaveNow()` 自動存檔；樞紐底部有 5 顆傳送按鈕（灰燼試煉場＋第一～四章 gate；D-5～D-9；`.hub__travel` 寬螢幕 5×1、≤1180px 6 欄 3+2 置中）。
- **第一章流程（D-5）**：樞紐傳送門／艾洛溫傳送點進入 **泣松林 `ch1-a`**（3 波：空殼奴／棘犬／屍鴉／墓縛騎士）→ **沉鐘禮拜堂 `ch1-b`**（3 波；`map-ch1-b.jpg` 作冷色遮罩氛圍底圖）→ **鳴鐘塔 `ch1-boss`**：**鳴鐘守 The Bellwarden**（3 階段 66%／33%；鐘槌重擊 `slam`、三連鐘震 `volley`、範圍共鳴 `nova` 地面預警圈；P2+ 定點鐘鳴干擾 `toll`；P3 召喚 2 隻屍鴉；DOM Boss 血條＋`bossArtUrl(1|2|3)` 階段立繪＋DOM 字幕 `role="status"`）→ **章節結算**對話框（150 金幣／260 經驗／燼塵 6／碎片 2／保證稀有物品；重溫給魔法物品；首次通關後傳送門顯示「已淨化 · 可重溫」）。新敵人：**棘犬**（快速撲咬）、**屍鴉**（飛行、中距啼鳴，atlas 已接入）；敵方新增 `briarSlash`／`shrikeCry` 攻擊與 `briarhoundBite`／`shrikeCry` 音效。章節任務 4 條（`q.ch1.enter`／`q.ch1.briar`／`q.ch1.chapel`／`q.ch1.bellwarden`，以 `match` 過濾）；HUD 在章節區顯示區名／波次／Boss 血條並只追蹤章節任務；`chapter{ch1Cleared,ch1Clears}` 以 v4 加值持久化（章節中途重整該區從第 1 波重來）。
- **第二章流程（D-7）**：第一章通關後，樞紐底部第二道 gate／艾洛溫傳送點前往 **霧潮沼 `ch2-a`**（3 波：潮溺者／棘犬／屍鴉／沉海書吏）→ **沉海書庫 `ch2-b`**（3 波；`map-ch2-b.jpg` 作 0.46 深青遮罩氛圍底圖）→ **沉讀深淵 `ch2-boss`**：**潮縛館長 The Tidebound Curator**（hp 1680、3 階段 66%／33%；濕冊重擊 `slam` 2.4 格、**四圈潮湧 `volley`**、深讀共鳴 `nova` 4.0 格；P2+ 定點 **`tide` 潮印** 1.7 格／0.95 s／13 傷（P2 2 點、P3 4 點）；P3 召喚 2 隻潮溺者；DOM Boss 血條「潮縛館長 THE TIDEBOUND CURATOR · 第 n 階段」＋✦ sigil fallback＋專屬字幕／音效）→ **章節結算**「CHAPTER II COMPLETE／潮水還名」（240 金幣／420 經驗／燼塵 9／碎片 4／保證稀有 ilvl 12 物品；重溫魔法物品／背包滿折 160 金幣）。新敵人：**潮溺者**（錐形斬 13 傷）、**沉海書吏**（2.15 格圓形砸地 23 傷；D-8 補件後改用專屬四向 atlas）。Boss 數值全面資料驅動（`content/chapter.ts::BOSSES`／`BossDef`、`BossRuntime.bossId`、`boss-*` 事件帶 `boss`）；章節任務 4 條（`q.ch2.enter`／`q.ch2.drowned`／`q.ch2.archive`／`q.ch2.curator`，HUD 依章節只追蹤該章任務）；`chapter{ch1*,ch2*}` 以 v4 加值持久化；圖鑑新增潮溺者／沉海書吏／潮縛館長（怪物 8）與鹽霧鎮／潮寫索引（故事 5）；`musicScenes` 新增 `ch2-a`／`ch2-b`／`ch2-boss`／`ch2-boss-p3`（沿用第一章曲目與環境音）。
- **第三章流程（D-8）**：第二章通關後，樞紐底部第三道 gate／艾洛溫傳送點前往 **燼脈礦坑 `ch3-a`**（3 波：渣縛工／屍鴉／棘犬／熔爐衛士）→ **深爐工坊 `ch3-b`**（3 波；`map-ch3-b.jpg` shade 0.3）→ **心爐王座 `ch3-boss`**：**熔鐵攝政 The Molten Regent**（hp 2200、3 階段 66%／33%；巨鎚重擊 `slam` 2.5 格／1.0 s／28 傷、**五圈熔鐵雨 `volley`** 半徑 1.95／間隔 1.7／1.08 s／21 傷、熔爐新星 `nova` 4.3 格／1.3 s／30 傷；P2+ 定點 **`forge` 爐壓噴發** 1.75 格／0.95 s／14 傷（P2 前 2 點、P3 全 5 點，間隔 5.0／3.8 s，橙色火焰三角預警圈）；P3 召喚 2 隻渣縛工＋音樂切 `ch3-boss-p3`；DOM Boss 血條「熔鐵攝政 THE MOLTEN REGENT · 第 n 階段」＋ `boss/regent-p1..p3.png` 階段立繪（D-8 補件後每階段換圖）＋專屬字幕／音效；Boss 戰時 `.hud--boss` 在 ≤1300px 隱藏左上任務追蹤避免重疊）→ **章節結算**「CHAPTER III COMPLETE／心爐枷鎖斷裂」（360 金幣／640 經驗／燼塵 12／碎片 6／保證稀有 ilvl 16 物品；重溫魔法物品／背包滿折 220 金幣）。新敵人：**渣縛工 slaghusk**（hp 112、錐形 `slagSlash` 15 傷）、**熔爐衛士 furnaceKnight**（hp 220、2.25 格圓形砸地 `anvilSlam` 25 傷；D-8 補件後改用專屬四向 atlas）。`BossHazardKind` 加 `'forge'`；`ChapterState` 擴為六欄 `{ch1*,ch2*,ch3*}`（v4 加值）；章節任務 4 條（`q.ch3.enter`／`q.ch3.slag`／`q.ch3.forge`／`q.ch3.regent`，`QUESTS` 17）；樞紐 footer 改 2×2／4×1 grid；圖鑑新增渣縛工／熔爐衛士／熔鐵攝政（怪物 11）與燼門關／心爐王座（故事 7）；`musicScenes` 新增 `ch3-a`／`ch3-b`／`ch3-boss`／`ch3-boss-p3`（沿用現有曲目）；潮縛館長／熔鐵攝政 **P1 立繪**由 raw `B2_TIDEBOUND_CURATOR.png`／`B3_MOLTEN_REGENT.png` 後製接入（`BOSS_ART_MAX_PHASE`／`bossArtSrc`，不再用 ✦ sigil）；**D-8 美術補件**再補上兩者 P2／P3 立繪（`boss/curator-p2/p3.png`、`boss/regent-p2/p3.png`）與潮溺者／沉海書吏／渣縛工／熔爐衛士專屬四向 atlas（`sprites/{drowned,archivist,slaghusk,furnaceKnight}.png`；`BOSS_ART_MAX_PHASE = { bellwarden: 3, curator: 3, regent: 3 }`、`ACTOR_ATLASES` 11 筆、`ENEMY_TINTS` 清空）。
- **第四章流程與三結局（D-9，主線完結）**：第三章通關後，樞紐底部第四道 gate／艾洛溫第四傳送點前往 **寂靜長堤 `ch4-a`**（3 波：空殼哨衛／日蝕侍僧／屍鴉／棘犬；`map-ch4-a.jpg`，shade 0.42＋午夜靛藍遮罩）→ **空殼大教堂 `ch4-b`**（3 波；`map-ch4-b.jpg`，shade 0.3）→ **灰燼王座 `ch4-boss`**（`map-ch4-boss.jpg`，shade 0.42＋蝕黑遮罩）：**空殼君王 The Hollow Sovereign**（hp 2800、3 階段 66%／33%；裂地重擊 `slam` 2.6 格／1.0 s／31 傷、**六圈日蝕彈 `volley`** 半徑 2.0／間隔 1.6／1.1 s／23 傷、無光新星 `nova` 4.5 格／1.35 s／34 傷；P2+ 定點 **`eclipse` 日蝕印記** 1.8 格／1.0 s／16 傷（P2 前 2 點、P3 全 5 點，間隔 4.8／3.6 s，紫白警示圈＋實心月牙 glyph）；P3 召喚 2 隻空殼哨衛＋音樂切 `ch4-boss-p3`；DOM Boss 血條「空殼君王 THE HOLLOW SOVEREIGN · 第 n 階段」＋紫色主題＋`boss/sovereign-p1..p3.png` 階段立繪（P1 raw B4 後製；P2／P3 CH4 美術包後每階段換圖）＋專屬字幕／音效）→ **章節結算**「CHAPTER IV COMPLETE／無光王座落幕」（520 金幣／920 經驗／燼塵 16／碎片 9／保證稀有 ilvl 22 物品；重溫魔法物品／背包滿折 300 金幣）→ **三結局抉擇 `EndingDialog`**：按「面對初火——做出抉擇」→ 三張卡片（**復燃 REKINDLE** 以誓約重燃初火／**碎火 SHATTER** 擊碎初火斷絕循環／**承火 BEAR** 背負初火續行長夜；各附 16:9 結局插畫 `ending-{rekindle,shatter,bear}.jpg`）→ 確認頁（結局全文＋再想想／確認這個結局）→ 結果頁（大幅插畫＋結局全文＋「結局已記入圖鑑：…（已收藏 n / 3）」＋返回灰燼堡）；Esc／關閉＝略過本輪（可重溫第四章再選）；**結局收藏**在 Old Pell 圖鑑「結局收藏」區塊（3 卡：已達成縮圖＋摘要＋「現行結局」徽章／未達成斜紋鎖定）。新敵人：**空殼哨衛 hollowSentinel**（hp 150、錐形斬 `sentinelSlash` 19 傷；無頭冷銀板甲＋紫焰頸環＋重型大劍，CH4 美術包專屬四向 atlas）、**日蝕侍僧 eclipseAcolyte**（hp 250、2.35 格圓形砸地 `eclipseSlam` 28 傷；尖頂兜帽漆黑彎月＋雙手捧日蝕香爐，CH4 美術包專屬四向 atlas）。`BossHazardKind` 加 `'eclipse'`；`ChapterState` 擴為十欄 `{ch1*,ch2*,ch3*,ch4*, ending, endings}`（`ending: EndingId | null` 最新結局、`endings: EndingId[]` 收藏，v4 加值）；`src/content/endings.ts` 三結局定義＋Zod；章節任務 4 條（`q.ch4.enter`／`q.ch4.sentinel`／`q.ch4.cathedral`／`q.ch4.sovereign`，`QUESTS` 21）；圖鑑新增空殼哨衛／日蝕侍僧／空殼君王（怪物 14）與最後壁壘／初火本體（故事 9）＋結局收藏 3；`musicScenes` 新增 `ch4-a`／`ch4-b`／`ch4-boss`／`ch4-boss-p3`（沿用現有曲目）；**CH4 美術補件**（`DUSKHOLLOW_CH4_Art_Pack.zip` 4 張 P0）補齊空殼君王 P2／P3 立繪（`boss/sovereign-p2/p3.png`）與空殼哨衛／日蝕侍僧專屬四向 atlas（`sprites/hollowSentinel.png`／`eclipseAcolyte.png`）——`BOSS_ART_MAX_PHASE = { bellwarden: 3, curator: 3, regent: 3, sovereign: 3 }`、`ACTOR_ATLASES` 13 筆、`ENEMY_TINTS` 清空、`ENEMY_ATLAS_ALIASES` 只餘 3 個 Boss fallback；提示詞包保留在 `docs/ART_PROMPT_PACK_D9.md`（可選 `-v2` 參考）。
- **音訊（D-6）**：`scripts/process-audio.ps1` 將 `art/incoming/audio/` 65 檔輸出到 `public/assets/audio/`；`Sfx.ts` **55 事件**（既有 25 保留合成 fallback＋新增 30：技能 11／Boss・新敵人 6／樞紐 UI 13；解鎖後預載 55 WAV、`AudioBufferSourceNode` 播報、缺檔／失敗只影響該事件）；`AudioDirector` 音樂／環境播放器：20 場景（標題 `music_title`、樞紐 `music_hub`＋`amb_hub_embers`、試煉場 `music_ch1_explore`、泣松林 `music_ch1_explore`＋`amb_ch1_wind`、禮拜堂 `music_ch1_chapel`＋`amb_ch1_chapel`、鳴鐘守 `music_boss_bellwarden`、P3 `music_ch1_boss_p3`、結算 `music_victory` 單次後回落 `music_hub`；D-7 第二章 `ch2-a`／`ch2-b`／`ch2-boss`／`ch2-boss-p3`、D-8 第三章 `ch3-a`／`ch3-b`／`ch3-boss`／`ch3-boss-p3` 與 D-9 第四章 `ch4-a`／`ch4-b`／`ch4-boss`／`ch4-boss-p3` 沿用對應曲目；共 20 場景）；`music_boss_bellwarden`／`music_ch1_chapel` loop 接縫每圈 6 ms gain ramp；交叉淡化；首次手勢同時解鎖 SFX 與音樂（autoplay policy）；`Settings` 新增 **主音量／音效音量／音樂與環境音量** 三滑桿（0–100，localStorage 舊設定自動補 100，`sound` 為總靜音）；腳步四變體（±5% 隨機音高）。
- **委託（懸賞）**：3 個循環委託（清剿試煉場 12 擊殺／守住火線 2 波次／補給巡檢 2 次寶箱），由瑪拉發放與回報；遊戲事件（擊殺、清波、開箱）同時推進委託進度。
- **圖鑑與倉庫**：擊殺怪物解鎖怪物圖鑑（空殼奴／墓縛騎士／棘犬／屍鴉／鳴鐘守／潮溺者／沉海書吏／潮縛館長／渣縛工／熔爐衛士／熔鐵攝政／空殼哨衛／日蝕侍僧／空殼君王，共 14 種）；持有或拾取傳奇解鎖傳奇圖鑑（6）；抵達灰燼堡解鎖故事「承誓者與初火」「灰燼堡」，首次回報委託解鎖「沉鐘的傳聞」，通關第二／三／四章解鎖「鹽霧鎮」「潮寫索引」「燼門關」「心爐王座」「最後壁壘」「初火本體」（故事共 9 則）；D-9 新增「結局收藏」區塊（復燃／碎火／承火 3 卡，已達成顯示縮圖／摘要／現行結局徽章，未達成斜紋鎖定）。
- **戰利品與物品**：31 種基底、32 種詞綴（前綴／後綴、3 階）、5 種稀有度（普通／魔法／稀有／傳奇／套裝）、6 件示例傳奇（全部有效果）；練習場寶箱與敵人掉落（種子 RNG）；金幣與材料自動拾取、裝備走近拾取（背包滿會提示）。**淬煉**（`upgradeLevel +1..+5`）已實際計入物品屬性（`itemStatLines` 新增 `upgrade` 來源；武器／法器基底傷害% 每級 +1.5、其餘每級 +2 護甲），物品名稱顯示 `+N`、提示面板顯示「淬煉 +N」區塊。
- **背包與裝備**：10 裝備槽＋10×6 網格（1×1／1×2／2×2）；雙手武器與戒指雙槽規則；裝備／卸下／交換、拆解、賣出、批次拆解；稀有度以形狀徽記＋文字＋邊框呈現；Popover 提示含與目前裝備的逐項比較。
- **存檔**：IndexedDB 版本化存檔（`SAVE_VERSION = 4`：多職業 build＋角色資料 `character{name,difficulty,createdAt}`＋`zoneId`（`hub`／`proving`／`ch1-a`／`ch1-b`／`ch1-boss`／`ch2-a`／`ch2-b`／`ch2-boss`／`ch3-a`／`ch3-b`／`ch3-boss`／`ch4-a`／`ch4-b`／`ch4-boss`）＋`hub` 狀態（`stash`、`codex`、`respecUsed`、`shopRestock`、`shopPurchased`、`bounty`）＋`chapter{ch1Cleared,ch1Clears,ch2Cleared,ch2Clears,ch3Cleared,ch3Clears,ch4Cleared,ch4Clears,ending,endings}`（D-5／D-7／D-8／D-9 加值；`ending` 最新結局、`endings` 收藏、`normalizeChapterState` 過濾無效值並依 canonical 順序 `rekindle→shatter→bear`）；`slot1` 自動、`slot2/3` 手動；v0/v1/v2/v3 舊存檔自動遷移，v3 舊存檔遷入後預設在灰燼堡、空倉庫／圖鑑／委託）；暫停視窗內的存檔管理：立即存檔、儲存、載入、刪除、匯出 JSON、匯入 JSON、清除目前存檔（皆有確認對話框）；進出樞紐自動存檔。
- **任務**：5 個資料驅動任務（擊殺、裝備、開寶箱、清波次；含前置條件），HUD 左上任務追蹤，完成自動發獎勵並顯示橫幅；D-4 新增瑪拉的可重複委託（見上）與其誓約紀錄列表。
- **敵人與波次**：空殼奴與墓縛騎士（前搖、預警、暈眩、烙印、嘲諷、減速、獵印、中毒、引燃、霜寒／凍結、擊退、暴擊與波次成長）；燃燒地面、A* 尋路、波次與最佳紀錄。
- **打擊回饋與繪製**：命中停頓、鏡頭震動（可關）、受擊閃白、傷害數字（可關）、暴擊、粒子、地面警示、投射物與持續區繪製、敵人狀態標記（烙印菱形、獵印圓環、毒滴、引燃火苗、霜寒圓環／凍結冰晶、嘲諷箭頭）、**65 個外部音訊已接入**（55 音效事件＋7 配樂＋3 環境；D-6 以前為 WebAudio 合成音效，現作為既有 25 事件的缺檔 fallback；Boss 預警圈與字幕）。**角色／敵人改以去背 atlas sprite 繪製**（三職業 4×4 idle/walk；空殼奴、墓縛騎士、棘犬、屍鴉、潮溺者、沉海書吏、渣縛工、熔爐衛士、空殼哨衛、日蝕侍僧皆用專屬 atlas；鳴鐘守／潮縛館長／熔鐵攝政／空殼君王皆有 P1–P3 立繪每階段換圖；`ENEMY_ATLAS_ALIASES` 只保留 `curator`／`regent`／`sovereign` → knight 的 Boss fallback、`ENEMY_TINTS` 為空；無立繪 Boss 才走 `placeBossAtlasSprite` 放大＋階段 tint（`BOSS_PHASE_TINTS`）或向量 fallback；受擊／凍結／暈眩以 tint 呈現；atlas 缺檔時 fallback 回原向量繪製；`render/sprites.ts`）。
- **介面與無障礙**：原生 `<dialog>`＋`showModal()`（`Modal` 一律 portal 至 body，cancel/close stopPropagation）的標題／角色選擇／技能面板／背包（非模態抽屜）／暫停／死亡／確認視窗，以及**樞紐 NPC 對話框**（`HubDialog`，可 Esc 關閉）；Popover API 提示；`prefers-reduced-motion`、`forced-colors`、可見焦點、live region、`role="progressbar"`／`role="tablist"/"tab"/"tabpanel"`（Orrin／Old Pell 樞紐分頁支援方向鍵／Home／End）；繁體中文／English 即時切換（含全部樞紐字串）。D-4 起 **BuildDialog 不再提供重置配點**，改由艾洛溫處理（前三次免費、之後收金幣；`respecBuild` 同步修正為退還「未投入＋已投入」全部點數，不再遺失升級點數）。
- **美術整合**：`public/assets/art/`：
  - 原圖包：`title-bg.jpg`、`emblem.jpg`、三職業立繪（`key-class-*.jpg`）、18 張技能圖示（三職業各 6，含基本攻擊「燼火彈」）。
  - Missing Art Pack（`art/incoming/` → 後製，`scripts/process-incoming-art.ps1`）：`sprites/` 7 張角色／敵人 4×4 透明 atlas＋`npc-hub.png`、`npc/` 4 位 NPC 全身站姿、`boss/bellwarden-p1..p3.png`、`items/` 8 張物品圖示（誓約者指環、烙印者護手、最後餘燼墜、餘燼冠冕、傳奇精華、誓約戟、木圓盾、日紋鳶盾）、`ui/` 6 張職業徽記＋8 張分頁圖示、`vfx/vfx-01..02.png`、`maps/map-ch{1..4}-{hub,a,b,boss}.jpg` 16 張。已接入：sprites、items（`ItemIcon`；其餘基底仍 SVG）、HUD／角色建立徽記、BuildDialog 分頁圖示、**D-4：`maps/map-ch1-hub.jpg`（樞紐背景）、`npc/{mara,orrin,oldPell,elowen}.png`（樞紐站點與對話框立繪）、`ui/tab-{inventory,quests,codex,skills,settings}.png`（樞紐按鈕／對話框分頁）**；D-5～D-9 再接入 `boss/bellwarden-p1..p3.png`、`boss/sovereign-p1..p3.png`、`endings/ending-{rekindle,shatter,bear}.jpg`、`briarhound`／`shrike`／`hollowSentinel`／`eclipseAcolyte` atlas 與 `map-ch1-*`、`map-ch2-a/b/boss`、`map-ch3-a/b/boss`、`map-ch4-a/b/boss`；VFX／`npc-hub.png`／`env-ch1-hub.jpg`／`map-ch2-hub.jpg`／`map-ch3-hub.jpg`／`map-ch4-hub.jpg` 仍未接入。
  - **D-8 後製（Boss P1–P3＋CH2／CH3 敵人 atlas）**：`art/raw/B2_TIDEBOUND_CURATOR.png`／`B3_MOLTEN_REGENT.png` → `boss/curator-p1.png`／`regent-p1.png`（較早前）；**`DUSKHOLLOW_D8_Art_Pack.zip`（8 張 P0）→ `boss/curator-p2/p3.png`、`boss/regent-p2/p3.png`（`--boss`）＋ `sprites/{drowned,archivist,slaghusk,furnaceKnight}.png`（`--sprites -CleanCorners`，1024×1024 RGBA、anchors 寫入 `atlas.json`）**；`BOSS_ART_MAX_PHASE = { bellwarden: 3, curator: 3, regent: 3 }`、`ACTOR_ATLASES` 11 筆、`ENEMY_TINTS` 清空。`BuildGreyAtlas` 新增 `cleanCorners`（僅選配表）：清除 D8 raw 畫布角落 (2047,2047) 的單顆深色雜點，避免 union bbox 被撐滿、anchor 歪斜；既有 7 張 atlas 不變。zip 與 `art/incoming/*.png` 原圖不入庫；`D8_notes.md`／`D8_MANIFEST.json` 入庫。**規格／提示詞保留在 `docs/ART_PROMPT_PACK_D8.md`**（P0 已交付；供可選 P1／CH4 沿用）。
  - **D-9 後製（第四章＋三結局）**：`art/raw/B4_HOLLOW_SOVEREIGN.png` → `boss/sovereign-p1.png`（`--boss`，640×640 RGBA、431,525 B）；raw `KEY_ENDING_{REKINDLE,SHATTER,BEAR}.png` → `endings/ending-{rekindle,shatter,bear}.jpg`（新 `--endings`，1600×900 q85；`endingArtUrl(id)`）；`maps/map-ch4-{a,b,boss}.jpg` 接入。
  - **CH4 美術補件後製（`DUSKHOLLOW_CH4_Art_Pack.zip` 4 張 P0，2026-12-24）**：`B4_HOLLOW_SOVEREIGN_P2/P3.png` → `boss/sovereign-p2.png`（465,178 B）／`sovereign-p3.png`（557,376 B）（`--boss`，`CutGreyFigure` 加 cleanCorners 清 raw 角落 (2047,2047) 單顆暗點；bbox P2 (286,52)-(1687,2002)／P3 (285,27)-(1686,2002)、crop (0,0,side=2048)）；`SPR_HOLLOW_SENTINEL.png`／`SPR_ECLIPSE_ACOLYTE.png` → `sprites/hollowSentinel.png`（830,707 B；anchor 0.5/0.9584、display 142）／`eclipseAcolyte.png`（881,226 B；anchor 0.4989/0.9949、display 144）（`--sprites -CleanCorners`，1024×1024 RGBA、16 格 0 格邊外露）。`BOSS_ART_MAX_PHASE = { bellwarden: 3, curator: 3, regent: 3, sovereign: 3 }`、`ACTOR_ATLASES` 13 筆、`ENEMY_TINTS` 清空、`ENEMY_ATLAS_ALIASES` 只餘 3 個 Boss fallback；既有 11 張 atlas 與 `sovereign-p1.png` 位元組不變。zip 與 `art/incoming/*.png` 原圖不入庫；`CH4_notes.md`／`CH4_MANIFEST.json` 入庫。提示詞保留在 `docs/ART_PROMPT_PACK_D9.md`（P0 已交付；可選 `-v2` 微調參考）。
  - `art/raw/` 保留 56 張原圖（含 B4、KEY_ENDING_*、CH4_ENEMY/PROPS_SHEET 等）、`art/incoming/` 保留 31 張新原圖＋`notes.md`＋`MANIFEST.json`；清單、QA、已知偏差見 `docs/ART_ASSETS.md`。
  - **第一章素材（D-5 已接入）**：`maps/map-ch1-a.jpg`（泣松林底板）、`maps/map-ch1-b.jpg`（沉鐘禮拜堂冷色遮罩 0.44 氛圍底圖——原 QA 為 FAIL，僅作氛圍不當可走對位底圖）、`maps/map-ch1-boss.jpg`（鳴鐘塔底板）、`boss/bellwarden-p1..p3.png`（鳴鐘守三階段立繪／Boss 血條頭像）、`sprites/briarhound.png`／`sprites/shrike.png`（棘犬／屍鴉 4×4 atlas，`shrike` 飛行輪播 4 欄）。
  - **第二章素材（D-7／D-8 已接入）**：`maps/map-ch2-a.jpg`（霧潮沼，shade 0.34）、`maps/map-ch2-b.jpg`（沉海書庫冷青 0.46 遮罩氛圍底圖——QA WARN，僅作氛圍）、`maps/map-ch2-boss.jpg`（沉讀深淵，shade 0.28）；`boss/curator-p1..p3.png`（P1 raw 後製、P2／P3 D8 補件）、`sprites/drowned.png`、`sprites/archivist.png`（D8 補件；4×4 atlas）。
  - **第三章素材（D-8／補件已接入）**：`maps/map-ch3-a.jpg`（燼脈礦坑，shade 0.32）、`maps/map-ch3-b.jpg`（深爐工坊，shade 0.3）、`maps/map-ch3-boss.jpg`（心爐王座，shade 0.3＋暖黑 `0x120a08` 遮罩）；`boss/regent-p1..p3.png`（P1 raw 後製、P2–P3 D8 補件；raw 冠頂煙霧略貼上緣）；`sprites/slaghusk.png`、`sprites/furnaceKnight.png`（D8 補件；4×4 atlas）。
  - **第四章素材（D-9／CH4 美術包已接入）**：`maps/map-ch4-a.jpg`（寂靜長堤，shade 0.42＋午夜靛藍 `0x0a0e1e`）、`maps/map-ch4-b.jpg`（空殼大教堂，shade 0.3＋`0x0d1024`）、`maps/map-ch4-boss.jpg`（灰燼王座，shade 0.42＋蝕黑 `0x0b0a12`；`ch4-a`／`ch4-boss` 為重遮罩氛圍底）；`boss/sovereign-p1..p3.png`（空殼君王 P1–P3，每階段換圖）；`sprites/hollowSentinel.png`／`eclipseAcolyte.png`（CH4 敵人專屬 4×4 atlas）；`endings/ending-{rekindle,shatter,bear}.jpg`（三結局插畫 1600×900）。`CH4_ENEMY_SHEET.png`／`CH4_PROPS_SHEET.png` 未後製（僅參考）。仍未接入：`vfx/vfx-01..02.png`、`sprites/npc-hub.png`、`env-ch1-hub.jpg`、`maps/map-ch2-hub.jpg`、`maps/map-ch3-hub.jpg`、`maps/map-ch4-hub.jpg` 共 6 項。
  - **外部音訊（D-6 已接入）**：`art/incoming/audio/` 65 個音訊檔（配樂 7 `music_*.ogg`：`music_title`／`music_hub`／`music_ch1_explore`／`music_boss_bellwarden`／`music_ch1_chapel`／`music_ch1_boss_p3`／`music_victory`；環境 3 `amb_*.ogg`：`amb_hub_embers`／`amb_ch1_wind`／`amb_ch1_chapel`；音效 55 `sfx_*.wav`＝技能 11＋Boss／新敵人 6＋樞紐 UI 13＋既有 25 事件 1:1）＋交付方 `README.md`＋`MANIFEST.json`。`scripts/process-audio.ps1` 輸出 65 檔到 `public/assets/audio/`（27.76 MB，SHA-256 自檢；原檔不動）；`Sfx.ts` 55 事件、`AudioDirector` 音樂／環境播放器、`Settings` 三音量滑桿、Boss 字幕均已接入並經 dev 實測（`sfxLoaded 55/55`、`sfxFailed []`、場景切換成功）。配樂為 ACE-Step 1.5（MIT）AI 生成＋後製、音效／環境為程式化 DSP（CC0 等效）；**使用者已實聽確認音效無問題**（D-7 完成時）。
- **尚未實作／待補**：**終局系統**（暮蝕裂隙 Gloam Rifts 程序化迷宮＋詞綴、三輪難度／New Game+；`FULL_GAME_PLAN` 後續主線）、第二～四章獨立樞紐場景（`map-ch2-hub.jpg` 鹽霧鎮、`map-ch3-hub.jpg` 燼門關、`map-ch4-hub.jpg` 最後壁壘未用，仍共用灰燼堡）、CH2–4 專屬配樂／音效（沿用現有 65 檔）、VFX 貼圖接入、`talk` 任務接取流程、按鍵重綁、鍛造重鑄／調和、套裝與其餘傳奇、跨角色共享倉庫與倉庫 4 頁分類、完整圖鑑（套裝頁）、Playwright、PWA 離線、技能等級解鎖門檻、章節中途檢查點、背景分頁暫停音樂；美術僅剩可選 `-v2` 微調（`SPR_DROWNED-v2`、`SPR_FURNACE_KNIGHT-v2`、`B3_REGENT_P1/P2/P3-v2`、`KEY_CHAPTER_CLEAR_CH1..3`、空殼君王 P3 獨立浮空劍刃／頂端留白、日蝕侍僧腰飾與步幅等）。

## 目錄

```
src/
  app/         # React 入口、store（build/profile/quests/character/zoneId/hub/chapter/chapterClear/endingOpen/endingChosen/subtitle/save、音量分軌）、i18n、assets（含 audioUrl／endingArtUrl）、format
  content/     # classes/（三職業 kit）、skills、talents、build、progression、difficulty、items、affixes、quests（含 q.ch1.*～q.ch4.*，共 21 條）、hub、chapter（CHAPTER_DEFS／12 區／波次／BossDef＋BOSSES（BELLWARDEN／CURATOR／REGENT／HOLLOW_SOVEREIGN）／CHAPTER_REWARDS）、endings（三結局定義＋Zod）、locale（zh-TW / en）
  game/
    sim/       # 純 TypeScript 模擬：GameSim（投射物／三職業／章節波次／資料驅動 Boss（鳴鐘守／潮縛館長／熔鐵攝政／空殼君王）／新敵人）、arena（ARENA＋ARENA_CH1_A/B/BOSS～ARENA_CH4_A/B/BOSS）、items、inventory、quests、hub、chapter（ChapterState 十欄／recordEnding／通關獎勵）、math、types、測試（含 ch1.test.ts～ch4.test.ts）
    save/      # 版本化存檔 v4（IndexedDB／memory backend、v0–v3 遷移、`chapter` 加值含 ending／endings、匯入匯出）
    render/    # Phaser GameScene（sprite atlas＋章節底板／Boss 立繪（boss-<id>-p<phase>，四隻 Boss 各 P1–P3）或佔位 Boss／預警圈（含 toll 鐘印、tide 潮印、forge 爐壓、eclipse 日蝕月牙印）／向量 fallback；樞紐時凍結）、sprites.ts（ACTOR_ATLASES 13 筆、ENEMY_ATLAS_ALIASES 只餘 Boss fallback、ENEMY_TINTS 空、BOSS_PHASE_TINTS）、drawActors、ArenaArt、geo、調色盤
    audio/     # Sfx.ts（55 事件外部 WAV＋既有 25 合成 fallback）、AudioDirector.ts（音樂／環境播放器）、musicScenes.ts（20 場景路由，含 ch2-*、ch3-*、ch4-*）、audio.test.ts
    input/     # 鍵盤輸入佇列（DOM）
    shared/    # 2:1 等距投影
  styles/      # global.css（標題、角色選擇、HUD、面板、背包、存檔、樞紐與 NPC 對話框、Boss 血條／字幕／章節結算／結局視窗／結局收藏／音量滑桿、響應式、無障礙）
  ui/          # Hud、HubView、HubDialog、ChapterClearDialog、EndingDialog、CharacterSelectDialog、BuildDialog、InventoryDialog、ItemTooltip、SavePanel、Start/Pause/DeathDialog、Modal、icons
public/assets/art/   # 後製美術：skills/、sprites/（13 張 actor atlas＋npc-hub＋atlas.json）、npc/、boss/（12 張：bellwarden／curator／regent／sovereign 各 p1–p3）、endings/（ending-{rekindle,shatter,bear}.jpg）、items/、vfx/、ui/、maps/（16 張；見 docs/ART_ASSETS.md）
public/assets/audio/ # D-6 輸出：65 檔（music_*.ogg 7、amb_*.ogg 3、sfx_*.wav 55；由 scripts/process-audio.ps1 從 art/incoming/audio 複製）
scripts/       # process-p2d-art.ps1、process-incoming-art.ps1、process-audio.ps1（D-6 音訊輸出／-CheckOnly 驗證）
docs/          # 企劃、美術提示詞包、交接文件、美術資產清單、缺少美術需求書、下一對話 PROMPT
art/raw/       # 56 張外部生圖原檔（未修改）＋ MANIFEST.json
art/incoming/  # 外部新圖／音訊收件夾：Missing Art Pack 31 張＋notes.md＋MANIFEST.json；D8 Art Pack 8 張（B2_CURATOR_P2/P3、B3_REGENT_P2/P3、SPR_DROWNED/ARCHIVIST/SLAGHUSK/FURNACE_KNIGHT）＋D8_notes.md／D8_MANIFEST.json（皆已後製接入；原圖未改）；audio/ 音訊包 65 音訊＋README.md＋MANIFEST.json（已驗證並於 D-6 接入；原檔保留不覆蓋；見 art/incoming/README.md）
```

## 文件

| 文件 | 內容 |
|---|---|
| [`docs/HANDOFF.md`](docs/HANDOFF.md) | **交接文件（2026-12-24 D-9 第四章＋三結局＋CH4 美術補件）**：P2D D-0–**D-9 全部完成**（三職業、灰燼堡樞紐、第一章鳴鐘守、第二章潮縛館長、第三章熔鐵攝政、**第四章空殼君王與三結局**、**CH4 美術包 4 張 P0**、65 音訊接入＋音量分軌、GitHub Pages 發布、HUD dock 改版、四隻 Boss 全 P1–P3 立繪＋三結局插畫、CH2–CH4 敵人四向 atlas 接入）現況、架構與陷阱 1–50、**§3.4 Git／GitHub／部署規則**、已知限制、驗證結果（204 tests／線上站實測）、D-5～D-9 接入紀錄、D-10 建議（終局系統等）、接手規則 |
| [`docs/NEXT_SESSION_PROMPT.txt`](docs/NEXT_SESSION_PROMPT.txt) | **下一個新對話的完整 PROMPT（2026-12-24 D-9＋CH4 美術補件交接版）**：「D-0～D-9 全部完成（第一～四章與三結局可玩，主線完結）；CH4 美術包已接入（四隻 Boss P1–P3、CH1–CH4 敵人專屬 sprite）→ 終局系統（暮蝕裂隙／三輪難度）／VFX 貼圖／章節獨立樞紐／可選 `-v2`」版（204 tests／15 檔基線、repo／Pages 規則、D-9 第四章與三結局實作位置、已知限制、發布流程與注意事項），**整份複製給新對話即可** |
| [`docs/ART_PROMPT_PACK_D9.md`](docs/ART_PROMPT_PACK_D9.md) | **D-9 美術補件提示詞包（2026-12-24，已交付）**：4 張 P0（CH4 敵人四向 sprite `SPR_HOLLOW_SENTINEL`／`SPR_ECLIPSE_ACOLYTE`＋空殼君王 P2／P3 立繪 `B4_HOLLOW_SOVEREIGN_P2/P3`）**已全數交付並接入**；文件保留規格、可直接貼用的 STYLE DNA／鏡頭規則／負面詞／逐張 PROMPT、自查表、交付後處理步驟與可選 `-v2` 微調參考 |
| [`docs/ART_PROMPT_PACK_D8.md`](docs/ART_PROMPT_PACK_D8.md) | **D-8 美術補件提示詞包（2026-12-24，已交付）**：8 張 P0（`SPR_DROWNED`／`SPR_ARCHIVIST`／`SPR_SLAGHUSK`／`SPR_FURNACE_KNIGHT`＋`B2_CURATOR_P2/P3`、`B3_REGENT_P2/P3`）**已全數交付並接入**；文件保留規格、可直接貼給生圖 AI 的 STYLE DNA／鏡頭規則／負面詞／逐張 PROMPT、自查表與交付步驟，供可選 P1（`-v2`／結算插畫）參考 |
| [`docs/ART_ASSETS.md`](docs/ART_ASSETS.md) | 原圖→後製輸出清單、裁切框、視覺 QA 結論、來源揭露；**§3 Missing Art Pack／D8 Art Pack／CH4 Art Pack／D9 raw 後製方式、輸出清單（sprites 13 張＋boss 12 張＋endings 3 張＋maps 16 張）、QA（含 D8／D9／CH4）、偏差、D-4～D-9 接入紀錄；§5 音訊** |
| [`docs/ART_MISSING_BRIEF.md`](docs/ART_MISSING_BRIEF.md) | **缺少美術需求書**（給外部生圖 AI）：頂部有交付狀態（P0＋P1-1～P1-6 已到齊；**音訊包 65 檔已收件、驗證並於 D-6 接入**；剩 P1-7／P2 可選）與下一步、raw 驗收結論、規格與提示詞；§6 指向音訊清單 |
| [`docs/AUDIO_BRIEF.md`](docs/AUDIO_BRIEF.md) | **外部配樂／音效交付清單＋交付狀態**：逐檔檔名、時長、格式、優先順序（P0–P2）、授權與交付方式；頂部「交付狀態」＝**2026-12-23 已收到 `DUSKHOLLOW_Audio_Pack.zip` 全清單 65/65（收於 `art/incoming/audio/`）、覆蓋率、來源／授權、獨立驗證數據、風險、D-6 已接入（`public/assets/audio/`）** |
| [`art/incoming/README.md`](art/incoming/README.md) | **外部新圖／音訊收件夾**：規則＋目前狀態（31 張 Missing Art Pack＋8 張 D8 Art Pack＋4 張 CH4 Art Pack 皆已收件後製並接入；`audio/` 音訊包 65 音訊已收件驗證並於 D-6 接入；D-9 已用 raw B4／KEY_ENDING 後製；目前無阻塞性缺圖，僅剩可選 `-v2` 微調與結算插畫，見 `ART_PROMPT_PACK_D9.md`／`ART_PROMPT_PACK_D8.md`） |
| [`docs/FULL_GAME_PLAN.md`](docs/FULL_GAME_PLAN.md) | 完整四章戰役、三職業、打寶／鍛造、終局、介面、技術架構、里程碑與風險 |
| [`docs/MASTER_ART_PROMPT.txt`](docs/MASTER_ART_PROMPT.txt) | 單一完整生圖提示詞 |
| [`docs/ART_PROMPT_PACK.md`](docs/ART_PROMPT_PACK.md) | 美術聖經、色盤、規格、56 張圖逐圖提示詞、驗收清單 |
| [`art/raw/README.md`](art/raw/README.md) | 生成圖交付位置與檔名規則 |

## 已確認方向

- 範圍：完整多章節單機（4 章＋3 輪難度＋暮蝕裂隙終局）。
- 美術：2.5D 高解析暗黑等距；原創 IP（不重製既有作品的角色、地名、圖像、音樂或劇情）。
- 操作：現代模式與經典模式皆實作，可即時切換。
- 尺度：16+ 暗黑陰鬱，不以大量血腥呈現。
- 語言：預設 `zh-TW`，首發支援 `en`，可即時切換。

## 下一步（P2D D-0～D-9＋CH4 美術補件全部完成，主線完結 → D-10：終局系統／VFX／章節獨立樞紐／可選 `-v2`）

1. 閱讀 [`docs/HANDOFF.md`](docs/HANDOFF.md) 第 0、3、4、6、8 節，把 [`docs/NEXT_SESSION_PROMPT.txt`](docs/NEXT_SESSION_PROMPT.txt) 整份交給接手代理。
2. **D-9 第四章＋三結局＋CH4 美術補件已於 2026-12-24 完成並上線**：`ch4-a` 寂靜長堤 → `ch4-b` 空殼大教堂 → `ch4-boss` 灰燼王座（空殼君王，6 圈 volley、`eclipse` 日蝕印記、P3 2 空殼哨衛）→ 結算 → 三結局（復燃／碎火／承火）→ 圖鑑結局收藏；`DUSKHOLLOW_CH4_Art_Pack.zip` 4 張 P0 已接入（`sovereign-p2/p3.png`、`hollowSentinel.png`、`eclipseAcolyte.png`）——四隻 Boss 全 P1–P3 立繪每階段換圖、CH1–CH4 全部敵人專屬四向 atlas（`BOSS_ART_MAX_PHASE` 全 3、`ACTOR_ATLASES` 13 筆、`ENEMY_TINTS` 清空）。提示詞保留在 [`docs/ART_PROMPT_PACK_D9.md`](docs/ART_PROMPT_PACK_D9.md)（P0 已交付；可選 `-v2` 參考）。
3. **D-10 建議主功能＝終局系統**（`docs/FULL_GAME_PLAN.md` 後續主線）：暮蝕裂隙 Gloam Rifts（通關第四章解鎖：重組章節競技場＋隨機詞綴＋Boss 回聲＋定向掉落 ilvl 24–30）、三輪難度／重宣誓約 New Game+；或先做章節獨立樞紐（鹽霧鎮／燼門關／最後壁壘，`map-ch2/3/4-hub.jpg` 已備）、VFX 貼圖接入、平衡與真人試玩、Lighthouse 回歸。
4. 可穿插：`vfx/vfx-01..02.png` 貼圖接入、`talk` 任務接取流程、CH2–4 `ENEMY_SHEET`／`PROPS_SHEET` raw 後製、第一～四章平衡與真人試玩、結局獨立配樂、按鍵重綁、Playwright E2E、10 分鐘 soak、PWA 離線、`visibilitychange` 暫停音樂、可選 `-v2` 美術微調（`SPR_DROWNED-v2`、`SPR_FURNACE_KNIGHT-v2`、`B3_REGENT_P1/P2/P3-v2`、`KEY_CHAPTER_CLEAR_CH1..3`、空殼君王 P3 獨立浮空劍刃／頂端留白、日蝕侍僧腰飾與步幅、哨衛背向持劍）。
5. `art/incoming/` 若之後有補件（`*-v2.png`、`-v2.wav`／`-v2.ogg`）依 `docs/HANDOFF.md` §6 D-10 與 §5.2 精神處理（原檔不覆蓋；新檔名 `-v2` 需在腳本加一行偵測／對應；音檔補件需同步 `Sfx.ts`／`musicScenes.ts` 與 `audio.test.ts`）。每次改完 push 後記得等 GitHub Actions 部署成功並驗線上站。
