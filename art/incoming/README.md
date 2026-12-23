# art/incoming — 外部生圖 AI／音訊交付的原始新檔

這裡放**外部生圖 AI／美術協力者**新產生的原圖；專案端（程式代理）收到後會統一後製（去背、裁切、壓縮）並接入 `public/assets/art/`，再更新 `docs/ART_ASSETS.md`。**此資料夾的原圖不覆蓋、不修改**（`notes.md`、`MANIFEST.json` 一併保留）。

- 需要哪些圖、規格與可貼提示詞：見 [`../../docs/ART_MISSING_BRIEF.md`](../../docs/ART_MISSING_BRIEF.md)。（**把那份文件整份交給生圖 AI 即可**。）
- 檔名：`ASSET_ID.png`（例如 `SPR_IRONBOUND.png`、`NPC_HUB_SPRITES.png`、`MAP_CH1_A.png`）；同一 ID 有新版本用 `ASSET_ID-v2.png`（不要覆蓋舊檔）。
- 格式：PNG（無損）；不要自行去背或裁切（背景色照需求書：灰底 `#7A7A7A`、深炭底 `#15151A`、純黑 `#000000` 或滿版）。
- 一併建立 `notes.md`：工具、模型版本、seed、參考圖、自認不滿意的檔名（交付包可附 `MANIFEST.json` 描述各檔規格）。
- 音檔（配樂／音效）放 `audio/` 子資料夾，逐檔檔名、時長、格式與授權見 [`../../docs/AUDIO_BRIEF.md`](../../docs/AUDIO_BRIEF.md)；交付時可另附 `audio/README.md` 或 `notes.md` 註明每檔來源與授權。
- **不要修改 `art/raw/` 內的 56 張原圖**；`art/raw/` 只保留最初交付的原圖與 MANIFEST。

## 目前狀態（2026-12-23 更新）

- **已收到第一包：`DUSKHOLLOW_Missing_Art_Pack.zip`** → 已解壓至此，共 **31 張 PNG ＋ `notes.md` ＋ `MANIFEST.json`**（約 164.9 MB；Gemini Image Generation 2K）：
  - P0（10）：`SPR_IRONBOUND`、`SPR_GLOAMHUNTER`、`SPR_CINDERWEAVER`、`NPC_HUB_SPRITES`、`MAP_CH1_HUB/A/B/BOSS`、`SPR_THRALL`、`SPR_KNIGHT`。
  - P1（21）：`ICON_SHEET_MISSING_01`、`SPR_BRIARHOUND`、`SPR_SHRIKE`、`B1_BELLWARDEN_P2`、`B1_BELLWARDEN_P3`、`VFX_SHEET_01`、`VFX_SHEET_02`、`UI_CLASS_CRESTS`、`UI_TAB_ICONS`、`MAP_CH2/3/4_{HUB,A,B,BOSS}`（12 張）。
- **已全部後製**：`scripts/process-incoming-art.ps1 --all` → `public/assets/art/{sprites,npc,boss,items,vfx,ui,maps}/`（另含由 `art/raw/B1_BELLWARDEN.png` 去背的 `boss/bellwarden-p1.png`）。QA 結論、偏差與接入狀態見 [`../../docs/ART_ASSETS.md`](../../docs/ART_ASSETS.md) §3。
- **已收到音訊包（2026-12-23）**：`DUSKHOLLOW_Audio_Pack.zip`（專案根目錄，27.33 MB，保留不刪）已解壓至 `audio/` — **65 個音訊檔**（配樂 7 `music_*.ogg`／音效 55 `sfx_*.wav`／環境 loop 3 `amb_*.ogg`）＋交付方 `audio/README.md`＋`audio/MANIFEST.json`（共 67 檔，27.83 MB）；與 zip 逐一 SHA-256 **67/67 相符**、0 缺 0 多，65 檔名與 MANIFEST 完全對應；55 WAV 全部 PCM 16-bit／48 kHz／單聲道、峰值 −3.00 dBFS、0 削波、0.09–3.40 s；10 OGG 全部 Vorbis 48 kHz 立體聲、Chromium `decodeAudioData` 完整解碼（明細見 [`../../docs/AUDIO_BRIEF.md`](../../docs/AUDIO_BRIEF.md)「交付狀態」與 [`../../docs/ART_ASSETS.md`](../../docs/ART_ASSETS.md) §5）。**已於 D-6（2026-12-23）由 `scripts/process-audio.ps1` 輸出至 `public/assets/audio/` 並接入遊戲**（`Sfx.ts` 55 事件、`AudioDirector` 音樂／環境播放器、音量分軌、Boss 字幕；明細見 [`../../docs/ART_ASSETS.md`](../../docs/ART_ASSETS.md) §5.4）；全包仍未經人耳試聽（交付方自評最想替換 `sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt`）。**`audio/` 原檔保留、不覆蓋、不刪除**。
- **尚未收到**：P1-7（CH2–4 新敵人／Boss sprite）、P2 可選項（世界地圖、自訂游標、章節結算插畫、NPC 表情、PWA 圖示）；音訊包中交付方自評想替換的擬聲類音效（`sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt`）可日後以 `-v2` 補件。若日後補件，請用新檔名（例如 `SPR_SHRIKE-v2.png`、`sfx_hit-v2.wav`）放進此資料夾，勿覆蓋本次交付。
- **公開 repo 注意（2026-12-24）**：此資料夾已納入公開 GitHub repo `davidlee-JoJo/duskhollow`（`*.zip` 與 `art/incoming/*.png` 原圖被 `.gitignore` 排除，不公開；`audio/` 65 檔＋README＋MANIFEST 有入庫）。`audio/README.md` 第 19 行的內部 ACE-Step Gradio 端點已改為「（內部端點位址已移除）」（原始 zip 未改，但未入庫）；**請勿在 repo 任何檔案重新加入內部主機位址、MCP 端點、token 或密鑰**。
- **下一步**：**D-5 第一章流程（泣松林／沉鐘禮拜堂／鳴鐘守 Boss／章節結算／棘犬・屍鴉）與 D-6 音訊接入已於 2026-12-23 完成**（已使用 `maps/map-ch1-a.jpg`／`map-ch1-b.jpg`（冷色遮罩氛圍底）／`map-ch1-boss.jpg`、`boss/bellwarden-p1..p3.png`、`sprites/briarhound.png`／`shrike.png`；`audio/` 65 檔已輸出至 `public/assets/audio/` 並接入）。下一階段＝**第二章流程**（`maps/map-ch2-*.jpg` 已後製待用，`ch2-b` 需遮罩；CH2–4 新敵人／Boss sprite 仍待補）與剩餘待補（VFX 貼圖、人耳調校）。完整接手指令見 [`../../docs/NEXT_SESSION_PROMPT.txt`](../../docs/NEXT_SESSION_PROMPT.txt)、[`../../docs/HANDOFF.md`](../../docs/HANDOFF.md) §6。**`audio/` 原檔不覆蓋、不修改、不刪除**。
