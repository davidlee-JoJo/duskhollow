# 交接文件：P2D D-0–D-6 完成＋GitHub Pages 發布（含灰燼堡樞紐、第一章鳴鐘守、65 音訊接入、HUD 底部 dock 改版）

> 專案：《暮淵：餘燼之誓》DUSKHOLLOW: Oath of the Last Ember（原創 2.5D 等距暗黑奇幻 ARPG）
> **線上試玩（GitHub Pages）**：<https://davidlee-jojo.github.io/duskhollow/>｜**公開 repo**：<https://github.com/davidlee-JoJo/duskhollow>（`main`，push 後 GitHub Actions 自動部署）｜**最新交接日期：2026-12-24**
> 更新日期：2026-12-24（**發布＋版面收尾**：push 到公開 GitHub repo 並以 `.github/workflows/deploy.yml` 自動部署 GitHub Pages（線上站 production 實測通過、console 無錯）；`.gitignore` 排除 3 個大 zip／`art/incoming/*.png` 原圖／`art/raw` 等（首個 commit 約 78 MB）；因公開 repo 而**移除 `art/incoming/audio/README.md` 內的內部 MCP 服務位址**並改寫 Git 歷史（舊 repo 改名 `duskhollow-archive` 並設為 **Private**，新 `duskhollow` 為乾淨歷史）；**HUD 底部 dock 貼底改版**（技能欄／經驗／生命／燼能全部下移並縮小，主畫面視野大幅改善）；2026-12-23 完成 **D-5 第一章流程**：泣松林 `ch1-a` → 沉鐘禮拜堂 `ch1-b` → 鳴鐘塔 Boss「鳴鐘守」`ch1-boss`（3 階段、地面預警、鐘鳴干擾、DOM Boss 血條＋`bossArtUrl` 階段立繪、DOM 字幕 `role="status"`）→ 章節結算 `ChapterClearDialog`；新敵人棘犬／屍鴉；4 個主線任務；存檔 v4 加值 `chapter`。**D-6 音訊接入完成**：`scripts/process-audio.ps1` 輸出 65 檔到 `public/assets/audio/`；`Sfx.ts` 55 事件（既有 25 fallback 合成＋新增 30）全部外部 WAV、解碼 55/55；`AudioDirector` 音樂／環境播放器（場景切換、6 首 loop＋`music_victory` 單次、`music_boss_bellwarden`／`music_ch1_chapel` loop 接縫 6 ms 增益淡化）；`Settings` 主／音效／音樂音量分軌＋舊設定遷移。**測試 162/162（12 檔）、build exit 0、Lighthouse（dev 樞紐）100/100/100、瀏覽器實測整條第一章通關＋結算＋音訊載入 55/55＋音樂場景切換**）｜目前階段：**P1、P2A、P2B、P2C、P2D（D-0～D-6）全部完成**；下一階段＝第二章流程或剩餘待補（見 §6）
> 新對話的第一個指令檔：[`NEXT_SESSION_PROMPT.txt`](./NEXT_SESSION_PROMPT.txt)（**2026-12-24 交接版**：D-5／D-6 完成＋GitHub Pages 發布＋HUD dock 改版＋公開 repo 規則 → 先人耳實聽，再做第二章／VFX／待補；整份複製給新對話即可）
> 美術清單：[`ART_ASSETS.md`](./ART_ASSETS.md)（**§3 Missing Art Pack 後製／QA／接入；§5 音訊收件、獨立驗證與 D-6 接入紀錄**）｜音訊清單：[`AUDIO_BRIEF.md`](./AUDIO_BRIEF.md)（交付狀態：全清單 65/65 已收件並已接入）｜缺少的圖（給外部生圖 AI）：[`ART_MISSING_BRIEF.md`](./ART_MISSING_BRIEF.md)（第一包缺失素材與音訊包已到齊；剩 P1-7 後續章節與 P2 可選項）｜新圖／音訊收件夾：`art/incoming/`（**31 PNG＋`audio/` 65 音訊＋notes／MANIFEST／README**；見 `art/incoming/README.md`）

---

## 0. 30 秒摘要

- **最新進展（2026-12-23 晚～12-24）：GitHub 發布、敏感位址清理、HUD 底部 dock 改版**
  - **GitHub＋GitHub Pages**：公開 repo <https://github.com/davidlee-JoJo/duskhollow>（`main`）；`.github/workflows/deploy.yml` 在 push `main`（或手動 `workflow_dispatch`）時自動 `npm ci` → `npm run build` → `configure-pages` → `upload-pages-artifact` → `deploy-pages`；Pages 已設 `build_type=workflow`、HTTPS enforced；**試玩網址 <https://davidlee-jojo.github.io/duskhollow/>**（`vite.config.ts` 的 `base: './'` 在子路徑正常；production build 無 dev hook `window.__duskhollow`）。目前 git 歷史：`72ce9c4`（D-0～D-6 乾淨初始 commit）→ `6ed8db8`（HUD dock UI）→ 本交接文件 commit（見 `git log`）；workflow 兩次實跑皆 **success**（`51276441542`、`51279239935`）；線上 index／JS／`assets/audio/*`／地圖／立繪全部 200；線上 production 實測 標題→開始→角色選擇→建立角色→灰燼堡（4 NPC、兩傳送門、圖片載入）console 無 error／warning。
  - **Repo 內容與 `.gitignore`**：排除根目錄 3 個 zip（`DUSKHOLLOW_*_Art_Pack.zip`／`Audio_Pack.zip`，約 475 MB）、`art/incoming/*.png`（31 張原圖，約 165 MB）、`art/raw/*`（除 README）、`node_modules/`、`dist/`、`--sprites`。**已 commit**：`src/`、`docs/`、`scripts/`、`public/assets/art`＋`public/assets/audio`（65 音訊）、`art/incoming/audio/`（原檔 65＋README＋MANIFEST；`audio.test.ts` 會檢查 `art/incoming/audio` 的 65 檔存在，**不要忽略它**）、`art/incoming/{README.md,notes.md,MANIFEST.json}`、`art/raw/README.md`、`.github/workflows/deploy.yml` 等，共 313 檔、首 commit 約 78 MB。新 clone 沒有 zip 與 `art/incoming/*.png` 原圖（後製結果已在 `public/assets/art/`），`scripts/process-incoming-art.ps1` 需要原圖時得另外取得。
  - **敏感位址清理（重要）**：`art/incoming/audio/README.md` 原第 19 行含內部 ACE-Step Gradio 端點位址，**已改為「（內部端點位址已移除）」**（本機檔案與 repo 同步修改；`MANIFEST.json` 只寫 "local acestep MCP server" 無網址）。因舊 commit 仍含位址，已改寫歷史為單一乾淨 commit 並 force-push；又把舊 repo 改名 `duskhollow-archive`、**已設為 Private 並刪除其 Pages**（舊 raw URL 對外 404），再以同名 `duskhollow` 建立全新公開 repo、啟用 Pages、推送乾淨歷史。**規則：不要在 repo 任何檔案（含 docs／MANIFEST／commit message）重新加入內部主機位址、MCP 端點、token、密碼；不要把 `duskhollow-archive` 改回公開；不要未經確認重建／刪除 repo。**
  - **HUD 底部 dock 改版（commit `6ed8db8`）**：`.hud` 原 `justify-content: space-between` 遇 3 個 flow 子元素（`.hud__top`／`.hud__bottom`／`.hud__hint`）會把 `.hud__bottom` 放到畫面中段 → 改 `justify-content: flex-start`＋`.hud__bottom { margin: auto auto 0 }` 貼底；縮小 `.orb` `clamp(84px, 9.4vw, 126px)`、`.slot` `clamp(46px, 4.1vw, 58px)`、`.skillbar` padding、`.belt`／`.belt-slot` 26px、`.hud__hint` 11px；`.hud::before` 遮罩降為 `clamp(138px, 21vh, 196px)`（alpha 0.24–0.70）；`.toast` 底距 `clamp(190px, 27vh, 246px)`；`max-height: 640px` 再縮一級。實測 912×686：技能欄 top 313→544、XP 287→521、生命／資源球 343→570（底部 656／686）。`typecheck`／162 tests／build 通過（CSS 70.46 kB／gzip 15.17 kB）；線上 CSS 已確認含新規則。
  - **目前環境**：`127.0.0.1` 的 slot1 測試存檔已推進到 Emberly Lv 14、金幣 3145（proving 波次 14），`chapter{ch1Cleared:true,ch1Clears:2}`；音量設定已還原 100／100／100。dev server（5173）目前運行中（2026-12-24 08:25 啟動的 Vite node PID 7836，HTTP 200；2026-12-23 的背景 shell 已結束但 Vite 子進程仍監聽）；若之後無回應，用 `npm run dev -- --host 127.0.0.1` 重新啟動。瀏覽器最後停在灰燼試煉場（HUD 新版面）。
- **本輪完成（P2D D-5 第一章流程，2026-12-23）**：`ZoneId` 擴充 `'ch1-a' | 'ch1-b' | 'ch1-boss'`（`normalizeZoneId` 白名單）；`SaveData` v4 加值 `chapter{ch1Cleared,ch1Clears}`（舊 v4 無此欄位自動預設、仍 version 4）；`sim/arena.ts` 三張章節競技場（`ARENA_CH1_A` 泣松林、`ARENA_CH1_B` 沉鐘禮拜堂、`ARENA_CH1_BOSS` 鳴鐘塔）＋`arenaForZone()`；`content/chapter.ts`（章節區設定、波次表 `CHAPTER_ENCOUNTERS`、Boss 調校 `BELLWARDEN`、通關獎勵）；新敵人 **棘犬 briarhound**（快速撲咬 `briarSlash`）與 **屍鴉 shrike**（飛行、中距離啼鳴 `shrikeCry`）；**鳴鐘守 The Bellwarden**（3 階段 66%／33% 血量轉階段、`slam` 單圈重擊／`volley` 三連鐘震／`nova` 範圍共鳴、P2+ 定點鐘鳴干擾 `toll`、P3 召喚 2 隻屍鴉、Boss 血條 DOM＋`bossArtUrl(phase)`、Boss 字幕 DOM、Boss 擊敗 `boss-defeated`）；章節結算 `completeChapterAction()`（金幣 150＋經驗 260＋燼塵 6＋碎片 2＋保證稀有物品 ilvl 8，重溫改給魔法物品／背包滿折算 100 金幣；首次通關後樞紐傳送門顯示「已淨化 · 可重溫」）；`ChapterClearDialog`；4 個主線任務（`enterZone`／`kill: briarhound`／`enterZone: ch1-b`／`bossKill: bellwarden`，`QuestDef.match`＋`applyQuestEvent` detail 過濾）；`GameSim` 依 zone 建構（`SimOptions.zoneId`／`SimOptions.arena`）、波次表、`zone-clear`、`boss-telegraph`／`boss-phase`／`boss-strike`／`boss-defeated`、`meteor-impact` 事件；`GameScene` 依 `ui.zoneId` 自動重建模擬、章節地圖底板＋遮罩、Boss 立繪／預警圈／字幕／SFX 事件、DOM HUD 章節波次與 Boss 血條。
- **本輪完成（P2D D-6 音訊接入與無障礙，2026-12-23）**：`scripts/process-audio.ps1`（只複製 65 個媒體檔到 `public/assets/audio/`、結尾 SHA-256 自檢，交付方 README／MANIFEST 留在 `art/incoming/audio/`）；`src/app/assets.ts` 加 `audioUrl()`／`MUSIC_TRACKS`／`AMBIENT_TRACKS`；`src/game/audio/Sfx.ts` 改寫為 **55 事件**（既有 25＋新增 30；camelCase→`sfx_<snake>.wav`；解鎖後 `decodeAudioData` 預載 55 WAV、`AudioBufferSourceNode` 播放、單檔失敗／未載入時既有 25 事件 fallback 合成、新事件靜音不丟錯；`setVolumes({master,sfx,music})`）；新 `src/game/audio/musicScenes.ts`（場景→曲目／環境對照、`musicSceneFor()`）與 `src/game/audio/AudioDirector.ts`（WebAudio 音樂／環境雙軌交叉淡化、一般曲 `loop=true`、`music_boss_bellwarden`／`music_ch1_chapel` 每圈結尾 6 ms gain ramp＋開頭 6 ms ramp、`music_victory` 單次後回 `music_hub`、環境 ×0.7）；`App.tsx` 首次手勢同時解鎖 SFX 與音樂、依 `phase`／`zoneId`／Boss 階段／結算視窗切換場景；`Settings` 新增 `masterVolume`／`sfxVolume`／`musicVolume`（0–100、`SettingsSchema` `.catch(100).default(100)` 舊 localStorage 遷移、`migrateSettings()` 匯出）＋暫停選單三條 `<input type="range">`；事件掛鉤全面換用專屬音效（技能 11 音、箭矢命中、Boss 4 音、新敵人 2 音、樞紐 UI／`questAccept`／`questComplete`／`forge`／`coin`／`bless`／`portal`、腳步四變體 ±5% 隨機音高）；Boss 字幕 DOM（事件驅動、2.6 秒自動清除、`role="status" aria-live="polite"`）。
- **D-5／D-6 驗證**：`npm run typecheck` 通過；`npm test` **162／162 通過（12 檔；新增 `src/game/sim/ch1.test.ts` 9 個、`src/game/audio/audio.test.ts` 6 個；`p2c.test.ts` 更新任務數 9）**；`cmd /c "npm run build"` exit 0（CSS 70.46 kB／gzip 15.18 kB；JS 2,329.47 kB／gzip 638.64 kB）；Lighthouse（dev 樞紐）**Accessibility 100／Best Practices 100／SEO 100（failures 0）**；dev in-app browser 實測完整第一章（舊 v4 存檔遷移含 `chapter` 預設→樞紐第一章傳送門→泣松林 3 波→沉鐘禮拜堂 3 波→鳴鐘塔 Boss 3 階段／字幕／血條／立繪→擊敗→結算領獎（首次稀有「霜霧的 旅人護符」、重溫魔法）→返回灰燼堡→IndexedDB `version:4`、`zoneId:'hub'`、`chapter{ch1Cleared:true,ch1Clears:2}`）；音訊：解鎖前 0 載入→操作後 `sfxLoaded 55/55`、`sfxFailed []`、音樂場景 title→hub→ch1-a→ch1-b→ch1-boss→ch1-boss-p3→victory→hub 逐一載入；音量滑桿 60／35 重整保留、滑桿 UI＋localStorage 同步；console 無 error／warning。**尚未人耳實聽**（自動化與瀏覽器載入驗證通過，聽感仍待使用者實聽）。
- **前輪完成（P2D D-0）**：`src/content/classes/` 三職業 `ClassKit` 註冊表（`ironbound`／`gloamhunter`／`cinderweaver`），各自擁有資源、基本攻擊、技能、誓約變體、2×10 天賦、預設裝載；`BuildState.classId` 真正分支；`normalizeBuild` 依職業驗證；存檔 `SAVE_VERSION = 3`（v0/v1/v2→v3 遷移＋測試）；`GameSim` 新增投射物系統（`ProjectileState[]`、每步 `distanceToSegment` 掃掠、穿透、事件）與 `GameScene` 投射物繪製。
- **本輪完成（P2D D-1 暮獵人）**：專注 Focus（每秒 +6、脫戰 +6、上限 100、起始 60）；基本攻擊暮弩射擊（投射物、命中 +5 專注）；6 主動技能——穿霧箭、棘扇連射、獵印、暮幕、腐毒瓶、裂隙箭雨；獵印易傷（+25% 基礎）、擊殺刷新暮幕、消耗獵印追加效果；24 個誓約變體與「霧行者」「棘牙」2×10 天賦全部接入模擬；美術立繪＋6 技能圖示已後製接入。
- **本輪完成（P2D D-2 燼術師）**：燼能 Ember（每秒 +2、脫戰 3 秒後 +6、上限 100、起始 50）；基本攻擊燼火彈（投射物、+1 引燃層、+6 燼能）；5 主動技能——引燃、霜幕新星、灰燼護幕、隕星法陣、暮蝕裂隙（依企劃 4.2 清單，燼火彈作為基本攻擊＝合計 6 招，故 4 槽裝載為 5 選 4）；引燃／霜寒／凍結／燃燒地面機制；20 個誓約變體與「燼心」「霜幕」2×10 天賦全部接入模擬；立繪＋5 技能圖示已後製接入。
- **本輪完成（P2D D-3 角色建立與選擇）**：標題 →「開始遊戲」→ 角色選擇（3 格存檔：職業立繪、名字、職業、Lv、金幣、最佳波次、任務、時間；空槽建立／載入／重新建立／刪除）；建立角色可選職業（3 卡）、名字（≤16 字）、難度（行者／守誓者／暮蝕行者，實際縮放敵人生命／傷害與經驗／金幣）；HUD／BuildDialog／存檔依職業動態；在空的手動存檔格建立新角色時會先把原自動存檔角色備份到其他空槽；暫停選單新增「切換角色」。
- **本輪追加（Missing Art Pack 導入，2026-12-21 下午）**：`DUSKHOLLOW_Missing_Art_Pack.zip` → `art/incoming/`（31 PNG＋`notes.md`＋`MANIFEST.json`，164.9 MB；`art/raw/` 未動）→ 新腳本 `scripts/process-incoming-art.ps1` 全部後製到 `public/assets/art/`（7 張 4×4 透明角色／敵人 atlas、NPC 2×2 atlas＋4 張單圖、鳴鐘守 P1–P3 去背（P1 來自 raw `B1_BELLWARDEN`）、8 張物品圖示、2 張 VFX atlas、6 張職業徽記、8 張分頁圖示、16 張 1920×1080 地圖，共約 19.5 MB）。**已接入**：`GameScene` 改用 atlas sprite 繪製三職業與空殼奴／墓縛騎士（`render/sprites.ts`、y 排序 pooled Graphics＋actor 圖片；無檔時 fallback 向量）、背包／裝備／提示表頭／材料列的物品圖示（`ItemIcon`：8 個新基底＋傳奇精華，其餘 SVG fallback）、HUD／角色建立職業徽記、BuildDialog 分頁圖示。**已後製待接入**：NPC 站姿（D-4）、`boss/bellwarden-p1..p3.png`（D-5）、`maps/*.jpg` 16 張（D-4／D-5）、`vfx/vfx-01..02.png`（D-6／FX）。逐項 QA、偏差、地圖選用建議見 `ART_ASSETS.md` §3。
- **本輪完成（P2D D-4 灰燼堡樞紐，2026-12-23）**：存檔升 **v4**（`zoneId: 'hub'|'proving'`＋`hub{stash,codex,respecUsed,shopRestock,shopPurchased,bounty}`；v0–v3 遷移、`normalizeHubState` 修復）；**DOM 樞紐場景** `src/ui/HubView.tsx`（`map-ch1-hub.jpg` 背景＋4 位 NPC `npc/*.png` 站點＋身分列／金幣／背包・技能・暫停按鈕＋底部傳送門；`GameScene` 在 `ui.zoneId === 'hub'` 凍結但不重建 sim）；**4 位 NPC 對話框** `src/ui/HubDialog.tsx`（原生 `<dialog>`、分頁 `role="tablist"`＋方向鍵、`role="status"` 回饋）：**瑪拉** 可重複委託（3 個循環：12 擊殺／2 波次／2 次寶箱；接受→事件推進→回報領獎）＋試煉場誓約紀錄；**奧林** 8 格確定性貨架（`rollShopStock`，每件限購、25 金幣更新貨物）／出售背包裝備／**淬煉 +1～+5**（`refineCost`／`refineItem`，`upgradeBonusLines` 已計入 `itemStatLines`：武器基底傷害% 每級 +1.5、其餘每級 +2 護甲；`itemName` 顯示 `+N`、`ItemTooltip` 顯示「淬煉 +N」）；**老佩爾** 倉庫存入／取出（上限 40）＋圖鑑骨架（怪物 5／傳奇 6／故事 3；擊殺、持有、首次抵達與回報解鎖）；**艾洛溫** 免費治療＋補滿藥水／翻滾（`GameBridge.restAtHub()`）、重置配點（前 3 次免費，之後 50/100/… 金幣；`respecBuild` 修正為退還未投入＋已投入全部點數，BuildDialog 重置按鈕移除）、傳送點。**雙向傳送**：樞紐傳送門／艾洛溫 → 試煉場；試煉場 Esc 暫停 → **返回灰燼堡**（`PauseDialog.onReturnHub`）；進出樞紐 `requestSaveNow()` 自動存檔。新內容資料 `src/content/hub.ts`、純邏輯 `src/game/sim/hub.ts`。
- **驗證（本輪，2026-12-23）**：`npm run typecheck` 通過；`npm test` **144／144 通過（10 個測試檔；原 127 ＋ 新 `src/game/sim/hub.test.ts` 17 個）**；`npm run build` 通過（`cmd /c "npm run build"` exit 0；CSS 65.88 kB／gzip 14.24 kB；JS 2,288.49 kB／gzip 626.74 kB；>2200 kB chunk 警告為既有 Phaser 體積）；Lighthouse（dev 樞紐畫面）**Accessibility 100／Best Practices 100／SEO 100（failures 0）**；dev in-app browser 實測（詳 §2.3）：v3 舊存檔（Emberly）載入→v4 樞紐、4 NPC 全部服務（接受／12 擊殺經 `GameScene` 事件完成委託→回報→領獎與升級、購買／出售／更新貨物、存入／取出、圖鑑解鎖、免費重置、祝禱、英文切換）、雙向傳送、IndexedDB 確認 `version: 4`／`zoneId`／`hub`、重整還原、K／I／Esc 與視覺 QA（5 張截圖）；console 無 error／warning。
- **前輪基線（2026-12-21 下午，美術導入）**：127／127 通過（9 檔）；build CSS 54.18／JS 2,237.80 kB；Lighthouse production 標題 100／100／100；dev 實測 sprite 戰鬥、BuildDialog 分頁圖示、背包 13 張 `img.item-icon`。
- **美術（已接入合計）**：舊有＝標題背景、徽記、3 職業立繪、18 張技能圖示（`scripts/process-p2d-art.ps1`）；新圖包＝7 張角色／敵人 sprite atlas、8 張物品圖示、3 職業徽記（亮／暗 6 張，已用亮版 3 張）、分頁圖示 8 張（**D-4 起 8 張全用到：skills／talents／attributes＋inventory／quests／codex／settings**）、**D-4：`maps/map-ch1-hub.jpg`（樞紐背景）、`npc/{mara,orrin,oldPell,elowen}.png`（站點與對話框立繪）**；另已後製待接入＝`sprites/npc-hub.png`、鳴鐘守 P1–P3、`maps/map-ch1-a.jpg`／`map-ch1-boss.jpg`、`briarhound`／`shrike` atlas、VFX 2 張、其餘章節地圖。明細與 QA 見 `docs/ART_ASSETS.md` §1–§3。
- **美術缺口盤點（更新）**：raw 24 張重點資產仍全部可用、無需重生（`ART_MISSING_BRIEF.md` §2）。第一包缺失素材（P0 10 張＋P1-1～P1-6 21 張）已送達並後製；QA 判定：sprite 表 5 PASS／2 WARN（`SPR_CINDERWEAVER` 列 4 為列 3 鏡像、`SPR_SHRIKE` 碎羽與尺寸差）、`NPC_HUB_SPRITES` WARN（瑪拉燈籠不明顯、艾洛溫乳白瞳待確認）、鳴鐘守 P2／P3 PASS、VFX_01 PASS／VFX_02 WARN（來源 (1,1) 箭尾被切）、物品圖示表 PASS、徽記 WARN（鐵誓者亮／暗版斷環不一致）、分頁圖示 PASS；16 張地圖中 **11 PASS、4 WARN（CH2_B、CH4_HUB、CH4_A、CH4_BOSS）、1 FAIL（CH1_B 四角黑底非滿版）**。**仍未提供**：P1-7 後續章節新敵人／Boss sprite、P2 可選項（配樂／音效已於同日稍晚以 `DUSKHOLLOW_Audio_Pack.zip` 全數交付，見下方音訊收件段與 `AUDIO_BRIEF.md`「交付狀態」）；raw 的 `NPC_CORE_PORTRAITS`、`CH1_PROPS_SHEET`、5 張 raw 物品圖示表、`ENV_CH1_*`、`KEY_LOADING_CH1` 仍未後製（現有遊戲已可直接用新圖包的 NPC、地圖、Boss 圖）。**D-4／D-5 不必等美術。**
- **前輪追加（外部音訊包收件，2026-12-23；已於本輪 D-6 接入）**：`DUSKHOLLOW_Audio_Pack.zip`（專案根目錄，27.33 MB）→ 已解壓到 `art/incoming/audio/`（67 檔／27.83 MB＝**65 個音訊檔**：配樂 7（21.94 MB，OGG Vorbis q7 48 kHz 立體聲，含 P1 `music_ch1_chapel`、P2 `music_ch1_boss_p3`／`music_victory`）／音效 55（3.24 MB，WAV PCM 16-bit 48 kHz 單聲道：技能 11＋Boss／新敵人 6＋樞紐 UI 13（含 4 腳步）＋既有 25 事件 1:1）／環境 loop 3（2.58 MB，OGG 40.00 s）＋`README.md`＋`MANIFEST.json`）。**來源／授權**：配樂＝AI 生成（ACE-Step 1.5 `acestep-v15-turbo`，MIT 模型）＋交付方後製（4 s 交叉淡化、loudnorm），prompt／seed 記於 `MANIFEST.json`、可商用；音效與環境＝交付方自製程式化 DSP（無取樣／錄音），專案原創（CC0 等效）。**專案端獨立驗證**：zip 解壓與 `art/incoming/audio/` 逐檔 SHA-256 **67/67 相同**；65 檔名與 MANIFEST 完全對應；55 WAV 全部 PCM 16-bit／48 kHz／單聲道、峰值 **−3.00 dBFS**、0 削波、時長 0.09–3.40 s、開頭靜音 ≤11.38 ms、無靜音檔；10 OGG 全部 Ogg Vorbis 48 kHz 立體聲且經 Chromium `decodeAudioData` 完整解碼（時長 150／150／170／150／150／110／70 s＋40 s×3；樣本峰值 −1.16 ～ −3.11／−8.42 ～ −9.09 dBFS，與交付方 true peak 相符；LUFS −15／−22 為交付方 loudnorm 數據未獨立重測）；循環邊界 `music_ch1_chapel`（−34.3 dBFS）／`music_boss_bellwarden`（−22.8 dBFS）略高（D-6 loop 建議 5–10 ms 增益交叉淡化）；`music_victory` 為 70 s 單次曲不循環。**全包未經人耳試聽**（交付方自評：`sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt` 為合成近似最想替換；`music_ch1_boss_p3` 為另行生成、與 boss 曲不保證同主題）。**尚未接入**：`public/assets/audio/` 不存在、`Sfx.ts` 仍全合成、`Settings` 只有 `sound` 開關；明細見 `ART_ASSETS.md` §5、`AUDIO_BRIEF.md`「交付狀態」、`art/incoming/audio/README.md`。
- **下一階段（D-7 建議）**：第二章流程（沿用 D-5 的章節 zone／波次表／Boss 狀態機框架；素材 `maps/map-ch2-*` 多數 PASS，`ch2-b` WARN 需遮罩；CH2–4 新敵人／Boss sprite 尚未提供，可先用重配色 atlas 或向量占位）、VFX 貼圖接入（`vfx/vfx-01..02.png`，D-6 選配未做）、其餘見 §6「其他待補」。音訊已接入（無阻塞）；全包仍待一次人耳實聽以確認混音與擬聲類音效聽感。

---

## 1. 已交付內容

### 1.1 文件

| 檔案 | 內容 |
|---|---|
| [`FULL_GAME_PLAN.md`](./FULL_GAME_PLAN.md) | 完整四章單機版規劃（未改動核心內容） |
| [`MASTER_ART_PROMPT.txt`](./MASTER_ART_PROMPT.txt)／[`ART_PROMPT_PACK.md`](./ART_PROMPT_PACK.md) | 56 張生圖提示詞與美術規格（未改動） |
| [`ART_ASSETS.md`](./ART_ASSETS.md) | **已更新（D-5／D-6＋發布）**：§3 Missing Art Pack 後製方式、輸出清單、QA、偏差；§3.5 D-4 接入紀錄；**§5 音訊：5.1 收件、5.2 專案端獨立驗證、5.3 D-6 待辦（已完成）、5.4 D-6 接入紀錄**（65 檔輸出、`Sfx`／`AudioDirector`／音量分軌實測） |
| [`NEXT_SESSION_PROMPT.txt`](./NEXT_SESSION_PROMPT.txt) | **已更新（2026-12-24 交接版）**：「D-5／D-6 完成＋GitHub Pages 發布＋HUD dock 改版 → 人耳實聽／第二章／VFX／待補」接手 PROMPT（162 tests 基線、repo／Pages／redaction 規則、D-5／D-6 實作位置、新事件／Boss／音樂場景／音量分軌、已知限制與下一步） |
| [`../.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) | **新（發布）**：GitHub Actions 部署 GitHub Pages——push `main`（或 `workflow_dispatch`）→ Node 22 `npm ci` → `npm run build` → `configure-pages` → `upload-pages-artifact`（`dist`）→ `deploy-pages`；`permissions: contents:read / pages:write / id-token:write`；concurrency `pages` |
| [`../.gitignore`](../.gitignore) | **已更新（發布）**：除既有 `node_modules`／`dist`／`art/raw/*`（保留 README）外，新增 `/*.zip`、`art/incoming/*.png`、`--sprites`，避免上傳約 475 MB 壓縮包與 165 MB 未後製原圖 |
| [`../scripts/process-audio.ps1`](../scripts/process-audio.ps1) | **新（D-6）**：把 `art/incoming/audio/` 的 65 個音訊檔（`music_*.ogg` 7／`amb_*.ogg` 3／`sfx_*.wav` 55）輸出到 `public/assets/audio/`；不複製交付方 README／MANIFEST、`-CheckOnly` 可驗證、結尾檢查 65 檔與 SHA-256 一致；原檔不動 |
| [`../src/content/chapter.ts`](../src/content/chapter.ts)／[`../src/game/sim/chapter.ts`](../src/game/sim/chapter.ts) | **新（D-5）**：章節 1 資料（三區設定、波次表 `CHAPTER_ENCOUNTERS`、`BELLWARDEN` 調校、`CHAPTER_CLEAR_REWARD`）；`ChapterState` 正規化、`nextChapterZone`、`grantChapterClear` 通關獎勵 |
| [`../src/game/audio/musicScenes.ts`](../src/game/audio/musicScenes.ts)／[`../src/game/audio/AudioDirector.ts`](../src/game/audio/AudioDirector.ts) | **新（D-6）**：場景→音樂／環境路由（`musicSceneFor`、`MUSIC_SPECS`、`AMBIENT_SPECS`、`SEAM_FADE_SECONDS=0.006`）；WebAudio 播放器（交叉淡化、loop、熱接縫每圈 gain ramp、`music_victory` 單次回落 `music_hub`、音量分軌） |
| [`../src/ui/ChapterClearDialog.tsx`](../src/ui/ChapterClearDialog.tsx) | **新（D-5）**：第一章結算對話框（獎勵清單、首次通關／重溫、升級提示、返回灰燼堡） |
| [`../src/content/hub.ts`](../src/content/hub.ts)／[`../src/game/sim/hub.ts`](../src/game/sim/hub.ts) | **新（D-4）**：樞紐內容（NPC／委託／商店藍圖／圖鑑／常數）與純邏輯（存檔正規化、貨架、購買、淬煉、倉庫、委託、重置、圖鑑） |
| [`../src/ui/HubView.tsx`](../src/ui/HubView.tsx)／[`../src/ui/HubDialog.tsx`](../src/ui/HubDialog.tsx) | **新（D-4）**：DOM 樞紐場景＋ 4 位 NPC 服務對話框 |
| [`../src/game/sim/hub.test.ts`](../src/game/sim/hub.test.ts) | **新（D-4）**：17 個測試（存檔 v4 遷移、正規化、商店、淬煉、倉庫、圖鑑、重置、委託輪替） |
| [`ART_MISSING_BRIEF.md`](./ART_MISSING_BRIEF.md) | **已更新**：頂部「交付狀態」—P0＋P1-1～P1-6 共 31 張已交付／已後製；**§6 音訊包（65 檔）已於 2026-12-23 交付、驗證並接入（D-6 完成）**；下一步＝第二章流程（`ch2-*` 地圖已備、CH2–4 新敵人 sprite 待補）；仍未提供＝P1-7、§5.7 可選項；§6 指向 `AUDIO_BRIEF.md` |
| [`AUDIO_BRIEF.md`](./AUDIO_BRIEF.md) | **新（2026-12-23）／已更新**：外部配樂／音效交付清單（逐檔檔名、時長、格式、優先順序 P0–P2、授權、放 `art/incoming/audio/`）；頂部「交付狀態」＝**65/65 已收件（配樂 7／音效 55／環境 3）、獨立驗證摘要、風險、D-6 已接入**（`public/assets/audio/`、`Sfx.ts` 55/55、`AudioDirector`、音量分軌）；仍未經人耳試聽 |
| `art/incoming/audio/README.md`／`MANIFEST.json` | **已收到（2026-12-23）**：交付方逐檔明細（來源、授權、AI prompt／seed、自評）＋65 筆機器可讀清單。**2026-12-24 發布前清理**：`README.md` 第 19 行的內部 ACE-Step Gradio 端點已改為「（內部端點位址已移除）」（本機與 repo 同步；原始 zip 未改但未入庫） |
| [`../art/incoming/README.md`](../art/incoming/README.md) | **已更新（音訊）**：收件規則＋「目前狀態」—已收到 `DUSKHOLLOW_Missing_Art_Pack.zip`（31 PNG，全部後製）＋**`DUSKHOLLOW_Audio_Pack.zip`（`audio/` 65 音訊＋README＋MANIFEST，已驗證未接入）**；補件請用 `-v2` |
| [`../README.md`](../README.md) | **已更新（D-5／D-6＋發布）**：頂部線上試玩連結（GitHub Pages）＋repo 連結、完整功能（三職業／樞紐／第一章／音訊）、測試數 162、目錄、文件表、**「開發與部署（GitHub Pages）」**、下一步（第二章／VFX／待補） |
| [`../scripts/process-p2d-art.ps1`](../scripts/process-p2d-art.ps1) | P2D 技能表／立繪後製腳本（`--gl`／`--ci`／`--portraits`／`--diag`；不變） |
| [`../scripts/process-incoming-art.ps1`](../scripts/process-incoming-art.ps1) | **新**：Missing Art Pack 後製腳本（`--sprites`／`--npc`／`--boss`／`--icons`／`--vfx`／`--ui`／`--maps`／`--all`；內嵌 C#：灰底 per-cell keying＋union crop atlas、深底連通元件切圖、VFX／地圖縮放）；原圖不動 |
| [`../art/raw/README.md`](../art/raw/README.md) | 原圖交付規則（未改動） |

**已確認決策（不要更改）**：完整多章節單機；2.5D 高解析暗黑等距原創 IP；現代＋經典雙操作可即時切換；16+ 不靠大量血腥；預設繁中可切英文；桌面鍵鼠優先；首發不做手機／多人／PvP／交易／賽季／傭兵。

### 1.2 功能總表

| 系統 | 目前狀態 |
|---|---|
| 操作 | 現代／經典模式保留；RMB／Q／E／R 四槽由**各職業 kit 的裝載**決定；`K` 技能面板、`I` 背包（開啟時模擬暫停）；`Esc` 暫停（含切換角色）。 |
| 職業抽象 | `src/content/classes/`：`types.ts`（`ClassKit`、`ResourceDef`、`BasicAttackDef`、`TalentNodeDef`、`VariantDef` 等）、`ironbound.ts`（包裝既有 `skills.ts`／`talents.ts` 資料）、`gloamhunter.ts`、`cinderweaver.ts`、`index.ts`（`CLASS_KITS`、`classKit()`、`variantsForSkill`、`findVariantInKit`、`talentByIdInKit`、`sanitizeLoadoutFor`）。 |
| 資源 | 模擬只有一個通用池 `PlayerState.resource`／`maxResource`，行為由 `kit.resource` 驅動：**誓火**（起始 40、無自然回復、脫戰 4 秒後 -2/s、受擊 +6）；**專注**（起始 60、+6/s、脫戰 3 秒後再 +6/s、無衰減）；**燼能**（起始 50、+2/s、脫戰 3 秒後 +6/s、無衰減）。`gainResource()` 乘 `mods.resourceGainMult`（裝備 `oathMax`/`oathGainPct` 對三職業皆生效）。 |
| 鐵誓者 | 不變（6 技能、24 變體、20 天賦）；內部資源欄位改名為通用 `resource`，`onOathSkillSpent`／`detonateBrand`／`tryStartIronboundSkill` 等 Ironbound 專屬邏輯集中。 |
| 暮獵人 Gloamhunter | 基本攻擊暮弩射擊（投射物 16 傷、射程 7.6、速度 20、命中 +5 專注）。技能：**穿霧箭**（20 專注／CD 3.5：穿透直線 40 傷，marked 每名返還 12 專注、上限 2）；**棘扇連射**（25／5：5 箭扇形 54°、每箭 22 傷、同目標第 2/3/4 箭 0.7/0.5/0.35 倍）；**獵印**（15／6：準星 2.2 格內或最近敵人 8 秒易傷 +25%，marked 擊殺令暮幕冷卻歸零；無目標時 notice `noTarget` 不扣資源）；**暮幕**（15／9：翻躍 2.3 格、留下 3 秒煙霧、隱蔽 2.5 秒——敵人不能起手攻擊且移速 ×0.6，出手即解除）；**腐毒瓶**（25／6：拋射至落點，1.1 格直接命中 16 傷 +2 層毒，2.1 格毒霧 4 秒每 0.8 秒 +1 層；每層每 0.5 秒 5 傷、上限 5 層、4.5 秒）；**裂隙箭雨**（40／10：目標區 2.4 格、0.25 秒後 3 波每波間隔 0.42 秒、每波 28 傷；marked 敵人引爆獵印對 1.8 格造成 40 傷並消耗獵印）。 |
| 暮獵人變體 | 24 個（6 技能 × 3／5 級各二）：裂霧／迴響／雙重穿霧／霧散；密棘／毒棘／回風／棘刺穿透；深獵／廣獵／獵殺印記／血之印記；餘煙／快步／影躍／蔽日；濃毒／侵蝕／毒爆／麻痺毒素；寬域／連雨／深痕／餘燼箭雨。fx 鍵清單 `GLOAM_VARIANT_NUMERIC_KEYS`／`GLOAM_VARIANT_BOOLEAN_KEYS` 由 zod refine 驗證。 |
| 暮獵人天賦 | 霧行者（霧步、輕身、煙幕調息、毒霧、引霧、藥草學、潛行專精、霧甲、脫身、無形獵場）／棘牙（銳矢、猛毒、精準獵手、深印、迅捷、專注泉、印記回響、毒液蔓延、處決、萬矢歸一）。 |
| 燼術師 Cinderweaver | 基本攻擊燼火彈（投射物 15 傷、射程 8.2、速度 16、命中 +1 引燃層＋+6 燼能）。技能：**引燃**（20／3.5：目標區 2.2 格，24 + 14×層數；霜寒／凍結中 ×1.5 並凍結 1.5 秒；每引爆一名帶層數或霜寒的敵人返還 6 燼能、上限 3）；**霜幕新星**（25／8：自身 3.2 格 22 傷擊退，霜寒 5 秒減速 45%；已霜寒者改為凍結 1.2 秒）；**灰燼護幕**（30／12：45 護盾 6 秒，護盾存在時每 0.5 秒灼燒 1.8 格內敵人 8 傷）；**隕星法陣**（35／9：0.9 秒預警後 2.6 格 70 傷＋0.6 秒暈眩，對站在燃燒地面者 ×1.3，留下 3 秒燃燒地面每 0.45 秒 8 傷）；**暮蝕裂隙**（50／14：4 秒、2.6 格，每 0.5 秒 12 傷並以 1.5 格/秒拉向中心）。 |
| 燼術師變體 | 20 個（5 技能 × 3／5 級各二）：餘燼復燃／節能／連鎖引燃／熾焰；極寒／冰環／霜爆／寒霜護甲；厚幕／火幕／灰燼爆裂／餘燼護持；速隕／廣隕／雙隕／熔核；深邃／節流／暮蝕爆裂／霜蝕。 |
| 燼術師天賦 | 燼心（餘火、燼能泉、引火、護幕強化、回燼、灰燼體魄、不滅餘燼、冷卻專注、灰燼重生、薪火相傳）／霜幕（銳霜、寒霜入骨、冰晶、霜寒精通、迅霜、碎冰、凍結蔓延、暮蝕親和、極寒領域、永冬之息）。 |
| 敵人狀態 | `EnemyState` 新增 `markTimer`、`poisonStacks/Timer/TickTimer`、`kindleStacks/Timer`、`chillTimer/chillSlowMult`、`frozenTimer`。狀態標記在 canvas 以形狀區分（獵印圓環＋刻痕、毒滴、引燃火苗、霜寒圓環／凍結菱形）。 |
| 投射物與持續區 | `GameSim` 新增：`projectiles[]`（`spawnProjectile`／`updateProjectiles`／`onProjectileHit`／`landVenomFlask`）、`poisonClouds[]`、`smokeClouds[]`、`rifts[]`、`meteorBlasts[]`、`volleys[]`。渲染層直接讀狀態繪製（`drawHazardsGround`、`drawProjectiles`、overlay 狀態標記），另消費新事件 `projectile-burst`／`mark-apply`／`mark-burst`／`venom-cloud`／`smoke-cloud`／`stealth-break`／`frost-nova`／`kindle-burst`／`ward-gain`／`ward-end`／`meteor-sigil`／`rift-open`／`volley-wave`。 |
| 角色建立／選擇 | `CharacterSelectDialog.tsx`（`Modal`）：slots 檢視（3 格；`slot1` 標「目前自動存檔」）與 create 檢視（名字、職業卡片、難度）；覆蓋／刪除用巢狀 `Modal` 確認；`App.tsx` 以 `charSelectOpen` 控制，可由標題或暫停開啟。`createCharacterAction()` 建新角並寫入目標槽；若目標不是 `slot1` 且 `slot1` 已有角色，會先把舊自動存檔備份到其他空的手動槽再更新 `slot1`。 |
| 難度 | `src/content/difficulty.ts`：`wayfarer`（基準）、`oathkeeper`（敵血／傷 ×1.25、獎勵 ×1.15）、`gloamTouched`（敵血 ×1.5／傷 ×1.45、獎勵 ×1.35）。`GameSim` 建構子讀 `options.difficulty`，作用於 `spawnEnemy` 生命、`hitPlayer` 傷害、`dropLootFor` XP／金幣。 |
| 等級／屬性 | 不變：`level` 1–30、`xpToNext(lv)=60+(lv-1)×45`、每級 +1 技能點／+1 天賦點／+2 屬性點。**起始配點維持原型池**（Lv 1、技能點 6、天賦點 12，所有技能起始 1 級全開）。 |
| 存檔 | `SAVE_VERSION = 4`：`{ version, savedAt, build, profile, bestWave, quests, character:{name,difficulty,createdAt}, zoneId:'hub'|'proving', hub:{stash,codex{monsters,legendaries,story},respecUsed,shopRestock,shopPurchased,bounty{activeId,progress,completed,claimedCount}} }`。`migrateSave` 接受 v0／v1／v2／v3（缺 `classId` ⇒ `ironbound`、缺 `character` ⇒ 預設、缺 `zoneId` ⇒ `hub`、缺 hub ⇒ 預設空 state；`normalizeHubState` 過濾未知 id／重複 stash／爆量計數）；`summarizeSave` 不變（`classId`／`name`／`difficulty`）；存檔面板摘要含名字與職業；進出樞紐 `requestSaveNow()`；其餘（IndexedDB backend、匯出／匯入、清除確認）沿用。 |
| 樞紐（D-4 灰燼堡） | `HubView`（DOM 圖層 z-index 20 覆蓋凍結的 Phaser 畫布）：`map-ch1-hub.jpg` 背景（16:9 置中框）、4 位 NPC 站點（`npc/*.png`、stagger idle、Mara 徽章「✦ 有委託／! 可回報」）、頂部身分列（crest／角色名／等級）＋金幣＋背包(I)／技能(K)／暫停(Esc)（使用 `tab-inventory/skills/settings.png`）、底部提示與傳送門（灰燼試煉場／第一章：泣松林・即將開放 disabled）。`App` 在 `zoneId === 'hub'` 只掛 `HubView`、其餘掛 `Hud`；`GameScene.update` 於 hub 時 `frozen=true` 但不重建 sim（回試煉場續跑），`onPointerDown` 忽略。 |
| 樞紐 NPC 服務 | `HubDialog`（`Modal` 原生 `<dialog>`；每個 NPC 一個 `DialogBody`，`key=id` 重置）：**Mara** 委託（`acceptBounty`／`applyBountyEvent`／`claimBounty`，3 個循環 `BOUNTIES`）＋5 個試煉場誓約紀錄；**Orrin** 分頁 購買／出售／淬煉（`rollShopStock(createdAt, shopRestock)`、`buyShopOffer`、`restockShop` 25 金幣、`sellItemAction`、`refineCost`／`refineItem`）；**Old Pell** 分頁 倉庫／圖鑑（`depositToStash`／`withdrawFromStash` 上限 40；怪物 5／傳奇 6（`ownedLegendaryIds`）／故事 3）；**Elowen** 祝禱（`getGameBridge()?.restAtHub()`）、重置配點（`respecAtElowen`：前 3 次免費，之後 50/100/150… 金幣）、傳送點。 |
| 委託與圖鑑 | 擊殺／清波／開箱事件在 `store.questEventAction` 內同時 `applyBountyEvent`；`enemy-died` → `codexDiscoverAction('monsters', kind)`；`loot-pickup` 傳奇 → `codexDiscoverAction('legendaries', id)`；首次抵達灰燼堡 → 故事 `oath`＋`cinderhold`；首次回報委託 → 故事 `bell`。 |
| 淬煉與物品 | `upgradeLevel` 真正生效：`upgradeBonusLines`（`source:'upgrade'`）計入 `itemStatLines` → `itemStats`／`GearStats`／提示比較；`itemName` 附加 `+N`；`ItemTooltip` 新增「淬煉 +N」區塊；`refineItem` 支援背包與裝備中物品；`sellPrice`／`salvageYield` 未計入淬煉投資（見 §4）。 |
| 任務 | 5 個基礎任務不變（HUD 追蹤、獎勵與橫幅）＋ D-4 瑪拉循環委託（獨立 `hub.bounty`）＋誓約紀錄列表；章節主線／支線事件（talk／enterZone／bossKill）待 D-5。 |
| 介面 | 標題（新文案）、角色選擇／建立、HUD、BuildDialog（**重置配點按鈕移除**，天賦分頁提示改為前往灰燼堡找艾洛溫）、背包、暫停（新增「返回灰燼堡」按鈕於非樞紐區域；切換角色／重新開始／繼續戰鬥沿用）、死亡、確認、**灰燼堡樞紐＋4 NPC 對話框**（見上）、**第一章章節結算 `ChapterClearDialog`**、**Boss 血條 `.boss-bar`＋字幕 `.boss-subtitle`**、**暫停選單音量三滑桿**。 |
| HUD 底部 dock 版面（2026-12-24 調整） | `.hud { justify-content: flex-start }`＋`.hud__bottom { margin: auto auto 0 }` 把 XP、技能欄、藥水列、生命球、資源球整組貼齊畫面底部（`.hud__hint` 緊接其下）；`.orb` `clamp(84px, 9.4vw, 126px)`、`.slot` `clamp(46px, 4.1vw, 58px)`、`.skillbar` padding `8px 11px 13px`、`.belt-slot` 26px、`.hud__hint` 11px；`.hud::before` 底部遮罩 `clamp(138px, 21vh, 196px)`（alpha 0.24–0.70）；`.toast` 底距 `clamp(190px, 27vh, 246px)`；`max-height: 640px` 備用尺寸再縮小。實測 912×686：技能欄 top 544、XP 521、球 570（底部 656／686）。 |
| 發布（GitHub＋Pages） | 公開 repo `davidlee-JoJo/duskhollow`（`main`）；GitHub Actions `.github/workflows/deploy.yml` 自動 build＋部署 GitHub Pages → <https://davidlee-jojo.github.io/duskhollow/>；`.gitignore` 排除大 zip／`art/incoming/*.png`／`art/raw/*`／`node_modules`／`dist`；舊 repo `duskhollow-archive` 為 Private（含未清理歷史，勿改公開）；production build 無 `window.__duskhollow` dev hook。 |
| 美術（P2D） | 見 `docs/ART_ASSETS.md` §1：`key-class-gloamhunter.jpg`、`key-class-cinderweaver.jpg`、12 張技能圖示（暮獵人 6＋燼術師 6，含 `emberBolt.jpg`）；累計 3 立繪＋18 技能圖示＋標題背景＋徽記。 |
| 美術（Missing Art Pack） | 見 `docs/ART_ASSETS.md` §3：`sprites/{ironbound,gloamhunter,cinderweaver,thrall,knight,briarhound,shrike,npc-hub}.png`＋`atlas.json`、`npc/{mara,orrin,oldPell,elowen}.png`、`boss/bellwarden-p1..p3.png`、`items/*.png` 8 張、`vfx/vfx-01..02.png`、`ui/crest-*.png` 6 張＋`ui/tab-*.png` 8 張、`maps/map-ch{1..4}-{hub,a,b,boss}.jpg` 16 張。已接入：sprites、items、crests、**tab icons 8 張全部**、**D-4：`npc/*.png`（4 站點＋頭像）與 `maps/map-ch1-hub.jpg`（樞紐背景）**；待接入：`sprites/npc-hub.png`、boss、其餘 maps（`ch1-a`／`ch1-boss` 等）、`briarhound`／`shrike`、vfx。 |
| 角色與敵人繪製 | `GameScene` 新增 `preload()` 載入 7 張 actor atlas → `registerAtlasFrames()` 每格註冊 Phaser frame（frame 名＝row*4+col）→ `drawWorld()` 以 pooled Graphics（每個 vector drawable 一個、depth 依 y 排序）＋`actorSprites` 圖片（`depth=100+order`）混合繪製；`sprites.ts`：`facingRow()`（地面 +x/-x/+y/-y → 列 0/3/1/2）、`playerFrame()`（移動用 walk 欄 2/3 依 `sin(movePhase)`、待機用 idle 欄 0/1）、`enemyFrame()`（追逐用 walk、前搖／硬直／暈眩用 idle、shrike 飛行輪播 4 欄）、`placeActorSprite()`（受擊 `TintModes.FILL` 閃光、凍結／暈眩 `MULTIPLY` 染色、隱蔽 alpha 0.55、gravebreaker 跳躍 lift）。atlas 缺檔時自動退回原向量 `drawPlayer`／`drawEnemy`。 |
| 物品圖示／樞紐列表 | `ItemIcon`（`src/ui/icons.tsx`）依 `itemArtUrl(baseId)`（8 個新基底＋`legendaryEssence`）顯示 256px PNG，失敗或無圖 fallback `ItemGlyph`；已接 `InventoryDialog`、`ItemTooltip`、**`HubDialog` 的 Orrin 貨架／出售／淬煉列與 Old Pell 倉庫列**。 |
| 樞紐無障礙 | NPC 站點為原生 `<button>`（可見文字「名字＋角色」＋`.visually-hidden` 的「— 點擊交談／徽章狀態」；不使用覆蓋可見文字的 `aria-label`）；篩金幣 chip 用 `role="img"`＋`aria-label`；Orrin／Old Pell 分頁 `role="tablist"/"tab"/"tabpanel"`（`aria-selected`、roving `tabIndex`、←→／Home／End、底線 3px 不只靠顏色）；對話框操作回饋 `.hub-dlg__live role="status" aria-live="polite"`；Mara 委託進度 `role="progressbar"`；Lighthouse 樞紐 100／100／100。 |
| 第一章流程（D-5） | `ZoneId` 加入 `'ch1-a'`（泣松林）→`'ch1-b'`（沉鐘禮拜堂）→`'ch1-boss'`（鳴鐘塔）。`HubView` 底部「第一章：泣松林」按鈕（已淨化後顯示「已淨化 · 可重溫」）與 Elowen 傳送點皆可進入；每區 3 波（Boss 區 1 波），波次表 `src/content/chapter.ts::CHAPTER_ENCOUNTERS`；清完最終波發 `zone-clear`，1.7 秒後自動進下一區；`GameScene.update` 偵測 `ui.zoneId !== this.simZone` 重建 `GameSim`（`enterZone`）；章節中 Esc→返回灰燼堡／章節結算返回樞紐。`chapter{ch1Cleared,ch1Clears}` 存檔 v4 加值。地圖：`ch1-a`／`ch1-boss` 用 `maps/map-ch1-a.jpg`／`map-ch1-boss.jpg` 作底板＋深色遮罩；`ch1-b` 的 `map-ch1-b.jpg`（QA FAIL）只作重度遮罩的冷色氛圍底圖（`shade 0.44`、`0x0a1220`）。 |
| 新敵人與鳴鐘守（D-5） | **棘犬 briarhound**（hp 62、速 3.75、`briarSlash` 錐形撲咬 11 傷、windup 0.34 s）、**屍鴉 shrike**（hp 36、速 3.05、飛行、`shrikeCry` 中距啼鳴 10 傷、windup 0.55 s）；皆用既有 4×4 atlas（`shrike` 振翅輪播）。**鳴鐘守 The Bellwarden**（hp 1250×難度、半徑 0.8、3 階段 66%／33%）：`slam` 單圈半徑 2.3／1.0 s／24 傷；`volley` 三連圈半徑 1.9／1.05 s／20 傷；`nova` 自身半徑 4.15／1.3 s／28 傷；P2+ 每 5.6 s（P3 4.1 s）在 2／3 個定點落 `toll` 鐘鳴圈（半徑 1.6、0.9 s 預警、12 傷）；P3 進場召喚 2 隻屍鴉；Boss 受控場縮短至 0.4 s、擊退 ×0.12；階段轉換清預警圈並硬直 1.05 s。DOM Boss 血條（`bossArtUrl(1|2|3)`、66%／33% 刻度、`role="progressbar"`）＋DOM 字幕（`boss-telegraph`／`boss-phase` 事件驅動、2.6 秒清除）。擊敗後 `boss-defeated`→`completeChapterAction()` 發獎勵並開 `ChapterClearDialog`。 |
| 主線任務（D-5） | `QUESTS` 5→9 條：`q.ch1.enter`（進入 ch1-a）→`q.ch1.briar`（擊殺 3 棘犬，需先踏入泣松林）；`q.ch1.chapel`（抵達 ch1-b，需先踏入泣松林）→`q.ch1.bellwarden`（擊殺 bellwarden，需先抵達禮拜堂）。`QuestDef.match` 與 `applyQuestEvent(state, event, detail)` 過濾；HUD 在章節區只追蹤章節任務、試煉場只追蹤試煉場任務（`activeQuestsForContext`）；Mara 誓約紀錄只列試煉場 5 條。 |
| 音訊（D-6 完成） | `public/assets/audio/` 65 檔（`scripts/process-audio.ps1` 輸出，原檔在 `art/incoming/audio/`）；`sfx` **55 事件**（既有 25 維持合成 fallback＋新增 30 外部 WAV；解鎖後預載 55/55、`AudioBufferSourceNode` 播放；缺檔／解碼失敗只對該事件 fallback；`setVolumes({master,sfx,music})`）；`audioDirector` 音樂／環境播放器（title／hub／proving／ch1-a／ch1-b／ch1-boss／ch1-boss-p3／victory 場景；`music_victory` 單次後回 `music_hub`；`music_boss_bellwarden`／`music_ch1_chapel` 6 ms gain ramp 熱接縫；交叉淡化；環境 ×0.7）；`Settings` 加 `masterVolume`／`sfxVolume`／`musicVolume`（0–100，暫停選單三滑桿，`migrateSettings` 舊設定補 100）；首次手勢同時解鎖 SFX 與音樂；事件掛鉤見 §6 D-6；Boss 字幕 DOM。 |

### 1.3 原始碼地圖（★ = 本輪新增／大改）

```
src/
  main.tsx                    （未改）
  app/
    App.tsx                   ★ 開始→角色選擇；handleEnterGame（resetUiForNewRun＋bridge.restartRun）；暫停切換角色；title 更新
    store.ts                  ★ 通用 resource／skills 型別；character 狀態；createCharacterAction（含舊自動存檔備份）；
                                 applySaveData／clearCurrentSaveAction 更新；makeInitialHud(settings,bestWave,build,profile)
    assets.ts                 ★ skillArtUrl／itemArtUrl（8 新基底＋legendaryEssence）／classCrestUrl／tabIconUrl／spriteAtlasUrl／npcArtUrl／bossArtUrl／mapArtUrl／vfxArtUrl
    i18n.ts, format.ts        （未改）
  content/
    classes/types.ts          ★ ClassKit、ResourceDef、BasicAttackDef、TalentNodeDef／TalentBranchDef、VariantDef、ClassBudget、STARTING_BUDGET、tierGate
    classes/ironbound.ts      ★ IRONBOUND_KIT（包裝 skills.ts／talents.ts）
    classes/gloamhunter.ts    ★ GLOAM_SKILL_DEFS、GLOAM_VARIANTS(24)、GLOAM_TALENTS(20)、GLOAM_RESOURCE、GLOAM_BASIC、GLOAMHUNTER_KIT
    classes/cinderweaver.ts   ★ CINDER_SKILL_DEFS、CINDER_VARIANTS(20)、CINDER_TALENTS(20)、CINDER_RESOURCE、CINDER_BASIC、CINDERWEAVER_KIT
    classes/index.ts          ★ CLASS_KITS、classKit()、variantsForSkill、findVariantInKit、talentByIdInKit、talentsByBranchInKit、sanitizeLoadoutFor
    skills.ts                 ★ 型別改由 classes/types 提供／re-export；Loadout 泛化為 Record<LoadoutSlot,string>；資料不變
    talents.ts                ★ 型別對齊 classes/types；stat `maxOathfire`→`maxResource`、`oathGainPct`→`resourceGainPct`
    build.ts                  ★ BuildState 泛化（classId: ClassId、skillLevels/variants by string）；normalizeBuild 依 kit 修復；
                                 resolveVariantAggregate、resolveVariantFx；computeBuildMods 新增 maxResourceBonus／resourceGainMult／variantFx／variantFlags／talentStats／classId；
                                 summarizeBuild.maxResource；PROTOTYPE_BUDGET = STARTING_BUDGET（level 1、6／12）
    difficulty.ts             ★ DIFFICULTY_DEFS、DifficultyIdSchema、difficultyDef()
    combat.ts                 ★ PLAYER 移除 basic／oath 專屬欄位（只留 maxHp／speed／radius／buffering／dodge／potion）；ENEMIES／WAVES 不變
    progression.ts, items.ts, affixes.ts, quests.ts（未改）
    locales/zh-TW.ts, en.ts   ★ P2D 大量新 key（class.*、resource.*、新技能／變體／天賦、difficulty.*、char.*、toast.noResource／noTarget、build.stat.maxResourceOf…），兩語系對齊
  game/
    save/saveStore.ts         ★ SAVE_VERSION=3、CharacterMeta、DIFFICULTY_IDS、normalizeCharacterMeta、v2→v3 遷移、summary 擴充
    sim/types.ts              ★ AttackSkill／CastSkill／HitKind／TalentProc 擴充；PlayerState.resource／stealthTimer／smokeCritTimer／ward*；EnemyState 狀態；ProjectileState、PoisonCloudState、SmokeCloudState、RiftState、MeteorBlastState、VolleyState；新 SimEvent；SimOptions.difficulty
    sim/GameSim.ts            ★ 類別 kit 分派（tryStartIronboundSkill／tryStartGloamSkill／tryStartCinderSkill）；通用資源；投射物；Gloamhunter 區段；Cinderweaver 區段；damageEnemy 增傷（獵印、霜寒、處決、強制暴擊）；hitPlayer 護幕吸收＋灰燼重生；onGloamKill；難度縮放
    sim/GameSim.p2d.test.ts   ★ 29 測試（D-0 kit／build／v3 遷移、D-3 難度、D-1 暮獵人、D-2 燼術師）
    sim/GameSim.test.ts、p2a、p2b、p2c（★ 僅更新 resource／maxResource／noResource／maxResourceBonus 欄位名稱）
    render/GameScene.ts       ★ publishHud 動態 kit；NOTICE_KEYS（noResource／noTarget）；cast 分派；新事件 FX；drawHazardsGround／drawProjectiles；overlay 狀態標記；建構 sim 時傳 difficulty；（下午）preload／registerAtlasFrames／placeActorSprite；worldFxGfx（depth 2000）＋worldPool（per-drawable Graphics，depth=100+order）＋actorSprites；drawWorld 重構為混合 sprite／vector 的 y 排序
    render/sprites.ts         ★ 新：ACTOR_ATLASES（7 張 4×4，cell 256，display px 96–142，錨點同 atlas.json）、atlasUrl／classAtlas／enemyAtlas、facingRow、frameName、playerFrame、enemyFrame
    render/sprites.test.ts    ★ 新：4 測試（atlas 定義、面向→列、frame 選擇、asset URL 與 itemArtUrl 白名單）
    render/drawActors.ts, ArenaArt.ts, geo.ts（未改；drawActors 仍為 fallback 向量）
    render/palette.ts         ★ 新增 teal／thorn／poison／frost／ember／smoke 色票
    audio/Sfx.ts, input/KeyboardInput.ts, bridge.ts, GameApp.ts, shared/iso.ts（未改）
  styles/global.css           ★ 角色選擇／建立、basic 技能卡、HUD 職業強調色與資源球配色、forced-colors／reduced-motion
  ui/
    CharacterSelectDialog.tsx ★ 新（slots／create、巢狀覆蓋與刪除確認）；（下午）職業卡片 `char-class__crest`（classCrestUrl）
    Hud.tsx                   ★ 動態 kit；（下午）左上職業徽記改 `<img class-mark--crest>`（classCrestUrl，onError 隱藏）
    BuildDialog.tsx           ★ 動態 kit；（下午）3 個分頁鈕加 `tab-btn__icon`（skills／talents／attributes）
    StartDialog.tsx           （文字由 locale 更新）
    PauseDialog.tsx           ★ 切換角色按鈕
    SavePanel.tsx             ★ 摘要加入名字與職業
    InventoryDialog.tsx       ★ summary.maxResource；（下午）改用 `ItemIcon`（baseId）、wallet chip 加 `legendaryEssence` 圖示
    ItemTooltip.tsx           ★（下午）表頭加 `tip__art`（52px，有 art 才顯示）＋`tip__head-text` 包裹
    icons.tsx                 ★（下午）新增 `ItemIcon`（itemArtUrl → img，失敗 fallback `ItemGlyph`）
    Modal／SettingsControls／DeathDialog／SavePanel（其餘未改）
scripts/process-p2d-art.ps1   ★ P2D 美術後製腳本（--gl／--ci／--portraits／--diag）
scripts/process-incoming-art.ps1 ★ 新：Missing Art Pack 後製腳本（--sprites／--npc／--boss／--icons／--vfx／--ui／--maps／--all）
public/assets/art/            ★ 2 立繪＋12 技能圖示；（下午）+ sprites/（8 PNG＋atlas.json）、npc/（4）、boss/（3）、items/（8）、vfx/（2）、ui/（14）、maps/（16）
art/raw/                      ★ 56 張原圖未改（下午僅讀取 B1_BELLWARDEN.png 產出 bellwarden-p1.png）
art/incoming/                 ★（下午）31 PNG＋notes.md＋MANIFEST.json（原圖未改）＋README.md（已更新狀態）
```

**D-4 新增／修改（2026-12-23）**

```
src/
  content/hub.ts              ★ 新：HubNpcDef／HUB_NPCS（座標百分比）、BountyDef／BOUNTIES(3)、ShopBlueprint／SHOP_BLUEPRINTS(8)、
                                 REFINE_MAX_LEVEL=5／REFINE_DAMAGE_PER_LEVEL=1.5／REFINE_ARMOR_PER_LEVEL=2、SHOP_RESTOCK_COST=25、
                                 STASH_CAPACITY=40、CODEX_MONSTERS(5)／CODEX_STORY(3)、RESPEC_FREE_COUNT=3／RESPEC_GOLD_STEP=50
  content/build.ts            ★ respecBuild 改為退還「未投入＋已投入」全部點數（修正升級點數遺失；既有測試仍過）
  content/locales/{zh-TW,en}.ts ★ 新增 hub.*（約 120 key）、inv.refineBonus、pause.returnHub；更新 app.prototypeTag／start.footnote／char.start／build.respecHint
  game/sim/hub.ts             ★ 新：ZoneId／normalizeZoneId、HubState／createDefaultHubState／normalizeHubState、discoverCodex／ownedLegendaryIds、
                                 acceptBounty／applyBountyEvent／claimBounty／currentBounty／nextBounty、rollShopStock／buyShopOffer／restockShop、
                                 refineCost／refineItem、depositToStash／withdrawFromStash、respecGoldCost／freeRespecsLeft／hasRespecTarget／respecAtElowen
  game/sim/hub.test.ts        ★ 新：17 測試（v4 遷移／roundtrip／正規化、商店、淬煉與屬性、倉庫、圖鑑、重置、委託輪替）
  game/sim/items.ts           ★ ItemStatLine.source 加 'upgrade'；upgradeBonusLines；itemStatLines 計入淬煉加成
  game/save/saveStore.ts      ★ SAVE_VERSION=4；SaveData／SaveParts 加 zoneId＋hub；makeSaveData／migrateSave 預設與正規化
  game/bridge.ts              ★ GameBridge 加 restAtHub()
  game/render/GameScene.ts    ★ update：inHub → active=false／frozen=true；onPointerDown 忽略 hub；restAtHub()；enemy-died→codexDiscoverAction('monsters',kind)；
                                 loot-pickup 傳奇→codexDiscoverAction('legendaries',id)
  app/store.ts                ★ UiState 加 zoneId／hub；markHubArrival；setZoneAction（進出樞紐 requestSaveNow）；questEventAction 整合 applyBountyEvent；
                                 codexDiscoverAction、acceptBountyAction、claimBountyAction、buyShopOfferAction、restockShopAction、refineItemAction、
                                 depositStashAction、withdrawStashAction、respecAtElowenAction；currentSaveData／applySaveData／clear／create／legacy 遷移帶 zoneId＋hub；
                                 移除 respecBuildAction
  app/format.ts               ★ itemName 附加 ` +N`（淬煉等級）
  app/App.tsx                 ★ zoneId==='hub' → HubView（不渲染 Hud）；handleReturnHub → PauseDialog.onReturnHub（非 hub 才傳）；標題文案更新
  ui/HubView.tsx              ★ 新：樞紐 DOM 場景（背景 map-ch1-hub、4 NPC 站點按鈕、身分列／錢包／背包・技能・暫停、底部傳送門與提示、HubDialog host）
  ui/HubDialog.tsx            ★ 新：HubDialog（Modal 殼＋DialogBody＋Mara／Orrin／Pell／Elowen services、HubTabs、WalletRow、ItemRowBody）
  ui/PauseDialog.tsx          ★ onReturnHub 按鈕（返回灰燼堡）
  ui/BuildDialog.tsx          ★ 移除 respecBuild 按鈕與 handler；天賦分頁只留 build.respecHint 文字
  ui/ItemTooltip.tsx          ★ 新增 upgradeLines → 「淬煉 +N」區塊
  styles/global.css           ★ 新增 .hub／.hub__top／.hub-npc／.hub__foot／.modal--hub-npc／.hub-dlg／.hub-card／.hub-tabs／.hub-wallet／.shop／.stash／.codex 等＋響應式／reduced-motion／forced-colors
```

### 1.4 關鍵數值（單一真實來源）

- **職業（`content/classes/*.ts`）**：`CLASS_KITS[id]`；`IRONBOUND_KIT`（`IRONBOUND_SKILLS`=`SKILL_DEFS`、`IRONBOUND_VARIANTS`=`VARIANTS` 24、`IRONBOUND_TALENTS`=`TALENTS` 20）；`GLOAMHUNTER_KIT`（6 技能、24 變體、20 天賦）；`CINDERWEAVER_KIT`（5 技能、20 變體、20 天賦）。
- **資源（`kit.resource`）**：誓火 100／起始 40／decayDelay 4／decay 2／hurtGain 6；專注 100／起始 60／regen 6／outOfCombat +6 after 3s；燼能 100／起始 50／regen 2／outOfCombat +6 after 3s。
- **基本攻擊（`kit.basic`）**：鐵誓斬 melee 18（cone 112°、range 2.05、hitAt 0.12、endAt 0.38、+10 資源）；暮弩射擊 projectile 16（range 7.6、speed 20、radius 0.26、+5 專注）；燼火彈 projectile 15（range 8.2、speed 16、radius 0.3、+6 燼能、+1 引燃）。
- **傷害公式（`GameSim.damageEnemy`）**：`base × 通用增傷 (mods.damageMult／skillDamageMult／basicDamageMult) × 情境倍率`；情境＝嘲諷易傷（Ironbound）、處決（`executePct`，非 DoT、目標 <35% 血）、**獵印**（Gloamhunter、非 `markExplode`：`×(1 + 0.25 + fx.markBonus + tn.markDamagePct)`，<35% 血再乘 `1 + fx.markExecuteBonus`）、**霜寒／凍結增幅**（Cinderweaver：`×(1 + fx.novaFrostbite + tn.frostAmp + (frozen ? tn.shatter : 0) + (tn.winterBreath ? 0.25 : 0))`）；暴擊 `critChance`（上限 75%）× `critMult`（1.6 + 裝備 + 靈巧）；`forceCrit`（影躍／潛行專精）強制暴擊且可加 `critMultBonus`；獵印目標＋`tn.thornCapstone` 暴擊倍率再 +0.4；暴擊後才 `max(1, round)`。
- **冷卻／消耗（`getSkillCooldownTotal`／`getSkillCost`）**：基礎值在技能 def；變體加減在 `fxNum(...)`；天賦：`unbrokenCapstone -2s`、`ghostForm` 暮幕 -2s、`eternalFlame` 引燃 -1.5s、`winterDomain` 霜幕新星 -2s；全部 `max(1, cd)`／`max(0, cost)`。
- **毒（`updateEnemy`）**：每 0.5 秒 `5 × 層數 × (1 + fx.flaskPoisonMult + tn.poisonDamagePct) × damageMult × skillDamageMult`，不可暴擊；層數上限 5、持續 4.5 秒（每次疊加刷新）。
- **凍結**：`applyFreeze` 設定 `frozenTimer`＋`stunEnemy(duration)`（期間 `state='stunned'`）；`tn.freezeSpread` 使 2.4 格內其他敵人霜寒 2.5 秒（減速 0.55）。
- **灰燼護幕**：吸收量 `round(45 × (1 + fx.wardShieldMult + tn.wardShieldPct))`；灼燒 `8 × (1 + fx.wardAuraMult) × damageMult × skillDamageMult`／0.5 秒；爆裂 `(15 + 吸收量 × 0.5) × damageMult × skillDamageMult`、半徑 2.4。
- **改平衡**：改 `content/classes/*.ts` 或 `content/difficulty.ts` 並同步 `GameSim.p2d.test.ts` 期望值。
- **D-4 樞紐數值（`src/content/hub.ts`／`src/game/sim/hub.ts`）**：委託 `bounty.clear` 12 擊殺 → 35 金幣＋60 經驗；`bounty.waves` 2 波次 → 45 金幣＋80 經驗＋燼塵 ×2；`bounty.chest` 2 寶箱 → 30 金幣＋50 經驗＋碎片 ×1；每次回報後 `claimedCount++` 輪替下一個。商店 8 格藍圖（6 魔法 ilvl 2–4＋2 稀有 ilvl 7–8：`ironSword`／`woodBuckler`／`paddedHauberk`／`scoutBoots`／`emberLantern`／`ironSallet`／`oathkeepersBand`／`cinderCirclet`），價格 `buyPrice = 3 × sellPrice`；更新貨物 25 金幣。淬煉 `refineCost = { gold: max(10, round(base.price × (0.3 + 0.2 × next))), emberDust: next }`、`next = upgradeLevel + 1`、上限 +5；每級加成：基底有傷害% 隱含屬性者每個 +1.5、其餘 +2 護甲。倉庫 40 件；重置配點：前 3 次免費，第 4 次 50、之後每次 +50 金幣（`respecGoldCost(used) = used < 3 ? 0 : 50 × (used - 2)`）；圖鑑怪物 5／傳奇 6／故事 3。
- **音訊（D-6 已接入）**：65 檔＝配樂 7（`music_title`／`music_hub`／`music_ch1_explore`／`music_boss_bellwarden` 150–170 s、`music_ch1_chapel` 150 s、`music_ch1_boss_p3` 110 s、`music_victory` 70 s 單次）＋環境 3（`amb_hub_embers`／`amb_ch1_wind`／`amb_ch1_chapel`，40 s loop）＋音效 55（0.09–3.40 s WAV：技能 11／Boss・新敵人 6／樞紐・UI 13／既有 25 事件）。`SfxName` 55 個 camelCase ↔ `sfx_<snake_case>.wav`（`footstep1`→`sfx_footstep_1.wav`）；`src/game/audio/Sfx.ts::sfxFileName`。`SFX` 匯流排 = 0.55 × master × sfx（`enabled=false` 為 0）；音樂匯流排 = master × music；環境再 ×0.7。`SEAM_FADE_SECONDS = 0.006`（僅 `music_boss_bellwarden`／`music_ch1_chapel`）；其餘 loop 直接 `loop=true`；`music_victory` `loop=false`。並行上限：`SFX` base 0.55、UI trim 0.62–0.8、腳步 0.58、`bossSlam`／`bossPhase` 1.05。全部音效峰值 −3.00 dBFS；配樂 −15 LUFS、環境 −22 LUFS（交付方 loudnorm 數據）。
- **第一章（D-5）數值（`src/content/chapter.ts`／`src/game/sim/GameSim.ts`）**：波次表——`ch1-a`：W1 空殼奴×4＋棘犬×2；W2 空殼奴×3＋棘犬×3＋屍鴉×2；W3 空殼奴×4＋棘犬×3＋屍鴉×3＋墓縛騎士×1。`ch1-b`：W1 屍鴉×4＋棘犬×2；W2 空殼奴×4＋墓縛騎士×2；W3 屍鴉×4＋棘犬×3＋墓縛騎士×2。`ch1-boss`：鳴鐘守×1（+P3 屍鴉×2）。波次間隔 `CHAPTER_INTERMISSION = 2.2 s`；`zone-clear` 後 1.7 s 自動切下一區。`BELLWARDEN`：hp 1250（`ENEMIES.bellwarden.hp`）、速 1.8／2.15／2.65、攻擊冷卻 2.3／1.8／1.4、階段門檻 0.66／0.33、轉階段硬直 1.05 s、`p3Adds` 屍鴉×2；`slam` 2.3 半徑 1.0 s 24 傷擊退 1.3；`volley` 三圈（間隔 1.9、半徑 1.9、1.05 s+外圈延遲 0.16、20 傷、擊退 0.9）；`nova` 半徑 4.15、1.3 s、28 傷擊退 1.7；`hazards` 半徑 1.6、12 傷、預警 0.9 s、間隔 [0, 5.6, 4.1]、點 (9.2,10.2)／(22.8,10.2)／(16,15.6)（P2 用前 2 個、P3 用 3 個）。`CHAPTER_CLEAR_REWARD`：gp 150、xp 260、燼塵 6、碎片 2、物品 ilvl 8（首次稀有、重溫魔法；背包滿折 100 金幣）；乘難度 `rewardMult`。任務：`q.ch1.enter` 30g+40xp；`q.ch1.briar` 35g+50xp+燼塵 1；`q.ch1.chapel` 40g+60xp；`q.ch1.bellwarden` 120g+180xp+碎片 1。擊殺 XP：棘犬 20、屍鴉 18、鳴鐘守 160（Boss 不掉地面戰利品，獎勵由結算直接發）。

---

## 2. 執行、測試與除錯

### 2.1 指令

```bash
cd C:\Users\David-L14\Desktop\opencode_project\Project06
npm install
npm run dev        # http://127.0.0.1:5173（vite，strictPort）
npm run typecheck
npm test           # vitest run（162 tests / 12 files）
npm run build      # tsc --noEmit && vite build → dist/
npm run preview    # http://127.0.0.1:4173（-- --host 127.0.0.1 --port 4173 --strictPort）
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-p2d-art.ps1 --gl --ci --portraits   # 重產 P2D 美術
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-incoming-art.ps1 --all            # 重產 Missing Art Pack 後製（可改用 --sprites／--npc／--boss／--icons／--vfx／--ui／--maps；勿用 & 呼叫）
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-audio.ps1                         # D-6：art/incoming/audio → public/assets/audio（65 檔，SHA-256 自檢；可加 -CheckOnly）
git status -sb && git log --oneline -3          # 發布 repo 狀態（main 追蹤 origin/main）
git add -A && git commit -m "..." && git push   # push main → GitHub Actions 自動 build 並部署 GitHub Pages（約 1 分鐘）
gh run list --repo davidlee-JoJo/duskhollow --limit 3                 # 查看部署 run
gh run watch <run-id> --repo davidlee-JoJo/duskhollow --exit-status   # 等待部署完成
```

> **發布**：公開 repo <https://github.com/davidlee-JoJo/duskhollow>、試玩站 <https://davidlee-jojo.github.io/duskhollow/>（`.github/workflows/deploy.yml`，`workflow_dispatch` 可手動觸發）。`gh` 已登入 `davidlee-JoJo`（scopes：`repo`／`workflow`／`gist`／`read:org`；**無 `delete_repo`**）。若 `git push` 出現 PowerShell 把 stderr 當紅字的假錯誤，看最後一行是否 `… -> main` 即可；或 `cmd /c "git push"`。

> dev server（port 5173，`npm run dev -- --host 127.0.0.1`）在 2026-12-24 交接時仍有 Vite 進程在跑（HTTP 200；原背景 shell 已結束，子進程仍在監聽）；若下個 session 沒有回應，先確認／重啟即可。`npm run preview`（port 4173）前輪測試後已關閉。**注意**：前一天的舊 dev server 曾出現 HMR 未更新 `PauseDialog.tsx`（瀏覽器仍載入舊版模組）→ 若編輯後畫面沒更新，先重啟 dev server 並整頁重載（`ignoreCache: true`）；編輯原始碼或後製圖檔會觸發 HMR／重新載入，模態視窗會關閉屬正常；sprite atlas 有記憶體快取，重產 sprites 後請整頁重載。Build 請用 `cmd /c "npm run build"` 取得可靠 exit code（PowerShell 直接跑會把 Vite chunk 警告當紅字）。

### 2.2 已驗證結果（2026-12-24，D-6＋GitHub Pages 發布＋HUD dock 改版後）

| 驗證 | 結果（2026-12-24；D-5／D-6＋發布最終） |
|---|---|
| GitHub Pages 部署（2026-12-23～24） | 公開 repo `davidlee-JoJo/duskhollow`（`main`）＋`.github/workflows/deploy.yml`；workflow 實跑 **success**（`51276441542` 首次部署、`51279239935` HUD dock 改版後重新部署，約 45–52 s）；Pages `build_type=workflow`、HTTPS；線上站 `https://davidlee-jojo.github.io/duskhollow/` index 200、JS 200（2,329,474 B）、`assets/audio/sfx_hit.wav`／`music_hub.ogg`／`assets/art/maps/map-ch1-a.jpg`／`boss/bellwarden-p1.png`／`sprites/briarhound.png` 全部 200；HUD 改版後線上 CSS（`index-B8lrkoZt.css`）確認含 `margin:auto auto 0` 與 `--orb-size:clamp(84px…)`；**production 站 in-app browser 實測**：標題→開始→角色選擇（3 空槽）→建立角色（「立下誓約，前往灰燼堡」）→灰燼堡（4 NPC 按鈕、兩個傳送門可按、`.hub img` 載入、console 無 error／warning；無 `window.__duskhollow` dev hook） |
| 敏感位址清理與 repo 歷史（2026-12-24） | `art/incoming/audio/README.md` 第 19 行內部端點改為「（內部端點位址已移除）」；`git grep` 全歷史 0 命中（本機 `git gc --prune=now`）；舊 commit（含位址）曾存在於公開 repo → 已改寫為單一乾淨 commit `72ce9c4`、舊 repo 改名 `duskhollow-archive` 並設 **Private**＋刪 Pages（舊 raw URL 404），新 `duskhollow` 重新建立＋Pages 啟用＋推送；`raw.githubusercontent.com/davidlee-JoJo/duskhollow/main/art/incoming/audio/README.md` 已無位址且含紅字樣；`git show-ref` 僅 `main`／`origin/main` 指向新歷史；目前 commit：`6ed8db8`（UI）→ 本交接 commit |
| HUD 底部 dock 改版（2026-12-24，dev in-app browser 912×686 實測） | `.hud__bottom` bottom 439→**656**（視窗高 686）、top 287→**521**；`.xp-wrap` top 287→**521**；`.skillbar` top 313→**544**（bottom 613）；`.orb` top 343→**570**（h 97→86、bottom 656）；`.belt` top 401→**621**（h 39→35）；`.hud__hint` 660→662–678；截圖確認主畫面（角色／敵人／地面）視野大幅提升、XP／技能／藥水／生命／資源球全部貼底可讀、無重疊；console 無 error／warning |
| `npm run typecheck` | 通過 |
| `npm test` | **162／162 通過（12 檔；約 1.1s）**：D-4 以前 144（`hub.test.ts` 17、`GameSim.p2d.test.ts` 29、`sprites.test.ts` 4 等）＋ **`src/game/sim/ch1.test.ts` 9**（章節 zone／存檔加值遷移／三張競技場可走性、`ch1-a`、`ch1-b` 波次與 `zone-clear`、Boss 生成／預警／打擊／3 階段／P3 增援／擊敗、棘犬・屍鴉攻擊、章節任務 match 過濾、通關獎勵確定性與首次／重溫稀有度）＋ **`src/game/audio/audio.test.ts` 6**（55 事件與檔名映射、65 檔在位、Node no-op 與音量 clamp、7 配樂／3 環境規格、熱接縫僅 boss／chapel、`musicSceneFor` 路由、舊設定遷移）；`p2c.test.ts` 任務數更新 5→9 |
| `npm run build` | 通過（`cmd /c "npm run build"` exit 0）；`dist/index.html` 0.75 kB、**CSS 70.46 kB（gzip 15.17 kB；HUD 改版後檔名 `index-B8lrkoZt.css`）、JS 2,329.47 kB（gzip 638.64 kB；`index-DBvSiIW9.js`）**；Vite chunk > 2200 kB 警告為 Phaser 本體（非錯誤） |
| D-5 第一章（dev in-app browser 實測，2026-12-23） | 舊 v4 存檔（無 `chapter`）載入→`chapter{ch1Cleared:false,ch1Clears:0}`、樞紐 gate「第一章：泣松林 · 泣松林 → 沉鐘禮拜堂 → 鳴鐘守」可按→`ch1-a`（simZone、5 障礙、6 敵人、HUD「泣松林 第 1／3 波」、`q.ch1.enter` 完成）；三波擊殺→`zone-clear`→1.7 s 後 `ch1-b`（6 障礙、`q.ch1.chapel` 完成）→三波→`ch1-boss`（鳴鐘守 1250 HP、DOM boss bar 立繪 p1／p2／p3、`boss-telegraph` 字幕「鳴鐘守高舉鐘槌——離開地面裂紋！」、slam 命中 140→116、66%→p2、33%→p3＋2 屍鴉）→擊敗→結算 dialog（150 金幣／260 經驗／燼塵 6／碎片 2／稀有「霜霧的 旅人護符」、首次通關、等級提升）→返回灰燼堡（gate「已淨化 · 可重溫」）；重溫再清一次顯示「重溫 · 已通關 2 次」；IndexedDB `slot1` `version:4`、`zoneId:'hub'`、`chapter{ch1Cleared:true,ch1Clears:2}`、`chapterClear` 未持久化；console 無 error／warning |
| D-6 音訊（dev in-app browser 實測，2026-12-23） | 解鎖前 `sfxLoaded 0／musicTracksLoaded 0`（autoplay policy）；開始→載入後 `sfxLoaded 55`、`sfxFailed []`；音樂場景 `title→hub→ch1-a→ch1-b→ch1-boss→ch1-boss-p3→victory→hub` 逐一載入（`musicTracksLoaded` 2→3→4→5；實際用到 `music_title`、`music_hub`、`amb_hub_embers`、`music_boss_bellwarden`、`music_ch1_boss_p3`、`music_victory` 等）；`music_boss_bellwarden`／`music_ch1_chapel` 熱接縫走 6 ms ramp 管線；暫停選單三滑桿（Label 主音量／音效音量／音樂與環境音量）拖動 60／100／35 → localStorage 同步、重整後保留（`migrateSettings` 舊資料補 100）；`sound` 開關保留為總靜音；腳步、`boss-strike`、`boss-phase`、`zone-clear` 等事件掛鉤經程式碼與 console 無錯驗證；**未經人耳試聽** |
| Lighthouse（dev、灰燼堡樞紐畫面，D-6 後重跑） | **Accessibility 100、Best Practices 100、SEO 100**（failures: 0；D-5 新增 boss bar `role="progressbar"`、字幕 `role="status"`、結算 dialog、D-6 三條 `<label>`＋`<input type=range>` 音量滑桿均通過） |
| Lighthouse（dev、灰燼堡樞紐畫面） | **Accessibility 100、Best Practices 100、SEO 100**（failures: 0；修掉初版的 `aria-prohibited-attr`（span `aria-label`）與 `label-content-name-mismatch`（NPC／按鈕 `aria-label` 未含可見文字）） |
| 瀏覽器實測（dev in-app browser，D-4） | 見 §2.3「D-4 實測」；console 無 error／warning |
| 存檔實測（IndexedDB） | 舊 v3 存檔（Emberly）載入→自動遷移；操作後 `slot1` 為 `version: 4`、`zoneId: 'hub'`、`hub.{stash,codex,respecUsed,shopRestock,shopPurchased,bounty}` 齊全；重整後還原（Lv 3、金幣 1、`bounty.activeId='bounty.waves'`、`respecUsed: 1`、`shopPurchased:['0-0']`、圖鑑 `monsters:['thrall']`／`story:['oath','cinderhold','bell']`、背包含魔法 `ironSword`） |
| 視覺 QA（`visual-qa` 子代理，D-4） | 5 張截圖（樞紐全景／瑪拉／奧林／老佩爾倉庫／老佩爾圖鑑）：樞紐、瑪拉、圖鑑 PASS；奧林／倉庫 WARN（清單底部裁切為可捲、移除「骨架」工程字樣、空白比例）→ 已調：副標改「第一章 · 餘燼將熄」、提示縮短、倉庫提示改情境文案、`.hub-panel` 最小高度移除、灰字對比提高；重截確認頂部按鈕單列、提示不孤字 |
| 音訊包收件驗證（2026-12-23，`DUSKHOLLOW_Audio_Pack.zip`；已於 D-6 接入，見上列） | **65/65 音訊通過**：zip 解壓（暫存）與 `art/incoming/audio/` 逐檔 SHA-256 67/67 相同、0 缺 0 多；`MANIFEST.json` 65 筆與磁碟檔名一致。Node 解析：55 WAV 全部 PCM 16-bit／48 kHz／單聲道、峰值 −3.00 dBFS、0 削波、時長 0.09–3.40 s、最大開頭靜音 11.38 ms、DC ≤ −121 dBFS、RMS −25.3～−13.2 dBFS；10 OGG 全部 Vorbis 48 kHz 立體聲（Node 頁掃描完整、無 trailing bytes），Chromium `decodeAudioData` 全部成功、時長 150／150／170／150／150／110／70 s＋40 s×3、樣本峰值 −1.16～−3.11／−8.42～−9.09 dBFS。**未接入**（無 `public/assets/audio/`、`Sfx.ts` 未改）；未經人耳試聽；詳 `ART_ASSETS.md` §5 |
| 前輪基線（2026-12-21 下午，保留紀錄） | 127／127（9 檔）；build CSS 54.18 kB／gzip 12.05 kB、JS 2,237.80 kB／gzip 613.64 kB；production preview 無 dev hook、無 console error；Lighthouse（production 標題）100／100／100；`process-incoming-art.ps1 --all` 自檢通過；視覺 QA 31 張＋切片（`ART_ASSETS.md` §3.3） |

### 2.3 本輪瀏覽器實測（dev）

- 標題（新文案）→「開始遊戲」→ 角色選擇（3 格空存檔）→ 建立角色：選暮獵人、名字 Vesper、難度守誓者 → 進入遊戲：`sim.kit.id='gloamhunter'`、`difficulty='oathkeeper'`、HUD 顯示「暮獵人 / Vesper · GLOAMHUNTER / 等級 1」、資源球「專注」、4 槽 `piercingShot／fanOfThorns／huntersMark／riftVolley`，技能圖示全部載入（`naturalWidth>0`）。
- 重新載入頁面 → IndexedDB 還原：角色選擇格 1 顯示 Vesper（暮獵人 Lv 1）、載入後 `sim` 還原職業與難度；`indexedDB('duskhollow-saves') slot1` 為 `version: 3`、`build.classId`、`character`。
- K 面板（暮獵人）：標題「技能、誓約與天賦 · 暮獵人」、立繪 `key-class-gloamhunter.jpg` 載入、卡片 7 張（暮弩射擊基本攻擊＋6 技能）、裝載下拉僅列職業技能；升級穿霧箭×2（Lv3、技能點 6→4）並選 3 級變體「裂霧」（4 級變體停用）；天賦分頁「霧行者／棘牙」各 10 節點，投入「霧步」；屬性分頁 4 屬性；關閉後 `sim.mods.variantFx.pierceDamageMult=0.25`、`talentStats.dodgeRechargePct=0.12`、`getDodgeRechargeTotal()` 1.5→1.32。
- Esc 暫停（存檔摘要含名字與職業）→「切換角色」→ 角色選擇（暫停關閉）→ 存檔格 2「在此建立角色」→ 建立燼術師 Emberly（行者）→ HUD 顯示「燼術師 / Emberly · CINDERWEAVER」、資源球「燼能 50 / 100」、4 槽 `kindle／frostveilNova／ashenWard／meteorSigil` 圖示全載入；再次開 K 面板：卡片 6 張（燼火彈基本攻擊＋5 技能）、天賦「燼心／霜幕」各 10 節點、摘要「燼能上限 100」；面板開啟時焦點在分頁鈕、`scrollTop=0`。
- 覆蓋／取消確認：對已填的存檔格按「重新建立」→ 巢狀確認框「覆蓋存檔格 2？」；取消後角色選擇仍開著（驗證 portal＋stopPropagation）。
- 手動以 dev hook `sim.step()` 驅動燼術師施放引燃擊殺 2 名空殼奴，等 GameScene 幀處理事件後：store `kills=2`、`quests['q.firstBlood'].progress=2`、`build.xp=28`、HUD 資源更新，console 無錯誤（驗證新事件→FX／store 管線）。
- 語言切換：標題切 English → 標題／角色選擇（"Choose Your Oath"、slot 英文摘要）即時更新，切回繁中正常。
- 美術 QA：12 張技能圖示與 2 張立繪由 `visual-qa` 子代理逐張檢查（結論見 `docs/ART_ASSETS.md`）。

> **本輪環境現象**：in-app browser 分頁在背景時 rAF 被節流到約 1 fps（`sim.time` 2 秒只前進 0.03s），無法用真實時間連續操作角色。因此模擬行為以 29 個 Vitest 測試＋dev hook 手動 `sim.step(FrameInput)` 驗證；DOM 流程以 `.click()`／`dispatchEvent` 驗證。下輪若遇到同樣狀況，可先確認 `document.hasFocus()` 或改在可前景顯示的環境重測即時手感。

**下午追加：Missing Art Pack 導入後實測（dev 5173）**

- 127.0.0.1 來源（已有 Emberly 燼術師存檔）：重新載入 → 載入 slot1 → 手動 `s.autoWaves=true; s.waveTimer=0.01` 後 `s.step()` 約 420–900 幀把 4 隻空殼奴拉到玩家附近 → 等 GameScene 幀後截圖：燼術師與空殼奴皆以新 atlas sprite 顯示（面向、走動 frame、腳底影子、血條、受擊／凍結 tint 正常；修正去背參數後再截圖，腳下無灰色方塊）。HUD 左上職業徽記 `crest-cinderweaver.png`（256×256）載入。
- `localhost:5173` 來源（獨立 IndexedDB；原 Ironbound 自動存檔）：用 dev 頁面把「自製 v3 測試存檔 JSON（8 件新基底在背包 x=0..8、5 件穿在裝備槽、gold 1234、materials 含 legendaryEssence 1、character Aesther Ironbound）」包成 `File`，以 `DataTransfer` 指派給 SavePanel 隱藏 `<input type=file>` 並 dispatch `change` → 匯入成功（`save-live`／state 同步；存檔面板關閉）。開背包：**13 張 `img.item-icon` 全載入（naturalWidth=256）**（8 背包＋5 裝備；其餘 8 個 SVG 是 RarityMark 不是 fallback）、wallet  chips 顯示「傳奇精華 1」小圖示；點選物品 → 右側詳情表頭 `tip__art`（oathkeepersBand.png）載入。關背包後手動 `s.step()` 28 幀向 (0.707,0.707) 移動 1.5 格 → 截圖 Ironbound sprite（行走 frame、面向右下、持劍盾）正常；重新載入頁面後角色選擇格顯示 Aesther 並可載入還原。
- BuildDialog（K）：3 個分頁 `tab-skills/talents/attributes.png` 均 `naturalWidth=128`；截圖可見交叉劍／荊棘環／四芒星圖示。
- 以 `new Image()` 逐一載入 24 個新後製路徑（items 8、crests 2、tab 1、npc 4、boss 3、vfx 2、maps ch1 4）：全部成功、無 console error。
- 注意：127.0.0.1 與 localhost 是不同 origin（各自 IndexedDB）；本輪測試在 localhost 的 slot1 留了「Aesther（Ironbound、1234 金幣、含新物品）」測試存檔、在 127.0.0.1 的 slot1 留了 Emberly 自動存檔（皆為開發瀏覽器資料，非專案檔）。

**D-4 實測（2026-12-23，dev 5173，127.0.0.1 的 slot1 原為前輪 v3 Emberly 存檔）**

- 重啟新鮮 dev server 後整頁重載 → 開始 → 載入 slot1（v3）→ 自動遷移 v4，直接落在**灰燼堡**（`state.zoneId === 'hub'`、`.hub` 存在、`.hud` 不存在）；4 位 NPC 圖 `naturalWidth = 384`，樞紐頂部「燼術師／EMBERLY · CINDERWEAVER／等級 1」、金幣 0。
- **瑪拉**：對話框標題「瑪拉」、問候語、頭像 384；預設 `data-autofocus` 在「接受委託」；接受後 `hub.bounty = {activeId:'bounty.clear',progress:0,completed:false,claimedCount:0}`、announce「已接受委託：清剿試煉場」、Mara 徽章消失（進行中）；誓約紀錄 5 筆（初試鋒芒 2/8、塵歸於塵／堅守陣線「尚未解鎖」等）。
- **奧林**：購買分頁 8 格貨架（鋒利 鐵誓長劍 69◆／木鐵圓盾 60◆…誓約的守誓者指環 330◆／灰燼的餘燼冠冕 360◆）、右側 `ItemTooltipContent`（名稱／基底屬性／詞綴／售價／拆解）、金幣 0 時購買鍵 disabled＋「金幣不足」；分頁方向鍵 `ArrowRight` 由購買→出售且焦點同步、`aria-labelledby` 同步；出售鐵誓長劍 → 金幣 +10、列數 3→2；淬煉分頁列出背包 2 件（襯墊鎖甲 23 金幣・燼塵 ×1／銅戒 13 金幣・燼塵 ×1），不足時 disabled＋title「金幣不足」。
- **老佩爾**：倉庫分頁 背包 2 件／倉庫 0/40；存入襯墊鎖甲 → 背包 1、stash 1、announce；取出 → 還原；分頁圖示（`tab-inventory`／`tab-codex`）128 載入；圖鑑分頁 怪物 0/5、傳奇 0/6、故事 2/3（承誓者與初火、灰燼堡已解鎖）全為「？？？／尚未發現」或故事卡片。
- **艾洛溫**：生命 140/140・藥水 4/4；焦點在「接受祝禱（免費治療並補滿藥水）」→ 點擊後 `restAtHub` 更新 HUD、announce；重置配點初始 disabled（無已投入點數）＋提示；傳送點「前往灰燼試煉場」、第一章 disabled；已花費 1 技能點＋1 屬性點後再開：按鈕變「重置配點（免費，剩餘 3 次）」→ 點擊後 `respecUsed=1`、`skillPoints` 7→8、`talentPoints` 14、`attributePoints` 3→4、`will` 0、`kindle` 1→1、announce「已重置配點（免費）。」、按鈕再次 disabled、剩餘 2 次。
- **前往試煉場 → 自動存檔**：底部傳送門 → `zoneId='proving'`、`.hub` 消失、`.hud` 出現、`save.lastSavedAt` 更新；重整→載入 slot1 仍在試煉場（zoneId 持久化）。用 dev hook 立刻 `sim.autoWaves=false; sim.waveState='intermission'; sim.waveTimer=999; sim.player.hp` 保持滿血後，`spawnEnemy('thrall') × 12` + `damageEnemy(..., 99999, ...)`；等背景 rAF 幀處理事件後：`hub.bounty = {progress:12,completed:true}`、`codex.monsters=['thrall']`、`q.firstBlood.completed=true`、金幣 +25（任務獎勵）、`level` 1→3、`xp` 61（12×14 XP＋任務 30 XP）。
- **返回灰燼堡**：HUD 暫停鈕 → `.modal--pause` 動作列含「切換角色／返回灰燼堡／重新開始／繼續戰鬥」；點「返回灰燼堡」→ `zoneId='hub'`、`.hub` 回來、`lastSavedAt` 更新、Mara 徽章 `--report`（`!`）；開瑪拉 → 卡片 12/12＋「回報委託」聚焦 → 回報：金幣 35→70、`xp` 61→121、`codex.story` 加入 `bell`、`claimedCount=1`、卡片換成「守住火線」（4 人輪替下一委託）；再按接受 → `activeId='bounty.waves'`、卡片 0/2。
- **購買**：金幣 70 時買第一格「鋒利 鐵誓長劍（69 金幣）」→ 金幣 1、背包加入 `ironSword:magic`、`shopPurchased=['0-0']`、貨架 8→7 且自動選中下一格（木鐵圓盾）、購買鍵 disabled；出售分頁列 3 件。
- **鍵盤／無障礙**：Mara 對話框按 `Escape` 關閉（`dialog[open]` 清空）；`K` 開啟 BuildDialog（天賦分頁已無重置按鈕）、`Escape` 關閉；`I` 開啟 `dialog.inv-drawer`（`open=true`、z-index 60、3 格物品、顯示「金幣 1 … 傳奇精華 0」）、`Escape` 關閉；暫停選單切 English → 樞紐標題／提示／NPC 無障礙名稱／傳送門與 Old Pell 對話框全英文、標題 update；切回繁中正常。
- **IndexedDB**：直接讀 `duskhollow-saves` `slot1`：`version: 4`、`zoneId: 'hub'`、`hub` 六個欄位齊全（見 §2.2）。
- **視覺 QA**：截圖 5 張交 `visual-qa`（樞紐全景、瑪拉、奧林購買、老佩爾倉庫、老佩爾圖鑑），結論見 §2.2；依建議微調後 Lighthouse 重跑 **100／100／100**（0 failures；修正 `span.gold-chip[aria-label]`、NPC／按鈕 aria-label 與可見文字不一致、`hub-wallet` 缺 `role="group"`）。

**D-5／D-6 實測（2026-12-23，dev 5173，127.0.0.1 的 slot1 Emberly 舊 v4 存檔）**

- 舊 v4 存檔無 `chapter` 欄位 → 載入自動補 `{ch1Cleared:false,ch1Clears:0}`；樞紐底部兩個傳送門皆可按（第一章：泣松林）。
- 點第一章 → `zoneId='ch1-a'`、`sim.zoneId='ch1-a'`、`sim.arena.obstacles.length=5`、HUD 波次列「泣松林 第 1／3 波 · 擊殺 0」、橫幅「第 1／3 波」、章節任務「已完成 1／4」（`q.ch1.enter` 完成）；地圖底板為 `maps/map-ch1-a.jpg`（`chapter-map-ch1-a` 紋理）＋深色遮罩 0.34。
- 後續以 dev hook 設 `sim.player.iframes=1e9` 並直接 `sim.damageEnemy(...)` 清波：W1（空殼奴×4＋棘犬×2）→ 間隔 2.2 s → W2（空殼奴×3＋棘犬×3＋屍鴉×2）→ W3（空殼奴×4＋棘犬×3＋屍鴉×3＋墓縛騎士×1）→ 橫幅「區域淨化：泣松林」、HUD「泣松林 已淨化」、`q.ch1.briar` 3/3 完成 → 1.7 s 後自動進 `ch1-b`（`q.ch1.chapel` 完成、橫幅「任務完成：沉默的禮拜堂」）。
- `ch1-b`：`maps/map-ch1-b.jpg` 作冷色遮罩（`0x0a1220`、alpha 0.44）氛圍底圖＋6 障礙（4 柱＋2 火盆）；W1 屍鴉×4＋棘犬×2、W2 空殼奴×4＋墓縛騎士×2、W3 屍鴉×4＋棘犬×3＋墓縛騎士×2；清完 →「區域淨化：沉鐘禮拜堂」→ 1.7 s 後 `ch1-boss`。
- `ch1-boss`：`maps/map-ch1-boss.jpg`＋0.30 遮罩；1.8 s 後 Boss 生成（`hp 1250`、`boss.state='spawn'` 0.9 s）；HUD 波次列「鳴鐘塔 首領戰」、DOM boss bar「鳴鐘守 THE BELLWARDEN · 第 1 階段」＋`boss/bellwarden-p1.png`；將玩家移至 Boss 下方 3.4 格、`boss.cooldown=0` → 預警 `slam`（半徑 2.3、剩 0.9 s）、字幕「鳴鐘守高舉鐘槌——離開地面裂紋！」、地面紅圈＋中心十字；命中玩家 140→116。Boss 血量 1250→800（66% 以下）→ 第 2 階段（立繪 p2、字幕「鐘體出現裂痕……」）、→350（33% 以下）→ 第 3 階段（立繪 p3、字幕「裂鐘長鳴——最終階段！」、2 隻屍鴉、音樂場景切 `ch1-boss-p3`）。擊殺 → `ChapterClearDialog`：CHAPTER I COMPLETE／鳴鐘止息／獎勵 150 金幣・260 經驗・燼塵 ×6・碎片 ×2・稀有「霜霧的 旅人護符」／首次通關・已通關 1 次／等級提升至 Lv 9；`chapter {ch1Cleared:true,ch1Clears:1}`、`codex.story ['oath','cinderhold','bell']`、金幣 373→643、背包 +1；音樂場景 `victory`（`music_victory` 載入）。按「返回灰燼堡」→ `zoneId='hub'`、`.hub` 回來、gate 顯示「已淨化 · 可重溫」、音樂場景 `hub`（`music_hub`＋`amb_hub_embers` 載入）。重溫再清一次：`ch1Clears:2`、結算顯示「重溫 · 已通關 2 次」、獎勵改發魔法物品。
- IndexedDB `duskhollow-saves / slot1`：`version: 4`、`zoneId: 'hub'`、`chapter: {ch1Cleared:true, ch1Clears:2}`、`chapterClear` 不落盤、`build.level 12`、`profile.gold 643`。
- 音訊：`window.__duskhollow.audio()`（dev-only）— 載入前 `{sfxLoaded:0, musicTracksLoaded:0, musicScene:'title'}`；開始→載入後 `sfxLoaded:55, sfxFailed:[], musicScene:'hub', musicTracksLoaded:3`；Boss 戰 `musicTracksLoaded:2→3`（`music_boss_bellwarden`→`music_ch1_boss_p3`）；結算 `musicScene:'victory'`（`musicTracksLoaded:4`）；返回樞紐 `musicTracksLoaded:5`；整段 console 無 error／warning。
- 音量：暫停選單三滑桿（主音量 60%／音效音量 100%／音樂與環境音量 35%）以原生 setter＋`input` 事件拖動 → `state.settings` 與 `localStorage['duskhollow.p1.settings']` 同步；重整後保留（`migrateSettings` 讀回 60／100／35）；測試後已還原 100／100／100。
- Lighthouse（dev 樞紐，D-6 後）：**100／100／100（failures 0）**。**注意**：本輪仍無真實人耳試聽（環境無音訊輸出），聽感、音量平衡、擬聲類音效品質需使用者實聽確認。

### 2.4 用 in-app browser 驗證的技巧（更新）

- 先載入 `browser` skill，`tools.browser.tabs.open({ url: 'http://127.0.0.1:5173/' })`；dev server 若曾長時間運行，先重啟。
- **角色選擇／建立**：`.start__footer .btn--primary` → 等 `.modal--char[open]`；`.char-slot__actions .btn`（空槽建立）或 `.btn--primary`（載入）；建立畫面是 `form.char--create`，電台用 `input[name="char-class"][value="..."]`／`input[name="char-difficulty"]`，名字用 React controlled input：以 `HTMLInputElement.prototype.value` setter ＋ `input` event 設定。
- **dev hook**：`window.__duskhollow`（`sim()`、`state()`、`pointer()`、`screenOf(gx,gy)`；production 不存在）。`sim.autoWaves=false` 後若 `waveState==='active'` 且清空敵人會觸發 `checkWaveClear → 下一波倒數`，測試前請一併設 `sim.waveState='intermission'; sim.waveTimer=999;`。
- **手動驅動模擬**：`sim.step(1/60, frameInput)` 可直接推進模擬（FrameInput 見 `src/game/sim/types.ts`）；事件會留在佇列，下一個 GameScene 幀（背景約 1 秒 1 幀）會 `handleEvents()` 消耗並更新 store，等待 2–3 秒再驗 store。
- **Phaser 滑鼠**：`window.dispatchEvent(new MouseEvent('mousedown'|'mousemove'|'mouseup', { clientX, clientY, button: 0, buttons }))` 可設定 `activePointer`（`pointer().leftDown` 變 true），但背景節流下動作慢；優先以 state 斷言。
- 截圖檢查 UI 依 `AGENTS.md` 用 `visual-qa` 子代理看圖；本輪已用它驗收 P2D 美術切片並截圖檢查角色選擇畫面。
- **（下午追加）origin 隔離**：`http://127.0.0.1:5173` 與 `http://localhost:5173` 的 IndexedDB 是兩份；需要不干擾既有測試存檔時可換 origin。反過來，想用既有存檔要留意自己開的是哪個 origin。
- **（下午追加）不靠商店／掉落把新物品放進背包**：在 dev 頁面組 `SaveData` JSON（`version:3, savedAt, build: state.build, profile:{...state.profile, inventory:{cols:10,rows:6,items:[{item:{uid,baseId,rarity,ilvl,affixes:[],upgradeLevel:0,legendaryId?},x,y}]}, equipment:{...}}, bestWave, quests, character:{name,difficulty,createdAt}`），用 `new File([json],'x.json',{type:'application/json'})`＋`DataTransfer` 指派給 SavePanel 的 `input[type=file]` 並 `dispatchEvent(new Event('change',{bubbles:true}))`（匯入會寫入目前 origin 的 `slot1`）。
- **（下午追加）`visual-qa` 子代理**：檔案很多時容易撞到工具步數上限（會以「completed without a text response」結束）；收到後用 `subagent({ sessionID, prompt: '不要再使用任何工具…請用純文字回覆…' })` 追問即可拿到報告，或一開始就把批次切小（每批 ≤4–5 張）並要求簡短條列。
- **（下午追加）截圖檔路徑**：`tools.browser.screenshot` 回傳 `files[0].path`（在 `C:\Users\David-L14\.cache\opencode\browser-exports\...`），直接貼給 `visual-qa` 即可。
- **（D-4 追加）舊 dev server／HMR 陷阱**：若編輯後瀏覽器仍跑舊模組（用 `fetch('/src/ui/PauseDialog.tsx').text()` 確認原始碼是否含新字串），直接找 port 5173 的 OwningProcess 停掉並重啟 `npm run dev -- --host 127.0.0.1`，再 `reload({ ignoreCache: true })`。截圖前可暫時插入 `<style>*{animation:none!important;transition:none!important}</style>`，避免背景分頁 rAF 被節流造成 `modal-in` 動畫卡在半透明（只是測試環境現象，前景正常）。
- **（D-4 追加）背景分頁 rAF 可能完全暫停（0 fps）**：`document.hasFocus()` 為 false 時，`GameScene.update` 不跑 → 不過 `state()` 仍同步。進試煉場後**立刻** `sim.autoWaves=false; sim.waveState='intermission'; sim.waveTimer=999;`（否則角色站著被打死，`dead=true` 後 `tickSimulation` 不再跑、`drainEvents` 永遠不消耗）。`sim.damageEnemy` 只把事件放進佇列，必須等至少一個 `GameScene` 幀（前景或放寬等待）跑 `handleEvents()` 才會反映到 store。若只想驗 store 純邏輯，用 UI 操作最可靠。
- **（D-4 追加）不要用 `import('/src/app/store.ts')` 當作 app 的 store**：HMR 後頁面模組帶 `?t=...` 查詢，動態 import 不帶查詢會拿到**另一個模組實例**（`store.getUiState() !== window.__duskhollow.state()`）；要測設定／語言請走 UI（暫停選單的 LanguageChooser），不要用動態 import 改狀態。
- **（D-4 追加）讀 IndexedDB 驗存檔**：`indexedDB.open('duskhollow-saves', 1)` → `transaction('saves').objectStore('saves').get('slot1')`，確認 `version`／`zoneId`／`hub` 欄位。
- **（音訊收件追加）驗音檔**：Vite dev server 會直接供應專案根目錄的 `art/` → 瀏覽器 `fetch('/art/incoming/audio/<檔名>')` 取得 bytes，用 `OfflineAudioContext(2, 48000, 48000).decodeAudioData(arrayBuffer)` 可在頁面內實際解碼 OGG（量 duration／channels／sampleRate／sample peak／首尾跳變）；WAV 可直接在 Node 以 `fs.readFileSync` 解析 RIFF `fmt `／`data` chunk（見本輪驗證方式：PCM 16-bit、峰值、RMS、leading silence、clipping、DC）。本次未留專案內腳本（一次性驗證）。
- **（D-6 提示）音檔播放解鎖**：瀏覽器 autoplay policy 下，`AudioContext` 需首個使用者手勢解鎖（`App.tsx` 已在第一次 `pointerdown`／`keydown` 呼叫 `sfx.unlock()`；音樂播放器也應共用同一次解鎖或在前景互動後啟動）；背景分頁 rAF 會被節流但音訊可播，測試時仍以 `document.hasFocus()`／前景為準。

---

## 3. 架構與設計（接手必讀）

### 3.1 資料流

```
DOM 鍵盤 (KeyboardInput) ─┐
Phaser activePointer ─────┼─> GameScene.buildInput() → FrameInput（不變）
ui store ─────────────────┘   GameScene.syncBuild(ui): build 或 profile.equipment 變更 →
                               sim.setBuild(ui.build, getGearStats()) → 重算 mods（依 build.classId 的 kit）、即時調整 maxHp/maxResource
                                           ↓
                    GameSim.step(1/60, FrameInput)（inventoryOpen／buildOpen／pauseOpen／dead 時不 step）
                                           ↓ SimEvents
    GameScene.handleEvents() → FX／音效／store（金幣/材料/拾取/XP/任務/波次/死亡/toast/banner）
                                           ↓ 每 0.08s publishHud()（12.5Hz）
    React HUD／BuildDialog／InventoryDialog／PauseDialog（含 SavePanel）／StartDialog／CharacterSelectDialog／DeathDialog
                                           ↓
    store 變更（build/profile/quests/character/hud.bestWave）→ persistBuild/persistProfile（localStorage 鏡像）
                                           → scheduleSave()（dirty、0.9s debounce）→ saveBackend.save('slot1', v4 SaveData）
```

- **純模擬邊界**：`src/game/sim/*`、`src/game/save/saveStore.ts` 不 import Phaser／React；`content/*` 只放資料＋純函式。
- **ClassKit 分派**：`GameSim` 的 `get kit()` 回傳 `classKit(this.build.classId)`。`tryStartSkill` 驗證 kit 技能／冷卻／資源後依 `kit.id` 分派 `tryStartIronboundSkill`／`tryStartGloamSkill`／`tryStartCinderSkill`。`updatePlayerAction` 的 `attack` 分支依 `action.skill` 呼叫各 `performXxx`；`PlayerAction` 新增 `veil`（暮幕翻躍）。`damageEnemy` 讀 `this.kit.id` 套用獵印／霜寒增幅，死亡時呼叫 `onGloamKill`。`getSkillCooldownTotal`／`getSkillCost` 依 kit 查表＋變體／天賦調整。
- **BuildMods 泛化**：`computeBuildMods` 產出通用欄位（`maxResourceBonus`、`resourceGainMult`、`damageMult`、`critChance`、`critMult`、`executePct`…）＋ `fx`（Ironbound 型別 bag）＋ `variantFx`／`variantFlags`（所有 kit 的變體聚合）＋ `talentStats`（當前 kit 的 `stat → 總和`）。`GameSim` 以 `fxNum(key)`／`fxFlag(key)`／`tn(stat)` 讀取；Ironbound 舊碼仍用 `this.mods.fx.*`。
- **天賦 stat 名稱**：通用 stat（`maxHpPct`、`damagePct`、`critChance`、`cooldownRatePct`、`maxResource`、`resourceGainPct`、`executePct`、`burnDamagePct`、`dodgeRechargePct`、`potionHealPct`、`damageReductionPct`）在 `computeBuildMods` 轉為欄位，對三職業皆生效；職業專屬 stat（`smokeDurationBonus`、`markEcho`、`kindleDamagePct`、`eternalFlame`…）由 `tn()` 在對應 `GameSim` 區段讀取。
- **投射物**：`spawnProjectile(spec)` 建 `ProjectileState`；`updateProjectiles(dt)` 每步掃掠 `prevPos→pos` 線段（`distanceToSegment(e.pos, prevPos, pos).d <= proj.radius + e.radius`），命中進 `onProjectileHit`；`pierce` 剩餘穿透數、`hitIds` 防重複命中；`targetPos` 為拋射物（毒瓶）直線飛到落點觸發 `landVenomFlask`；`volleyId` 供棘扇連射以 `volleyHits[volleyId][enemyId]` 查遞減倍率。不可用 `sim.rng` 做視覺效果（`fxRng` 在 GameScene）。
- **持續區**：`poisonClouds`（每 0.8s 疊毒）、`smokeClouds`（`updateEnemy` 計算移速時查詢所在煙霧 `slowMult`；`updateSmokeClouds` 只倒數）、`rifts`（每步拉敵人＋每 0.5s tick，結束時塌縮）、`meteorBlasts`（延遲落下＋可選燃燒地面）、`volleys`（波次＋餘燼）。
- **Ironbound 既有機制**：`skillLevels`／`variants`／`talents` 規則不變；`Invariant`：`spendSkill: true` 仍只用於 Ironbound 消耗誓火技能引爆 `brandTimer`。
- **行動佇列**：`BufferedAction = 'skill2'|'skill3'|'skill4'|'dodge'|'potion'`；RMB 槽由 `secondaryHeld` 每幀嘗試；`skill2/3/4` 對應 `build.loadout.Q/E/R`。
- **儲存格式 v3**：`{ version: 3, savedAt, build, profile, bestWave, quests, character }`。`migrateSave` 接受 v0（無 version）、v1、v2、包裝物件；`> SAVE_VERSION` 回 `null`；`character.name` trim ≤ 16、`difficulty` 非法值回 `wayfarer`、`createdAt` 非法回 `savedAt`。`BuildState.classId` 未知值回 `ironbound`。
- **角色切換流程**：`createCharacterAction(slot, {classId,name,difficulty})`／`loadSlotAction(slot)` 更新 store → `App.handleEnterGame()` 呼叫 `resetUiForNewRun()`（phase=playing、HUD 重設）＋`getGameBridge()?.restartRun()`（GameScene 以新 `build`／`difficulty` 重建 `GameSim`、清 FX、鏡頭回角色）。`slot1` 永遠跟隨目前角色；在 `slot2/3` 建立新角色前會把舊 `slot1` 備份到其他空槽。
- **Sprite 圖層（下午新增）**：`GameScene.preload()` 以 `this.load.image(def.key, atlasUrl(def))` 佇列 7 張 actor atlas（texture key `sprite-<id>`）；`create()` 先 `registerAtlasFrames()` 對每張 texture `tex.add(String(r*4+c), 0, c*256, r*256, 256, 256)` 註冊 16 格（之後 `tex.has('0')` 為真就跳過），載入成功的 key 記在 `atlasesReady`。`drawWorld(time)` 建立 `Drawable { y, vector? , sprite? }`：障礙物／寶箱／未載入 atlas 的角色走向量（每個 drawable 取 `worldPool[poolIndex]` 一個 Graphics，`setDepth(100+order)`，多餘的隱藏）；玩家／敵人若 atlas 就緒則由 `placeActorSprite(id, def, frame, x, y, depth, alpha, tint, tintFill)` 更新 `actorSprites` 圖片（`setTexture`／`setFrame`、origin `(anchorX, anchorY)`、scale `display/cell`）。排序後 `worldFxGfx`（depth 2000）畫弧光／投射物／粒子／掉落／倒地主角；`topGfx`（depth 3000）畫血條與狀態標記；`groundGfx`（-500）畫地面光環。`restartRun()` 重建 sim 時不必重建圖片：`enemy-<id>` 重用、`player` 在換職業時由 `texture.key !== def.key` 觸發 `setTexture`；未用到的 setVisible(false)。
- **Sprite 動畫對應**：`facingRow()` 用地面向量（+x→列 0 右下、+y→列 1 左下、-y→列 2 右上、-x→列 3 左上，對角以 `>=` 決定）。玩家移動偵測＝`|p.movePhase - lastPlayerMovePhase| > 1e-4`（向量版亦以 `sin(movePhase)*11` 推進）；移動用欄 2/3、待機用欄 0/1（時間交替）。敵人 `state==='chase'` 用欄 2/3、其餘用欄 0/1；`shrike` 以 `flying=true` 輪播 4 欄（振翅循環）。受擊用 `tintFill`（FILL 模式白桃色）、凍結 tint `0xa8dcff`、暈眩 tint `0xc9b6ff`（MULTIPLY）、隱蔽 alpha 0.55。`atlas.json` 只是文件，TS 端 `ACTOR_ATLASES` 的 anchor 必須與其同步（重跑 `--sprites` 後要對一次）。
- **物品圖示對應**：`ITEM_ART_IDS`（`src/app/assets.ts`）＝8 個有 raster art 的 id（7 個基底＋`legendaryEssence`，後者也當材料 id 用）；`ItemIcon` 以 `useState(failed)` 做 onError fallback 到 `ItemGlyph`。`InventoryDialog` 的 `ItemBlockArt`、裝備槽、wallet chip 與 `ItemTooltip` 表頭都走它；`ItemTooltip` 仍可用在無圖物品（不輸出 `tip__art`）。
- **Modal**：`Modal.tsx` portal 到 `body`、`onCancel`／`onClose` `stopPropagation`；巢狀確認框一律用 `Modal`（角色選擇的覆蓋／刪除確認即為巢狀，已實測取消不會關閉上層）。
- **i18n**：`LocaleKey = keyof typeof zhTW`；`en: Record<LocaleKey, string>` 強制對齊。新增字串務必兩邊都加。
- **樞紐資料流（D-4）**：`zoneId` 存於 store／SaveData v4。`zoneId === 'hub'` 時：`GameScene.update` 只做 `syncBuild` → `active=false`、`frozen=true`（不 step、不 publishHud、不消耗事件），`App` 只掛 `<HubView>`（`<Hud>` 不掛）；DOM 操作呼叫 store 的 hub actions（`acceptBountyAction`／`claimBountyAction`／`buyShopOfferAction`／`restockShopAction`／`refineItemAction`／`depositStashAction`／`withdrawStashAction`／`respecAtElowenAction`／`codexDiscoverAction`），每個 action 都 `persistBuild/persistProfile` 並 `scheduleSave()`。`setZoneAction(zone)` 切換 `zoneId` 並 `void requestSaveNow()`；`restAtHub()` 透過 `GameBridge` 直接改 `sim.player` 並 `publishHud(true)`，所以 store 的 `hud.hp/potions` 立即更新。`HubDialog` 是受控 `Modal`：`open={npc !== null}`，`DialogBody` 以 `key={def.id}` 重置；Mara／Elowen 的 `data-autofocus` 在主要按鈕，Orrin／Pell 在選中的分頁。
- **商店貨架**：`rollShopStock(character.createdAt, hub.shopRestock)` 是純函式（`new Rng(shopSeed(...))` ＋ `generateItem` 8 次 → 覆寫 `uid = shop_<restock>_<index>`、`id = <restock>-<index>`、`price = buyPrice(item)`）。UI 以 `useMemo(..., [createdAt, hub.shopRestock])` 呼叫；store action 也用同一函式重算再 `find(id)` 驗證，不信任 UI 傳來的價格。`shopPurchased` 存 `offer.id`，所以同一格在同一次 restock 只能買一次；restock 後 index 前綴不同、uid 不撞。
- **淬煉**：`upgradeLevel` 在 `generateItem` 初始為 0；`refineItem` 同時搜背包與 `EQUIP_SLOTS`（回傳對應更新後的 `profile`）；`upgradeBonusLines(item)`（`sim/items.ts`）產生 `source: 'upgrade'` 的 `ItemStatLine` 並插在基底屬性之後、傳奇固定屬性之前；`itemStatLines` 是 `itemStatTotals`／`compare`／`GearStats`／tooltip 的唯一來源，因此加成就自動流入數值比較與實戰。
- **重置配點**：`respecBuild` 現在回傳 `skillPoints = build.skillPoints + spentSkillPoints(build)`、`talentPoints = build.talentPoints + spentTalentPoints(build)`、`attributePoints = build.attributePoints + spentAttributePoints(build)`，保留 `level/xp/loadout`；`hasRespecTarget(build)` 檢查三類 spent 總和 > 0；`respecAtElowen` 先檢查是否有可重置點數 → 計算 `respecGoldCost(hub.respecUsed)` → 扣金幣 → `respecUsed+1`。BuildDialog 只剩提示文字（`build.respecHint`）。
- **委託**：`HubState.bounty = {activeId, progress, completed, claimedCount}`；`nextBounty(hub) = BOUNTIES[claimedCount % BOUNTIES.length]`；`applyBountyEvent` 只在 active、未完成且 `bounty.event === event` 時 +1（上限 target）；`claimBounty` 要求 `completed` 才發獎勵；store `claimBountyAction` 重算 XP／金幣／材料並在 `res.hub` 上 `discoverCodex('story','bell')`。`questEventAction` 的 `kill/wave/chest` 事件會先跑 `applyBountyEvent`，即使 5 個任務都已完成或無 eligible quest 也會儲存 hub。
- **圖鑑**：`hub.codex.{monsters,legendaries,story}` 只存 id 陣列；`discoverCodex` 以白名單過濾（怪物在 `CODEX_MONSTERS`、故事在 `CODEX_STORY`、傳奇在 `LEGENDARIES`）；舊存檔／匯入存檔的傳奇持有狀態由 `ownedLegendaryIds(profile, hub)`（背包＋裝備＋倉庫）即時補齊。

### 3.2 無障礙實作（延續＋新增）

- 角色選擇：職業／難度是原生 radio（`visually-hidden` 放在 `<label>` 內），以 `.char-class:has(input:focus-visible)`／`.char-diff:has(input:focus-visible)` 呈現焦點框；槽位按鈕有 `aria-label`（含槽名與角色名）；操作結果用 `.char__live` `role="status" aria-live="polite"`（只在動作後更新）。
- BuildDialog：`data-autofocus` 在「技能與裝載」分頁鈕（焦點在頂部、避免開啟時捲到底部）；`role="tablist"/"tab"/"tabpanel"`；摘要 `dt` 用「{resource}上限」。
- HUD 資源球 `role="progressbar"`，`aria-label` 使用動態資源名稱（誓火／專注／燼能）；技能槽 `aria-label` 含技能名、冷卻與資源名。
- 新事件提示：`toast.noResource`（「{resource}不足」）、`toast.noTarget`；不使用每幀 live region。
- 新元件皆納入 `prefers-reduced-motion`（移除 char-class transition）與 `forced-colors`（邊框）。
- **D-4 樞紐／對話框**：NPC 站點是 `<button>`，可見文字（名字＋角色）＋`.visually-hidden` 的「— 點擊交談（＋徽章狀態）」構成無障礙名稱，**不要**加省略可見文字的 `aria-label`；金幣 chip `role="img"`＋`aria-label`；Mara 進度 `role="progressbar"`；Orrin／Pell 分頁 `role="tablist"/"tab"/"tabpanel"`（`aria-selected`、roving `tabIndex`、`aria-controls`、方向鍵／Home／End、`.is-active` 底線 `inset 0 -3px 0 var(--gold)`）；對話框回饋 `.hub-dlg__live` 只在操作後更新；`forced-colors` 補框線、`prefers-reduced-motion` 關閉 NPC idle／徽章 pulse。Lighthouse（樞紐）已達 100／100／100。

### 3.3 已知陷阱

1. **模擬資源欄位已改名**：`PlayerState.oathfire/maxOathfire` → `resource/maxResource`；`HudState` 同步；`NoticeReason 'noOathfire'` → `'noResource'`；`BuildMods.maxOathfireBonus/oathGainMult` → `maxResourceBonus/resourceGainMult`；`BuildSummary.maxOathfire` → `maxResource`。舊測試已同步改字；若見舊名請一併更新。
2. **`createDefaultBuild()` 起始等級是 1**（`STARTING_BUDGET = {level: 1, skillPoints: 6, talentPoints: 12}`），不是等級 5（舊 `PROTOTYPE_BUDGET.level` 未用）。不要改回 5，否則 P2C 遷移測試（v0→預設等級 1）會壞。
3. **`withSkill`／`upgradeSkill` 會吃技能點**：測試直接改 `skillLevels` 或先給 `skillPoints: 99`；`chooseVariant` 要先達等級 3／5 且該 variant 的 `tier` 與 id 對應（例如燼術師 `rekindle` 與 `frugalKindle` 同為第 3 級二選一，`chainKindle`／`blazingKindle` 是第 5 級）。
4. **按住 LMB 會連續基本攻擊**（每次 `endAt` 後立刻重施放）；測試若只要一發，請 `primaryHeld: frame < 1`，否則第二發會擋住後續 buffered 技能（`p.action.kind !== 'idle'` 時 buffered 會過期）。
5. **`tryStartGloamSkill` 與 TypeScript 聯合窄化**：`GLOAM_SKILL_DEFS[skillId]` 在 early return 之後才取值，否則 TS 無法窄化 `def`（曾出現 9 個編譯錯誤）。
6. **`updateEnemy` 狀態 tick 順序**：毒 DoT 在 `spawn → stunned/recover/windup` 的 early return **之前**結算（眩暈中仍會跳毒）；`applyFreeze` 先清 `chillTimer/slowTimer` 再 `stunEnemy`；`performKindle` 必須在 `damageEnemy` **之後**才清 `chillTimer`，否則霜寒增幅（Winter Breath／Frostbite／Frost Mastery）不會套用到引爆那一擊。
7. **`endWard` 重入**：`hitPlayer` 在護幕歸零時呼叫 `endWard()` → 可能觸發爆裂 → `damageEnemy` → 可擊殺 → `onGloamKill` 等（安全）；`endWard` 開頭以 `ward<=0 && wardTimer<=0` 防重入。`updateWard` 只在 `wardTimer<=0 && ward>0` 時呼叫 `endWard`；`hitPlayer` 的 thorns／lastStand／rebirth 區塊以 `damage > 0` 為條件（完全吸收的攻擊不觸發反擊）。
8. **`onGloamKill` 與 Rift Volley**：marked 敵人被箭雨擊殺時 `onGloamKill` 會先消耗 `markTimer`（刷新暮幕＋可能的 Mark Echo 爆炸），`fireVolleyWave` 之後看到 `markTimer<=0` 就不再重複引爆。
9. **`skillArtUrl(id)` 現接受 `string`**：技能 id 跨職業唯一（`rivingArc`、`piercingShot`、`kindle`…），圖檔固定 `public/assets/art/skills/<id>.jpg`；新增技能必須同步補圖或加 fallback。
10. **`GameSim.kit` 是 getter**（每次由 `this.build.classId` 查 registry）；`setBuild` 只切換模組與補 cooldown key，**切換職業請重建 `GameSim`**（`restartRun`），不要期待同一 sim 中途換職業。
11. **舊陷阱沿用**：拖曳中的物品不可從 DOM 移除；非模態 dialog 不在 top layer；`normalizeProfile` 的 cols/rows 不可用 `max(20)`；`GameSim` 緩衝 0.16s；傳奇 `powerId` 字串一致；`Modal` portal＋stopPropagation 不要改。
12. **HMR**：本輪編輯原始碼會使 dev 分頁 HMR 重新載入（模態視窗關閉屬正常）；若畫面像沒更新，先重啟 dev server／整頁重載。
13. **Phaser 4.3 tint API**：`setTintFill(color)` 已標為 deprecated 且型別是 0 參數（呼叫會被 TS 擋）；正確用法是 `setTint(color).setTintMode(Phaser.TintModes.FILL)`（MULTIPLY 為一般染色），清除用 `clearTint()`（先檢查 `img.isTinted` 避免每幀重建 tint）。
14. **Sprite atlas 的 Phaser frame**：`Texture.add(name, sourceIndex, x, y, w, h)` 的 name 用字串 `"0".."15"`；用 `this.add.image(x, y, key, '3')`／`setFrame('3')`。`this.load.image` 必需在 `preload()`（或 create 前）呼叫；texture 未載入（檔案缺失／404）時 `this.textures.exists(key)` 為 false，`atlasesReady` 不會加入 → 自動退回向量角色。重跑後製覆蓋 PNG 後，瀏覽器可能仍用舊快取，請整頁重載（必要時 ignoreCache）。
15. **深底圖示表切圖陷阱（本輪耗時最多）**：`ICON_SHEET_MISSING_01`／`UI_CLASS_CRESTS`／`UI_TAB_ICONS` 的內容**跨名義格線**（暮獵人翼飾、餘燼墜鏈條、誓約戟跨到隔壁），等分切一定切邊；純投影切（像技能表）會被 (a) 格縫微亮帶、(b) 細小 fragment（權重把兩個大區塊併錯）、(c) 隔壁列頂端亮點（戟尖在 y≈1102 而列投影起點 1114）汙染。最終解法在 `process-incoming-art.ps1::CutDarkBlocks`：核心閾值 58 連通元件 → 依質心分到名義格 → 每格在「核心 bbox ±160px、且不超過與鄰格核心 bbox 中點」的視窗內以閾值 46 + 投影 noiseMin 2 refine → 等比例縮到內容 ≤86%、內容中心對齊、貼在固定 #16161B 底板。改門檻或視窗後務必用「輸出檔內容 bbox 對底板」數值檢查四邊留白（見 §2.2）＋視覺 QA。
16. **`process-incoming-art.ps1` 呼叫方式**：用 `powershell -File scripts/process-incoming-art.ps1 --sprites ...`；在 PowerShell 內用 `& scripts\process-incoming-art.ps1 --sprites` 會把 `--sprites` 綁到第一個位置參數 `-Root`。另外 `--sprites`／`--npc` 會重寫 `public/assets/art/sprites/atlas.json`，anchor 若變動要同步 `src/game/render/sprites.ts`。
17. **灰底去背參數**：`KeyGreyRegion` 的 `lo=15, hi=38` 是為了移除腳底淡灰陰影暈（避免 union 裁切框切出灰色長方形條）；若把 `lo` 降回 8 左右，戰鬥截圖會再次出現方塊殘影（已由 visual-qa 抓到並修正）。briarhound 腳下仍留有較大片半透明灰影（原圖自帶），如需更乾淨可日後個別處理。
18. **舊 dev server／HMR 不更新（D-4 遇到）**：port 5173 的舊 process 曾經在原始碼修改後仍讓瀏覽器載入舊版 `PauseDialog.tsx`（`fetch('/src/ui/PauseDialog.tsx').text()` 可確認）。處理：找 `Get-NetTCPConnection -LocalPort 5173 -State Listen` 的 OwningProcess → `Stop-Process` → 背景重啟 `npm run dev -- --host 127.0.0.1` → 整頁 `reload({ ignoreCache: true })`。另外 dev server 重啟後 `127.0.0.1` 的 IndexedDB 內容不受影響。
19. **背景分頁 rAF 可能 0 fps**：`document.hasFocus()` 為 false 時 `GameScene.update` 完全不跑；`sim.damageEnemy` 等只把事件放進 `sim.events` 佇列，**必須有 `GameScene` 幀呼叫 `handleEvents()`** 才會更新 store（任務／委託／XP／金幣／圖鑑）。若在試煉場乾等，wave 會照常生怪而角色不會動 → 被打死後 `dead=true`，`tickSimulation` 更不會跑。測試時載入後立刻 `sim.autoWaves=false; sim.waveState='intermission'; sim.waveTimer=999;` 並保持滿血；或直接以 UI／Vitest 驗證。**不要**用 `import('/src/app/store.ts')` 改狀態（HMR 後會拿到不同模組實例，`!== window.__duskhollow.state()`；切語言請用暫停選單的 LanguageChooser）。
20. **重置配點公式**：`respecBuild` 必須退還「未投入 + 已投入」全部點數（`build.skillPoints + spentSkillPoints(build)` 等）。不要改回以 `createDefaultBuild()` 的 6／12 為基準——那會在升級角色身上吞掉升級獲得的點數。既有 `build.test.ts`／`p2c.test.ts` 的期望值（等級 1 與合成等級 4 案例）在新公式下仍成立。
21. **商店貨架不可直接每次 render 呼叫 `generateItem`**：`generateItem` 使用模組級 `uidCounter`、每次回傳不同 uid，直接呼叫會讓貨架 uid／購買重複。用 `rollShopStock(createdAt, shopRestock)`（純函式、覆寫穩定 `uid=shop_<restock>_<index>`）並 `useMemo([createdAt, hub.shopRestock])`；`buyShopOfferAction(offerId)` 內部重算同一份貨架驗證價格與是否已售。`shopPurchased` 存 `offer.id`（`<restock>-<index>`），restock 後自然失效。
22. **淬煉加成的顯示**：`ItemStatLine.source` 多了 `'upgrade'`；`ItemTooltip` 的 `baseLines` 只取 `implicit|fixed`、`upgradeLines` 另開「淬煉 +N」區塊；若新增消耗 `itemStatLines` 的地方，記得 `'upgrade'` 也要算入（`statTotalsOf`／`itemStatTotals`／`GearStats` 都已自動包含）。`itemName` 對 `upgradeLevel > 0` 附加 ` +N`——若做字串比對測試要包含它。
23. **樞紐無障礙命名**：Lighthouse（dev 樞紐）曾報 `aria-prohibited-attr`（`span.gold-chip[aria-label]`）與 `label-content-name-mismatch`（NPC 按鈕與工具列 `aria-label` 省略了可見文字「背包 I／技能 K／暫停 Esc」）。原則：純文字 span 不要放 `aria-label`（要就給 `role="img"` 或 visually-hidden 文字）；按鈕若用 `aria-label`，字串必須包含按鈕內所有可見文字（最安全是拿掉 `aria-label`，用內容＋`.visually-hidden`）。`role="group"/"tablist"/"tabpanel"` 的 `aria-label` 才合法。
24. **章節 zone 與模擬重建（D-5）**：`GameScene.update` 每幀比對 `resolveSimZone(ui.zoneId)` 與 `this.simZone`，不同就 `enterZone()` 重建 `GameSim`（`hub` → 解析為 `proving` 背景 idle；從章節按返回灰燼堡時 sim 會切回 proving，下次由樞紐進試煉場是全新一輪）。`restartRun()` 依當前 `ui.zoneId` 重建（死亡／重新開始維持同一章節區）。`SimOptions.zoneId` 決定 arena、波次表、Boss；`SimOptions.arena` 可覆寫。
25. **章節波次清除條件（D-5）**：`checkWaveClear()` 在 `autoWaves === false` 時直接 return；測試手動呼叫 `startWave()` 後要把 `(sim as any).autoWaves = true`（見 `ch1.test.ts`）。`ch1-boss` 區**不會**由空波判定通關（`zone-clear` 不發出）；只有 Boss 致死分支設定 `encounterCleared = true` 並發 `boss-defeated`。`waveTimer` 在章節清完後設 9999 不再生波。
26. **鳴鐘守 Boss 狀態機（D-5）**：Boss 不走 `e.telegraph`／`state='windup'`；預警圈在 `sim.boss.zones`（`{kind:'slam'|'volley'|'nova'|'toll', pos, radius, timer, delay, damage, knockback, heavy}`），由 `updateBoss` 自行計時、命中判定、發 `boss-strike`；`boss-telegraph` 在建立預警圈時發、`boss-phase` 在 `damageEnemy` 非致死分支的 `updateBossPhase` 發。Boss 控場上限 0.4 s、擊退 ×0.12；`dropLootFor` 對 Boss 直接跳過（獎勵由 store `completeChapterAction()` 發放一次，守衛 `chapterClear` 非 null 時不重複）。P3 增援 `BELLWARDEN.p3Adds` 要依 `count` 展開（`forEach` 一次只生 1 隻的 bug 已修）。Boss 戰時攝影機 `followOffset` 改 `+96/zoom`（英雄偏下，讓 Boss 與預警圈留在畫面上方）；`resolveSimZone` 的 `applyZoneVisuals` 切換底板。
27. **章節切區延遲（D-5）**：`zone-clear` 的 1.7 秒延遲用 `window.setTimeout`（不是 `this.time.delayedCall`——背景分頁 rAF 被節流或 dev `tick()` 時 Phaser clock 不推進，會卡住不切區）；回呼前檢查 `cur.zoneId === ev.zone` 防重入。`enterZone()` 會 `questEventAction('enterZone', zone)`（任務完成後重複呼叫無效果，重載存檔在章節區會補發一次）。
28. **章節任務 `match`（D-5）**：有 `match` 的任務要靠 detail 才會推進——`questEventAction('kill', ev.kind)`、`questEventAction('bossKill', 'bellwarden')`、`questEventAction('enterZone', zoneId)`；漏傳 detail 會讓 `q.ch1.*` 永遠 0 進度。HUD 用 `activeQuestsForContext(quests, chapterMode)` 只顯示當前情境的任務；Mara 誓約紀錄只列非 `q.ch1.*`。
29. **章節底板與遮罩（D-5）**：`preload()` 載入 `chapter-map-ch1-a`／`chapter-map-ch1-b`／`chapter-map-ch1-boss`（`mapArtUrl`）與 `boss-p1..p3`（`bossArtUrl`）。`backdrop` 深 -999 → `zoneShade` 深 -950 → `groundGfx` -500。`ch1-b` 的 `map-ch1-b.jpg`（QA FAIL）**只作** alpha 0.44 的冷色（`0x0a1220`）氛圍底圖；曾改回 ArenaArt 底＋tint 導致畫面全黑（已改回 map 底圖，勿再只靠 tint 壓暗 ArenaArt）。
30. **音訊路徑與輸出（D-6）**：`audioUrl(name)` 已含 `audio/` 前綴（`assetUrl('audio/' + name)`），`AudioDirector.loadBuffer` 要呼叫 `audioUrl(file)`；`Sfx.sfxFileUrl(name)` = `audioUrl(sfxFileName(name))`。`scripts/process-audio.ps1` 只把 65 個媒體檔複製到 `public/assets/audio/`（交付方 `README.md`／`MANIFEST.json` 留在 `art/incoming/audio/`）；重跑腳本可加 `-CheckOnly`。首次解鎖前 `sfx`／`audioDirector` 都不建立 AudioContext（autoplay policy），`App` 首次手勢必須同時呼叫 `sfx.unlock()` 與 `audioDirector.unlock()`。
31. **熱接縫／單次曲（D-6）**：`MUSIC_SPECS` 只有 `music_boss_bellwarden`、`music_ch1_chapel` 的 `seamFade: true`（每圈結尾前 6 ms gain ramp 到 0、開頭 6 ms ramp 回 1，由 `scheduleSeamLoop` 串接 one-shot source）；其餘 4 首配樂與 3 首環境用原生 `loop=true`。`music_victory.loop = false`，`onended` 後 `setTrack('music', 'music_hub', …)` 回落；`setTrack` 以檔名去重，同一首不重啟；`musicSceneFor` 以 `phase`／`zoneId`／`hud.boss.phase`／`chapterClear` 決定場景（`ch1-boss` 只有在 `boss.phase === 3` 時用 `ch1-boss-p3`）。
32. **音量分軌（D-6）**：`SettingsSchema` 的 volume 欄位為 `z.number().int().min(0).max(100).catch(100).default(100)`；舊 localStorage（無 volume 欄位）由 `migrateSettings()` 補 100。`Sfx` SFX bus = `0.55 × master/100 × sfx/100`（`sound=false` → 0）；`AudioDirector` bus = `master/100 × music/100`（`sound=false` → 0），環境 handle trim ×0.7；`sound` 仍是總靜音。滑桿在暫停選單（`GameSettings` `VolumeRow`，`#vol-master`／`#vol-sfx`／`#vol-music`），`sound` 關閉時 disabled。
33. **dev 測試 hook（D-5／D-6 新增）**：`window.__duskhollow.tick(frames, dtMs)` 可手動跑 `GameScene.update`（背景分頁 rAF 被節流時用；注意會繞過 Phaser 的 `delayedCall`，所以章節切區已改用 `window.setTimeout`）；`window.__duskhollow.audio()` 回傳 `{sfxLoaded, sfxFailed, musicScene, musicTracksLoaded}`；只在 `import.meta.env.DEV` 存在。`document.hasFocus()` 在 in-app browser 可能為 false，但 5173 分頁仍可見時 rAF 通常有跑（曾誤判：實際是玩家站著被打死 `dead=true` 才停 tick）。

---

### 3.4 Git／GitHub／部署規則（公開 repo，2026-12-24 起）

- **遠端**：`origin = https://github.com/davidlee-JoJo/duskhollow.git`，分支 `main`（追蹤 `origin/main`）；`gh` 登入帳號 `davidlee-JoJo`（scopes：`repo`、`workflow`、`gist`、`read:org`；**沒有 `delete_repo`**）。本地 git 身分：`davidlee-JoJo <davidlee-JoJo@users.noreply.github.com>`。
- **舊 repo（勿動）**：`davidlee-JoJo/duskhollow-archive` 是清理前的舊 repo（含舊 commit 歷史），已設 **Private**、Pages 已刪除；**不要改回公開、不要刪除**（刪除需 `delete_repo` 權限或使用者在 GitHub 網頁操作）。
- **自動部署**：`.github/workflows/deploy.yml` 在 push `main` 或 `workflow_dispatch` 時執行（Node 22、`npm ci`、`npm run build`、`configure-pages`、`upload-pages-artifact` path `dist`、`deploy-pages`）；Pages 已啟用 `build_type=workflow`、HTTPS enforced；試玩網址 <https://davidlee-jojo.github.io/duskhollow/>（`vite.config.ts` 的 `base: './'` 讓子路徑資產正常）。push 後用 `gh run list --repo davidlee-JoJo/duskhollow --limit 3`／`gh run watch <id> --repo davidlee-JoJo/duskhollow --exit-status` 確認 `success`，再打開線上站確認（必要時 `Invoke-WebRequest` 檢查 index／JS／CSS）。首次在 `Pages` 設定完成前 push 會令 `configure-pages` 失敗（已遇過一次；Pages 現已啟用）。
- **CI 只 build 不跑測試**：workflow 只做 `npm run build`（含 `tsc --noEmit`）；**`npm test` 仍要在本機 push 前跑**（162 tests／12 files）。若要加 CI 測試可另加 step（注意 `audio.test.ts` 依賴 repo 內的 `art/incoming/audio` 與 `public/assets/audio`）。
- **Repo 內容（`.gitignore`）**：排除 `/*.zip`（3 個交付包約 475 MB，仍在本機根目錄，未入庫）、`art/incoming/*.png`（31 張原圖約 165 MB，未入庫；`notes.md`／`MANIFEST.json`／`README.md` 在庫）、`art/raw/*`（除 `README.md`）、`node_modules/`、`dist/`、`--sprites`（空目錄）。**入庫必要**：`src/`、`public/assets/`（`art/`＋`audio/` 65 檔；Pages build 需要）、`art/incoming/audio/`（65 音訊原檔＋`README.md`＋`MANIFEST.json`；`audio.test.ts` 會用 `import.meta.glob` 檢查 `art/incoming/audio` 的 65 檔存在，**不要忽略或刪除**）、`docs/`、`scripts/`、`.github/`、根目錄設定檔。目前首 commit 313 檔約 78 MB。
- **敏感資訊**：`art/incoming/audio/README.md` 的內部 ACE-Step Gradio 位址已紅字化（`本機檔案與 repo 同步`；原本壓縮包 `DUSKHOLLOW_Audio_Pack.zip` 未改但被 gitignore）。**不要在 repo 任何檔案、commit message、issue/PR、截圖裡加入**：內部 MCP／Tailscale 端點、主機名稱、token、密碼、金鑰、本機絕對路徑以外的私人資訊。若需引用生成工具只寫「local acestep MCP server」或開源專案連結。若不小心又提交敏感資訊：立刻改寫歷史（orphan commit 或 `git filter-repo`）並 force-push；若舊 commit 已被 GitHub 快取，需將舊 repo 改名＋私人化後重建（上次做法見 §0 最新進展）。
- **提交前檢查**：`npm run typecheck`、`npm test`、`cmd /c "npm run build"` 全綠；`git status --short` 不應出現 zip／`art/incoming/*.png`／`--sprites`；`git diff --cached --stat` 確認沒有意外大檔（單檔 < 100 MB，GitHub 硬限制；> 50 MB 會警告）；再以內部端點關鍵字（tailnet 網域／埠號；**實際字串不要寫進 repo 文件**）`git grep` 確認 0 命中。push 後等 workflow `success` 並驗證線上站。

## 4. 已知限制與取捨

1. **P2D D-5／D-6 已完成，D-7（第二章）未開始**：目前可玩流程＝「灰燼堡樞紐（4 NPC 服務）↔ 灰燼試煉場（三職業無限波次）」＋「第一章：泣松林（3 波）→ 沉鐘禮拜堂（3 波）→ 鳴鐘塔鳴鐘守 Boss（3 階段）→ 章節結算 → 回灰燼堡（可重溫）」。第二章及以上（CH2–4 地圖、章節任務、Boss 2–4、結局）尚未實作；`vfx/vfx-01..02.png`、`sprites/npc-hub.png`、`env-ch1-hub.jpg` 仍未接入，`maps/map-ch2..4-*` 共 12 張已後製待用。
2. **技能等級解鎖門檻未套用**：六／五技能全部起始 1 級可用；起始配點仍為原型池（技能點 6、天賦點 12、Lv 1）。原計畫 1/3/6/10/15/20 解鎖留待後續（例如 D-4 艾洛溫重置或 D-5 章節獎勵時再整理）。
3. **燼術師是 5 主動技能**（+基本攻擊燼火彈＝企劃 4.2 的 6 招）；4 槽裝載為 5 選 4；燼術師誓約變體為 20 個（每主動技能 4 個），基本攻擊沒有誓約變體（BuildDialog 有基本攻擊卡與說明）。此為企劃清單的刻意調整，已記錄於此。
4. **腐毒瓶「降低敵人回復」以層數／毒傷／毒爆／麻痺減速體現**：敵人目前沒有自我回復機制，故未做治療降低。
5. **暮幕「解除減速」未實作**：玩家目前沒有可被施加的減速狀態；隱蔽效果以「敵人不能起手攻擊＋移速 ×0.6＋出手解除」實作。
6. **狀態叠加上限**：敵人身上同時最多一種暈眩（`state='stunned'`），凍結／暈眩／擊退互相覆蓋；`frozenTimer` 僅作視覺與增幅旗標。
7. **難度**：三檔已實際縮放敵人生命／傷害與獎勵，但尚無章節／三輪（行者→守誓者→暮蝕行者）解鎖流程與「鐵誓」模式。
8. **音效／音訊（D-6 已接入）**：65 個外部音訊檔已由 `scripts/process-audio.ps1` 輸出到 `public/assets/audio/` 並接入（`Sfx.ts` 55 事件、`AudioDirector` 音樂／環境播放器、音量分軌三滑桿、Boss 字幕）。**尚未人耳試聽**：所有音訊僅經格式／解碼／載入／UI／console 自動化驗證，聽感、混音平衡（尤其 −3 dBFS 音效與 −15 LUFS 配樂的相對音量、`SFX_TRIM`）與擬聲類品質（`sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt`）需使用者實聽微調。已知素材風險：`music_ch1_boss_p3` 為另行生成、與 boss 曲不保證同主題；`music_victory` 70 s 單次（`loop=false`，播畢回落 `music_hub`）；`music_boss_bellwarden`／`music_ch1_chapel` 以 6 ms gain ramp 處理接縫；`sfx_footstep_1..4` 同長同峰值（播放時 ±5% 隨機音高）；AI 生成配樂法務揭露見 `art/incoming/audio/README.md`。缺檔時既有 25 事件 fallback 合成、新增 30 事件靜音（可在瀏覽器暫時改名驗證）。
9. **角色存檔**：`slot1` 自動跟隨目前角色；手動槽沒有自動存檔（需在存檔面板手動儲存）。在 `slot2/3` 建立新角色時只會把舊 `slot1` 備份到「第一個空的手動槽」，沒有空槽時舊自動存檔角色仍會被新角色取代（建立畫面已有覆蓋提示僅針對目標槽）。`beforeunload` 非同步寫入不保證完成。
10. **平衡未經長時間調校**：暮獵人／燼術師數值為初版，未做 10 分鐘 soak 或流派平衡；練習場敵人為 P1 兩種近戰，對遠程職業壓力偏低（D-4／D-5 加入新敵人與 Boss 後需一起調）。
11. **效能**：JS bundle 2.23 MB（gzip 612 KB，主因 Phaser；Vite 有 >2200 kB 警告）；`GameSim` 每幀多出投射物與持續區線性掃描（目前上限小，無感）；`volleyHits` 每施放新增一個小 Map 不回收（長時間遊玩記憶體增長極小，可忽略或之後清理）。
12. **美術**：raw 24 張重點資產驗收不變（全部可用、無需重生；`ART_MISSING_BRIEF.md` §2）。**Missing Art Pack 31 張已於下午收件、後製、QA**（`ART_ASSETS.md` §3）：角色／敵人四向 idle+walk 已有透明 atlas 並接入 `GameScene`（但只有 2 態 idle＋2 態 walk 共 4 欄；沒有攻擊／施法／死亡動作帧，攻擊仍靠既有向量弧光／投射物特效；`SPR_CINDERWEAVER` 列 4 為列 3 鏡像、`SPR_SHRIKE` 各格大小略差且為振翅循環）；8 個新物品圖示（3 傳奇＋傳奇精華＋誓約戟＋木圓盾＋日紋鳶盾＋頭環）已接入，**其餘基底仍為 SVG 圖示**（raw 5 張物品圖示表尚未後製）；NPC 全身 4 張（WARN：瑪拉燈籠不明確、艾洛溫乳白瞳未確認）與 `maps/map-ch1-hub.jpg` 已於 **D-4 接入樞紐**（站點、對話框立繪、背景；`sprites/npc-hub.png` 2×2 atlas 仍未直接用）；鳴鐘守 P1–P3、`maps/map-ch1-a.jpg`／`map-ch1-boss.jpg`（`map-ch1-b.jpg` FAIL）、`briarhound`／`shrike` atlas、2 張 VFX atlas 已後製但**尚未接入**（等 D-5／D-6）；其餘 12 張 CH2–4 地圖備用。地圖 QA：**CH1_B FAIL（四角黑底非滿版）**、CH2_B／CH4_HUB／CH4_A／CH4_BOSS WARN，其餘 11 張 PASS（詳 `ART_ASSETS.md` §3.3 表）。`VFX_SHEET_02` 來源 (1,1) 箭尾在來源最左緣被切、8/16 格貼邊；`UI_CLASS_CRESTS` 鐵誓者亮版戒環閉合、暗版斷開；`NPC_HUB_SPRITES` 灰底有暗角。**配樂／音效已於 2026-12-23 稍晚全數收件**（`DUSKHOLLOW_Audio_Pack.zip` → `art/incoming/audio/` 65 檔，已驗證但尚未接入；D-6 前遊戲仍播既有 WebAudio 合成音效，見 §0、§5.1、`ART_ASSETS.md` §5）。raw 的 `NPC_CORE_PORTRAITS`、`CH1_ENEMY_SHEET`、`CH1_PROPS_SHEET`、`B1_BELLWARDEN`（已用來產 p1）、`ENV_CH1_*`、`KEY_LOADING_CH1`、物品圖示表 5 張、UI 套件 4 張、CH2–4 場景／Boss／結局圖仍未後製（新圖包已涵蓋大部分 D-4／D-5 需求）。
13. **無 Playwright／E2E／soak**：仍以 Vitest＋in-app browser 手動與 dev hook 實測；Playwright 留待後續。
14. **測試輔助**：P2D 測試以 `priv<T>(sim)` 呼叫私有方法（`damageEnemy`、`applyMark`、`applyChill`、`addKindleStacks`、`hitPlayer`…）；若改名請同步更新。
15. **D-4 樞紐是 DOM 場景，不是可走地圖**：`HubView` 以 `map-ch1-hub.jpg` 作 16:9 背景板（`object-fit: cover` 等比例置中框），NPC 站點用百分比座標定位（`HUB_NPCS.x/y`，`translate(-50%, -76%)` 錨點）；沒有角色在樞紐內行走／碰撞。若日後要改成可走場景，需另建樞紐 `ArenaDef` 與 `GameScene` 底板切換。
16. **倉庫／圖鑑／商店是骨架**：倉庫（上限 40）放在角色的 `SaveData.hub.stash`，**尚未跨角色共享**、只有單頁清單（未做計畫的 4 頁分類／材料頁）；圖鑑只有怪物 5／傳奇 6／故事 3，沒有套裝／完整故事收集；商店固定 8 格藍圖（6 魔法＋2 稀有），不賣傳奇／消耗品，也沒有「回購」；更新貨物固定 25 金幣、無每日限制。
17. **委託 vs 主線任務**：瑪拉的 3 個循環委託存在 `hub.bounty`（與 5 個基礎任務分開），接受／回報都在瑪拉對話框；目前沒有「同時多個委託」或主線 quest giver 流程（D-5 接）。`applyBountyEvent` 只看事件種類（kill／wave／chest），不區分敵人種類或章節。
18. **淬煉範圍**：僅 +1～+5、金幣＋燼塵、不失敗；尚未做調和／重鑄（重骰詞綴）、傳承；`sellPrice`／`salvageYield` 未計入淬煉投資（淬煉過的裝備賣價與拆解不變，屬刻意簡化）；tooltip 的比較（`CompareBlock`）會把 upgrade 行計入，數值正確。
19. **重置配點位置變更**：BuildDialog 不再有重置按鈕（只提示找艾洛溫）；艾洛溫重置第 1–3 次免費、第 4 次起 50／100／150… 金幣（`hub.respecUsed` 記在存檔）；`respecBuild` 修正為退還未投入＋已投入全部點數——與前輪「BuildDialog 免費無限重置」行為不同，屬 D-4 刻意變更。
20. **切換區域不重置試煉場**：`setZoneAction` 只切 `zoneId`，不重建 `GameSim`；在試煉場中途回灰燼堡（含找艾洛溫治療）再出門會回到原本的波次／敵人配置（暫停中的敵人原樣保留）。重新載入頁面／重新載入存檔才會以新 `GameSim` 從第 1 波開始；`save` 不保存試煉場中途的波次、敵人、地面戰利品。`restAtHub` 只補生命／藥水／翻滾，不清冷卻或增益。**D-5 起**：由章節區回樞紐時背景 sim 會重建為 proving；由樞紐進章節永遠從 `ch1-a` 第 1 波開始（重溫机制），不存在章節中途檢查點。
21. **第一章平衡為初版**：`ch1-b` 開場即 4 屍鴉（中距）+2 棘犬，站著不動數秒內會被打死（實測 140 HP 玩家在等待期間死亡）；Boss HP 1250 與獎勵（260 XP＋擊殺 XP）會讓低等角色在第一章內連升多級（實測 Lv 3→12 含多次重溫）；尚未做 10 分鐘 soak 或數值調校，D-7 前建議用真實操作試玩一輪再調 `content/chapter.ts`。
22. **沉鐘禮拜堂底板非精確**：`maps/map-ch1-b.jpg`（QA FAIL）只當 0.44 冷色遮罩的氛圍底圖；`ARENA_CH1_B` 的 4 柱＋2 火盆是自訂可走區障礙，視覺上不與圖片中的柱／長椅對齊（可接受但非像素對位）。`ch1-a`／`ch1-boss` 也採「整張 16:9 地圖拉伸填滿 2:1 世界座標＋深色遮罩」而非精確等距對位。
23. **鳴鐘守 Boss 實作細節**：Boss 追逐只有直線轉向＋碰撞滑動（不跑 A*；競技場只有角落火盆所以可接受）；Boss 被暈眩時 `updateBoss` 不執行（預警圈計時暫停，暈眩上限 0.4 s）；P2/P3 的塔鐘干擾圈子位置固定（`BELLWARDEN.hazards.points`）；Boss 戰中途重整頁面會重置 Boss 血量與階段（不保存 Boss 戰狀態）。
24. **章節存檔**：`chapter{ch1Cleared,ch1Clears}` 是 v4 加值欄位（`SAVE_VERSION` 仍 4，未升 v5）；章節中途（`ch1-a`／`ch1-b`）重整頁面會從該區第 1 波重新開始（只保存 `zoneId`，不保存波次／敵人）；`chapterClear` 結算視窗為 transient 不落盤；`ch1-boss` 重載重置 Boss 戰。
25. **章節任務簡化**：沒有 NPC 接取／回報流程（進入章節自動啟動 `q.ch1.*`）；`talk` 事件類型與 `QuestDef.match` 已預留但 `talk` 未使用；馬拉只發循環委託＋顯示 5 條試煉場紀錄（章節任務只在 HUD 追蹤）。通關獎勵物品 ilvl 實際會因稀有度加成而 ≥ 8（測試只斷言 ≥ 8）。
26. **音訊載入策略**：55 個 WAV 於首次解鎖時一次預載（3.24 MB，`sfxLoaded 55/55` 實測）；音樂／環境為場景切換時 lazy fetch+decode（首次切換可能有短暫延遲，`music_hub` 與 `amb_hub_embers` 同時解碼）；`music_victory` 回落 `music_hub` 依賴 `AudioBufferSourceNode.onended`；背景分頁仍會播放音樂（未接 `visibilitychange` 暫停）；`AudioDirector.scheduleSeamLoop` 用 `window.setTimeout` 提前排下一圈，分頁被重度節流時熱接縫可能晚一點或重疊（前景正常）。
27. **音訊未人耳試聽／混音未調**：延續 §4 第 8 點；`SFX_TRIM`／SFX bus 0.55／環境 ×0.7 皆為初始值，需實聽後微調；缺檔 fallback 僅有既有 25 事件有合成，新增 30 事件缺檔會靜音（不報錯）。VFX 貼圖（`vfx/vfx-01..02.png`）仍未接入（D-6 選配）。
28. **無 Playwright／E2E／soak**：仍以 Vitest（162）＋dev hook（`tick`／`audio`）＋in-app browser 實測；Vite chunk 2.29 MB 警告為 Phaser 本體；章節與 Boss 的即時手感（非 iframes 無敵）未經真人完整遊玩。
29. **公開 repo／部署（2026-12-24 新增）**：repo 為 **Public**（GitHub Free 方案下 Pages 需要公開 repo）；原始 zip 與 `art/incoming/*.png` 原圖**不在 repo**（新 clone 只能從 `public/assets/` 取得已後製素材；要重跑 `process-incoming-art.ps1` 或 `process-p2d-art.ps1` 需自備原圖／zip）。`art/incoming/audio/README.md` 是紅字化版本，與原始交付包不同（原始包仍在本機根目錄、未入庫）。舊 repo `duskhollow-archive` 為私人（仍佔帳號空間，可日後手動刪除）。GitHub Actions CI 只跑 `npm run build`，**不跑測試**；部署約 45–60 秒才生效（push 後不是立即）。GitHub Pages 是靜態站，無後端／多人／排行榜；試玩者資料只存在各自瀏覽器 IndexedDB／localStorage。Production build 沒有 `window.__duskhollow` dev hook（除錯請用 `npm run dev`）。本機 in-app browser 視窗只有 **912×686**（dpr 1.25），更寬／更高解析度（1366×768、1920×1080）的 HUD 版面只按 CSS clamp 推算，尚未逐一截圖 QA。HUD 改版後 Boss 戰（boss bar／subtitle）與章節結算在 912×686 下之疊放未重新截圖確認（先前版本通過）。

---

## 5. 美術生產狀態與接手方式

### 5.1 目前狀態（2026-12-23：D-4 完成＋音訊包收件更新）
- `art/raw/`：56 張原圖（＋`MANIFEST.json`），**不要修改**。24 張重點 raw 逐張視覺 QA **全部可用、無一張需重生**（偏差：`ICON_SHEET_SET_EMBLEMS` 實為 3×2、`ICON_SHEET_LEGENDARIES` 的 Hollow Crown 是頭盔造型、`CHR_*_TURN` 僅斜前／斜後參考視角）。逐資產表見 [`ART_MISSING_BRIEF.md`](./ART_MISSING_BRIEF.md) §2。
- `art/incoming/`：**已收到 `DUSKHOLLOW_Missing_Art_Pack.zip`** → 31 PNG＋`notes.md`＋`MANIFEST.json`（原圖未改；`art/incoming/README.md` 已更新狀態）。**全部已後製**（`scripts/process-incoming-art.ps1 --all`）。
- **已後製接入**（`public/assets/art/`，明細 `ART_ASSETS.md` §1＋§3）：
  - 舊有：`title-bg.jpg`、`emblem.jpg`、3 職業立繪、18 張技能圖示；另 `env-ch1-a.jpg`、`env-ch1-hub.jpg` 已輸出未接入。
  - 新圖包：`sprites/{ironbound,gloamhunter,cinderweaver,thrall,knight,briarhound,shrike}.png`（4×4 透明 atlas，**GameScene 已用於三職業玩家＋空殼奴／墓縛騎士**；briarhound／shrike 待 D-5 新敵人）、`items/*.png` 8 張（**已接入背包／裝備／提示／材料列**）、`ui/crest-*.png` 6 張（**HUD＋角色建立已用亮版**）、`ui/tab-*.png` 8 張（**全部已用**：BuildDialog 3 分頁＋D-4 樞紐按鈕 `inventory`／`skills`／`settings`、Mara 委託紀錄 `quests`、Old Pell 分頁 `inventory`／`codex`）、**`npc/{mara,orrin,oldPell,elowen}.png`（D-4 已接入 `HubView` 站點與 `HubDialog` 立繪）**、**`maps/map-ch1-hub.jpg`（D-4 已接入樞紐背景 `mapArtUrl('ch1-hub')`）**。
- **已後製、D-5 已接入（圖像）**：`maps/map-ch1-a.jpg`（泣松林底板）、`maps/map-ch1-b.jpg`（僅作 0.44 冷色遮罩氛圍底圖）、`maps/map-ch1-boss.jpg`（鳴鐘塔底板）、`sprites/briarhound.png`／`shrike.png`（棘犬／屍鴉 atlas，`shrike` `flying=true` 輪播 4 欄）、`boss/bellwarden-p1..p3.png`（`bossArtUrl(1|2|3)` 立繪／階段／Boss 血條頭像）。
- **已後製、尚未接入（後續用）**：
  - `sprites/npc-hub.png`（2×2 atlas，未直接用；目前用 4 張 NPC 單圖）。
  - 其餘 `maps/map-ch{2..4}-*` 與 `map-ch4-*` 共 12 張（1920×1080 JPEG）→ 後續章節（CH2_B／CH4_HUB／CH4_A／CH4_BOSS WARN；選用建議見 `ART_ASSETS.md` §3.4）。
  - `vfx/vfx-01.png`、`vfx-02.png`（4×4、256 cells、1024² RGB 黑底加法）→ D-6 選配／FX（尚未接入）。
- **已接入（D-6 完成；音訊）**：**外部音訊包 `DUSKHOLLOW_Audio_Pack.zip`（2026-12-23，27.33 MB，保留在專案根目錄）→ `art/incoming/audio/` 67 檔／27.83 MB**＝65 音訊檔（**配樂 7**：`music_title`／`music_hub`／`music_ch1_explore`／`music_boss_bellwarden`／`music_ch1_chapel`／`music_ch1_boss_p3`／`music_victory`；**環境 3**：`amb_hub_embers`／`amb_ch1_wind`／`amb_ch1_chapel`；**音效 55**：`sfx_*.wav`＝技能 11＋Boss／新敵人 6＋樞紐 UI 13＋既有 25 事件 1:1）＋交付方 `README.md`＋`MANIFEST.json`。已通過 zip 逐檔 SHA-256（67/67）與格式／解碼／峰值／循環邊界驗證（`ART_ASSETS.md` §5.2、`AUDIO_BRIEF.md`「交付狀態」）。**D-6 已輸出到 `public/assets/audio/`（65 檔，`scripts/process-audio.ps1`）並接入 `Sfx.ts`（55 事件）／`AudioDirector.ts`／`SettingsControls.tsx`（三音量滑桿）／`GameScene.ts`（事件掛鉤與 Boss 字幕）**；全包仍未經人耳試聽，風險見 §4 第 8 點、§6 D-6 接入紀錄。
- **已後製、尚未接入（後續；圖像）**：`vfx/vfx-01.png`、`vfx-02.png`（4×4、256 cells、1024² RGB 黑底加法）→ D-6 選配／FX（未做）。`maps/map-ch1-a.jpg`／`map-ch1-b.jpg`／`map-ch1-boss.jpg`／`boss/bellwarden-p1..p3.png`／`sprites/briarhound.png`／`shrike.png` 已於 D-5 接入（見上）。
- **仍未提供／未後製**：P1-7 後續章節新敵人／Boss sprite、§5.7 可選加分（世界地圖、自訂游標、章節結算插畫、NPC 表情、PWA 圖示）、交付方自評想替換的擬聲類音效（`sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt`，可用 `-v2` 補件）；raw 的 `NPC_CORE_PORTRAITS`（對話胸像）、`CH1_ENEMY_SHEET`、`CH1_PROPS_SHEET`、`ENV_CH1_*`、`KEY_LOADING_CH1`、raw 物品圖示表 5 張、`UI_*` 4 張、CH2–4 場景等仍未後製（非 D-4／D-5／D-6 阻塞項，新圖包與音訊包已可替代大部分）。

### 5.2 收到新圖時的處理流程（`art/incoming/` → 遊戲；本輪已照此跑完第一包）
1. 檢查 `art/incoming/` 新檔（用 `-v2` 不覆蓋舊檔）與 `notes.md`／`MANIFEST.json`；對照 `ART_MISSING_BRIEF.md` 的規格（4×4／2×2／4×2 格數、16:9、背景色、無文字）確認是否可用。
2. 以 `visual-qa` 子代理逐張檢查（內容是否符合、格數／面向／順序、有無切邊／鄰格混入／文字）；批次切小（≤4–5 張）並要求簡短條列；若子代理回空，用同 sessionID 追問「不要再用工具，純文字回覆」。
3. 後製（**寫進 `scripts/`、原圖不動**）：既有 `scripts/process-incoming-art.ps1` 已涵蓋本次全部類型 — 灰底 `#7A7A7A` sprite 表（`--sprites`：per-cell keying＋union crop＋錨點 → 1024² atlas；`--npc`：2×2 → 768²＋4 單圖；`--boss`：單圖 640px 透明）、深底圖示表（`--icons`／`--ui`：連通元件切圖＋固定 #16161B 底板）、VFX（`--vfx`：等格縮放）、地圖（`--maps`：1920×1080 JPEG q82）。**音檔（2026-12-23 已收到 65 檔於 `art/incoming/audio/`，D-6 待辦）**：原檔為 OGG（配樂 7＋環境 3）與 WAV（音效 55），D-6 要新增腳本輸出到 `public/assets/audio/`（可原格式複製，不需後製）並接入；見 §6 D-6 與 `ART_ASSETS.md` §5。
4. 接入：角色／敵人 sprite → 已做（`render/sprites.ts`＋`GameScene`；新敵人只需在 `EnemyKind`／`ACTOR_ATLASES` 加 key 並在 `enemyAtlas(e.kind)` 對到）；地圖底板 → D-4 樞紐背景（`map-ch1-hub.jpg`）／D-5 章節（需先做 `SimOptions.arena` 注入）；NPC 全身 → D-4（`npc/*.png` 站點、`sprites/npc-hub.png` 或 `atlas.json` 錨點可參考）；Boss 階段 → D-5（`bossArtUrl(1|2|3)`）；物品圖示 → 已做（`ItemIcon`；新基底只需加 `ITEM_ART_IDS` 與 `items/<id>.png`）；職業徽記／分頁圖示 → 已做（`classCrestUrl`／`tabIconUrl`）；VFX → D-6。接入後補測試（如 `sprites.test.ts`）＋ dev hook 驗證。
5. 更新 `docs/ART_ASSETS.md`（新後製清單、切法、QA 結論、偏差）與本文件附錄。
6. **沒收到新圖也照常開發**：先灰盒＋程式繪製＋已後製素材，不要等美術。

### 5.3 美術素材的後製／接入優先順序（更新）

**(A) 新圖包：已後製、D-5～D-6 直接拿來接入（不必再後製）**
1. **D-4 樞紐（已完成）**：`maps/map-ch1-hub.jpg` 已作為 `HubView` 背景（`mapArtUrl('ch1-hub')`，16:9 等比例置中框＋深色漸層）；NPC 站點與對話框立繪用 `npc/{mara,orrin,oldPell,elowen}.png`（`npcArtUrl(id)`，384px 透明）。`sprites/npc-hub.png`（2×2，錨點 0.5,0.997）與 `env-ch1-hub.jpg` 仍未使用；raw `NPC_CORE_PORTRAITS` 胸像仍未後製（可作日後更精緻的對話頭像）。
2. **D-5 泣松林**：`maps/map-ch1-a.jpg`（PASS，最空曠 50–55%）；**沉鐘禮拜堂**：`MAP_CH1_B` 為 FAIL（四角黑底、被柱／長椅／鐵鏈／水道分割）→ 先程式繪製底板，或把 `map-ch1-b.jpg` 放進深色遮罩容器＋自訂可走區，不建議直接整幅當底板。
3. **D-5 鳴鐘塔 Boss 場**：`maps/map-ch1-boss.jpg`（PASS，圓形平台約 35.5°、4 火盆、上緣偏左巨鐘）；Boss 階段立繪 `boss/bellwarden-p1.png`（raw 去背）→ `-p2.png` → `-p3.png`（640px 透明；`bossArtUrl(phase)`）；階段切換可直接用 `setTexture`／`<img>` 換檔（DOM 血條頭像可直接用 `<img src={bossArtUrl(phase)}>`）。
4. **D-5 新敵人**：`sprites/briarhound.png`、`sprites/shrike.png`（4×4 透明 atlas，已在 `ACTOR_ATLASES`；接新 `EnemyKind` 後 `GameScene` 會自動用 sprite，`shrike` 記得 `flying` 輪播 4 欄）；若需要頭像可用 `CH1_ENEMY_SHEET`（raw，未後製）或 atlas 第 0 格。
5. **D-6／FX**：`vfx/vfx-01.png`、`vfx/vfx-02.png`（4×4 256 cells，`vfxArtUrl('01'|'02')`；`VFX_02` (1,1) 箭尾在來源被切、8/16 格貼邊 → 用時逐格挑選；`VFX_01` 灰煙／塵土格加法偏弱，改 screen／alpha 或只取亮系格）。
6. **CH2–CH4 地圖**（下一章用）：PASS＝`ch2-hub`、`ch2-a`、`ch2-boss`、`ch3-hub`、`ch3-a`、`ch3-b`、`ch3-boss`、`ch4-b`；WARN＝`ch2-b`、`ch4-hub`、`ch4-a`、`ch4-boss`（詳 `ART_ASSETS.md` §3.3）。
7. **未接的 UI 小圖示**：`ui/tab-{inventory,quests,codex,save,settings}.png` 已備妥（128px），可接背包／任務追蹤／未來的圖鑑／存檔／設定入口；`crest-*-dim.png` 3 張可作未選中職業卡。

**(B) 剩餘 raw 的後製優先順序（選配，不阻塞 D-4／D-5）**
1. `NPC_CORE_PORTRAITS`（2×2 胸像、深色棚景底、TL Mara／TR Orrin／BL Old Pell／BR Elowen）→ 裁 4 張對話頭像（raw 胸像比新圖包全身圖更適合對話框）。
2. `ICON_SHEET_WEAPONS`／`ARMOR_JEWELRY`／`CONSUMABLES`／`LEGENDARIES`／`SET_EMBLEMS`（深黑灰底；`ARMOR_JEWELRY` 下排偏上需依 bbox 切；`SET_EMBLEMS` 是 3×2）→ 讓其餘 23 個基底與 3 個材料也有 raster 圖示（目前只有新圖包 8 個 id 有圖，其餘 SVG fallback）。
3. `CH1_PROPS_SHEET`（4×2、順序吻合；拱門與手推車略微跨格 → 手動 bbox）→ 場景裝飾；`CH1_ENEMY_SHEET`（2×2 去背）→ 圖鑑／對話立繪。
4. `ENV_CH1_HUB`／`ENV_CH1_B`／`ENV_CH1_BOSS`／`ENV_CH1_A`／`KEY_LOADING_CH1` → 章節背景板／載入／章節結算背景（若想用繪景插畫取代地圖底板）。
5. `UI_PANEL_FRAME`（9-slice；外框貼邊）、`UI_ORB_FRAME`、`UI_SKILL_SOCKET`（去背）、`UI_MATERIAL_SWATCHES`（切 4 張 1024px）→ 選配 UI 框件。
6. `CHR_*_TURN`：只作生圖參考，不接入。

### 5.4 裁切方法（保留）
- **技能表（深炭底 3×2，JPEG）**：`scripts/process-p2d-art.ps1`（內嵌 C# 以 GDI+ LockBits 掃全解析度像素）：逐像素建立欄／列佔用投影（與背景色差 >30），把所有內容 run 依「最小間隙優先」合併到剛好 3 欄 × 2 列（漂浮火星、細火焰尾會被併入最近的圖案區塊），再於每區塊內用較低門檻（>16，涵蓋微光與尖端）掃出完整 bbox；正方形邊長＝bbox 最長邊＋2×12px padding、以 bbox 中心對齊、夾在畫布內 → 256×256 JPEG q88。**不可等分硬切**；不可用稀疏取樣投影或低解析度 bbox（會漏掉細火焰尾／漂浮火星而切邊）。Cinderweaver 技能表 6 格順序＝(1) Ember Bolt (2) Kindle (3) Frostveil Nova (4) Ashen Ward (5) Meteor Sigil (6) Gloam Rift，名稱清單必須 6 個全傳，少傳會整體錯位。
- **新圖包的深底圖示表（`ICON_SHEET_MISSING_01`／`UI_CLASS_CRESTS`／`UI_TAB_ICONS`，PNG、固定 #16161B 底板）**：**不要用上面的投影法**（會被格縫微亮帶、跨格 fragment、隔壁列頂端亮點汙染；本輪試過三版才穩定）。用 `scripts/process-incoming-art.ps1::CutDarkBlocks`：核心閾值 58 連通元件（8 連通、≥120px、依質心分到名義格）→ 每格在「核心 bbox ±160px 且不超過與鄰格核心 bbox 中點」視窗內以閾值 46＋投影 noiseMin 2 refine bbox → 等比例縮到內容佔輸出 ≤86%、內容中心對齊畫布、貼在 #16161B。換表或改門檻後要跑「輸出內容 bbox 對底板」數值檢查（留白：icons ≥15px、crests ≥18px、tabs ≥8px）。
- **灰底 sprite 表（`SPR_*`／`NPC_HUB_SPRITES`／`B1_BELLWARDEN*`）**：`BuildGreyAtlas`（每格 10px 邊框環中位數背景 → max-channel 差 alpha ramp `lo=15, hi=38` → un-premultiply；全表 union bbox + pad 統一裁切框與腳底錨點，輸出 1024²（NPC 768²）RGBA、cell 256／384）與 `CutGreyFigure`（單圖 640px）。`lo` 太低會留下腳底灰色方塊、太高會吃角色暗部。
- 維持「先灰盒＋DOM UI、系統先可玩」，不要讓美術阻塞開發；每張新後製先以 `visual-qa` 檢查（＋數值自檢）並更新 `ART_ASSETS.md`。

---

## 6. 下一階段：D-7（第二章）與延伸

> **D-0～D-6 已全部交付**（D-5 第一章、D-6 音訊已於 2026-12-23 完成；GitHub Pages 發布與 HUD dock 改版於 2026-12-24 完成）。以下保留 D-4～D-6 的交付紀錄，並列出 D-7 與後續待補；**每個子階段都要可玩、可測、可 build，push 後確認 Pages 部署成功，並更新本文件附錄。**

### D-4 灰燼堡 Cinderhold 樞紐 — 已完成（2026-12-23）
- 已交付：DOM 樞紐（`HubView`：`map-ch1-hub.jpg`＋`npc/*.png` 站點＋身分列／錢包／背包・技能・暫停／底部傳送門）、4 位 NPC 對話框（`HubDialog`：Mara 循環委託＋誓約紀錄；Orrin 購買／出售／淬煉 +1～+5＋更新貨物；Old Pell 倉庫 40＋圖鑑；Elowen 祝禱／重置配點 3 次免費後收金幣／傳送點）、存檔 v4（`zoneId`＋`hub`）、樞紐 ↔ 試煉場雙向傳送＋進出自動存檔、BuildDialog 重置配點移至艾洛溫、`respecBuild` 退還全部點數修正。詳 §0、§1.2、§3.1、§4（15–20）、附錄。
- 刻意留下的延伸（D-5／未來）：第一章傳送門 disabled「即將開放」；倉庫跨角色共享／4 頁分類；圖鑑套裝與完整故事；主線任務 giver（目前 Mara 只發循環委託＋顯示 5 個試煉場任務紀錄）；`sprites/npc-hub.png`／`env-ch1-hub.jpg`／raw `NPC_CORE_PORTRAITS` 未使用。

### D-5 第一章流程 — 已完成（2026-12-23）
- **已交付**：`ch1-a` 泣松林（3 波）→ `ch1-b` 沉鐘禮拜堂（3 波，`map-ch1-b.jpg` 冷色遮罩氛圍底）→ `ch1-boss` 鳴鐘塔 **鳴鐘守**（3 階段 Boss：`slam`／`volley`／`nova` 地面預警圈、P2+ 鐘鳴干擾、P3 增援 2 屍鴉、DOM Boss 血條＋`bossArtUrl(1|2|3)`、DOM 字幕）→ `ChapterClearDialog` 章節結算（150 金幣／260 經驗／燼塵 6／碎片 2／稀有物品、可重溫）→ 回灰燼堡；新敵人棘犬／屍鴉；4 條主線任務（`q.ch1.*`）；`chapter` 存檔 v4 加值；`SimOptions.zoneId`／`arena` 注入；`GameScene.enterZone` 依 zone 重建。實作位置：`src/content/chapter.ts`、`src/game/sim/chapter.ts`、`src/game/sim/arena.ts`（`ARENA_CH1_*`）、`src/game/sim/GameSim.ts`（章節波次／Boss）、`src/game/render/GameScene.ts`、`src/ui/Hud.tsx`（章節波次列／Boss 血條／字幕）、`src/ui/ChapterClearDialog.tsx`、`src/ui/HubView.tsx`（第一章傳送門）、`src/app/store.ts`（`completeChapterAction` 等）。以下為原始設計紀錄（保留）：
- 泣松林 → 沉鐘禮拜堂 → **鳴鐘守 The Bellwarden**（2–3 階段 Boss：前搖、地面預警、Arena 機制如鐘聲干擾／鐘繩；Boss 血條用 DOM UI＋`bossArtUrl(phase)` 階段頭像）→ 章節結算（經驗／金幣／裝備、任務完成、點燃守望火）→ 回灰燼堡。
- 接入點：`ZoneId`（`src/game/sim/hub.ts`，目前 `'hub' | 'proving'`）擴充章節 zone（如 `'ch1-a' | 'ch1-b' | 'ch1-boss'`）、`normalizeZoneId` 白名單、`SaveData` 版本相容（可在 v4 上加值或升 v5 並補遷移測試）；`App.tsx` 目前只有 `zoneId === 'hub'` 顯示 `HubView`、其餘顯示 `Hud`——章節 zone 可沿用 `Hud` 但 `GameScene.restartRun`／`setZoneAction` 需依 zone 建對應 `GameSim`（章節地圖／波次／Boss）；回灰燼堡可沿用 `PauseDialog.onReturnHub`／`setZoneAction('hub')`。`GameSim.arena` 目前固定 `ARENA`（`readonly arena: ArenaDef = ARENA`），需可注入（`SimOptions.arena`、spawnPoints、chest 位置）或依 zone 建場景模組；`GameScene` 底板目前是 `ArenaArt.createArenaCanvas()`（`ARENA_TEXTURE_KEY`），章節場景可換成 `mapArtUrl('ch1-a')`／`mapArtUrl('ch1-boss')` 圖層＋遮罩＋自訂可走區。`GameScene.update` 的 `frozen` 目前把 `zoneId === 'hub'` 視為凍結——新增章節 zone 時不要讓它被誤判。
- 3–4 主線任務＋支線骨架：擴充 `content/quests.ts` 事件種類（`talk`、`enterZone`、`bossKill`…；`zod` enum 也要加）與 `sim/quests.ts`、`GameScene.questEventAction`；HUD 追蹤沿用；瑪拉可作主線接取／回報（`HubState.bounty` 的 accept/claim 流程可參考或擴充 `QuestDef` 加 `giver`／`accepted` 狀態）。`questEventAction` 已內建呼叫 `applyBountyEvent`（只對 kill/wave/chest 生效），新增事件不影響。
- 新敵人：atlas 已備 `sprites/briarhound.png`（棘犬）、`sprites/shrike.png`（屍鴉；`GameScene` 已有 `(e.kind as string) === 'shrike'` → `flying=true` 輪播 4 欄）＋既有 `thrall`／`knight`；擴充 `EnemyKind`（`sim/types.ts`）、`content/combat.ts`（`ENEMIES` 與 `enemyXp`）、`GameSim.spawnEnemy`／`enemyAttackSpec`／`waveComposition`、`GameScene` 的 `enemyAtlas(e.kind)` 會自動使用 `ACTOR_ATLASES` 既有 key；`src/game/render/sprites.test.ts` 可能需同步。遠程敵人若要發射投射物：`ProjectileState` 目前只打敵人，需加陣營欄位或敵方投射物陣列。圖鑑 `CODEX_MONSTERS` 已有 `briarhound`／`shrike`／`bellwarden` 條目，擊殺 `codexDiscoverAction('monsters', kind)` 會自動解鎖（`knight`／`thrall` 已通）。
- 場景素材：`maps/map-ch1-a.jpg`（泣松林 PASS）、`maps/map-ch1-boss.jpg`（鳴鐘塔 PASS）；**`map-ch1-b.jpg`（沉鐘禮拜堂）QA FAIL（四角黑底非滿版、被柱／長椅／鐵鏈／水道分割）→ 用深色遮罩＋自訂可走區，或先程式繪製底板**。Boss 立繪／階段：`bossArtUrl(1|2|3)`（p1 raw 去背、p2／p3 新圖包；640px 透明）。

### D-6 音訊與無障礙延伸 — 已完成（2026-12-23；素材 `art/incoming/audio/` 65 檔已全數接入）

- **接入紀錄（D-6 實作）**：
  - 輸出：`scripts/process-audio.ps1` → `public/assets/audio/`（65 檔、27.76 MB，SHA-256 自檢；交付方 `README.md`／`MANIFEST.json` 留在 `art/incoming/audio/`）；`assets.ts` 加 `audioUrl()`／`MUSIC_TRACKS`／`AMBIENT_TRACKS`。
  - 音效：`Sfx.ts` 55 事件（`LEGACY_SFX_NAMES` 25＋`NEW_SFX_NAMES` 30）；`sfxFileName()`；`unlock()` 建立 AudioContext 並預載 55 WAV（`decodeAudioData`）→ **實測 `sfxLoaded 55/55`、`sfxFailed []`**；`play(name, {rate,gain})` 用 `AudioBufferSourceNode`＋trim（`SFX_TRIM`），`footstep*` 自動 ±5% 隨機音高；無 buffer 時既有 25 事件走 `playSynth()`，新增事件靜音；`setVolumes({master,sfx,music})` 0–100（clamp）；`SFX` bus = `0.55 × master × sfx`（`enabled=false` 為 0）。
  - 音樂／環境：`musicScenes.ts`（`MUSIC_SPECS` 7、`AMBIENT_SPECS` 3、`MUSIC_SCENES` 8 場景、`musicSceneFor()`、`SEAM_FADE_SECONDS=0.006`）；`AudioDirector.ts`（WebAudio，音樂／環境雙軌，`loop` 曲原生 loop、`seamFade` 曲 `scheduleSeamLoop` 每圈 6 ms fade in/out、`music_victory` 單次後回落 `music_hub`、切換 0.55 s 淡出＋0.6 s 淡入、`setTrack` 檔名去重、環境 ×0.7）；`App.tsx` 首次手勢同時 `sfx.unlock()`＋`audioDirector.unlock()`，`useEffect` 依 `musicSceneFor({phase,zoneId,bossPhase,victoryOpen})` 切場景；實測場景 `title→hub→ch1-a→ch1-b→ch1-boss→ch1-boss-p3→victory→hub` 皆成功載入。
  - 音量分軌：`Settings` +`masterVolume`/`sfxVolume`/`musicVolume`（`SettingsSchema` `.catch(100).default(100)`、`migrateSettings()`、`localStorage` 持久化）；`SettingsControls.tsx` 新增 `VolumeRow` 三滑桿（`#vol-master`／`#vol-sfx`／`#vol-music`，`sound` 關閉時 disabled）；`sound` 保留為總靜音。
  - 事件掛鉤：`GameScene` 技能（暮弩／穿霧箭／棘扇／裂隙箭雨→`arrowFire`；命中→`arrowHit`；`venomFlask`；`frostNova`；`kindleBurst`；`meteorWarn`／`meteorImpact`（新增 `meteor-impact` 事件）；`gloamRift`；`smokeVeil`；`huntersMark`；`wardGain`）；Boss（`boss-telegraph`→`bellWarning`＋字幕／`bellToll`；`boss-phase`→`bossPhase`＋字幕；`boss-strike`→`bossSlam`／`bellToll`；`boss-defeated`→`bellToll`＋結算）；新敵人（`briarSlash`→`briarhoundBite`、`shrikeCry`→`shrikeCry`）；樞紐（`HubView` `uiClick`／`uiOpen`／`uiClose`／`portal`；`HubDialog` `questAccept`／`questComplete`／`coin`／`forge`／`bless`／`portal`）；`GameScene.updateFootsteps()` 依 `movePhase` 輪播 `footstep1..4`；金幣拾取 `coin`。
  - Boss 字幕 DOM：`boss-telegraph`／`boss-phase` → `pushSubtitleAction(key)` → `Hud` `.boss-subtitle` `role="status" aria-live="polite"`（2.6 秒自動清除，不逐幀）；`BossBar` `.boss-bar`（`role="group"`、血條 `role="progressbar"`、`bossArtUrl(phase)`、66%／33% 刻度、`data-phase` 換色）。
  - 未做（可選／待實聽）：`vfx/vfx-01..02.png` 貼圖接入、真實人耳混音調校、`visibilitychange` 暫停音樂。
- **以下 D-6.1／D-6.2 為原始設計紀錄（保留）**：

#### D-6.1 現況與素材（事件名↔檔名映射；接入前基準）

- **接入前現況（已解決）**：`Sfx.ts` 曾為 25 個 WebAudio 合成事件＋`sound: boolean`；`GameScene.ts` 呼叫點見 `grep "sfx.play("`，`HubDialog.tsx`／`HubView.tsx`／`InventoryDialog.tsx` 也有少量 `sfx.play`。**65 個外部音訊檔現已載入**（`public/assets/audio/` 存在，55/55 預載成功）。
- **素材（已驗證，可原格式使用；`ART_ASSETS.md` §5、`art/incoming/audio/README.md`、`MANIFEST.json`）**：
  - 配樂 7：`music_title.ogg`（標題）、`music_hub.ogg`（樞紐）、`music_ch1_explore.ogg`（第一章探索）、`music_boss_bellwarden.ogg`（鳴鐘守 Boss P1/P2）、`music_ch1_chapel.ogg`（禮拜堂）、`music_ch1_boss_p3.ogg`（Boss P3，可選）、`music_victory.ogg`（章節結算，70 s 單次不循環）。全部 48 kHz 立體聲 Vorbis；除 `music_victory` 外皆整檔可無縫循環（0 前奏偏移）；`music_boss_bellwarden`／`music_ch1_chapel` 邊界跳變略高，loop 建議加 5–10 ms 增益交叉淡化（見 §2.4、`ART_ASSETS.md` §5.2）。
  - 環境 3（40 s loop）：`amb_hub_embers.ogg`（樞紐）、`amb_ch1_wind.ogg`（泣松林）、`amb_ch1_chapel.ogg`（禮拜堂）。
  - 音效 55（`sfx_*.wav`，0.09–3.40 s、PCM 16-bit 48 kHz 單聲道）＝**既有 25 事件 1:1**＋**新增 30 事件**。命名規則：`SfxName` camelCase → 檔名 `sfx_<snake_case>.wav`（`hitHeavy`→`sfx_hit_heavy.wav`、`burnHit`→`sfx_burn_hit.wav`、`enemyDie`→`sfx_enemy_die.wav`、`waveStart`→`sfx_wave_start.wav`、`waveClear`→`sfx_wave_clear.wav`、`enemySwing`／`enemySlam`、`levelUp`→`sfx_level_up.wav`、`footstep1`→`sfx_footstep_1.wav`…；完整 `SfxName` 聯集＝既有 25：`swing`／`slash`／`hit`／`hitHeavy`／`burnHit`／`hurt`／`dodge`／`potion`／`enemyDie`／`waveStart`／`waveClear`／`impact`／`deny`／`guard`／`enemySwing`／`enemySlam`／`death`／`brand`／`sweep`／`unbroken`／`detonate`／`counter`／`pickup`／`equip`／`levelUp`＋下表新增 30）。完整逐檔說明、自評在 `AUDIO_BRIEF.md` 與 `art/incoming/audio/README.md`。

**新增 30 個事件名 → 檔名 → 觸發建議**

| 分類 | 事件名（`SfxName`） | 檔名 | 觸發建議（D-6 掛鉤） |
|---|---|---|---|
| 技能 11 | `arrowFire` | `sfx_arrow_fire.wav` | 暮弩射擊、穿霧箭、棘扇連射、裂隙箭雨施放 |
| 技能 11 | `arrowHit` | `sfx_arrow_hit.wav` | 箭矢命中（`projectile-burst`／`hit-enemy`，投射物為箭矢時） |
| 技能 11 | `venomFlask` | `sfx_venom_flask.wav` | 腐毒瓶落地（`landVenomFlask`） |
| 技能 11 | `frostNova` | `sfx_frost_nova.wav` | 霜幕新星施放（cast `frostveilNova`） |
| 技能 11 | `kindleBurst` | `sfx_kindle_burst.wav` | 引燃引爆（cast `kindle`） |
| 技能 11 | `meteorWarn` | `sfx_meteor_warn.wav` | 隕星法陣預警（cast `meteorSigil`，延遲 0.9 s） |
| 技能 11 | `meteorImpact` | `sfx_meteor_impact.wav` | 隕星落地（`meteorBlasts` 命中；見下方第 3 點） |
| 技能 11 | `gloamRift` | `sfx_gloam_rift.wav` | 暮蝕裂隙開啟（cast `gloamRift`） |
| 技能 11 | `smokeVeil` | `sfx_smoke_veil.wav` | 暮幕翻躍（cast `smokeVeil`） |
| 技能 11 | `huntersMark` | `sfx_hunters_mark.wav` | 獵印標記（cast `huntersMark`） |
| 技能 11 | `wardGain` | `sfx_ward_gain.wav` | 灰燼護幕展開（cast `ashenWard`） |
| Boss／新敵人 6 | `bellToll` | `sfx_bell_toll.wav` | 沉鐘氛圍／鳴鐘守召喚鐘聲／章節事件（D-5） |
| Boss／新敵人 6 | `bellWarning` | `sfx_bell_warning.wav` | Boss 蓄力／大招預警（D-5，與 DOM 字幕同步） |
| Boss／新敵人 6 | `bossSlam` | `sfx_boss_slam.wav` | 鳴鐘守鐘槌／重擊落地（D-5） |
| Boss／新敵人 6 | `bossPhase` | `sfx_boss_phase.wav` | Boss 進入下一階段（D-5） |
| Boss／新敵人 6 | `briarhoundBite` | `sfx_briarhound_bite.wav` | 棘犬撲咬／低吼（D-5） |
| Boss／新敵人 6 | `shrikeCry` | `sfx_shrike_cry.wav` | 屍鴉啼叫／振翅（D-5） |
| 樞紐／UI 13 | `uiClick` | `sfx_ui_click.wav` | 按鈕／分頁／NPC 站點點擊、背包操作、面板開啟按鈕 |
| 樞紐／UI 13 | `uiOpen` | `sfx_ui_open.wav` | NPC 對話／面板開啟 |
| 樞紐／UI 13 | `uiClose` | `sfx_ui_close.wav` | 對話／面板關閉 |
| 樞紐／UI 13 | `questAccept` | `sfx_quest_accept.wav` | 瑪拉接受委託 |
| 樞紐／UI 13 | `questComplete` | `sfx_quest_complete.wav` | 瑪拉回報委託完成 |
| 樞紐／UI 13 | `forge` | `sfx_forge.wav` | 奧林淬煉成功 |
| 樞紐／UI 13 | `coin` | `sfx_coin.wav` | 商店買賣／金幣入手 |
| 樞紐／UI 13 | `bless` | `sfx_bless.wav` | 艾洛溫祝禱／免費治療 |
| 樞紐／UI 13 | `portal` | `sfx_portal.wav` | 傳送門／切換區域（樞紐↔試煉場／章節） |
| 樞紐／UI 13 | `footstep1`～`footstep4` | `sfx_footstep_1.wav`～`sfx_footstep_4.wav` | 跑動腳步四變體輪播（±5% 隨機音高） |

#### D-6.2 接入設計（可依實際情況調整，但完成後要更新本文件、`ART_ASSETS.md` §5 與 `AUDIO_BRIEF.md`）

  1. **輸出腳本＋URL helper**：新增 `scripts/process-audio.ps1`（或 `scripts/copy-audio.*`）：把 `art/incoming/audio/` 的 65 個音訊檔輸出到 `public/assets/audio/`（原檔不動；OGG→OGG、WAV→WAV 原格式即可，保持原檔名；只複製 `music_*.ogg`／`amb_*.ogg`／`sfx_*.wav`，不要把交付方 `README.md`／`MANIFEST.json` 一起塞進 public；腳本結尾自我檢查輸出 65 檔與位元組數；若日後轉檔再記錄）。`src/app/assets.ts` 加 `audioUrl(name)`（`assetUrl('audio/' + name)`，尊重 `base: './'`）與型別化清單（`MUSIC_TRACKS`／`AMBIENT_TRACKS`／`SFX_FILES`）。
  2. **`Sfx.ts` 外部音效＋fallback**：`SfxName` 聯集加入上表 30 個新事件；首次解鎖時以 WebAudio `decodeAudioData` 預載 55 個 WAV（48 kHz 單聲道短檔，總計 3.24 MB；或首次播放時 lazy 載入）並用 `AudioBufferSourceNode`＋每事件增益節點池化播放（同事件可重疊，例如連續 `burnHit`／`hit`，避免 `new Audio` 每次延遲）；**單檔缺檔／解碼失敗只對該事件 fallback 回現有 WebAudio 合成**（保留現有 `switch` 合成實作，新事件若無合成則靜音不丟錯；`unlock()` 在無 `window`／無 `AudioContext` 時安全 no-op）；加 `setVolumes({ master, sfx, music })`（或 `setMixer`）取代只靠 `setEnabled` 的單一增益（`enabled`／`sound` 保留作總靜音）；`App.tsx` 第一次 `pointerdown`／`keydown` 的 `sfx.unlock()` 要一併喚醒音樂／環境（`AudioContext.resume()` 或 `audio.play()` 於同一手勢內）。
  3. **事件掛鉤：GameScene（戰鬥／技能）**：`GameScene.handleEvents` 的 `cast` 分支把重用改為專屬（`piercingShot`／`fanOfThorns`／`riftVolley`→`arrowFire`；`venomFlask`→`venomFlask`；`huntersMark`→`huntersMark`；`smokeVeil`→`smokeVeil`；`kindle`→`kindleBurst`；`frostveilNova`→`frostNova`；`ashenWard`→`wardGain`；`meteorSigil`→`meteorWarn`；`gloamRift`→`gloamRift`）；`projectile-burst`／`hit-enemy`（`HitKind` 或 projectile kind）→`arrowHit`／`venomFlask`（毒瓶落地）／`hit`／`hitHeavy`；`meteorBlasts` 落地目前沒有獨立 SimEvent（在 `GameSim.updateMeteorBlasts` 加事件，或由 `GameScene` 追蹤 `meteorBlasts` 命中時播 `meteorImpact`；查看 `hit-enemy` 的 kind `meteorSigil`）；`venom-cloud`／`smoke-cloud`／`rift-open`／`ward-gain` 已有的事件可視情況搭配；D-5 新事件（鐘聲、Boss 前搖／蓄力、轉階段、新敵人棘犬／屍鴉）接 `bellToll`／`bellWarning`／`bossSlam`／`bossPhase`／`briarhoundBite`／`shrikeCry`。
  4. **事件掛鉤：樞紐／UI（DOM）＋腳步**：`HubView` 的 `openNpc`／`travelToProving`／工具列按鈕 → `uiClick`／`uiOpen`（`HubDialog` 開啟）／`uiClose`（關閉，可用 `Modal` onClose 或觸發按鈕）／`portal`；`HubDialog` 的 accept／claim／buy／sell／restock／refine／deposit／withdraw／respec／heal → `questAccept`／`questComplete`／`coin`／`forge`／`bless`；`InventoryDialog` 的裝備／移動／拆解 → `uiClick`／`equip`；`PauseDialog`／`BuildDialog`／`CharacterSelectDialog` 開關 → `uiOpen`／`uiClose`／`uiClick`（避免同一動作重複響兩次）；`GameScene` 依 `sim.player.movePhase` 的相位跨越（每半步或每步）輪播 `footstep1..4`（用 `fxRng`／`Math.random`，**不要用 `sim.rng`**；樞紐是 DOM 場景無走動，故不需腳步；SSR／Node 測試無 `window` 時 no-op）。
  5. **音樂／環境播放器＋音量分軌**：新模組（如 `src/game/audio/Music.ts` 或 `AudioDirector.ts`）＋React 驅動（`App` 以 `phase`／`zoneId`／Boss 階段呼叫 `director.setScene(...)`）：依場景切換——標題 `music_title`；樞紐 `music_hub`＋`amb_hub_embers`；試煉場（目前）可先沿用 `music_hub` 或 `music_ch1_explore`（章節 D-5 完成後：`ch1-a`→`music_ch1_explore`＋`amb_ch1_wind`；`ch1-b`→`music_ch1_chapel`＋`amb_ch1_chapel`；`ch1-boss`→`music_boss_bellwarden`、P3→`music_ch1_boss_p3`；章節結算→`music_victory` 單次，播畢切回 `music_hub` 或靜音）。BGM／環境／音效分軌增益：`master = (masterVolume/100)`、`sfx = sfxVolume/100`、`music = musicVolume/100`，BGM 與環境共用 `music` 軌（或環境再乘 0.7 避免蓋過音效；配樂 −15 LUFS／環境 −22 LUFS，環境權重可再低）。`Settings` 新增 `masterVolume`／`sfxVolume`／`musicVolume`（0–100 整數，預設 100；`SettingsSchema`／`defaultSettings`／`loadSettings` 舊 localStorage 遷移補預設；`GameSettings` 加對應 `<input type="range">`＋數值顯示與無障礙名稱，`en`／`zh-TW` 字串同步；保留 `sound` 開關作總靜音最安全，若要移除需同步 `Sfx`／`App`／`SettingsControls`／既有測試／文件）。切歌用 300–600 ms 交叉淡化，同一首不重啟；切背景／暫停時淡出、回來淡入。
  6. **Loop 注意**：
     - 只有 6 首配樂（`music_title`／`music_hub`／`music_ch1_explore`／`music_boss_bellwarden`／`music_ch1_chapel`／`music_ch1_boss_p3`）與 3 首環境 `amb_*` 要 loop：全部是**整檔循環**（起點 0 s、終點＝檔長，無前奏偏移），直接 `loop=true` 即可，不要自己做前奏裁切。
     - **`music_victory` 只播一次**（70.0 s，0.35 s 淡入／3.2 s 淡出）→ `loop=false`，`ended` 後切回 `music_hub` 或靜音；不要讓它循環。
     - **`music_boss_bellwarden`（邊界跳變 −22.8 dBFS）與 `music_ch1_chapel`（−34.3 dBFS）** 在 loop 接縫要加 **5–10 ms 增益交叉淡化**：首選 WebAudio `AudioBufferSourceNode`（`loop=true`）＋在每圈結尾前 5–10 ms 把 gain ramp 到 0、開頭 ramp 回 1，或雙 source 重疊 5–10 ms；`HTMLAudioElement.loop` 精度較低、做不出 5–10 ms ramp，僅作 fallback。
     - 其餘 4 首配樂（≤ −52 dBFS）與 3 首環境（≤ −41 dBFS）邊界極低，`loop=true` 不需額外處理。
     - 切換場景（例如 Boss P2→P3）用 crossfade 覆蓋舊曲結尾，不要等舊曲 `ended`；`zoneId==='hub'` 凍結的是 Phaser `GameScene`，**不可**因此停掉 DOM 音樂／環境。
  7. **Boss 前搖字幕（DOM）＋無障礙**：D-5 在 Boss 大招前搖新增 SimEvent（例如 `boss-telegraph { id, key, vars }`）→ store 新狀態 `subtitle` → `Hud` 上方顯示 `role="status" aria-live="polite"` 字幕（只在事件發生時更新，不逐幀／不用每秒 live region；同一時間只顯示一則、2–3 秒自動清除），同時播 `bellWarning`／`bossSlam`；`Settings` 可加字幕開關（FULL_GAME_PLAN §7.3）；`forced-colors` 下字幕需有邊框、`prefers-reduced-motion` 關閉進出動畫、對比 ≥ 4.5:1；不可只靠聲音傳達（聽障可讀字幕）。
  8. **VFX 可選**：`vfx/vfx-01.png`／`vfx-02.png`（`vfxArtUrl('01'|'02')`，4×4 256 cells）可用於技能／命中特效貼圖（注意 `VFX_SHEET_02` 部分格貼邊、`VFX_SHEET_01` 灰煙格加法偏弱）。
  9. **測試與驗證**：新增純函式測試（事件→檔名映射：既有 25＋新增 30 共 55 個不重複且皆對應磁碟檔名；缺檔 fallback 邏輯；音量設定預設／clamp 0–100／舊 localStorage 遷移；`SettingsSchema`；場景→曲目映射表）；`Sfx` 在 Node 沒有 `Audio`／`AudioContext` 時安全 no-op（目前 `unlock()` 在無 `window` 直接 return，保持可測）；瀏覽器實測 autoplay 解鎖（重整後首次手勢才發聲）、缺檔 fallback（暫時改名模擬）、音量分軌調整與重整後保留、`music_victory` 不循環、Boss P3 切曲、背景分頁行為；重跑 `typecheck`／`test`／`build`。
- **無障礙延伸／回歸**：重跑 Lighthouse（標題、樞紐、戰鬥）與完整回歸（現代／經典、P1–P2D 流程、三職業）；實聽一輪 65 檔（尤其配樂與擬聲類 `sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt`）；注意背景分頁 rAF 與 autoplay 限制（見 §2.4），console 需無 error／warning。

### D-7 建議（2026-12-24 起，尚未開始）

1. **先做人耳實聽與混音微調（半天內）**：開聲音走一輪標題／樞紐／試煉場／ch1-a／ch1-b／鳴鐘守／結算，檢查配樂、環境與音效的相對音量、Boss 警報與字幕節奏、擬聲類音效（`sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt`）。只調常數（`Sfx.ts::SFX_TRIM`、SFX bus 0.55、`AMBIENT_TRIM`、淡入淡出時間），必要時加 `visibilitychange` 淡出音樂；同步 `audio.test.ts`／HANDOFF §1.4。
2. **第二章流程（主功能）**：沿用 D-5 框架——`ZoneId` 加 `ch2-a`／`ch2-b`／`ch2-boss`；`arena.ts` 新 `ARENA_CH2_*`＋`arenaForZone`；`content/chapter.ts` 章節設定一般化（per-chapter `CHAPTER_ZONES`／波次表；`BELLWARDEN` 抽為通用 Boss 設定＋第二章 Boss 新狀態機，`updateBoss` 攻擊表資料驅動）；`ChapterState` 加 `ch2Cleared`／`ch2Clears`（v4 再加值或升 v5＋遷移測試）；`grantChapterClear` 參數化獎勵；`ChapterClearDialog` 依章節參數化；`HubView` 第二章傳送門（第一章通關解鎖）＋`HubDialog` Elowen 同步；`q.ch2.*` 任務；`GameScene.enterZone`／`applyZoneVisuals`／`preload` 加 `ch2-*` 底板；`musicScenes.ts`／`MUSIC_SCENES` 加第二章場景（無新配樂前先沿用）；`nextChapterZone` 需改成跨章節 transition。素材：`maps/map-ch2-{hub,a,b,boss}.jpg` 已後製（`ch2-b` WARN 需遮罩）；**CH2–4 新敵人／Boss sprite 未提供** → 先用既有 atlas 重配色或向量占位（`bossArtUrl` 需擴充）。
3. **VFX 可選**：`vfx/vfx-01..02.png`（4×4 256 cells；`VFX_02` 部分格貼邊、`VFX_01` 灰煙格加法偏弱，逐格挑選）。
4. **其他待補（可穿插）**：第一章平衡（`ch1-b` 開場壓力、Boss 獎勵 XP）；`ch1-b` 可走區與底圖視覺對位；章節中途檢查點／Boss 血量持久化；`talk` 任務與 Mara 主線接取流程；按鍵重綁 UI；技能等級解鎖門檻（1/3/6/10/15/20）與起始配點整理；鍛造重鑄／調和；套裝（2／4 件）與更多傳奇；倉庫（4 頁）／跨角色共享；完整圖鑑；Playwright E2E；10 分鐘 soak test；PWA 離線；raw 後製（§5.3 B，選配）；三職業天賦逐一測試。

### P2D 通過標準（沿用）
- 三職業各 6 主動技能＋天賦＋變體可玩且流派有差異（D-0～D-3 已達：鐵誓者 6＋暮獵人 6＋燼術師 5 主動＋基本攻擊）；樞紐 4 NPC 功能可用（D-4）；第一章可從頭玩到鳴鐘守 Boss 並結算（D-5）；存檔（含新職業與樞紐）遷移通過（已達 v4）；`typecheck`／`test`／`build` 通過；瀏覽器實測 console 無 error／warning。

---

## 7. 接手開發的規則（Guardrails）

1. **先讀再改**：`HANDOFF.md`（本檔）→ `FULL_GAME_PLAN.md` 第 4、5、6、7、8 節 → `ART_ASSETS.md` → 對應原始碼。在現有骨架上擴充，不要重寫。
2. **純模擬邊界**：戰鬥／物品／任務／存檔規則在 `src/game/sim`、`src/game/save` 或純函式模組，不得 import Phaser／React；渲染層只讀狀態與消費事件。
3. **資料驅動**：數值與內容放 `src/content`（新職業或 NPC／敵人資料沿用 kit 模式）；物品、詞綴、技能、變體、天賦、任務、存檔用型別＋Zod 驗證。
4. **所有新字串同步加 `zh-TW.ts` 與 `en.ts`**；不要用 canvas 畫可讀文字（傷害／XP 浮動數字與畫布標記除外）。
5. **原生 Web 平台**：阻斷式視窗 `<dialog>`＋`showModal()`（一律用 `Modal` 元件）；提示用 Popover API；拖放用 Pointer Events＋pointer capture 並附鍵盤替代與 live region；不要 HTML5 DnD。
6. **無障礙與體感**：`prefers-reduced-motion`、`forced-colors`、可見焦點、無障礙名稱、適量 live region、不只用顏色傳達資訊。
7. **原創 IP**：所有素材／名稱／音訊必須原創或明確可商用；`art/raw/` 與 `art/incoming/` 原圖不改（新後製寫進 `scripts/`、輸出到 `public/assets/art/`）；新後製更新 `ART_ASSETS.md`。新圖包原圖為使用外部 AI（Gemini Image Generation）依 `ART_MISSING_BRIEF.md` 生成，無第三方素材。
8. **每個增量都要驗證**：`npm run typecheck`、`npm test`、`npm run build`；用 in-app browser 實測；新增純邏輯加 Vitest 測試。
9. **效能**：React 不逐幀更新；HUD publish 維持 12.5Hz；模擬固定 60Hz；不要用 `sim.rng` 做視覺效果。
10. **HMR／dev server 注意**：見 2.1 與 3.3 第 12 點。
11. **不要未經確認改動**：`art/raw/` 原圖、`FULL_GAME_PLAN.md` 核心方向、P1 已確認預設（現代模式預設、繁中預設、16+ 尺度、原創 IP）。
12. **完成時更新本文件附錄**（P2 進度紀錄）與必要的新發現。

---

## 8. 接手時的第一步清單

- [ ] 讀 `docs/HANDOFF.md`（本檔，含 §0 最新進展、§3.3 陷阱 1–33、§3.4 Git／GitHub／部署規則、§4 限制、§5、§6 D-7 建議）、`docs/NEXT_SESSION_PROMPT.txt`（2026-12-24 交接版）、`docs/ART_ASSETS.md` §3 與 §5（§5.4 接入紀錄）、`docs/AUDIO_BRIEF.md`「交付狀態」、`docs/ART_MISSING_BRIEF.md` §2、`docs/FULL_GAME_PLAN.md` 第 4–8 節（第二章起）。
- [ ] **檢查 repo／Git 狀態**：`git status -sb`、`git log --oneline -3`（應在 `main`、與 `origin/main` 同步；以內部端點關鍵字 `git grep` 應 0 命中，實際位址字串不寫進文件）；公開 repo <https://github.com/davidlee-JoJo/duskhollow>、試玩站 <https://davidlee-jojo.github.io/duskhollow/> 應可存取；`gh run list --repo davidlee-JoJo/duskhollow --limit 3` 最新部署應 `success`。**不要**把 `duskhollow-archive`（私人）改公開、不要在 repo 加入內部端點／密鑰。
- [ ] **檢查素材狀態**：本機 `art/incoming/` 第一包 31 張 PNG＋`art/incoming/audio/` 65 音訊＋README＋MANIFEST 仍在（zip 與 `art/incoming/*.png` 原圖被 `.gitignore` 排除，**不在 repo**，但仍在本機根目錄）；`public/assets/audio/` 65 檔與 `art/incoming/audio/` 逐檔一致（`powershell -NoProfile -ExecutionPolicy Bypass -File scripts/process-audio.ps1 -CheckOnly`）；`art/incoming/audio/README.md` 第 19 行為紅字化版本（「內部端點位址已移除」），**勿補回網址**。若日後有新補件（`*-v2.png`、`sfx_hit-v2.wav`、`music_*-v2.ogg`）依 §5.2 精神處理（原檔不覆蓋；新增／改名音檔要同步 `Sfx.ts` 名稱或 `musicScenes.ts` 規格與測試）。
- [ ] `npm install`；`npm run typecheck`；`npm test`（應 **162/162、12 檔**）；`cmd /c "npm run build"`（exit 0；JS 2,329.47 kB／gzip 638.64 kB；CSS 70.46 kB／gzip 15.17 kB），確認基線全綠。
- [ ] 確認 dev server（5173 交接時有 2026-12-24 08:25 啟動的 Vite 進程在跑；下個 session 可能已被關閉）是新鮮版本；若沒有或編輯後不更新，先重啟 `npm run dev -- --host 127.0.0.1`。開 http://127.0.0.1:5173 玩一輪（**請實際開聲音聽一輪**，尤其配樂與擬聲類音效）：標題→角色選擇→載入（slot1 為 Emberly，可能在試煉場／樞紐）→ 灰燼堡樞紐（4 NPC、音量滑桿）→ 第一章：泣松林 → 沉鐘禮拜堂 → 鳴鐘守（3 階段、字幕、Boss 血條）→ 結算 → 返回灰燼堡；另測灰燼試煉場與 Esc 返回；確認 HUD 底部 dock（XP／技能／藥水／生命／資源球）貼底、主畫面乾淨；必要時用 `window.__duskhollow.tick()`／`audio()` 在背景分頁驅動測試。
- [ ] **依 §6「D-7 建議」開工**：先人耳實聽＋混音微調，再做第二章流程（`ZoneId` `ch2-*`、`ARENA_CH2_*`、`content/chapter.ts` 章節一般化＋新 Boss、`ChapterState.ch2*`、`ChapterClearDialog` 參數化、`HubView` 第二章傳送門、`musicScenes.ts` 第二章場景）；素材 `maps/map-ch2-{hub,a,b,boss}.jpg` 已後製（`ch2-b` WARN 需遮罩），CH2–4 新敵人／Boss sprite 未提供先用占位。其餘待補：VFX 貼圖、第一章平衡、raw 後製（§5.3 B）、按鍵重綁、Playwright、soak。
- [ ] 每完成一塊：`npm run typecheck`、`npm test`、`cmd /c "npm run build"` → in-app browser 實測 → `git add -A && git commit && git push` → 等 GitHub Actions `success` → 驗線上站 → 更新本文件附錄。

---

## 附錄：P2 進度紀錄

| 子階段 | 狀態 | 完成日期 | 備註 |
|---|---|---|---|
| P2A 戰鬥縱深 | **已完成** | 2026-12-21 | 鐵誓者 6 技能、4 槽裝載、24 誓約變體、2×10 天賦、BuildDialog、藝術技能圖示 |
| P2B 戰利品／背包／裝備 | **已完成** | 2026-12-21 | 31 基底／32 詞綴／6 傳奇、稀有度、10 槽、10×6 網格、掉落＋寶箱、拖放＋鍵盤、Popover 比較、拆解／賣出 |
| P2C 進度／存檔／任務基礎 | **已完成** | 2026-12-21 | 等級／XP／升級回饋、4 屬性、IndexedDB 存檔、5 任務＋追蹤；Lighthouse 100／100／100 |
| P2D D-0 職業抽象＋投射物 | **已完成** | 2026-12-21 | ClassKit registry（三職業）、BuildState.classId、normalizeBuild 依職業、SAVE_VERSION 3＋v2→v3 遷移、ProjectileState 系統＋GameScene 繪製；既有 94 測試全綠並更新欄位名 |
| P2D D-1 暮獵人 Gloamhunter | **已完成** | 2026-12-21 | 專注、暮弩射擊投射物、6 技能（穿霧箭／棘扇連射／獵印／暮幕／腐毒瓶／裂隙箭雨）、獵印機制、24 變體、2×10 天賦全生效；立繪＋6 圖示後製接入 |
| P2D D-2 燼術師 Cinderweaver | **已完成** | 2026-12-21 | 燼能、燼火彈、5 技能（引燃／霜幕新星／灰燼護幕／隕星法陣／暮蝕裂隙）、引燃／霜寒／凍結／燃燒地面、20 變體、2×10 天賦全生效；立繪＋5 圖示後製接入 |
| P2D D-3 角色建立與選擇 | **已完成** | 2026-12-21 | 標題→角色選擇（3 格顯示職業／角色名／等級／金幣）→建立角色（職業、名字、難度）或載入；覆蓋／刪除巢狀確認；切換角色；HUD／BuildDialog／存檔依職業動態；難度實際縮放 |
| 美術：Missing Art Pack 導入（追加，非 D 子階段） | **已完成** | 2026-12-21（下午） | `DUSKHOLLOW_Missing_Art_Pack.zip` → `art/incoming/` 31 PNG＋notes＋MANIFEST；`scripts/process-incoming-art.ps1 --all` 後製 7 actor atlas＋NPC 2×2／4 單圖＋Boss P1–P3＋8 物品圖示＋2 VFX＋6 徽記＋8 分頁圖示＋16 地圖（~19.5 MB）；接入：GameScene sprite 層（三職業／空殼奴／墓縛騎士）、ItemIcon（8 新基底＋傳奇精華）、HUD／角色建立徽記、BuildDialog 分頁圖示；NPC／Boss／地圖／VFX 待 D-4～D-6 接入；測試 127/127（新增 `sprites.test.ts` 4）、build 通過、preview 無 dev hook 無 console error、Lighthouse 100／100／100 |
| 音訊：`DUSKHOLLOW_Audio_Pack.zip` 收件（追加，非 D 子階段） | **已收件／已驗證／已接入（D-6 完成）** | 2026-12-23 | 收件驗證見下；**同日 D-6 已輸出到 `public/assets/audio/` 並接入（見 P2D D-6 列）**。原始紀錄： 65 音訊檔（配樂 7／音效 55／環境 3，27.76 MB）＋README＋MANIFEST 解壓至 `art/incoming/audio/`（共 67 檔，zip 27.33 MB 保留根目錄）；對 zip 逐檔 SHA-256 67/67 相同、MANIFEST 65/65 對應；55 WAV 全部 PCM 16-bit／48 kHz／單聲道、峰值 −3.00 dBFS、0 削波、0.09–3.40 s；10 OGG 全部 Vorbis 48 kHz 立體聲、Chromium `decodeAudioData` 完整解碼、時長吻合（150/170/150/150/110/70 s＋40 s×3）；配樂 AI 生成（ACE-Step 1.5，MIT）＋後製、音效／環境為交付方 DSP 合成（CC0 等效）；未經人耳試聽；**未接入、未改任何程式碼**；測試仍 144/144 |
| P2D D-4 灰燼堡樞紐 | **已完成** | 2026-12-23 | 存檔 v4（`zoneId`＋`hub`；v0–v3 遷移、正規化）；`HubView`（`map-ch1-hub.jpg`＋`npc/*.png` 站點、頂部身分列／錢包／I・K・Esc、底部傳送門）＋`GameScene` hub 凍結；`HubDialog`：Mara 循環委託（12 擊殺／2 波次／2 寶箱）＋誓約紀錄、Orrin 8 格商店（限購／更新 25 金幣）＋出售＋淬煉 +1～+5（`upgradeBonusLines` 計入屬性、`+N` 名稱、tooltip 區塊）、Old Pell 倉庫 40＋圖鑑（怪物 5／傳奇 6／故事 3）、Elowen 免費治療／補藥＋重置（前 3 次免費後 50/100/…）＋傳送；雙向傳送（傳送門／Elowen／暫停「返回灰燼堡」）＋進出自動存檔；BuildDialog 重置按鈕移除、`respecBuild` 退還未投入＋已投入全部點數；測試 144/144（新增 `hub.test.ts` 17）、build exit 0（CSS 65.88 kB／JS 2,288.49 kB）、Lighthouse（樞紐）100/100/100、dev 實測＋視覺 QA 5 張 |
| P2D D-5 第一章流程 | **已完成** | 2026-12-23 | `ZoneId` 加 `ch1-a`／`ch1-b`／`ch1-boss`（`normalizeZoneId` 白名單）；存檔 v4 加值 `chapter{ch1Cleared,ch1Clears}`（舊 v4 無欄位自動預設）；`ARENA_CH1_A/B/BOSS`＋`arenaForZone`；`content/chapter.ts`（三區、波次表、`BELLWARDEN`、獎勵）；新敵人棘犬 `briarSlash`／屍鴉 `shrikeCry`＋飛行 atlas；鳴鐘守 3 階段（66%／33%：`slam`／`volley`／`nova`／P2+ 定點 `toll` 鐘鳴干擾／P3 2 屍鴉、控場上限 0.4 s、擊退 ×0.12）；DOM Boss 血條（`bossArtUrl(1|2|3)`、66%／33% 刻度）＋DOM 字幕（`boss-telegraph`／`boss-phase`，2.6 s 清除）；`ChapterClearDialog` 結算（150 金幣／260 經驗／燼塵 6／碎片 2／稀有 ilvl 8 物品、重溫魔法／背包滿折 100 金幣）；4 章節任務（`match`＋detail 過濾）；`GameScene.enterZone` 依 `ui.zoneId` 重建、地圖底板＋遮罩、Boss 立繪／預警圈、`window.setTimeout` 1.7 s 切區；dev hook `tick`／`audio`；`ch1.test.ts` 9 測試（總 162/162、12 檔）；build exit 0（CSS 70.46 kB／JS 2,329.47 kB）；Lighthouse dev 樞紐 100／100／100；瀏覽器實測完整第一章＋重溫，console 無錯 |
| 發布：GitHub＋GitHub Pages（追加，非 D 子階段） | **已完成** | 2026-12-23 晚～12-24 | 公開 repo `davidlee-JoJo/duskhollow`（`main`）＋`.github/workflows/deploy.yml`（push `main` → Node 22 `npm ci` → `npm run build` → `configure-pages` → `upload-pages-artifact` `dist` → `deploy-pages`）；Pages `build_type=workflow`、HTTPS；試玩站 <https://davidlee-jojo.github.io/duskhollow/>；`.gitignore` 新增 `/*.zip`、`art/incoming/*.png`、`--sprites`（首 commit 313 檔約 78 MB；排除 3 個 zip 475 MB 與 31 張原圖 165 MB）；workflow 兩次 `success`（`51276441542`、`51279239935`）；線上 index／JS／音訊／地圖／立繪全 200，production 實測 標題→角色選擇→建立→樞紐 console 無錯；敏感位址清理：`art/incoming/audio/README.md` 內部端點紅字化、歷史改寫為乾淨單一 commit `72ce9c4`、舊 repo 改名 `duskhollow-archive` 設 Private＋刪 Pages、新 `duskhollow` 建 Pages 重推；本地 `git gc --prune=now` |
| UI：HUD 底部 dock 貼底改版（追加） | **已完成** | 2026-12-24 | commit `6ed8db8`；`src/styles/global.css`：`.hud` `justify-content: flex-start`＋`.hud__bottom { margin: auto auto 0 }`（修掉 `space-between` 把 dock 置中的問題）、`.orb` `clamp(84px, 9.4vw, 126px)`、`.slot` `clamp(46px, 4.1vw, 58px)`、`.skillbar` padding、`.belt-slot` 26px、`.hud__hint` 11px、`.hud::before` 遮罩 `clamp(138px, 21vh, 196px)`、`.toast` 底距 `clamp(190px, 27vh, 246px)`、`max-height:640px` 再縮一級；dev 912×686 實測 技能欄 top 313→544、XP 287→521、球 343→570（底部 656/686）；typecheck／162 tests／build exit 0（CSS 70.46 kB／gzip 15.17 kB） |
| P2D D-6 音訊與無障礙延伸 | **已完成** | 2026-12-23 | `scripts/process-audio.ps1` 輸出 65 檔到 `public/assets/audio/`（原檔不動、自檢 SHA-256；可 `-CheckOnly`）；`Sfx.ts` 55 事件（既有 25＋新增 30；`sfxFileName`；`decodeAudioData` 預載 55/55；`AudioBufferSourceNode`＋`SFX_TRIM`；既有 25 缺檔 fallback 合成；`setVolumes`）；`musicScenes.ts`＋`AudioDirector.ts`（8 場景路由、7 配樂／3 環境 lazy 解碼、交叉淡化、`music_boss_bellwarden`／`music_ch1_chapel` 6 ms 熱接縫 ramp、`music_victory` 單次回落 `music_hub`、環境 ×0.7）；`Settings` 三音量（0–100、`.catch(100).default(100)` 遷移、`migrateSettings`）＋暫停選單三滑桿；`App` 首次手勢解鎖兩者、依場景切換；GameScene／樞紐事件掛鉤全面換專屬音效（技能 11、Boss 4、新敵人 2、UI／樞紐、腳步 4 變體）；`audio.test.ts` 6 測試；實測 `sfxLoaded 55/55`、`sfxFailed []`、場景切換載入成功、音量 60／35 重整保留；未經人耳試聽 |

### 本輪新發現／注意事項（給下一位）

**上午／交接前（P2D D-0–D-3）**
- **美術盤點（交接前）**：24 張重點 raw 逐張 QA 全部可用、無需重生（`ART_MISSING_BRIEF.md` §2；`ART_ASSETS.md` §2 已對齊）；3 個偏差：`ICON_SHEET_SET_EMBLEMS` 為 3×2、`ICON_SHEET_LEGENDARIES` 的虛空皇冠是頭盔造型（可暫代餘燼冠冕）、`CHR_*_TURN` 僅斜前／斜後參考視角。缺的遊戲內素材（四向 sprite、NPC 全身、正交可走地圖底板、8 個物品圖示、配樂）已寫成 `ART_MISSING_BRIEF.md` 交外部生圖 AI。
- **測試數（上午）**：123 tests／8 files（P2D 新增 `src/game/sim/GameSim.p2d.test.ts` 29 個）。
- **art（技能表）**：`SKILL_SHEET_GLOAMHUNTER`／`SKILL_SHEET_CINDERWEAVER` 皆為 2048×2048、3×2，但圖案跨名義格線，**必須用投影空白帶找 bbox**（`scripts/process-p2d-art.ps1`）；visual-qa 對應與 QA 結論見 `ART_ASSETS.md`。
- **未收尾的選擇**：技能等級解鎖門檻（1/3/6/10/15/20）刻意未套用，維持起始全開＋原型點數池；燼術師為 5 主動技能（+基本攻擊）；暮幕「解除減速」與腐毒瓶「降低回復」因敵方尚無對應機制而以上述等價效果替代——皆記錄於第 4 節。

**下午（Missing Art Pack 導入）**
- **新圖包已到齊並後製**：P0 10 張＋P1-1～P1-6 21 張 → `art/incoming/`；`scripts/process-incoming-art.ps1 --all` 產出見 `ART_ASSETS.md` §3.2（atlas.json 的 anchor 必須與 `src/game/render/sprites.ts` 同步；重跑 `--sprites` 後要對一次）。**當時配樂／音效未提供**（稍晚 2026-12-23 已以 `DUSKHOLLOW_Audio_Pack.zip` 全數收件，見上「音訊包收件」與 §0）。
- **QA 摘要**：sprite 表 5 PASS／2 WARN（`SPR_CINDERWEAVER` 列 4 鏡像、`SPR_SHRIKE` 碎羽＋尺寸差＋振翅 4 相位）；`NPC_HUB_SPRITES` WARN（瑪拉燈籠不明顯、艾洛溫乳白瞳未確認、灰底暗角）；`B1_BELLWARDEN_P2/P3` PASS；VFX_01 PASS／VFX_02 WARN（來源 (1,1) 箭尾被切、8/16 格貼邊）；`ICON_SHEET_MISSING_01` PASS（誓約戟斷環紋在刃面）；`UI_CLASS_CRESTS` WARN（鐵誓者亮版環閉合／暗版斷開、翼飾近接）；`UI_TAB_ICONS` PASS；地圖 11 PASS／4 WARN／1 FAIL（`MAP_CH1_B` 四角黑底非滿版；WARN：CH2_B、CH4_HUB、CH4_A、CH4_BOSS）。
- **接入範圍**：GameScene sprite 層（三職業＋空殼奴／墓縛騎士；briarhound／shrike atlas 已備未用）；ItemIcon（8 物品 id＋legendaryEssence；其餘 SVG）；HUD／角色建立職業徽記；BuildDialog 分頁圖示。NPC／Boss／地圖／VFX 只後製未接入（D-4～D-6 用）。
- **測試數（下午）**：**127 tests／9 files**（新增 `src/game/render/sprites.test.ts` 4 個：atlas 定義、面向→列、frame 選擇、asset URL／itemArtId 白名單）。
- **驗證數據（下午）**：build JS 2,237.80 kB（gzip 613.64 kB）／CSS 54.18 kB（gzip 12.05 kB）；Lighthouse production 標題 100／100／100；preview 無 dev hook、無 console error；dev 實測新 sprite／圖示／徽記／分頁與 24 個新資產 URL 全載入。
- **切圖教訓**：深底圖示表不能等分也不能純投影（見 §3.3 陷阱 13–17）；灰底 keying `lo=15, hi=38` 才不會留腳底灰方塊（`lo=8` 會被 visual-qa 抓出方塊殘影）。`process-incoming-art.ps1` 要用 `powershell -File` 呼叫（`&` 會把 `--sprites` 當 `-Root`）。
- **`visual-qa` 使用**：批次 ≤4–5 張、要求簡短條列；子代理撞步數上限時會回空，需用同 sessionID 追問「不要再用工具，純文字回覆」。
- **環境**：in-app browser 背景分頁 rAF 約 1 fps（`sim.time` 2s 只走 0.03s）；即時操作以 Vitest＋dev hook 手動 `sim.step()` 驗證（見 2.3／2.4）。`127.0.0.1` 與 `localhost` 的 IndexedDB 分開；localhost 的 slot1 留有「Aesther」測試存檔（1234 金幣、含新物品），127.0.0.1 的 slot1 為 Emberly 自動存檔。dev server（5173）保持執行；`npm run preview`（4173）測試後已關閉。

**D-4（灰燼堡樞紐，2026-12-23）**
- **存檔 v4**：`SAVE_VERSION = 4`；`SaveParts` 新欄位 `zoneId`／`hub` 在 `makeSaveData` 皆有預設（不傳也能用），`migrateSave` v0–v3 均通過；既有 `GameSim.p2d.test.ts` 只改版本期望值（3→4）。
- **`respecBuild` 修正（順手修掉 P2C 遺留 bug）**：原本以 fresh Lv 1 build 的 6／12 為基準，會吞掉升級獲得的天賦／技能點；改為 `build.X + spentX(build)`（未投入＋已投入全退）。既有 `build.test.ts`／`p2c.test.ts` 仍全綠；`hub.test.ts` 新增「Lv 4 角色退還 9 技能點／15 天賦點」案例。
- **測試數**：**144 tests／10 files**（`hub.test.ts` 17 個）；`GameSim.p2d.test.ts` 仍 29 個。
- **Lighthouse 首次量測與修正**：初版（dev 樞紐）Accessibility 95，兩個 audit 失敗：`aria-prohibited-attr`（`span.gold-chip` 放 `aria-label`）與 `label-content-name-mismatch`（NPC 鈕 `aria-label="與瑪拉交談（點燈人）"` 未包含可見文字、工具列按鈕 `aria-label="暫停"` 未含可見「暫停 Esc」、傳送門按鈕同）；修正為「可見文字＋`.visually-hidden`」、金幣 chip `role="img"`、`hub-wallet` 加 `role="group"` 後 **100／100／100（0 failures）**。注意此 Lighthouse 是 **dev 樞紐畫面**（前輪是 production 標題畫面）；production preview 煙霧測試本轮未重跑（build 已 exit 0）。
- **環境事故**：前一天的 dev server（PID 15764，2026-12-21 03:27 啟動）在編輯後仍供應舊 `PauseDialog.tsx`（無「返回灰燼堡」按鈕），重啟後正常 → 已記入陷阱 18。in-app browser 背景分頁在 D-4 測試時出現 **0 fps**（`sim.time` 不推進、`document.hasFocus()` false），測試期間角色在試煉場被打死導致事件不消耗 → 已記入陷阱 19 與 §2.4。`import('/src/app/store.ts')` 在 HMR 後會拿到不同模組實例（`!== window.__duskhollow.state()`），不可用來改 app 狀態。
- **測試存檔現況（127.0.0.1, slot1）**：Emberly（燼術師 Lv 3、xp 121、金幣 1、`zoneId:'hub'`、`hub.bounty.activeId='bounty.waves'`（0/2，已回報過 `bounty.clear` 1 次）、`hub.respecUsed=1`、`hub.shopPurchased=['0-0']`、`hub.codex={monsters:['thrall'],legendaries:[],story:['oath','cinderhold','bell']}`、背包含銅戒、襯墊鎖甲、魔法「鋒利 鐵誓長劍」）；`slot2` 舊 Emberly、`slot3` Bran 仍在（皆 v3，載入時自動遷移）。`localhost:5173` 的 Aesther 存檔未動（仍 v3）。前輪在 `127.0.0.1` 的 slot1 測試存檔已被本輪操作自然更新（非專案檔）。
- **視覺 QA（`visual-qa`）**：初次 5 張截圖 → 樞紐 PASS（提示孤字折行、標題重複）、Mara PASS（未解鎖卡灰字偏暗）、Orrin WARN（清單底部裁切、灰字對比）、Pell 倉庫 WARN（「骨架」工程字樣外露、空白比例）、Pell 圖鑑 PASS（底部裁切、未見故事區）；已調整：副標改「第一章 · 餘燼將熄」、提示改「點選人物交談；I 背包、K 技能、Esc 暫停。」、倉庫提示改情境文案、`.hub-panel` 最小高度移除、`.hub-hint`／`.hub-count`／未解鎖卡／`.codex-card.is-locked` 提亮、頂部按鈕縮小間距使 912px 寬也單列；重截確認。未再送第二輪 visual-qa。
- **未處理的可選項**：`sprites/npc-hub.png`、`env-ch1-hub.jpg`、raw `NPC_CORE_PORTRAITS` 未接入；Orrin 不出售消耗品、無回購；倉庫未跨角色共享；`sellPrice` 未計淬煉投資；`hub.title` 等文案在英文已同步（tested via Pause → English → 回繁中）。

**音訊包收件（2026-12-23 稍晚，非 D 子階段；未改程式碼）**
- **收件**：`DUSKHOLLOW_Audio_Pack.zip`（專案根目錄，27.33 MB）→ `art/incoming/audio/` 67 檔／27.83 MB：65 音訊（配樂 7 `music_*.ogg` 21.94 MB、音效 55 `sfx_*.wav` 3.24 MB、環境 3 `amb_*.ogg` 2.58 MB）＋交付方 `README.md`（176 行逐檔表：來源／授權／AI prompt seed／自評）＋`MANIFEST.json`（65 筆，含 `ai_prompt`／`ai_seed`／`ai_task_id`、`counts: {music:7,sfx:55,ambient:3}`）。zip 內容路徑即 `art/incoming/audio/...`，使用者已先解壓；本輪再解壓到暫存比對，**SHA-256 67/67 相同、0 缺 0 多**（暫存清除）。
- **覆蓋率**：`AUDIO_BRIEF.md` 全清單 65/65（原 P0 必備＋P1＋P2 全部交付）；檔名完全照清單，無 `-v2`。音效 55 = §2.1 技能 11＋§2.2 Boss／新敵人 6＋§2.3 樞紐 UI 13（含 `sfx_footstep_1..4`）＋§3 既有 25；OGG 10 = 配樂 7（含 P1 `music_ch1_chapel`、P2 `music_ch1_boss_p3`／`music_victory`）＋環境 3。
- **獨立驗證方法**：Node 一次性腳本解析 WAV RIFF `fmt `/`data`（PCM 16-bit、單聲道、48 kHz、峰值 dBFS、RMS、leading silence、clipping、DC）與 Ogg 頁／Vorbis ID header（頁完整性、samplerate、channels、granule→duration、實測 bitrate）；再於 in-app browser 以 `fetch('/art/incoming/audio/<name>')` ＋ `OfflineAudioContext.decodeAudioData` 實際解碼 10 個 OGG 並量測樣本峰值、時長、首尾樣本跳變。腳本放暫存未入 repo（若 D-6 要重跑可依此重建）。
- **驗證數據**：55 WAV 全 PASS（格式全一致、峰值全 −3.00 dBFS、0 clipped、時長 0.09–3.40 s、開頭靜音最長 11.38 ms、DC ≤ −121 dBFS、RMS −25.3～−13.2 dBFS、data 無餘數）；10 OGG 全可解碼（時長：title 150／hub 150／explore 170／boss 150／chapel 150／boss_p3 110／victory 70／amb 各 40 s；sample peak：−1.18／−1.16／−1.23／−3.11／−1.27／−1.49／−1.24／−8.42／−9.09／−8.42 dBFS；boundary jump：title −85.1／hub −52.1／explore −75.2／boss −22.8／chapel −34.3／boss_p3 −73.3／victory −193.1／amb −45.0／−41.0／−41.2 dBFS）。`MANIFEST.json` 宣稱 LUFS（配樂 −15.0±0.1、環境 −22.0～−22.1）未獨立重測（無 ffmpeg；交付方以 loudnorm 量測）。
- **來源／授權**：配樂＝ACE-Step 1.5（`acestep-v15-turbo`，MIT）AI 生成＋交付方後製（150s 取 154s 等 4 s 交叉淡化、loudnorm、libvorbis q7）；音效／環境＝交付方程式化 DSP（無錄音無取樣），CC0 等效；全包無第三方版權素材、prompt 為專案原創且無既有作品引用。
- **風險／備註（交付方自評，見 `audio/README.md` §4）**：全包**未經人耳試聽**（交付方與本專案端皆僅自動驗證）；擬聲類 `sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt` 為合成近似，最建議先聽或替換；`music_ch1_boss_p3` 為另行生成、與 `music_boss_bellwarden` 不保證同主題動機（P2 可選）；`music_victory` 70 s 單次非循環；`music_ch1_chapel`／`music_boss_bellwarden` loop 邊界如上述略高，D-6 建議 loop 加 5–10 ms 增益淡化；環境 loop 為合成非現場錄音。
- **未接入（收件當時；已於同日 D-6 接入）**：當時**未改任何程式碼／CSS／測試**（維持 144/144；build 未重跑——前次 build 已 exit 0），`public/assets/audio/` 不存在、`Sfx.ts`／`Settings`／`GameScene`／`HubDialog` 未改；D-6 接入設計建議見 §6 D-6。dev server（5173）仍執行中，瀏覽器目前停在樞紐畫面。
- **文件同步（2026-12-23 稍晚）**：`AUDIO_BRIEF.md` 頂部「交付狀態」補上收件／覆蓋率（65/65）／來源與授權／獨立驗證數據／**風險**／未接入狀態；`ART_ASSETS.md` 新增 **§5 音訊（5.1 收件、5.2 獨立驗證、5.3 D-6 待辦）** 並修掉 §3.4／頁首「配樂音效尚未提供」舊語；`HANDOFF.md` 更新標題／§0／§1.1／§1.2／§1.4／§2.2（新增音訊收件驗證列）／§2.4（音訊驗證與 autoplay 提示）／§3.1（資料流 v4）／§4 限制 8／§5.1–5.2／**§6 D-6 全面擴充（D-6.1 素材＋事件名↔檔名映射表；D-6.2 輸出腳本、Sfx fallback、GameScene 與樞紐事件掛鉤、播放器與音量分軌、**Loop 注意**、Boss 字幕、VFX、測試）**／§8 第一步／附錄；`NEXT_SESSION_PROMPT.txt` 改寫為「D-4 完成＋音訊包已收件 → D-5 第一章 → D-6 音訊接入」版（音訊 65 檔清單、驗證摘要、D-6 接入步驟與注意事項）；`ART_MISSING_BRIEF.md`、`art/incoming/README.md`、`README.md` 同步交付狀態、音訊收件與下一步。無新增補件。

**D-5／D-6（2026-12-23 最終）**
- **測試數**：**162 tests／12 files**（新增 `src/game/sim/ch1.test.ts` 9、`src/game/audio/audio.test.ts` 6；`p2c.test.ts` 更新任務數 5→9 與初始 active 清單）。build exit 0：JS 2,329.47 kB（gzip 638.64 kB）／CSS 70.46 kB（gzip 15.18 kB）。
- **D-5 實作重點**：`content/chapter.ts`（`CHAPTER_ZONE_IDS`／`CHAPTER_ZONES`／`CHAPTER_ENCOUNTERS`／`BELLWARDEN`／`CHAPTER_CLEAR_REWARD`）；`sim/chapter.ts`（`ChapterState`、`nextChapterZone`、`grantChapterClear` 確定性獎勵）；`arena.ts`（`ARENA_CH1_A/B/BOSS`、`arenaForZone`、`ArenaDef.chestPos`）；`types.ts`（`EnemyKind` 加 `briarhound`／`shrike`／`bellwarden`、`EnemyAttackKind` 加 `briarSlash`／`shrikeCry`／`bell*`、`BossRuntime`／`BossZone`、`SimEvent` 加 `meteor-impact`／`zone-clear`／`boss-telegraph`／`boss-phase`／`boss-strike`／`boss-defeated`、`SimOptions.zoneId`／`arena`）；`GameSim.ts`（`zoneId`／`arena`／`boss`／`encounterCleared`、`spawnWaveKinds`、`spawnBoss`、`updateBoss`／`beginBossAttack`／`updateBossPhase`、`bossHazardInterval`、`p3Adds` 修正）；`store.ts`（`chapter`／`chapterClear`／`subtitle`、`completeChapterAction`、`leaveChapterClearAction`、`pushSubtitleAction`、`setZoneAction` 擴充、`questEventAction(event, detail)`）；`saveStore.ts`（`chapter` 加值）；`GameScene.ts`（`enterZone`／`buildSim`／`applyZoneVisuals`、`placeBossSprite`、Boss 預警圈繪製、新的 `handleEvents` 分支、`updateFootsteps`、dev hook `tick`／`audio`）；`HubView`／`HubDialog`（第一章傳送門、音效）；`Hud.tsx`（章節波次列、`.boss-bar`、`.boss-subtitle`、章節任務過濾）；`ChapterClearDialog.tsx`；`global.css`（boss bar／subtitle／結算／音量滑桿樣式＋reduced-motion／forced-colors）。
- **D-6 實作重點**：`scripts/process-audio.ps1`（65 檔複製＋SHA-256 自檢＋`-CheckOnly`）；`src/app/assets.ts`（`audioUrl`、`MUSIC_TRACKS`、`AMBIENT_TRACKS`）；`src/game/audio/Sfx.ts`（55 事件、`sfxFileName`、預載、池化播放、fallback 合成、音量）；`src/game/audio/musicScenes.ts`（`MUSIC_SPECS`／`AMBIENT_SPECS`／`MUSIC_SCENES`／`musicSceneFor`／`SEAM_FADE_SECONDS`）；`src/game/audio/AudioDirector.ts`（雙軌播放器、`scheduleSeamLoop`、`setTrack`、`loadBuffer`、`fadeOutHandle`）；`SettingsControls.tsx`（`VolumeRow`）；`App.tsx`（解鎖、音量 effect、音樂場景 effect、ChapterClearDialog）。
- **過程中修掉的 bug（勿重犯）**：① `AudioDirector.loadBuffer` 曾把 `audio/${file}` 再交給 `audioUrl()` → 路徑變成 `assets/audio/audio/...`，音樂永不載入（`musicTracksLoaded 0`）；已改 `audioUrl(file)`。② `updateBossPhase` 的 `p3Adds.forEach` 只生 1 隻屍鴉，已改雙層迴圈展開 `count`。③ 章節切區原本用 `this.time.delayedCall(1700)`，背景分頁／dev `tick()` 時 Phaser clock 不走導致卡在已淨化；已改 `window.setTimeout`。④ `ch1-b` 曾用 ArenaArt＋tint＋shade 導致截圖全黑；已改 `map-ch1-b.jpg`＋冷色 0.44 遮罩（`chapter-map-ch1-b`）。⑤ 測試 `checkWaveClear` 需要 `autoWaves=true`；手動 `startWave` 後要把它設回 true。⑥ `ch1-boss` 區的 `checkWaveClear` 必須早退（Boss 存在時不判空波；Boss 死後由 `boss-defeated` 設定 `encounterCleared`）。⑦ `enemyXp` 與 `waveHpScale` 已泛化為 `kind: string`；`generateItem` 的 ilvl 會因稀有度加成略高於傳入值（測試用 ≥ 8）。⑧ 測試 `createDefaultProfile()` 已有起始背包物品／金幣，獎勵測試要與 before 比較而非絕對值。
- **驗證環境現象**：in-app browser 的 `document.hasFocus()` 可能為 false，但頁面可見時 Phaser rAF 仍常運作；曾誤判「模擬卡住」其實是玩家站著被打死（`ui.dead=true` → `tickSimulation` 停）。用 dev hook `sim.player.iframes = 1e9`／`window.__duskhollow.tick(frames)` 可穩定驅動測試。`window.__duskhollow.audio()` 是 D-6 診斷入口（`sfxLoaded`／`sfxFailed`／`musicScene`／`musicTracksLoaded`）。
- **UI 版面調整（D-6 後，2026-12-23）**：修正 `.hud` 原 `justify-content: space-between` 遇上 3 個 flow 子元素（`.hud__top`／`.hud__bottom`／`.hud__hint`）會把 `.hud__bottom` 放到畫面中段的問題——`.hud` 改 `justify-content: flex-start`、`.hud__bottom` 改 `margin: auto auto 0` 貼齊底部（`.hud__hint` 緊接其下）；並縮小底部 dock：`.orb` `clamp(84px, 9.4vw, 126px)`、`.slot` `clamp(46px, 4.1vw, 58px)`、`.skillbar` padding `8px 11px 13px`、`.belt`／`.belt-slot`（26px）／`.hud__hint`（11px、margin 5px）、`.hud::before` 遮罩降為 `clamp(138px, 21vh, 196px)`（alpha 0.24–0.70）、`.toast` 底距 `clamp(190px, 27vh, 246px)`、`max-height: 640px` 的 orb／slot 再縮一級。實測 912×686：技能欄 top 由 313→544、XP 由 287→521、生命／資源球由 343→570（底部 656／686），主畫面視野大幅改善；`typecheck`／162 tests／build 通過（CSS 70.46 kB）。此變更已 push 到 GitHub（`davidlee-JoJo/duskhollow`）。
- **未完成／需注意**：全包音訊**未經人耳試聽**（混音音量、擬聲類品質待實聽）；`vfx/vfx-01..02.png` 未接入；第一章平衡初版（`ch1-b` 開場壓力大、獎勵 XP 偏高）；`ch1-b` 底圖僅氛圍不對位；`talk` 任務事件型別未使用；第二章（`ch2-*` 地圖／新敵人 sprite 未提供）尚未開始。另：`127.0.0.1` 的 slot1 測試存檔已被本輪操作更新為 Emberly Lv 12、金幣 643、`zoneId:'hub'`、`chapter{ch1Cleared:true,ch1Clears:2}`、9 個任務完成 7 個，音量設定已還原為 100／100／100；dev server（5173）仍在背景執行。

**發布與 UI 調整（2026-12-23 晚～12-24）**
- **GitHub 發布**：`git init -b main` → `gh repo create davidlee-JoJo/duskhollow --public --source . --remote origin --push`；`.github/workflows/deploy.yml` 以 `actions/configure-pages@v5`／`actions/upload-pages-artifact@v3`（`path: dist`）／`actions/deploy-pages@v4` 部署；`gh api -X POST repos/.../pages -f build_type=workflow` 啟用 Pages（URL `https://davidlee-jojo.github.io/duskhollow/`）。**踩雷**：第一次 push 時 Pages 尚未啟用 → `configure-pages` 報「Get Pages site failed / Not Found」；啟用 Pages 後 `gh run rerun <id>` 即 success。之後每次 push 都要等 workflow（約 45–60 秒）再驗線上站。
- **Repo 大小控制**：`.gitignore` 追加 `/*.zip`、`art/incoming/*.png`、`--sprites`；首 commit 313 檔／78 MB（`public/assets` 146 檔含全部後製圖與 65 音訊、`art/incoming/audio` 65＋2 個中繼檔、`src` 76 檔、docs 7、scripts 3、`.github` 1）。`art/incoming/audio` 必須入庫（`audio.test.ts` 用 `import.meta.glob('../../../art/incoming/audio/*')` 檢查 65 檔存在）；`public/assets/art` 與 `public/assets/audio` 必須入庫（Pages build 直接複製 `public/`）。
- **MCP 位址清理與歷史改寫**：`art/incoming/audio/README.md` 第 19 行原含內部 ACE-Step Gradio 端點位址（完整字串不再重述）→ 改為「（內部端點位址已移除）」，本機檔案同步修改；全 repo `git grep` 0 命中。因舊 commit（`59240e7`、`19143fa`）含位址且 force-push 後 GitHub 仍可用舊 SHA 讀 raw（實測 `raw.githubusercontent.com/.../59240e7/...` 回 200），所以進一步：`gh repo rename duskhollow-archive` → 刪 Pages → `gh repo edit --visibility private --accept-visibility-change-consequences`（舊 raw 變 404）→ 建新公開 `duskhollow` → 啟用 Pages → push 新歷史 `72ce9c4`（clean-main orphan branch 改 main）。本機 `git reflog expire --expire=now --all`＋`git gc --prune=now`。**教訓**：只要 commit 過敏感資訊，force-push 不等於清除；GitHub 會保留不可達物件直到 GC／客服處理，公開 repo 最穩妥是「舊 repo 私人化＋同名重建」。`gh repo edit` 無 `--new-name`，改名要用 `gh repo rename`；`gh` token 沒有 `delete_repo`（不能刪 repo，只能改私人）。
- **UI 問題根因**：`.hud` 是 `display:flex; flex-direction:column; justify-content:space-between`，但 flow 子元素有 3 個（`.hud__top`、`.hud__bottom`、`.hud__hint`；`.quest-tracker`／`.banner`／`.toast` 是 absolute、`.boss-bar`／`.boss-subtitle` 是 fixed 不佔流），`space-between` 把 `.hud__bottom` 當「中間元素」平均分配剩餘空間 → 原本 912×686 下 `.hud__bottom` bottom 只有 439（距底部 247 px！）。改 `justify-content: flex-start`＋`.hud__bottom { margin: auto auto 0 }` 後 bottom 656（距底部 30 px 含 hint），同時縮小元件與遮罩。**若未來再加 flow 子元素到 `.hud`，記得不要用 `space-between` 排版。**
- **in-app browser 視窗**：本機測試視窗為 **912×686**（dpr 1.25，截圖 1140×858）；HUD 實測數字皆為 CSS px。更大螢幕只依 clamp 推算，尚未在 1366×768／1920×1080 實際截圖。
- **驗證現況（2026-12-24）**：`git status -sb` 乾淨、`main`＝`origin/main`；HEAD 為本交接文件 commit（前兩個：`6ed8db8` UI、`72ce9c4` 初始）；typecheck／162 tests／build exit 0；dev server（5173）交接時仍運行（HTTP 200；2026-12-24 08:25 啟動的 Vite node PID 7836，原 2026-12-23 背景 shell 已結束）；線上站 <https://davidlee-jojo.github.io/duskhollow/> 200。**下一步＝見 §6 D-7 建議（先人耳實聽，再第二章）。**
