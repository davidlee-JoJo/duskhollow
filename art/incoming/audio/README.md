# DUSKHOLLOW 音訊交付包 — 收件說明（`art/incoming/audio/`）

> 專案：《暮淵：餘燼之誓》DUSKHOLLOW: Oath of the Last Ember
> 交付日期：2026-12-23
> 依據：`docs/AUDIO_BRIEF.md`（**全清單交付**：配樂 7／音效 55／環境 loop 3，合計 **65 個音訊檔**＋`README.md`＋`MANIFEST.json`）
> 狀態：本包為第一批外部音訊交付；未更動任何既有交付檔（無 `-v2` 需求）。解壓後全部置於 `art/incoming/audio/`。

---

## 0. 總覽

| 類別 | 數量 | 格式 | 來源 | 授權 |
|---|---:|---|---|---|
| 配樂 `music_*.ogg` | 7 | OGG Vorbis q7、48 kHz 立體聲（約 178–224 kbps） | **AI 生成**：ACE-Step 1.5（模型 `acestep-v15-turbo`）＋本包後製（循環交叉淡化、響度正規化、Vorbis 編碼） | AI 生成・專案原創 prompt；ACE-Step 1.5 為 **MIT** 授權；可商用 |
| 音效 `sfx_*.wav` | 55 | WAV PCM 16-bit、48 kHz、單聲道 | **自製／專案原創**：Node.js 程式化 DSP 合成（噪音／濾波／加法部分音／FFT 卷積殘響；無任何錄音、取樣或素材庫） | 專案原創（可商用；視同 CC0） |
| 環境 loop `amb_*.ogg` | 3 | OGG Vorbis q6、48 kHz 立體聲（約 167–203 kbps） | **自製／專案原創**：程式化 DSP 合成 | 專案原創（可商用；視同 CC0） |

**AI 生成揭露與原創性**：
- 配樂以 `acestep` MCP server（本機 Node.js stdio MCP，呼叫遠端 ACE-Step 1.5 Gradio API；內部端點位址已移除）生成；模型為 `acestep-v15-turbo`（開源專案 [ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5)，MIT License）。
- 所有 prompt 均為本專案原創撰寫，使用清單指定的風格關鍵字（灰燼哥德、低沉弦樂／手搖琴／魯特琴／古提琴／鐵砧／遠鐘／空靈女聲合成／冷霧松林），**未引用、模仿或餵入任何既有遊戲、電影、動漫、YouTube 作品的名稱、主題旋律或音訊**。
- 生成後未使用任何外部錄音或取樣；後製（4 秒等功率交叉淡化循環、響度正規化、Vorbis 編碼）由本包腳本完成。ACE-Step 官方免責聲明建議使用者自行確認生成內容原創性並揭露 AI 參與——本檔即為揭露。
- 若專案端對 AI 生成物有更嚴格法務政策，請以本說明為準自行覆核或替換；配樂之 prompt 與 seed 完整記錄於 `MANIFEST.json`，可重現或重生。

**規格摘要（實測驗證，65/65 通過）**：
- 配樂：7 首全部 48 kHz 立體聲 Vorbis（q7，178–224 kbps）；整合響度 **-15.0 ± 0.1 LUFS**（規範 -16～-14）；true peak **-1.15 ～ -2.99 dBFS**（≤ -1 dBFS）；時長 70.0–170.0 秒全部在清單範圍；除 `music_victory.ogg` 外皆可無縫循環。
- 音效：55 檔全部 WAV PCM 16-bit / 48 kHz / 單聲道；峰值統一 **-3.00 dBFS**（≤ -3 dBFS、無削波）；1 ms 淡入（檔頭留白 < 20 ms，實測皆 < 1 ms）；結尾 12–18 ms 淡出（最後 1 ms 峰值 ≤ -35 dBFS）；時長全部落在清單建議範圍。
- 環境 loop：3 檔全部 48 kHz 立體聲 Vorbis（q6，167–203 kbps）；40.000 秒；整合響度 **-22.0 ～ -22.1 LUFS**（規範 -24～-20）；true peak ≤ -8.4 dBFS；整檔可無縫循環。

---

## 1. 配樂（Music）

- **循環方式**：`music_title`／`music_hub`／`music_ch1_explore`／`music_boss_bellwarden`／`music_ch1_chapel`／`music_ch1_boss_p3` 皆為**整檔循環**（loop 起點 0 s、終點＝檔長，無前奏偏移）。作法是取 ACE-Step 原始生成曲（150s 曲取 154s、170s 取 174s、110s 取 114s）最後 4 秒與開頭 4 秒以等功率交叉淡化，輸出乾淨的 150.0／170.0／110.0 秒循環，避免接縫爆音；`music_ch1_chapel` 與 `music_boss_bellwarden` 之 OGG 解碼後邊界跳變約為局部高頻差之 2.4–3.2 倍（低能量瞬間，若引擎另有 5–10 ms 交叉淡化會更保險）。
- **`music_victory.ogg`**：非循環（規範不要求），70.0 秒，0.35 s 淡入、3.2 s 淡出，可直接播放一次。
- **後製**：`loudnorm` 量測後以靜態增益＋必要時 `alimiter`（attack 5 ms / release 80 ms，天花板 -1.45 dBFS）達 -15 LUFS / TP ≤ -1 dBFS，再以 `libvorbis -q:a 7` 編碼。有使用限制器的曲目：title（+0.94 dB）、hub（+1.72 dB）、ch1_explore（+1.12 dB）、ch1_chapel（+2.53 dB）、victory（+1.77 dB）；其餘為單純增益調整。

| 優先 | 檔名 | 時長 | 格式／取樣率 | 整合響度／True Peak | 碼率 | 來源 | 授權 | 無縫循環 | 備註／自評 |
|---|---|---|---|---:|---:|---|---|---|---|
| P0 | `music_title.ogg` | 150.00 s | OGG Vorbis q7・48 kHz 立體聲 | -15.04 LUFS / -1.18 dBFS | 188.7 kbps | AI 生成（ACE-Step 1.5 `acestep-v15-turbo`）＋本包後製 | 可商用・專案原創（MIT 模型） | 是（整檔，4 s 等功率交叉淡化） | 低沉弦樂、古提琴旋律、遠處空靈女聲合成、稀疏遠鐘；seed=134602559；prompt 全文見 `MANIFEST.json` |
| P0 | `music_hub.ogg` | 150.00 s | OGG Vorbis q7・48 kHz 立體聲 | -15.05 LUFS / -1.15 dBFS | 183.4 kbps | AI 生成（ACE-Step 1.5 `acestep-v15-turbo`）＋本包後製 | 可商用・專案原創（MIT 模型） | 是（整檔，4 s 等功率交叉淡化） | 手搖琴／魯特琴、溫暖低弦、遠處鐵砧與爐火質感；不搶對話；seed=3995425611；prompt 全文見 `MANIFEST.json` |
| P0 | `music_ch1_explore.ogg` | 170.00 s | OGG Vorbis q7・48 kHz 立體聲 | -15.01 LUFS / -1.23 dBFS | 180.7 kbps | AI 生成（ACE-Step 1.5 `acestep-v15-turbo`）＋本包後製 | 可商用・專案原創（MIT 模型） | 是（整檔，4 s 等功率交叉淡化） | 冷冽空靈低弦脈動＋稀疏敲擊＋風與遠鐘；seed=837885135；prompt 全文見 `MANIFEST.json` |
| P0 | `music_boss_bellwarden.ogg` | 150.00 s | OGG Vorbis q7・48 kHz 立體聲 | -15.01 LUFS / -2.99 dBFS | 221.7 kbps | AI 生成（ACE-Step 1.5 `acestep-v15-turbo`）＋本包後製 | 可商用・專案原創（MIT 模型） | 是（整檔，4 s 等功率交叉淡化） | 急促戰鼓、鐵砧、裂鐘、低弦固定音型；中頻取向保留警示音效空間；seed=3713381299；prompt 全文見 `MANIFEST.json` |
| P1 | `music_ch1_chapel.ogg` | 150.00 s | OGG Vorbis q7・48 kHz 立體聲 | -15.01 LUFS / -1.27 dBFS | 177.8 kbps | AI 生成（ACE-Step 1.5 `acestep-v15-turbo`）＋本包後製 | 可商用・專案原創（MIT 模型） | 是（整檔，4 s 等功率交叉淡化） | 長共鳴管風琴低和弦、遠鐘、滴水殘響、低頻嗡鳴；更慢更空；seed=3316064366；prompt 全文見 `MANIFEST.json` |
| P2 | `music_ch1_boss_p3.ogg` | 110.00 s | OGG Vorbis q7・48 kHz 立體聲 | -14.99 LUFS / -1.49 dBFS | 223.6 kbps | AI 生成（ACE-Step 1.5 `acestep-v15-turbo`）＋本包後製 | 可商用・專案原創（MIT 模型） | 是（整檔，4 s 等功率交叉淡化） | 同一風格加速／狂暴版（另行生成，非同一音源變奏；P2 可選）；seed=3723868830；prompt 全文見 `MANIFEST.json` |
| P2 | `music_victory.ogg` | 70.00 s | OGG Vorbis q7・48 kHz 立體聲 | -15.12 LUFS / -1.24 dBFS | 185.2 kbps | AI 生成（ACE-Step 1.5 `acestep-v15-turbo`）＋本包後製 | 可商用・專案原創（MIT 模型） | 否（頭尾淡入淡出） | 脆弱希望、餘燼與晨光；非循環，0.35s 淡入 3.2s 淡出；seed=1613106380；prompt 全文見 `MANIFEST.json` |

> 自評：AI 生成曲目未經人耳試聽（自動化流程以波形／響度驗證）。`music_ch1_boss_p3.ogg` 是針對「同一風格加速狂暴版」另行以文字 prompt 生成，**不是**由 `music_boss_bellwarden.ogg` 音訊變奏而來，主題動機未必相同（P2 可選；若不滿意可直接沿用 boss 曲或重生）。若 `music_title`／`music_ch1_explore` 聽感偏亮或過滿，可用記錄的 seed 與 prompt 重新生成替換。

---

## 2. 環境 loop（Ambient）

- 全部 48 kHz 立體聲 OGG Vorbis q6、40.000 秒、**整檔無縫循環**（取 44 秒合成原稿，最後 4 秒與開頭 4 秒等功率交叉淡化）。
- 響度 -22 LUFS（規範 -24～-20，背景用不蓋音效）；true peak ≤ -8.4 dBFS；無外部錄音、無 AI 取樣，全部由 DSP 程式合成。

| 優先 | 檔名 | 時長 | 格式／取樣率 | 整合響度／True Peak | 碼率 | 來源 | 授權 | 無縫循環 | 備註／自評 |
|---|---|---|---|---:|---:|---|---|---|---|
| P2 | `amb_hub_embers.ogg` | 40.00 s | OGG Vorbis q6・48 kHz 立體聲 | -22.10 LUFS / -8.41 dBFS | 172.4 kbps | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | 是（整檔 40.0 s，4 s 交叉淡化） | 石爐劈啪、木頭爆裂、遠處鐵砧、低風；程式合成 4s 交叉淡化 |
| P2 | `amb_ch1_wind.ogg` | 40.00 s | OGG Vorbis q6・48 kHz 立體聲 | -22.00 LUFS / -9.00 dBFS | 202.6 kbps | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | 是（整檔 40.0 s，4 s 交叉淡化） | 冷風穿松林、松針沙沙、偶爾遠處低沉鐘鳴；程式合成 4s 交叉淡化 |
| P2 | `amb_ch1_chapel.ogg` | 40.00 s | OGG Vorbis q6・48 kHz 立體聲 | -22.09 LUFS / -8.41 dBFS | 166.8 kbps | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | 是（整檔 40.0 s，4 s 交叉淡化） | 室內滴水、木頭吱嘎、低頻空腔共鳴、遠處水聲；程式合成 4s 交叉淡化 |

> 自評：程式合成之環境音以統計事件（劈啪、滴水、風）營造氛圍，非現場錄音；若想要更寫實的 foley 質感可再替換。三檔已依清單內容分層（`amb_hub_embers` 爐火／鐵砧、`amb_ch1_wind` 松林冷風／遠鐘、`amb_ch1_chapel` 禮拜堂滴水／木吱嘎／空腔共鳴）。

---

## 3. 音效（SFX，55 檔）

- **通則**：全部 **WAV PCM 16-bit、48 kHz、單聲道**；峰值統一 **-3.00 dBFS**（不削波）；1 ms 淡入、12–18 ms 淡出；無外部素材、無 AI 生成，全部為本包以 Node.js DSP 從零合成。
- **來源／授權**：自製／專案原創（程式化合成；視同 CC0，可商用，無需標註）。
- **無縫循環**：音效皆為一次性（one-shot），非循環。
- 短音效（<0.3 s）以峰值正規化為主；LUFS 為參考值（見表 RMS 欄）。D-6 可依混音再壓音量。
- **自評**：擬聲類（`sfx_shrike_cry`、`sfx_briarhound_bite`、`sfx_hurt`）與部分 tonal 技能音（`sfx_gloam_rift`、`sfx_bless`、`sfx_portal`）是程序合成近似，最建議先試聽；`sfx_level_up`、`sfx_bell_toll`、`sfx_boss_slam`、`sfx_bell_warning` 為主要辨識音，已加長殘響／層次。所有檔案未經人耳聆聽，僅以格式、時長、峰值、淡入淡出與 RMS 自動驗證。

### §2.1 三職業技能與戰鬥（11 檔）

| 優先 | 檔名 | 時長 | 格式／取樣率 | 峰值／RMS | 來源 | 授權 | 無縫循環 | 備註／自評 |
|---|---|---:|---|---:|---|---|---|---|
| P0 | `sfx_arrow_fire.wav` | 0.42 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.7 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 弩機扣響＋弦振＋乾冷破空；刻意不做卡通「咻」 |
| P0 | `sfx_arrow_hit.wav` | 0.28 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.4 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 入木／入甲短促實擊，帶低頻身體感 |
| P0 | `sfx_venom_flask.wav` | 0.72 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -21.5 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 玻璃碎裂＋濕黏毒液＋嘶嘶尾音 |
| P0 | `sfx_frost_nova.wav` | 1.00 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 冰晶爆裂＋冷風掃過＋低頻結凍；清冷脆亮 |
| P0 | `sfx_kindle_burst.wav` | 0.65 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.1 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 壓縮火焰爆燃＋上揚炙響＋火星 |
| P0 | `sfx_meteor_warn.wav` | 0.90 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -13.5 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 低頻上拉嗡鳴＋符文點亮倒數感；與獵印區隔 |
| P0 | `sfx_meteor_impact.wav` | 1.30 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.1 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 天降重擊＋岩石碎裂＋火焰爆散；比 sfx_impact 重 |
| P0 | `sfx_gloam_rift.wav` | 1.60 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -16.6 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 低沉虛空漩渦／吸力＋暗紫低鳴，尾音自然衰減 |
| P0 | `sfx_smoke_veil.wav` | 0.55 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.2 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 斗篷翻飛＋煙霧散開；低調不刺耳 |
| P0 | `sfx_hunters_mark.wav` | 0.42 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -13.2 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | A5→E6 雙音上揚神祕印記＋微弱刻印點 |
| P0 | `sfx_ward_gain.wav` | 0.70 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.9 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 石鐵盾面成形＋餘燼低鳴包覆；比 sfx_guard 厚 |

### §2.2 Boss／第一章新敵人（6 檔）

| 優先 | 檔名 | 時長 | 格式／取樣率 | 峰值／RMS | 來源 | 授權 | 無縫循環 | 備註／自評 |
|---|---|---:|---|---:|---|---|---|---|
| P0 | `sfx_bell_toll.wav` | 3.40 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -13.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 巨大沉鐘單響：厚實低頻基音＋不協和泛音＋長殘響 |
| P0 | `sfx_bell_warning.wav` | 1.15 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -19.7 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 三連急促張力鐘鳴＋上升壓力層；與鐘鳴明顯不同 |
| P0 | `sfx_boss_slam.wav` | 1.35 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.4 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 震地重擊＋石屑＋金屬裝甲餘震；比 enemy_slam 大 |
| P1 | `sfx_boss_phase.wav` | 1.70 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 鐘體裂開＋紫霧外洩嘶聲＋低頻衝擊；1 秒內建立感 |
| P1 | `sfx_briarhound_bite.wav` | 0.48 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -21.7 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 低吼＋荊棘摩擦＋乾澀咬合；非血腥（擬聲，建議試聽） |
| P1 | `sfx_shrike_cry.wav` | 0.50 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -25.3 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 沙啞鴉啼＋兩下拍翅；擬聲合成（建議試聽，可替換） |

### §2.3 樞紐與介面（13 檔）

| 優先 | 檔名 | 時長 | 格式／取樣率 | 峰值／RMS | 來源 | 授權 | 無縫循環 | 備註／自評 |
|---|---|---:|---|---:|---|---|---|---|
| P1 | `sfx_ui_click.wav` | 0.09 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 乾燥木頭／鐵件輕觸，非電子嗶聲 |
| P1 | `sfx_ui_open.wav` | 0.30 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -15.7 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 羊皮紙／鐵件滑開＋木閂輕響 |
| P1 | `sfx_ui_close.wav` | 0.24 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.0 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 與 ui_open 成對的收合 swish＋悶木輕落 |
| P1 | `sfx_quest_accept.wav` | 0.62 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.5 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | D4→A4 手搖琴／魯特琴感雙音上揚＋小鈴 |
| P1 | `sfx_quest_complete.wav` | 1.05 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -16.4 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | D4→A4→D5 三音完成提示，較 level_up 小 |
| P1 | `sfx_forge.wav` | 0.45 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.7 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 鐵鎚敲鐵砧兩下＋金屬餘振＋火星 |
| P1 | `sfx_coin.wav` | 0.36 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -20.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 數枚舊金幣落木面／皮袋，短促不刺耳 |
| P1 | `sfx_bless.wav` | 1.20 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -14.1 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 爐火輕揚＋溫暖低吟（非人聲歌詞），療癒不誇張 |
| P1 | `sfx_portal.wav` | 1.20 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -16.0 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 餘燼升騰＋低頻 whoosh 過場，尾段自然淡出 |
| P2 | `sfx_footstep_1.wav` | 0.18 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -15.9 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 靴底踏石板／泥土；四變體同峰值對齊 |
| P2 | `sfx_footstep_2.wav` | 0.18 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -15.5 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 腳步變體 2；四變體同峰值對齊 |
| P2 | `sfx_footstep_3.wav` | 0.18 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -15.9 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 腳步變體 3；四變體同峰值對齊 |
| P2 | `sfx_footstep_4.wav` | 0.18 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -16.6 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 腳步變體 4；四變體同峰值對齊 |

### §3 既有 25 個合成事件 1:1 替換（25 檔）

| 優先 | 檔名 | 時長 | 格式／取樣率 | 峰值／RMS | 來源 | 授權 | 無縫循環 | 備註／自評 |
|---|---|---:|---|---:|---|---|---|---|
| P1 | `sfx_swing.wav` | 0.22 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 快速武器破風；乾淨短揮 |
| P1 | `sfx_slash.wav` | 0.34 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.0 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 較重弧光斬擊＋能量薄刃 |
| P1 | `sfx_hit.wav` | 0.12 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -15.9 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 一般命中：短促鈍擊（16+ 不血腥） |
| P1 | `sfx_hit_heavy.wav` | 0.30 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -14.5 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 低沉厚重撞擊＋碎屑 |
| P1 | `sfx_burn_hit.wav` | 0.10 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -19.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 極短火焰嘶燃，適合連續觸發 |
| P1 | `sfx_hurt.wav` | 0.30 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -15.1 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 沉悶撞擊＋短促悶哼感（非誇張人聲） |
| P1 | `sfx_dodge.wav` | 0.27 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 布料翻飛＋快速滑步 |
| P1 | `sfx_potion.wav` | 0.38 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -15.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 拔塞＋液體吞飲短促循環 |
| P1 | `sfx_enemy_die.wav` | 0.52 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -16.4 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 空殼崩解成灰燼＋低頻嘆息 |
| P1 | `sfx_wave_start.wav` | 1.10 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -16.2 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 低頻號角上行＋深鼓，提示波次開始 |
| P1 | `sfx_wave_clear.wav` | 1.05 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -14.2 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | D4-A4-D5-F#5 上行鈴音和弦，放鬆感 |
| P1 | `sfx_impact.wav` | 0.60 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -15.6 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 地面震擊＋碎石（中等重量） |
| P1 | `sfx_deny.wav` | 0.14 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.0 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 短促低沉「不可」雙音下墜（非電子嗶） |
| P1 | `sfx_guard.wav` | 0.32 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -19.1 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 金屬盾面清脆「叮」＋短殘響 |
| P1 | `sfx_enemy_swing.wav` | 0.27 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -20.1 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 較鈍、較低的敵方破風 |
| P1 | `sfx_enemy_slam.wav` | 0.55 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.1 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 重甲落地震擊＋裝甲餘振（比 boss_slam 小） |
| P1 | `sfx_death.wav` | 1.35 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -16.7 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 低頻下沉＋誓火熄滅長嘆 |
| P1 | `sfx_brand.wav` | 0.40 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -13.4 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | E5→B5 雙音印記點燃＋熾熱嘶聲 |
| P1 | `sfx_sweep.wav` | 0.50 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -19.1 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 大範圍掃過／旋風呼嘯 |
| P1 | `sfx_unbroken.wav` | 0.68 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -13.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 厚重防護／決意低頻共鳴 |
| P1 | `sfx_detonate.wav` | 0.50 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -15.8 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 能量壓縮後爆開（中等偏低頻） |
| P1 | `sfx_counter.wav` | 0.30 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.1 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 短促反擊撞擊＋火花 |
| P1 | `sfx_pickup.wav` | 0.22 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -13.7 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 清脆小拾取（兩個高音微粒） |
| P1 | `sfx_equip.wav` | 0.28 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -17.7 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | 皮革扣合＋金屬扣件兩段聲 |
| P1 | `sfx_level_up.wav` | 1.25 s | WAV PCM 16-bit・48 kHz 單聲道 | -3.00 / -18.9 dBFS | 自製（Node.js DSP 程式合成） | 專案原創（CC0 等效，可商用） | —（一次性） | D4-A4-D5-F#5 四音上行聖詠式和弦提示（最有記憶點） |

---

## 4. 自認不滿意／建議優先試聽或替換清單

1. **全部檔案未經人耳試聽**：本包以腳本生成＋自動量測驗證（格式、時長、峰值、淡入淡出、LUFS、true peak、碼率），無法取代實際聆聽。建議 D-6 接入前先快速試聽一輪，尤其是配樂與音樂混音。
2. **擬聲／寫實類音效**：`sfx_shrike_cry.wav`（鴉啼＋拍翅）、`sfx_briarhound_bite.wav`（獸吼＋荊棘）、`sfx_hurt.wav`（悶哼感）為程式合成模仿，最可能聽起來不夠寫實；若專案可取得錄音或更專門的音效素材，建議優先替換這幾檔（不替換也會 fallback／可用）。
3. **配樂主題連貫性**：`music_ch1_boss_p3.ogg` 為另行生成的狂暴加速版，與 `music_boss_bellwarden.ogg` 不保證同一主題旋律；P2 可選，可先沿用 boss 曲或依記錄的 prompt／seed 重生。
4. **`music_victory.ogg`**：70 秒非循環、頭尾淡入淡出；若章節結算需要更長或要循環，可再補 `-v2`。
5. **`sfx_footstep_1..4.wav`**：四檔同峰值、同長度（0.18 s）；若覺得變化不夠，可在引擎端加 ±5% 隨機音高或再生成替代變體（`sfx_footstep_alt1.wav` 等）。
6. **環境 loop 為程序合成非現場錄音**：若需要更寫實的爐火／風聲質感，可作為 P2 後補替換。
7. **AI 配樂風格偏差風險**：prompt 已明確排除明亮交響冒險、電子舞曲、8-bit 與卡通風格，但 AI 生成仍有隨機性；若某首聽感偏題，請依 `MANIFEST.json` 的 prompt 與 seed 重生。

---

## 5. 檔案結構與重現資訊

```
art/incoming/audio/
├─ README.md                  （本檔）
├─ MANIFEST.json              （逐檔機器可讀清單＋配樂 prompt／seed／task_id）
├─ music_title.ogg … music_victory.ogg        （7 首配樂）
├─ amb_hub_embers.ogg / amb_ch1_wind.ogg / amb_ch1_chapel.ogg  （3 首環境 loop）
└─ sfx_*.wav                 （55 個音效）
```

- 完整配樂 prompt、ACE-Step seed 與 task_id 見 `MANIFEST.json` 的 `ai_prompt`／`ai_seed`／`ai_task_id` 欄位。
- 生成工具：`acestep` MCP（`tools.acestep.generate_music`）→ ACE-Step 1.5 Gradio API；後製：本包 Node.js 腳本（循環交叉淡化、DSP 合成）＋ ffmpeg 6.1（loudnorm／volume／alimiter／libvorbis）。
- 所有交付音檔皆為本次新產生，未覆蓋既有檔案；未使用任何遊戲、電影、動漫或 YouTube 之音樂／音效截取。
