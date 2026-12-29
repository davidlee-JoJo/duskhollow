# 音訊需求清單（外部配樂／音效交付用）

> 專案：《暮淵：餘燼之誓》DUSKHOLLOW: Oath of the Last Ember（原創 2.5D 等距暗黑奇幻 ARPG）
> 建立日期：2026-12-23（D-4 完成後；D-6 尚未開始，目前所有音效仍由 `src/game/audio/Sfx.ts` 的 WebAudio 合成）
> 狀態：**已收到 `DUSKHOLLOW_Audio_Pack.zip`（2026-12-23，全清單交付）→ 已解壓至 `art/incoming/audio/`、完成獨立驗證，並已於同日 D-6 輸出至 `public/assets/audio/` 接入遊戲（`Sfx.ts` 55 事件、`AudioDirector` 音樂／環境播放器、音量分軌三滑桿、Boss 字幕）；全包仍未經人耳試聽**。本清單 §0–§7 保留為規格與原始需求；實際交付明細見下方「交付狀態」與 `art/incoming/audio/README.md`、`MANIFEST.json`。
> 更新（D-26，2026-12-29）：`public/assets/audio/` 88→**118 檔**（65 SFX、15 配樂、6 環境、32 語音）；新增 Voice Stack 旁白 22 檔（章節開場 8／結局 6／Boss P3 8）、自製合成 SFX 8 檔（crit／傳奇與套裝拾取／心跳／雷電／鐵砧／遠鐘／水滴）、SFX 限幅器與去重變調、voice ducking；D-15／D-19／D-20／D-26 生成音訊仍未經人耳試聽。詳 [`ART_ASSETS.md`](./ART_ASSETS.md) §5.8。
> 相關文件：[`ART_MISSING_BRIEF.md`](./ART_MISSING_BRIEF.md) §6（原始需求）、[`ART_ASSETS.md`](./ART_ASSETS.md) §5（音訊收件與驗證）、[`HANDOFF.md`](./HANDOFF.md) §6 D-6（接入工作包）。

---

## 交付狀態（2026-12-23 收件、驗證並接入；接入紀錄見 `docs/ART_ASSETS.md` §5.4）

- **收件**：`DUSKHOLLOW_Audio_Pack.zip`（專案根目錄，27.33 MB；解壓後在 `art/incoming/audio/` 共 67 檔／27.83 MB）＝ **65 個音訊檔**（**配樂 7**／21.94 MB、**音效 55**／3.24 MB、**環境 loop 3**／2.58 MB）＋ `README.md`（逐檔明細、來源、授權、自評）＋ `MANIFEST.json`（65 筆，含配樂 ACE-Step prompt／seed／task_id）。
- **對清單覆蓋率 65/65**：`AUDIO_BRIEF.md` §1 配樂 7/7（P0 4＋P1 `music_ch1_chapel`＋P2 `music_ch1_boss_p3`／`music_victory`）、§2.1 技能 11/11、§2.2 Boss／新敵人 6/6、§2.3 樞紐 UI 13/13（含 4 個腳步）、§3 既有 25 事件 25/25、§4 環境音 3/3；檔名全部照清單，無缺檔、無多餘、無 `-v2`。
- **來源與授權**（由交付方在 `README.md`／`MANIFEST.json` 揭露）：
  - 配樂 7 首：**AI 生成**（ACE-Step 1.5 `acestep-v15-turbo`，MIT 授權模型）＋交付方後製（4 秒等功率交叉淡化循環、loudnorm、Vorbis q7 編碼）；prompt 為專案原創、未引用既有作品；可商用。prompt／seed 完整記錄在 `MANIFEST.json`。
  - 音效 55 檔與環境 3 檔：**交付方自製程式化 DSP 合成**（無錄音、無取樣、無第三方素材），專案原創（CC0 等效，可商用）。其中擬聲類 `sfx_shrike_cry`／`sfx_briarhound_bite`／`sfx_hurt` 與部分 tonal 技能音為合成近似，交付方自評最建議先試聽。
- **獨立驗證（本專案端，2026-12-23）**：
  - 完整性：zip 解壓檔與 `art/incoming/audio/` 67 檔 SHA-256 **逐一相同**（0 缺、0 多、0 差異）；65 個音檔與 `MANIFEST.json` 的 65 筆檔名完全對應。
  - 音效 55 檔（WAV 直接解析 PCM）：全部 **RIFF/WAVE、PCM 16-bit、48 kHz、單聲道**；峰值全部 **−3.00 dBFS**、**0 個削波樣本**；時長 0.09–3.40 秒（全部落在清單建議範圍）；開頭靜音最長 11.4 ms（< 20 ms）；DC 偏移 ≤ −121 dBFS；RMS −25.3 ～ −13.2 dBFS（無靜音檔）。
  - OGG 10 檔（容器／Vorbis header 解析＋在 Chromium `decodeAudioData` 實際解碼）：全部 **Ogg Vorbis、48 kHz、立體聲**且完整解碼；時長與 `MANIFEST.json` 相符——`music_title`／`music_hub`／`music_boss_bellwarden`／`music_ch1_chapel` 150.00 s、`music_ch1_explore` 170.00 s、`music_ch1_boss_p3` 110.00 s、`music_victory` 70.00 s、3 首環境 loop 40.00 s；瀏覽器解碼取樣峰值與交付方 true-peak 標稱一致（配樂 −1.16 ～ −3.11 dBFS、環境 −8.42 ～ −9.09 dBFS；未獨立重測 LUFS，−15／−22 LUFS 為交付方 loudnorm 數據）。
  - 循環邊界（解碼後首尾樣本跳變）：`music_ch1_chapel`（−34.3 dBFS）與 `music_boss_bellwarden`（−22.8 dBFS）確實如交付方所述略高於局部步進（約 2.9–3.8 倍）；D-6 播放時建議在 loop 邊界加 5–10 ms 增益交叉淡化，其餘配樂與環境 loop 邊界極低（≤ −41 dBFS）。`music_victory` 為單次播放（頭尾淡入淡出），不要 loop。
  - **未經人耳試聽**：交付方與本專案端都只做了自動化格式／時長／峰值／解碼驗證；D-6 接入前／後仍需在瀏覽器實際聽一輪（尤其配樂風格、擬聲類音效）。完整交付方自評見 `art/incoming/audio/README.md` §4。
- **風險**：
  - **聽感未驗證**：全包 65 檔（含 7 首配樂）交付方與本專案端都未經人耳試聽，只做自動化量測；配樂風格是否符合「灰燼哥德」、混音是否過亮／過滿，要等 D-6 在瀏覽器實聽才能確認。
  - **擬聲類與 tonal 合成音**：`sfx_shrike_cry`（鴉啼＋拍翅）、`sfx_briarhound_bite`（獸吼＋荊棘）、`sfx_hurt`（悶哼）與部分 tonal 技能音（`sfx_gloam_rift`／`sfx_bless`／`sfx_portal`）為 DSP 合成近似，最可能不寫實；不替換也可用或 fallback，日後可用 `-v2` 補件。
  - **配樂細節**：`music_ch1_boss_p3` 為另行生成，與 `music_boss_bellwarden` 不保證同主題動機（P2 可選，可沿用 boss 曲或依 prompt／seed 重生）；`music_victory` 為 70 秒單次曲（0.35 s 淡入／3.2 s 淡出），**不可 loop**；`music_boss_bellwarden`／`music_ch1_chapel` 的 loop 邊界跳變略高，D-6 loop 時要加 5–10 ms 增益交叉淡化；其餘 4 首與 3 首環境 loop 可直接整檔循環。
  - **環境 loop**：3 首為統計事件的程式合成（非現場錄音），寫實 foley 質感有限；`sfx_footstep_1..4` 四檔同長度（0.18 s）同峰值，D-6 可加 ±5% 隨機音高避免機械感。
  - **AI 生成揭露與法務**：配樂 7 首為 ACE-Step 1.5（MIT 模型）AI 生成，prompt 為專案原創、未引用既有作品，交付方宣告可商用；若專案方對 AI 生成物有更嚴格法務政策，須自行覆核或依 `MANIFEST.json` 的 prompt／seed 重生替換。LUFS（−15／−22）為交付方 loudnorm 數據，本專案端未獨立重測。
- **接入狀態（D-6 已完成，2026-12-23）**：`scripts/process-audio.ps1` 已把 65 檔輸出到 `public/assets/audio/`（原檔仍在 `art/incoming/audio/`）；`Sfx.ts` 55 事件（既有 25 fallback 合成＋新增 30 外部 WAV，實測解鎖後預載 **55/55**、`sfxFailed []`）；`AudioDirector` 音樂／環境播放器（標題／樞紐／試煉場／第一章 3 區／Boss P3／結算 8 場景；`music_victory` 單次回落 `music_hub`；`music_boss_bellwarden`／`music_ch1_chapel` loop 接縫 6 ms gain ramp；環境 ×0.7）；`Settings` 新增 `masterVolume`／`sfxVolume`／`musicVolume`（0–100、舊設定遷移、暫停選單三滑桿）；Boss 字幕 DOM（`boss-telegraph`／`boss-phase` 事件驅動、2.6 秒自動清除）；GameScene／樞紐事件掛鉤全面換用專屬音效。**仍待**：人耳實聽與混音微調（`SFX_TRIM`／bus 初始值）、`vfx-01..02` 貼圖（選配）。接入細節見 `docs/ART_ASSETS.md` §5.4、`docs/HANDOFF.md` §0／§2.3／§6 D-6。測試 162/162、build exit 0。

---

## 0. 交付方式（先看這段）

1. **放哪裡**：全部放在 `art/incoming/audio/`（沒有這個資料夾就建立）。**這是收件原檔區，不要自行改名或覆蓋已交付的檔案**；同一檔案有新版本用 `-v2`（例如 `sfx_hit-v2.wav`、`music_hub-v2.ogg`）。
2. **檔名**：照本清單的「檔名」欄位一模一樣（全小寫、底線、無空白、無中文）。音樂 `music_<id>.<ext>`、音效 `sfx_<id>.<ext>`、環境 loop `amb_<id>.<ext>`。
3. **可以做部分交付**：**每個檔案都是獨立可選的**。沒交的檔案在遊戲中會沿用既有 WebAudio 合成音（或靜音），不會壞；交了的檔案在 D-6 逐一替換。建議照 §2 的優先順序交（P0 → P1 → P2）。
4. **交付時附一份 `art/incoming/audio/README.md`（或 `notes.md`）**，逐檔列出：
   - 檔名、時長、格式／取樣率
   - 來源：自製／AI 生成（工具＋模型＋授權條款）／素材庫（名稱＋連結＋授權類型）／受委託作者
   - 授權：CC0／CC-BY（需標註作者）／買斷商用授權／專案原創；**不得使用任何既有遊戲、電影、動漫、YouTube 影片的音樂或音效截取**；不得使用需分潤或限制商用之素材
   - 是否可無縫循環（音樂／環境 loop 必填）
   - 自認不滿意或想再替換的檔案
5. **格式**：
   - **音效（短）**：WAV（48 kHz、16-bit 或 24-bit PCM、單聲道優先；需要立體聲寬度才用立體聲）或 OGG Vorbis（q6 以上）。檔頭留白 < 20 ms、結尾淡出 5–20 ms、**不可削波**（peak ≤ −3 dBFS，建議整體 −16～−14 LUFS）。
   - **配樂**：OGG Vorbis（q6～q8，約 160–192 kbps 以上）或 WAV；立體聲 44.1／48 kHz；1.5–3 分鐘起（可更長）；**可無縫循環**（loop 點乾淨，或「前奏＋可循環主體」並在 notes 說明 loop 秒數）；−16～−14 LUFS、peak ≤ −1 dBFS。
   - **環境 loop**：OGG 或 WAV，立體聲，30–60 秒可無縫循環，−24～−20 LUFS（背景用、不要蓋過音效）。
   - 不要壓成低流量 MP3（若只有 MP3 也可先收，但音質至少 256 kbps）。
6. **原創性**：所有音訊必須原創或明確可商用。若用 AI 生成，請確認該工具的輸出可商用且無第三方版權爭議；不要模仿特定既有作品的主題旋律。風格關鍵字：灰燼哥德、低沉弦樂／手搖琴／魯特琴／古提琴／鐵砧／遠處鐘聲／空靈女聲合成／冷霧與松林；**不要**明亮交響冒險、電子舞曲、8-bit 或卡通音效。
7. **不需要提供**：字型（`Cinzel`／`Noto Serif TC`／`Noto Sans TC`，專案端自行處理）。

---

## 1. 配樂（Music）

| 優先 | 檔名 | 用途／播放時機 | 風格與配器 | 長度 | 循環 |
|---|---|---|---|---|---|
| P0 | `music_title.ogg` | 標題畫面 | 低沉弦樂、空靈女聲合成、遠處鐘聲；莊嚴、神祕、略帶哀愁 | 1.5–3 分 | 可無縫 |
| P0 | `music_hub.ogg` | 灰燼堡樞紐（D-4 畫面） | 安靜、溫暖、略帶憂鬱；手搖琴（hurdy-gurdy）／魯特琴、低弦、遠處鐵砧或爐火質感；不搶對話 | 1.5–3 分 | 可無縫 |
| P0 | `music_ch1_explore.ogg` | 第一章探索（泣松林、沉鐘禮拜堂） | 冷、空靈、低沉脈動；古提琴／低弦＋稀疏敲擊＋風與遠鐘 | 2–3 分 | 可無縫 |
| P0 | `music_boss_bellwarden.ogg` | 鳴鐘守 Boss 戰（鳴鐘塔） | 急促打擊樂、鐵砧、鐘聲、低弦固定音型；壓迫感強但不要蓋過警示音效 | 1.5–3 分 | 可無縫 |
| P1（可選） | `music_ch1_chapel.ogg` | 沉鐘禮拜堂（室內探索；沒有就沿用 `music_ch1_explore.ogg`） | 更慢、更空；滴水、長共鳴管風琴／鐘、低頻嗡鳴 | 1.5–3 分 | 可無縫 |
| P2（可選） | `music_ch1_boss_p3.ogg` | 鳴鐘守第 3 階段（沒有就沿用 `music_boss_bellwarden.ogg`） | 同一主題的加速／更狂暴版本（鐘裂、合唱式壓迫） | 1–2 分 | 可無縫 |
| P2（可選） | `music_victory.ogg` | 章節結算／勝利（沒有就沿用 `music_hub.ogg` 或靜音） | 40–80 秒，剝離感後的微弱希望、餘燼與晨光 | 0:40–1:30 | 不一定 |

> **2026-12-23 更新**：這 7 首已**全數收件**於 `art/incoming/audio/` 並已於 D-6 輸出到 `public/assets/audio/` 接入遊戲（標題 `music_title`／樞紐 `music_hub`／第一章探索與試煉場 `music_ch1_explore`／Boss P1–P2 `music_boss_bellwarden`／禮拜堂 `music_ch1_chapel`／Boss P3 `music_ch1_boss_p3`／結算 `music_victory` 單次）；音量分軌見 `Settings` 三滑桿。

---

## 2. 音效（SFX）— 新增技能／戰鬥／Boss／樞紐（P0 優先）

> 這批是「目前 WebAudio 合成器沒有專屬聲音、靠其他事件頂替」或「D-5／D-6 明確需要」的音效。**先做這張表**；其餘見 §3。

### 2.1 三職業技能與戰鬥（P0）

| 優先 | 檔名 | 事件／播放時機 | 聲音描述 | 建議長度 |
|---|---|---|---|---|
| P0 | `sfx_arrow_fire.wav` | 暮弩射擊（基本攻擊）、穿霧箭、棘扇連射、裂隙箭雨施放 | 弩機解弦／弓弦繃響＋短促破空；乾淨、乾冷，不要卡通「咻」 | 0.3–0.6 s |
| P0 | `sfx_arrow_hit.wav` | 箭矢命中（暮弩、穿霧箭、棘扇、箭雨） | 箭頭入木／入甲短促實擊，帶一點低頻 | 0.2–0.4 s |
| P0 | `sfx_venom_flask.wav` | 腐毒瓶落地（`landVenomFlask`） | 玻璃瓶碎裂＋濕黏毒液濺開、短促嘶嘶尾音 | 0.5–0.9 s |
| P0 | `sfx_frost_nova.wav` | 霜幕新星（`frostveilNova`） | 冰晶爆裂、冷風掃過、低頻結凍；清冷脆亮 | 0.8–1.2 s |
| P0 | `sfx_kindle_burst.wav` | 引燃引爆（`kindle`） | 壓縮火焰爆燃＋上揚炙響（層數越高越飽滿，但以單一檔案為準） | 0.5–0.8 s |
| P0 | `sfx_meteor_warn.wav` | 隕星法陣預警（`meteor-sigil`，延遲 0.9 秒） | 低頻上拉嗡鳴／符文點亮、倒數感；要能與其他印記音區分 | 0.6–1.0 s |
| P0 | `sfx_meteor_impact.wav` | 隕星落地（`meteorSigil` 命中） | 天降重擊、岩石碎裂、火焰爆散；比一般 `sfx_impact` 更重 | 0.9–1.5 s |
| P0 | `sfx_gloam_rift.wav` | 暮蝕裂隙開啟（`gloam-rift`） | 低沉虛空漩渦／吸力、暗紫能量低鳴；4 秒持續區的開場，尾音可自然衰減 | 1.0–2.0 s |
| P0 | `sfx_smoke_veil.wav` | 暮幕翻躍（`smokeVeil`） | 斗篷翻飛＋煙霧散開，低調、不刺耳 | 0.4–0.7 s |
| P0 | `sfx_hunters_mark.wav` | 獵印標記（`huntersMark`） | 短促神祕印記／箭頭刻印感，單音或雙音上揚 | 0.3–0.5 s |
| P0 | `sfx_ward_gain.wav` | 灰燼護幕展開（`ashenWard`） | 石鐵盾面成形＋餘燼包覆的低鳴，比 `sfx_guard` 更厚 | 0.5–0.8 s |

### 2.2 Boss／第一章新敵人（D-5，P0）

| 優先 | 檔名 | 事件／播放時機 | 聲音描述 | 建議長度 |
|---|---|---|---|---|
| P0 | `sfx_bell_toll.wav` | 沉鐘氛圍／鳴鐘守召喚鐘聲／章節事件 | 巨大沉鐘單響：厚實低頻基音＋不協和泛音＋長殘響（濕鏽青銅感） | 2.0–4.0 s |
| P0 | `sfx_bell_warning.wav` | Boss 蓄力／大招預警（會同時跳 DOM 字幕） | 急促、繃緊的鐘鳴或鐘裂預兆（與 `sfx_bell_toll` 明顯不同，短促、有壓迫感） | 0.8–1.5 s |
| P0 | `sfx_boss_slam.wav` | 鳴鐘守鐘槌／重擊落地 | 巨大震地重擊＋石屑與金屬餘震；比 `sfx_enemy_slam` 更史詩 | 1.0–1.5 s |
| P1 | `sfx_boss_phase.wav` | Boss 進入下一階段（P1→P2／P2→P3） | 鐘體裂開、紫霧外洩、低頻衝擊；非音樂、1 秒內建立轉階段感 | 1.0–2.0 s |
| P1 | `sfx_briarhound_bite.wav` | 棘犬撲咬／低吼（新敵人） | 野獸低吼＋荊棘摩擦；乾澀、非寫實血腥 | 0.3–0.6 s |
| P1 | `sfx_shrike_cry.wav` | 屍鴉啼叫／振翅（新敵人） | 沙啞鴉啼＋拍翅；與環境分開、短促 | 0.3–0.6 s |

### 2.3 樞紐與介面（D-4／D-6，P1）

| 優先 | 檔名 | 事件／播放時機 | 聲音描述 | 建議長度 |
|---|---|---|---|---|
| P1 | `sfx_ui_click.wav` | 按鈕／分頁／NPC 站點點擊 | 極短、乾燥的木頭或鐵件輕觸；不要現代電子「嗶」 | 0.05–0.15 s |
| P1 | `sfx_ui_open.wav` | 對話框／面板開啟（NPC 對話、背包、技能） | 羊皮紙翻動或鐵件滑開的輕聲 | 0.2–0.4 s |
| P1 | `sfx_ui_close.wav` | 對話框／面板關閉 | 與 `sfx_ui_open` 成對的收合聲 | 0.15–0.35 s |
| P1 | `sfx_quest_accept.wav` | 瑪拉接受委託 | 短促上揚、帶著手搖琴或鈴音的小提示 | 0.4–0.8 s |
| P1 | `sfx_quest_complete.wav` | 瑪拉回報委託／任務完成 | 比 `sfx_level_up` 小的完成音（2–3 音）；不要蓋過升級音 | 0.8–1.2 s |
| P1 | `sfx_forge.wav` | 奧林淬煉成功（鐵砧敲擊） | 鐵鎚敲鐵砧 1–2 下、帶金屬餘振與火星 | 0.3–0.6 s |
| P1 | `sfx_coin.wav` | 商店買賣／金幣入手（可重用 `sfx_pickup`，但專屬更好） | 幾枚舊金幣落在木面或皮袋；短促、不刺耳 | 0.2–0.5 s |
| P1 | `sfx_bless.wav` | 艾洛溫祝禱／免費治療 | 爐火輕揚＋溫暖低吟（非人聲歌詞），療癒但不聖潔誇張 | 0.8–1.5 s |
| P1 | `sfx_portal.wav` | 傳送門／切換區域（樞紐↔試煉場、章節） | 餘燼升騰＋低頻過場 whoosh，0.5 秒內淡出 | 0.8–1.5 s |
| P2（可選） | `sfx_footstep_1.wav`～`sfx_footstep_4.wav` | 角色跑動腳步（四種變體循環） | 靴底踏石板／泥土，乾燥低調；四檔音量一致 | 0.12–0.25 s |

---

## 3. 既有 25 個合成事件（可 1:1 替換，P1；可選）

> 目前 `Sfx.ts` 已有 25 個 WebAudio 合成事件，以下檔案**可交可不交**；有交就會在 D-6 優先以檔案取代合成（缺檔 fallback 合成）。檔名 `sfx_<事件名>.wav`（駝峰轉小寫底線：`hitHeavy` → `sfx_hit_heavy.wav`，其餘依此類推）。
> 「實際使用」整理自現有 `GameScene.ts` 呼叫；D-5 可能會再調整重用方式，但事件名維持不變。

| 檔名 | 事件名 | 實際使用（目前） | 聲音描述 | 建議長度 |
|---|---|---|---|---|
| `sfx_swing.wav` | `swing` | 鐵誓斬、棘扇連射、毒瓶投擲、隕星施放、墓破起跳等 | 快速武器破風／短揮擊 | 0.12–0.3 s |
| `sfx_slash.wav` | `slash` | 裂地弧光、穿霧箭施放、裂隙箭雨施放 | 較重的弧光斬擊／能量劃過 | 0.2–0.45 s |
| `sfx_hit.wav` | `hit` | 一般命中（輕擊） | 鈍器入肉／入甲短促實擊（16+ 不血腥） | 0.06–0.18 s |
| `sfx_hit_heavy.wav` | `hitHeavy` | 墓破重擊、高傷害命中 | 低沉厚重撞擊，帶短促低頻與碎屑感 | 0.18–0.4 s |
| `sfx_burn_hit.wav` | `burnHit` | 燃燒地面每跳傷害、灼燒 | 細小火焰嘶燃（要很短，會連續觸發） | 0.05–0.15 s |
| `sfx_hurt.wav` | `hurt` | 玩家受擊 | 沉悶撞擊＋短促悶哼感（非誇張人聲） | 0.18–0.4 s |
| `sfx_dodge.wav` | `dodge` | 翻滾、壁壘推進、暮幕 | 布料翻飛＋快速踏步／滑步 | 0.15–0.35 s |
| `sfx_potion.wav` | `potion` | 喝治療藥水 | 拔塞＋液體吞飲（短促） | 0.2–0.5 s |
| `sfx_enemy_die.wav` | `enemyDie` | 空殼奴／墓縛騎士死亡 | 空殼崩解成灰燼＋低頻嘆息 | 0.3–0.6 s |
| `sfx_wave_start.wav` | `waveStart` | 波次開始（試煉場／章節遭遇） | 低頻號角或鼓點上揚，提示「開始了」 | 0.7–1.4 s |
| `sfx_wave_clear.wav` | `waveClear` | 波次清除 | 短促上行和弦或鈴音，放鬆感 | 0.7–1.4 s |
| `sfx_impact.wav` | `impact` | 大範圍命中、霜爆、裂隙收束等 | 地面震擊＋碎石（中等重量） | 0.35–0.8 s |
| `sfx_deny.wav` | `deny` | 資源不足／冷卻中／背包滿／金幣不足 | 短促低沉「不可」提示（非電子嗶） | 0.08–0.2 s |
| `sfx_guard.wav` | `guard` | 格擋成功、開箱、守護技能、部分 UI 確認 | 金屬盾面或鐵件清脆「叮」＋短殘響 | 0.2–0.4 s |
| `sfx_enemy_swing.wav` | `enemySwing` | 空殼奴揮擊前搖 | 較鈍、較低的敵方破風 | 0.15–0.35 s |
| `sfx_enemy_slam.wav` | `enemySlam` | 墓縛騎士蓄力重擊 | 重甲落地震擊（比 `sfx_boss_slam` 小一號） | 0.35–0.7 s |
| `sfx_death.wav` | `death` | 玩家死亡 | 低頻下沉＋誓火熄滅的長嘆 | 0.8–1.5 s |
| `sfx_brand.wav` | `brand` | 誓火烙印、獵印、引燃、隕星預示 | 神祕印記／能量點燃的雙音上揚 | 0.25–0.5 s |
| `sfx_sweep.wav` | `sweep` | 灰燼橫掃、霜幕新星、暮蝕裂隙施放等範圍技 | 大範圍掃過／旋風呼嘯 | 0.3–0.6 s |
| `sfx_unbroken.wav` | `unbroken` | 不屈壁壘、暮蝕裂隙（目前重用） | 厚重防護／決意高昂的低頻共鳴 | 0.4–0.8 s |
| `sfx_detonate.wav` | `detonate` | 誓火烙印引爆、霜爆／護幕爆裂、引燃、毒爆 | 能量壓縮後爆開（中等偏低頻） | 0.3–0.6 s |
| `sfx_counter.wav` | `counter` | 反擊火燼 | 短促反擊撞擊＋火花 | 0.2–0.4 s |
| `sfx_pickup.wav` | `pickup` | 拾取金幣／材料／物品（也會用於部分購買提示） | 清脆小拾取（金幣／微粒） | 0.1–0.3 s |
| `sfx_equip.wav` | `equip` | 裝備／卸下／移動物品／淬煉成功提示、存入取出 | 金屬或皮革件扣合、短促 | 0.15–0.35 s |
| `sfx_level_up.wav` | `levelUp` | 升級（也會用於回報委託升級、重置配點） | 明亮上行的 3–4 音聖詠式提示（本作最有記憶點的 UI 音） | 0.8–1.5 s |

---

## 4. 環境音（Ambient loop，P2 可選）

| 優先 | 檔名 | 用途 | 內容 | 長度 |
|---|---|---|---|---|
| P2 | `amb_hub_embers.ogg` | 灰燼堡樞紐背景 | 石爐劈啪、遠處鐵砧、低風、偶爾木頭爆裂 | 30–60 s loop |
| P2 | `amb_ch1_wind.ogg` | 泣松林探索背景 | 冷風穿松林、松針沙沙、遠處低沉鐘鳴 | 30–60 s loop |
| P2 | `amb_ch1_chapel.ogg` | 沉鐘禮拜堂背景 | 室內滴水、木頭吱嘎、低頻空腔共鳴、遙遠水聲 | 30–60 s loop |

---

## 5. 最小可用交付（如果時間有限）

按這個順序交即可，其餘全部可以後補（缺的都用現有合成音 fallback）：

1. **配樂 4 首**：`music_title`、`music_hub`、`music_ch1_explore`、`music_boss_bellwarden`。
2. **核心打擊感**（§3 的既有事件，挑 8 個）：`sfx_hit`、`sfx_hit_heavy`、`sfx_swing`、`sfx_slash`、`sfx_impact`、`sfx_hurt`、`sfx_enemy_die`、`sfx_death`。
3. **技能新增音（§2.1）11 個**：`sfx_arrow_fire`、`sfx_arrow_hit`、`sfx_venom_flask`、`sfx_frost_nova`、`sfx_kindle_burst`、`sfx_meteor_warn`、`sfx_meteor_impact`、`sfx_gloam_rift`、`sfx_smoke_veil`、`sfx_hunters_mark`、`sfx_ward_gain`。
4. **Boss 三件組（§2.2）**：`sfx_bell_toll`、`sfx_bell_warning`、`sfx_boss_slam`。
5. 其餘 §2.3 樞紐 UI、§3 剩下的 17 個替換、§4 環境音 → 後補。

---

## 6. 交付後專案端會做什麼（D-6，僅供參考）

- 原檔保留在 `art/incoming/audio/`（不修改、不刪除）；後製輸出到 `public/assets/audio/`（若需要轉檔／裁切／正規化，會新增 `scripts/` 腳本並記錄在 `docs/ART_ASSETS.md` 或新音訊章節）。
- `Sfx.ts` 改為「有檔案就播檔案、缺檔 fallback 合成（或靜音）」；新增事件名（對應 §2 檔名去掉 `sfx_` 前綴，例如 `arrowFire`／`bellWarning`）。
- 配樂播放器：標題／樞紐／章節探索／Boss 交叉淡入淡出、可無縫循環；`Settings` 新增主音量／音效／音樂分軌（存 localStorage）。
- Boss 前搖字幕（DOM，重要聲音提示＋視覺提示，不每幀播報）。
- 全部完成後重跑 `typecheck`／`test`／`build`／Lighthouse，並更新 `docs/HANDOFF.md` 與 `docs/ART_ASSETS.md`。

---

## 7. 常見問題

- **Q：一定要照檔名嗎？** 是，檔名就是遊戲載入的鍵；改名要同步改文件與程式，請直接照表格。
- **Q：可以交 MP3 嗎？** 盡量不要；短音效 MP3 開頭會有編碼延遲（gap），最好 WAV 或 OGG。真的只有 MP3 先交，註明即可。
- **Q：同一事件可以交多個變體嗎？** 可以，命名 `sfx_hit_alt1.wav`、`sfx_hit_alt2.wav`（在 notes 說明），D-6 再輪播；但主要檔名還是要有一個基準檔。
- **Q：音效太大聲／太小聲怎麼辦？** 照 §0 的 peak／LUFS 建議；不用自己壓成一致，D-6 會再調音量分軌。但同一組內（例如 4 個腳步）請先對齊。
- **Q：AI 生成的音樂可以嗎？** 可以，但必須自行確認工具授權允許商用、無第三方版權爭議，並在 notes 寫明工具與條款；不要用參考既有作品旋律的生成方式。
