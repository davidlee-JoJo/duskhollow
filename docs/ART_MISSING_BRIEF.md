# 缺少美術需求書 — 給外部生圖 AI／美術協力者

> 專案：《暮淵：餘燼之誓》DUSKHOLLOW: Oath of the Last Ember（原創 2.5D 等距暗黑奇幻 ARPG）
> 建立日期：2026-12-21（P2D D-0～D-3 完成時）
> 用途：**把這份文件整份交給另一個 AI（生圖 AI 或美術代理）**，請它依照「§4 生成需求」產生目前素材庫缺少的圖檔，放到指定資料夾。專案端（程式代理）收到後會統一後製（去背、裁切、壓縮）並接入遊戲。
> 相關文件：`docs/ART_ASSETS.md`（已後製清單）、`docs/ART_PROMPT_PACK.md`（原始 56 張規格與完整提示詞）、`docs/AUDIO_BRIEF.md`（音訊交付清單）、`docs/HANDOFF.md`（目前開發進度：D-4 灰燼堡樞紐已完成；D-5 第一章／D-6 音訊尚未開始；音訊包已收件）。

---

## 交付狀態（2026-12-23 更新）

- **已交付並完成後製**：本文件 §4（P0-A～P0-D 共 10 張）與 §5.1–§5.6（P1-1～P1-6 共 21 張）已由外部以 `DUSKHOLLOW_Missing_Art_Pack.zip` 交付到 `art/incoming/`（31 張 PNG ＋ `notes.md` ＋ `MANIFEST.json`），並由 `scripts/process-incoming-art.ps1` 後製至 `public/assets/art/`。逐張 QA 結論、已知偏差與接入狀態見 [`ART_ASSETS.md`](./ART_ASSETS.md) §3；**§2 的 56 張 raw 仍全部可用、無需重生**。請勿再重複生成同一批圖（除非要針對 §3.4 的偏差做 `-v2` 修訂，例如 `SPR_CINDERWEAVER` 背面鏡像列、`MAP_CH1_B` 黑角）。
- **已交付並已接入（D-6 完成）**：§6 非圖檔 — 外部 **`DUSKHOLLOW_Audio_Pack.zip`** 已於 2026-12-23 交付並解壓至 `art/incoming/audio/`（65 個音訊檔：配樂 7／音效 55／環境 loop 3＋`README.md`＋`MANIFEST.json`；經 SHA-256 與格式驗證 65/65），同日由 `scripts/process-audio.ps1` 輸出至 `public/assets/audio/` 並接入 `Sfx.ts`（55 事件）／`AudioDirector`（音樂／環境播放器）／音量分軌三滑桿；明細見 [`AUDIO_BRIEF.md`](./AUDIO_BRIEF.md)「交付狀態」與 [`ART_ASSETS.md`](./ART_ASSETS.md) §5.4。**仍待一次人耳試聽**（自動化驗證通過）。
- **仍未提供（若還需要生圖 AI 協助）**：§5.6 之後的後續章節新敵人／Boss sprite（P1-7）、§5.7 可選加分（世界地圖、自訂游標、章節結算插畫、NPC 表情、PWA 圖示）。§3–§8 的規格與提示詞保留作為後續修訂或延伸生成的依據。
- **下一步（專案端）**：**D-5 第一章流程與 D-6 音訊接入已於 2026-12-23 完成**（泣松林／沉鐘禮拜堂／鳴鐘守 Boss／章節結算／新敵人棘犬・屍鴉；65 音訊檔全部接入＋音樂／環境播放器＋音量分軌＋Boss 字幕）。下一階段＝**第二章流程**（`ch2-*` 地圖已後製，`ch2-b` WARN 需遮罩；**CH2–4 新敵人／Boss sprite 尚未提供**，可先用既有 atlas 重配色或向量占位）與剩餘待補（VFX 貼圖、raw 後製、音訊人耳調校）。完整接手指令見 [`NEXT_SESSION_PROMPT.txt`](./NEXT_SESSION_PROMPT.txt)、[`HANDOFF.md`](./HANDOFF.md) §6。**目前不需再請生圖 AI 補圖**（若要補 P1-7／P2 可選項或修訂 `MAP_CH1_B` 黑角、`SPR_CINDERWEAVER` 鏡像列，請用新檔名 `-v2` 放 `art/incoming/`，勿覆蓋舊檔）。

---

## 0. 給生圖 AI 的指示（先讀這 10 行）

1. 你只需要生成 **§4（P0）** 的圖；心有餘力再做 **§5（P1）**。**§1 列出的現有圖不要重生**，§2 判定「後製即可」的也不要重生。
2. 全部輸出 **PNG**（不要 JPG/WebP），**不要自己去背、不要裁切、不要加框、不要加字**：照規格用「平面中性灰底 `#7A7A7A`」或「滿版場景」或「深炭底」。
3. 圖上**絕對不能有任何文字、字母、數字、浮水印、可讀符文、UI、簽名**，也不要畫格線／格框。
4. 每張圖請用 §7 的共用提示詞（STYLE DNA ＋ 鏡頭規則 ＋ 主體描述 ＋ 負面提示詞）整段貼給生圖工具；主體描述在 §4 各小節。
5. 角色請盡量附上參考圖以保持造型一致：`art/raw/KEY_CLASS_IRONBOUND.png`、`art/raw/KEY_CLASS_GLOAMHUNTER.png`、`art/raw/KEY_CLASS_CINDERWEAVER.png`、`art/raw/NPC_CORE_PORTRAITS.png`、`art/raw/CH1_ENEMY_SHEET.png`、`art/raw/B1_BELLWARDEN.png`。
6. 新圖一律放進 **`art/incoming/`**（新資料夾；**不要覆蓋或修改 `art/raw/` 內的任何檔案**）。檔名照表格的 `ASSET_ID.png`；同一張有多個版本用 `ASSET_ID-v2.png`。
7. 建立 `art/incoming/notes.md`：記錄每張使用的工具、模型版本、seed、參考圖、你覺得不滿意的檔名。
8. 生完一批（建議先交 **P0-A 三職業 sprite**、**P0-B NPC 全身**、**P0-C 四張地圖底板**）就回報檔名清單，不要等全部做完。
9. 自查 §8 驗收清單再交付。
10. 16+ 尺度：陰森、骸骨、空殼、怪物可以；**不要**噴血、斷肢、臟器、酷刑、性化角色、真實宗教符號、任何既有作品（尤其《暗黑破壞神》系列）的角色／標誌／地名／構圖。

---

## 1. 已經有的圖（不要重生）

### 1.1 已接入遊戲（已完成，不需再動）
- `title-bg.jpg`（標題背景）、`emblem.jpg`（徽記）
- `key-class-ironbound.jpg`、`key-class-gloamhunter.jpg`、`key-class-cinderweaver.jpg`（三職業立繪：角色選擇、存檔縮圖、技能面板）
- 技能圖示 18 張（`public/assets/art/skills/`）：鐵誓者 6、暮獵人 6、燼術師 6（含基本攻擊「燼火彈」）

### 1.2 `art/raw/` 已有原圖，**只需專案端後製**（無需你補圖）
以下 56 張原圖都在 `art/raw/`；經本輪視覺 QA 後，多數只需我們裁切／去背／壓縮即可使用，詳見 §2 的判定：

| 類別 | 資產 ID | 後續用途 |
|---|---|---|
| 第一章 NPC 胸像 | `NPC_CORE_PORTRAITS` | 灰燼堡 4 位 NPC 對話頭像（Mara／Orrin／Old Pell／Sister Elowen） |
| 第一章敵人表 | `CH1_ENEMY_SHEET` | 空殼奴、棘犬、屍鴉、墓縛騎士 → 敵人立繪／頭像／圖鑑 |
| 第一章 Boss | `B1_BELLWARDEN` | 鳴鐘守立繪（Boss 血條旁頭像、章節結算、去背戰鬥貼圖） |
| 第一章道具表 | `CH1_PROPS_SHEET` | 場景裝飾（枯松、荊棘、墓碑、拱門、手推車、炭盆、長椅、旗幟） |
| 第一章場景／插畫 | `ENV_CH1_HUB`、`ENV_CH1_B`、`ENV_CH1_BOSS`、`ENV_CH1_A`、`KEY_LOADING_CH1` | 章節插圖／載入畫面／章節結算背景／灰盒背景板（見 §2 的視角限制） |
| 物品圖示表 5 張 | `ICON_SHEET_WEAPONS`、`ICON_SHEET_ARMOR_JEWELRY`、`ICON_SHEET_CONSUMABLES`、`ICON_SHEET_LEGENDARIES`、`ICON_SHEET_SET_EMBLEMS` | 背包／裝備／商店圖示（取代目前 SVG 占位圖示） |
| UI 套件 4 張 | `UI_PANEL_FRAME`、`UI_ORB_FRAME`、`UI_SKILL_SOCKET`、`UI_MATERIAL_SWATCHES` | 選配：九宮格面板框、球框、技能槽框、材質底圖 |
| 三職業四向設定 | `CHR_GLOAMHUNTER_TURN`、`CHR_CINDERWEAVER_TURN`、`CHR_IRONBOUND_TURN` | **只作生圖參考圖**（不能直接當遊戲 sprite，原因見 §2） |
| 第二～四章 | `ENV_CH2–4_*`（16 張）、`KEY_LOADING_CH2–4`、`CH2–4_PROPS/ENEMY_SHEET`、`B2–B4_*`、`KEY_ENDING_*`（3 張） | 後續章節插圖／立繪／頭像（**不屬本次缺口、不用重生**）；本輪未逐張記錄觀察，使用前先 QA；可玩地圖底板仍缺（見 §5） |

---

## 2. 現有 `art/raw/` 驗收狀態（本輪視覺 QA）

> 這一節回答「哪些現有圖可直接後製、哪些不能用、哪些要重生」。**結論：已逐張檢查的 24 張重點資產全部可後製使用、沒有任何一張需要重生**（僅 3 個小偏差，見表後）。其餘第二～四章場景／Boss／結局圖等屬後續章節插畫層級，本輪未逐張記錄觀察，同樣不需生圖 AI 補；專案端使用前再逐張 QA 即可。

| 資產 | 實際內容與 QA 觀察 | 判定 | 後續用途 |
|---|---|---|---|
| `NPC_CORE_PORTRAITS` | 2×2 半身像、四象限對齊乾淨：TL Mara（灰白髮兜帽老婦持點燈桿）✓、TR Orrin（鬍鬚鐵匠扛鎚）✓、BL Old Pell（圓眼鏡老者持鑰匙＋卷軸）✓、BR Sister Elowen（金髮白瞳、酒紅兜帽＋燃燒香爐）✓。背景為**深色棚景油畫**（不是灰底），完整、無文字、無跨格 | **可用**（後製：2×2 裁切） | NPC 對話頭像 |
| `CH1_ENEMY_SHEET` | 2×2 素灰底＋柔和地面陰影：TL 空殼奴（乾屍持鐮刀）✓、TR 棘犬（荊棘巨狼）✓、BL 屍鴉（展翅鴉形）✓、BR 墓縛騎士（重甲持戟）✓。全部全身、無文字；比例大致一致（騎士略高），**朝向未統一**（大多面向右前／正面） | **可用**（直接去背） | 敵人立繪／圖鑑／頭像；靜態敵人貼圖 |
| `B1_BELLWARDEN` | 單一巨型 Boss 全身：鐵冠骷髏王、鐘形下半身、巨鐘鎚、鏈掛香爐；居中完整、四周留白約 100–170px、素灰底＋腳邊紫煙、無文字 | **可用**（去背） | 鳴鐘守戰鬥立繪／血條頭像／章節結算 |
| `CH1_PROPS_SHEET` | 4×2 共 8 件、順序完全吻合（上排：枯松／荊棘／墓碑／殘拱門；下排：手推車／火盆／長椅／旗幡）；素灰底、無文字。**物件未嚴格落在 512px 格內**（拱門、手推車略微跨格） | **可用**（需手動 bbox 裁切） | 場景裝飾 |
| `ENV_CH1_HUB` | 2:1 俯視等角村莊據點：石圈篝火廣場、鐘樓城門、半木屋、鐵匠鋪、帳篷、城牆；**近似正等角、無地平線、無角色、無 UI／文字**；煙霧與光照已烘焙，頂緣樹林略帶透視 | **可用**（可作樞紐／選單／競技場底圖；非嚴格正交） | D-4 灰燼堡背景 |
| `ENV_CH1_B` | 2:1 等角廢棄禮拜堂內部：斷屋頂光束、長椅、祭壇、中央塌陷坑、吊鏈、燭台；無地平線、無角色、無文字。透視略強於 HUB | **有條件可用**（場景底圖；格線對位僅近似） | D-5 沉鐘禮拜堂背景 |
| `ENV_CH1_BOSS` | 2:1 等角圓形高台：巨鐘木架、斷拱、欄杆、4 火盆、紫裂紋；**平台浮於雲霧天空（非全幅地面）**；無角色、無文字 | **有條件可用**（極適合 Boss Arena／Boss 介紹底圖；不適合當可走平面地圖） | D-5 鳴鐘塔背景 |
| `ENV_CH1_A` | 已於 P2C 驗收：繪景式斜俯視、非嚴格 2:1、不可平鋪 | **有條件可用**（僅背景板／插圖） | 泣松林插圖 |
| `KEY_LOADING_CH1` | 16:9 繪畫風景：持塔盾提燈騎士望海崖城鎮與教堂廢墟；左側約 45% 為安靜暗調天空／海／遠山，適合疊字；無文字 | **可用** | 載入／章節插畫、章節結算背景 |
| `CHR_GLOAMHUNTER_TURN` | 2×2 四視角實為「前 3/4 左、前 3/4 右、後 3/4 左、後 3/4 右」；同一角色（兜帽、鴉羽披肩、弩、箭袋）一致；不透明灰底＋軟影、無文字 | **只宜作生圖參考**（缺標準四向：正／側／純背） | 生 P0-A 的參考圖 |
| `CHR_CINDERWEAVER_TURN` | 2×2 同上：前左、前右、後左、後右；同一女性施法者一致；不透明灰底（法杖光暈融入灰底，去背不易）、無文字 | **只宜作生圖參考** | 生 P0-A 的參考圖 |
| `CHR_IRONBOUND_TURN` | 已知：2 正＋2 背、盾面紋不一致、不透明灰底 | **只宜作生圖參考** | 生 P0-A 的參考圖 |
| `UI_PANEL_FRAME` | 2336×1752 橫向面板：鉚釘鐵外框＋金線羽毛角飾＋中央深色皮革空白；正面、四角大致對稱、無文字；外框貼齊畫布邊緣 | **可用**（9-slice 需注意上下中央小飾件） | 選配面板框 |
| `UI_ORB_FRAME` | 素灰底、圓形球框置中（直徑約 1700px）：金荊棘＋鐵環鉚釘＋下方雙羽翼、中央半透灰暗玻璃空白；左右大致對稱、無文字 | **可用**（去背） | 選配 HUD 球框 |
| `UI_SKILL_SOCKET` | 素灰底、八角形石鐵技能框（約 310–1730px 置中）：金藤蔓＋鉚釘、深色裂紋空白中心、底部金 V 飾；無文字 | **可用**（去背） | 選配技能槽框 |
| `UI_MATERIAL_SWATCHES` | 2×2 無間距材質：TL 米黃羊皮紙、TR 深灰鉚釘鐵板、BL 深棕皮革（斜向高光漸層，非嚴格可平鋪）、BR 灰藍板岩＋苔蘚；無文字 | **可用**（切 4 張 1024px） | 選配材質底圖 |
| `ICON_SHEET_WEAPONS` | 4×2、深黑灰底：大劍／戰鎚／塔盾／鴉羽長弓；連弩／箭袋／焦黑法杖（火晶頂）／聖物提燈。8/8 符規格、無文字、無合併缺格（連弩略越入隔格但未重疊） | **可用**（深底需亮度轉 alpha） | 背包武器圖示 |
| `ICON_SHEET_ARMOR_JEWELRY` | 4×2、深黑灰底：頭盔／胸甲／護手／長靴；皮帶／斷環護符／金戒／銀戒。8/8 符規格；**下排物件集中在格內偏上、下方大片留白**，等分裁切會偏心 | **可用**（依 bbox 裁切） | 背包防具飾品圖示 |
| `ICON_SHEET_CONSUMABLES` | 4×2、深黑灰底：紅治療藥瓶／綠淨化藥瓶／餘燼粉袋／鬼鐵碎片；幽影殘渣瓶／誓約石／火漆卷軸／羽翼鑰匙。8/8 符規格、無文字 | **可用** | 藥水／材料圖示 |
| `ICON_SHEET_LEGENDARIES` | 4×2、深黑灰底：鐘首戰鎚（＝本作「鳴鐘者的訓誡」）／塔盾（＝「灰燼壁壘」可用）／連弩／鴉翼長弓；提燈／黑曜法杖／爐心胸甲／虛空皇冠（**頭盔造型**，可暫代「餘燼冠冕」）。8/8 符規格 | **可用**；缺 3 件本作傳奇（戒指／護手／護符）→ 見 §5.1 | 傳奇圖示 |
| `ICON_SHEET_SET_EMBLEMS` | **實際為 3×2（非 4×2）**、深黑灰底：鐵砧＋翼環／燃燒塔盾城垛／荊棘烏鴉；箭貫日蝕盾／提燈波浪／日蝕書。6/6 符規格、無文字 | **可用**（3×2 裁切） | 未來套裝徽記 |

**需重生的 raw：無。** 只有 3 個小偏差：`ICON_SHEET_SET_EMBLEMS` 是 3×2；`ICON_SHEET_LEGENDARIES` 的「虛空皇冠」其實是頭盔造型（可暫代「餘燼冠冕」）；`CHR_*_TURN` 三張都不是標準四向（只是 4 個斜前／斜後視角）。

**重點結論**：`art/raw/` 的 56 張屬於「主視覺／立繪／胸像／圖示表／章節插畫板」層級；`ENV_CH1_HUB／B／BOSS` 可先當 D-4／D-5 的場景底圖（近似等角，格線對位僅近似）。**真正缺少、原圖包沒有的是：可遊玩的 2:1 正交俯視地圖底板、三職業與敵人／Boss 的遊戲內四向 sprite（去背＋動作）、NPC 全身站姿、少數物品圖示與音樂**——這就是 §4／§5 要生成的清單。目前遊戲中的角色、敵人與特效仍是程式繪製（向量），所以不補圖也能繼續開發，但視覺會停留在灰盒＋向量階段。

---

## 3. 缺少的圖：優先級總表

> P0 內建議順序：**P0-A（三職業角色，對遊戲內外觀影響最大）→ P0-B（NPC 全身）→ P0-D（敵人四向）→ P0-C（正交地圖底板）**。P0-C 的 `MAP_CH1_HUB.png` 可延後（`ENV_CH1_HUB` 已可當樞紐底圖）。

| 優先 | 工作包 | 資產 ID／檔名 | 用途 | 規格摘要 | 張數 |
|---|---|---|---|---|---|
| **P0-A** | 三職業遊戲內角色 | `SPR_IRONBOUND.png`、`SPR_GLOAMHUNTER.png`、`SPR_CINDERWEAVER.png` | 玩家角色在戰鬥場景中的四向 idle／walk sprite | 1:1 2048×2048、灰底 `#7A7A7A`、4×4（16 格）、2:1 等距 | 3 |
| **P0-B** | NPC 全身站姿 | `NPC_HUB_SPRITES.png` | 灰燼堡樞紐 4 位 NPC 站點立繪 | 1:1 2048×2048、灰底 `#7A7A7A`、2×2、2:1 等距 | 1 |
| **P0-C** | 第一章可遊玩地圖底板 | `MAP_CH1_A.png`、`MAP_CH1_B.png`、`MAP_CH1_BOSS.png`、`MAP_CH1_HUB.png`（可延後） | 泣松林、沉鐘禮拜堂、鳴鐘塔 Boss 場、灰燼堡廣場的**正交俯視**可走底板 | 16:9 2560×1440、滿版、2:1 等距正交、無角色 | 4 |
| **P0-D** | 敵人戰鬥序列 | `SPR_THRALL.png`、`SPR_KNIGHT.png` | 空殼奴、墓縛騎士的四向 idle／walk sprite | 同 P0-A（4×4、灰底） | 2 |
| **P0-E** | 現有 raw 不合格項 | **無**（§2 驗收：已檢查的 24 張皆可用，無需重生） | — | — | 0 |
| **P1-1** | 缺的物品圖示 | `ICON_SHEET_MISSING_01.png`（8 格：誓約者指環／烙印者護手／最後餘燼墜／餘燼冠冕／傳奇精華／誓約戟／木圓盾／日紋鳶盾） | 補齊本作 6 件傳奇、4 種材料、長柄武器、兩種盾的圖示 | 深炭底 `#15151A`、4×2 圖示表 | 1 |
| **P1-2** | 第一章新敵人 sprite | `SPR_BRIARHOUND.png`、`SPR_SHRIKE.png` | 棘犬、屍鴉的四向 idle／walk sprite | 同 P0-A | 2 |
| **P1-3** | 鳴鐘守 Boss 階段變體 | `B1_BELLWARDEN_P2.png`、`B1_BELLWARDEN_P3.png` | Boss 第二／第三階段外觀 | 同 B1 立繪規格（1:1、灰底） | 2 |
| **P1-4** | 戰鬥特效貼圖 | `VFX_SHEET_01.png`、`VFX_SHEET_02.png` | 斬擊、命中、火花、灰燼、火焰／霜、毒、暮蝕、青藍箭系 | 1:1、純黑底 `#000000`、4×4、加法混色用 | 2 |
| **P1-5** | 職業徽記／UI 小圖示 | `UI_CLASS_CRESTS.png`、`UI_TAB_ICONS.png` | HUD 職業徽記、分頁圖示 | 1:1、深炭底、3×2／4×2 | 2 |
| **P1-6** | 第二～四章可玩地圖底板 | `MAP_CH2_A/B/HUB/BOSS.png`、`MAP_CH3_*`、`MAP_CH4_*` | 後續章節探索／Boss／樞紐 | 同 P0-C | 12 |
| **P1-7** | 第二～四章新敵人／Boss sprite | 依章節 | 後續章節戰鬥用 | 同 P0-A／B1 | 每章 2 敵人＋Boss 1 |
| **P2** | 可選加分 | 見 §5.7 | 小地圖底圖、商店插圖、PWA 圖示、自訂游標… | — | — |
| **非圖檔** | 音樂／音效 | 見 §6 | 標題／樞紐／探索／Boss 循環配樂 | OGG/MP3、可無縫循環、原創 | 4 首起 |

---

## 4. P0 生成需求（請先做這些）

> 每個工作包都給了「完整可貼的提示詞」。若工具支援參考圖（image-to-image／character reference），請附上指定參考圖。

### P0-A 三職業遊戲內角色四向序列（3 張）

**為什麼需要**：`CHR_*_TURN` 是設定稿（灰色不透明底、只有靜態站姿、鐵誓者甚至只有 2 正 2 背），不能直接當戰鬥 sprite；目前遊戲中三位主角共用同一套程式繪製的「鐵誓者」外觀。這 3 張生完，我們會去背切成 16 格透明 PNG，接進 `GameScene`。

**規格**：1:1、2048×2048、平面中性灰底 `#7A7A7A`、4×4 等格（無格線）、2:1 dimetric isometric（俯角 30–35°、yaw 45°）。
- **列（由上到下）＝面向**：面向右下 → 面向左下 → 面向右上 → 面向左上。
- **欄（由左到右）＝動作**：idle A、idle B、walk A、walk B。
- 同一角色在 16 格中造型、比例、服裝、武器、配色、大小完全一致；每格全身（頭到腳）置中、留白均勻、腳底柔和接觸陰影；無場景、無地面、無文字。
- 參考圖：`art/raw/KEY_CLASS_IRONBOUND.png`（鐵誓者）、`art/raw/KEY_CLASS_GLOAMHUNTER.png`（暮獵人）、`art/raw/KEY_CLASS_CINDERWEAVER.png`（燼術師）。

**提示詞（可直接貼；已含風格＋鏡頭＋角色＋負面）— 鐵誓者 `SPR_IRONBOUND.png`：**

```text
Premium 2.5D dark-fantasy action RPG character sprite sheet for an original IP, 16+ gothic tone without gore. Painterly realism with a crisp pre-rendered game-sprite finish, readable silhouette, consistent character design. Flat uniform neutral mid-gray background (#7A7A7A). Even grid sheet with 4 rows and 4 columns (16 equal cells), no cell borders, no labels, no text. Showing the SAME character in 2:1 dimetric isometric projection, fixed camera pitched down 30 to 35 degrees and yawed 45 degrees. Rows from top to bottom: facing down-right, facing down-left, facing up-right, facing up-left. Columns from left to right: idle frame A, idle frame B, walk frame A, walk frame B. THE CHARACTER — IRONBOUND: a broad-shouldered veteran woman in her forties with cropped iron-grey hair, deeply tanned weathered skin and a scarred face; heavy soot-blackened plate armor with asymmetric layered pauldrons, a faded rust-crimson oath-sash, a tattered charcoal tabard bearing a small ember-gold broken-ring emblem; a chipped heavy greatblade with faint ember glow in the fuller in her right hand and a scarred blackened-iron tower shield with a tarnished brass rim and an ember-gold broken-ring crest on her left arm; practical, battle-worn, not sexualized. Identical identity, proportions, costume, colors, weapons and scale in every cell; full body from head to feet, centered in each cell with even margins and a soft contact shadow under the feet; no scenery, no ground plane, no labels, no text, no numbers, no cell borders. Keep lighting identical across all frames: cool pale key light from upper-left, soft teal-grey fill, subtle ember rim. Palette: charred iron, blackened steel, tarnished brass, rust-crimson cloth, ember amber and pale ember gold accents.
```

負面提示詞（`NEG-SHEET`，三張共用）：

```text
text, letters, numbers, labels, captions, UI, HUD, frame, border, cell borders, scenery, ground plane, background objects, inconsistent character design, changing costume, changing scale, missing frames, extra limbs, cropped feet, cropped head, overlapping cells, misaligned grid, cartoon, anime, chibi, cute, pixel art, low-poly, flat vector, glossy plastic, neon, cyberpunk, sci-fi, lens flare, heavy bloom, oversaturated colors, crushed black shadows, gore, blood spray, exposed organs, dismemberment, photo, modern clothing, existing franchise characters, distorted anatomy, blurry, low resolution, watermark, signature.
```

**暮獵人 `SPR_GLOAMHUNTER.png`**：提示詞同鐵誓者，將 `THE CHARACTER — IRONBOUND: …` 整段換成：

```text
THE CHARACTER — GLOAMHUNTER: a lean wiry man in his thirties with olive skin, sharp features and short dark stubble; a deep charcoal hood, a glossy raven-feather mantle, soot-grey leather armor with asymmetric brass buckles, a worn long cloak, tarnished brass bracers; holding a compact repeating crossbow with both hands (or ready at his side), a belt quiver of glass-tipped bolts with pale cyan glints; agile, travel-worn.
```

**燼術師 `SPR_CINDERWEAVER.png`**：提示詞同鐵誓者，將角色段落換成：

```text
THE CHARACTER — CINDERWEAVER: a tall slender woman in her thirties with pale ivory skin and pronounced cheekbones; long ink-black hair bound with a tarnished-brass oath ring; a high-collared charcoal wool robe with dark crimson lining and ember-gold embroidery, fingerless leather gloves, a brass-and-iron lantern hanging at her belt; holding a tall staff topped with a brass cage around an amber crystal, a few drifting ember motes beside her free hand; composed, mysterious, not sexualized.
```

> **降級備案（真的生不出 4×4 時）**：改生 2×2 四向靜態版 `SPR_<CLASS>_STATIC.png`（1:1 2048×2048、灰底、2×2 格：左上＝面向右下、右上＝面向左下、左下＝面向右上、右下＝面向左上；其餘規格相同），我們先當靜態 sprite 用。

---

### P0-B 灰燼堡 NPC 全身站姿（1 張，2×2 四格）

**為什麼需要**：`NPC_CORE_PORTRAITS` 只有半身胸像（對話頭像用）；樞紐廣場要站人需要全身立繪。

**規格**：`NPC_HUB_SPRITES.png`：1:1、2048×2048、平面中性灰底 `#7A7A7A`、2×2 等格、2:1 dimetric isometric（俯角 30–35°、yaw 45°）、每格一位**全身站立** NPC、面向右下（略偏正面可讀臉）、同比例、腳底軟陰影、無場景、無文字。可附 `art/raw/NPC_CORE_PORTRAITS.png` 當參考圖。
- 左上：**瑪拉 Mara（點燈人）**；右上：**奧林 Orrin（鐵匠）**；左下：**佩爾 Old Pell（藏書人）**；右下：**艾洛溫 Sister Elowen（司火者）**。

**提示詞（可直接貼）：**

```text
Premium 2.5D dark-fantasy action RPG NPC sprite sheet for an original IP, 16+ gothic tone without gore. Painterly realism with a crisp pre-rendered game-asset finish, refined weathered detail, readable silhouettes, 1:1, 2048x2048. On a flat uniform neutral mid-gray background (#7A7A7A), an even 2x2 grid (2 columns, 2 rows) of four full-body standing NPCs in 2:1 dimetric isometric projection, fixed camera pitched down 30 to 35 degrees and yawed 45 degrees, consistent human scale, each standing in a relaxed idle pose facing down-right and slightly toward the viewer so the face is readable, soft contact shadow under each, generous even margins, no scenery, no ground plane, no overlapping, no labels, no text, no cell borders, nothing cropped. TOP-LEFT — MARA THE LAMPLIGHTER: a kind, tired woman around 50 with bronze skin, grey-streaked dark hair under a soot-stained linen hood, a wool shawl and plain wool dress with an ember-embroidered collar, a long brass lamp-lighter pole hooked on her arm, sturdy boots, warm amber light on one side. TOP-RIGHT — ORRIN THE SMITH: a burly bearded man around 40 with a ruddy weathered face, dark hair tied back, a scorched leather apron over a rough tunic, heavy leather boots, a heavy smith's hammer resting on his shoulder. BOTTOM-LEFT — OLD PELL THE ARCHIVIST: a slight, slightly stooped elderly man with a balding head and wild grey hair, round tarnished-brass spectacles, layered travel robes with scroll tubes and a worn leather satchel, a small black-iron key held between ink-stained fingers. BOTTOM-RIGHT — SISTER ELOWEN THE EMBER-SEER: a serene pale woman around 30 with ash-blonde hair under a deep burgundy veil embroidered with ember-gold thread, calm milk-pale eyes, a modest wool habit with a blackened-iron oath-ring clasp, holding a brass censer on a chain that glows faint amber. Palette: charcoal, tarnished brass, aged parchment, ember amber, muted burgundy, cold slate, bone ivory. Original motifs only; no real-world religious symbols. No gloss, no plastic, no cartoon, no anime, no pixel art, no gore.
```

負面提示詞：同 §4 P0-A 的 `NEG-SHEET`，再加上 `full-body figures missing, bust portraits only, cut-off legs, modern clothing, religious symbols from the real world`。

---

### P0-C 第一章可遊玩地圖底板（4 張，16:9）

**為什麼需要**：`ENV_CH1_*` 是「章節概念板／插畫」構圖（繪景式斜俯視，非嚴格 2:1 正交，`ENV_CH1_A` 已確認），只適合當選單／結算／載入背景；**可遊玩的俯視地圖底板不存在**。這 4 張是正交俯視的 2:1 等距場景，程式會直接鋪在模擬格線下並在上方放角色、障礙與碰撞。

**共同規格**：16:9、2560×1440、滿版、**固定 2:1 dimetric isometric 正交俯視**（俯角約 35°、yaw 45°、菱形地面、無地平線、無透視消失點、無鏡頭傾斜）、**完全沒有角色／生物／UI／文字／框**、可走區域（中央）乾淨寬闊且光線均勻、障礙物（樹、瓦礫、長椅、木箱…）放外圍。四張的**鏡頭段落與負面提示詞完全相同**，只有 `Scene:` 主體段落不同。

**提示詞 — `MAP_CH1_A.png`（泣松林，探索區空地，可直接貼）：**

```text
Premium 2.5D dark-fantasy action RPG environment art for an original IP, 16+ gothic tone without gore. Painterly realism with a crisp pre-rendered game-asset finish, refined weathered detail, strong readable shapes. Fixed 2:1 dimetric isometric TOP-DOWN gameplay map plate, classic isometric ARPG camera, orthographic with NO vanishing point and NO perspective, pitched down about 35 degrees and yawed 45 degrees, 2:1 diamond-aligned ground plane, vertical trees and ruins upright, no horizon line, no camera tilt, sharp focus everywhere, 16:9, 2560x1440, completely EMPTY of characters, creatures, UI, text and frames. Scene: "Weeping Pine Wood" — a cold damp clearing in a dead pine forest at slate dusk; the ground is cracked grey rock and wet dark earth with patches of moss and fallen needles; twisted black dead pine trees, thorny briar patches, leaning mossy gravestones, a ruined stone arch and fallen logs are arranged around the OUTER EDGES as natural obstacles; the broad CENTER of the image is clear, flat, walkable isometric ground with a readable 2:1 diamond flow; faint cold slate mist, light falling ash and a few tiny warm amber lantern glints on the edges. Palette: damp pine green, cold slate grey, umber, weathered stone, tarnished brass and restrained ember amber. Lighting: cool pale key light from the upper-left, teal-grey ambient fill, gentle ambient occlusion, deep readable shadows, never crushed black. Original motifs only: broken oath-rings, thorns, ravens, falling ash. Mood: sacred ruin, eerie stillness, quiet dread. No gloss, no plastic, no cartoon, no anime, no pixel art, no neon, no gore.
```

負面提示詞（四張共用，`NEG-MAP`）：

```text
text, letters, numbers, captions, labels, logo, signature, watermark, UI, HUD, frame, border, characters, people, creatures, monsters, animals, pixel art, 8-bit, cartoon, anime, chibi, low-poly, flat vector, glossy plastic, neon, cyberpunk, sci-fi, lens flare, heavy bloom, chromatic aberration, oversaturated colors, crushed black shadows, blown highlights, gore, blood, photo, existing franchise characters, perspective vanishing point, horizon line, tilted horizon, Dutch angle, fisheye, oblique side view, 45-degree isometric cube walls, blurry, low resolution, jpeg artifacts.
```

**其餘三張**：提示詞＝ `MAP_CH1_A` 的整段，但把 `Scene: "Weeping Pine Wood" — …` 換成下面段落：

- **`MAP_CH1_B.png`（沉鐘禮拜堂，室內中殿）：**
  `Scene: "Chapel of the Drowned Bell" — a ruined gothic chapel interior shown as an isometric top-down cutaway, no roof covering the play area; wide central nave and two side aisles of cracked wet stone flagstones with a shallow dark reflective central aisle; rows of broken wooden pews, toppled pillars and rubble placed along the OUTER EDGES as natural obstacles; a massive rusted iron chain descending from a broken bell opening near the upper edge; clusters of warm amber candles along the side walls; wet moss and lichen; faint ink-black Gloam tendrils with cold violet glints seeping from a crypt stair at the far edge; the central nave is wide, flat, clear and walkable.`
- **`MAP_CH1_BOSS.png`（鳴鐘塔，圓形 Boss 競技場）：**
  `Scene: "Bellwarden's Belfry" — a circular cracked-stone arena platform atop a sea cliff, open on all sides to a storm-lit slate void with no horizon; broken stone balustrades and four blackened-iron braziers burning warm amber fire ring the outer rim; a colossal tarnished bronze bell hangs off-center near the upper edge from heavy chains and charred timber beams, not covering the center; hairline cracks with cold violet Gloam light trace only the outer stone edges; the broad round CENTRAL floor is dry, open, evenly lit and clearly readable for combat; ash, fine rain streaks and wind-blown embers.`
- **`MAP_CH1_HUB.png`（灰燼堡，樞紐廣場）：**
  `Scene: "Cinderhold" — a fortified frontier town square built around a dying communal hearth, top-down isometric; a wide cracked-flagstone plaza with a low round stone hearth and a guttering amber flame slightly left of center; soot-stained timber-and-stone houses with steep slate roofs, a smithy with a warm amber forge glow on the right, a squat stone watchtower at the upper edge, shuttered wooden stalls, stacked crates and barrels, cloth banners with an ember-gold broken-ring motif and a heavy timber gate at the lower-left, all arranged around the OUTER EDGES; the central plaza around the hearth is clear, wide, flat and evenly lit; dead pines and cold grey hills beyond the wall; light ash falls, cold slate dusk with warm amber windows and lanterns.`

> 提示：若工具容易把「isometric」畫成斜側視或 45° 等角方塊，請強調 `orthographic top-down 2:1 dimetric diamond ground plane, NO perspective, NO horizon, NO oblique side view`；寧可構圖樸素、地面清楚，也不要透視或歪斜。

---

### P0-D 敵人四向序列（2 張）

**為什麼需要**：`CH1_ENEMY_SHEET` 是單向靜態（面向右下、灰底）可用來切立繪／頭像／圖鑑，但戰鬥中敵人需要四向走動；目前用程式繪製造型。先補現有兩種敵人。

**規格**：同 P0-A（1:1 2048×2048、灰底 `#7A7A7A`、4×4、列＝右下／左下／右上／左上、欄＝idle A／idle B／walk A／walk B、全身、同角色、腳底軟陰影、無場景）。參考圖：`art/raw/CH1_ENEMY_SHEET.png`（左上 Hollow Thrall、右下 Gravebound Knight）。

**`SPR_THRALL.png`**：提示詞同 P0-A 的格式（把 `character sprite sheet` 保留、角色段落換成）：

```text
THE CHARACTER — HOLLOW THRALL: a lean, hunched humanoid husk with ash-caked grey leathery skin, tattered peasant rags, one overlong arm, a rusted sickle in its hand, hollow eye sockets with pinpricks of pale violet light, ash flakes drifting from its shoulders; feral, shambling, 16+ dark fantasy without gore.
```

**`SPR_KNIGHT.png`**：

```text
THE CHARACTER — GRAVEBOUND KNIGHT: a tall elite hollow knight in dented slate-black plate armor overgrown with moss, a torn faded charcoal tabard with an ember-gold broken-ring motif, a cracked bronze bell fragment fused at its gorget like a crest, glowing pale-violet eyes behind a closed visor, wielding a weathered halberd in a heavy combat-ready stance; imposing, slow, 16+ dark fantasy without gore.
```

負面提示詞同 `NEG-SHEET`。

---

### P0-E 現有 raw 不合格項的重生需求

**無。** 本輪視覺 QA 判定 56 張 raw 全部可後製使用（詳見 §2）；只有三個小偏差不影響使用：`ICON_SHEET_SET_EMBLEMS` 是 3×2（不是 4×2）、`ICON_SHEET_LEGENDARIES` 的「虛空皇冠」是頭盔造型（可暫代「餘燼冠冕」）、`CHR_*_TURN` 三張都只是斜前／斜後參考視角。**請不要重生這些 raw 圖**；把它們當作 P0-A／P0-B／P0-D 的參考圖使用即可。

---

## 5. P1 生成需求（P0 完成後再做）

### 5.1 缺少的物品圖示（`ICON_SHEET_MISSING_01.png`，一張 4×2 表）

現有 5 張物品圖示表（`ICON_SHEET_*`）已覆蓋大部分的裝備品類與材料（見 §2）。以遊戲目前內容比對後，**還缺以下 8 個圖示**：本作 6 件傳奇中的 3 件（戒指／護手／護符）、1 個材料（傳奇精華）、長柄武器（誓約戟，武器表沒有長柄）、兩種盾（木圓盾／日紋鳶盾；目前只有塔盾）。請生成一張 4×2 圖示表（或拆成 8 張單圖示，每張 256×256）。

| 格（row-major） | 物品（遊戲 ID） | 圖案描述 |
|---|---|---|
| 1 | 誓約者指環 `oathkeepersBand`（傳奇戒指） | 黑鐵戒環＋舊黃銅斷環戒面，嵌一顆小琥珀石，戒面微光 |
| 2 | 烙印者護手 `brandbearersGauntlets`（傳奇護手） | 一對黑鐵板甲護手，指節黃銅鉚釘，掌背浮現發光的琥珀烙印紋 |
| 3 | 最後餘燼墜 `lastEmberPendant`（傳奇護符） | 黑鐵鏈墜，黃銅小籠中封著一簇不滅的琥珀餘燼 |
| 4 | 餘燼冠冕 `cinderCirclet`（傳奇頭環；現有「虛空皇冠」頭盔可暫代） | 纖細的黑鐵＋黃銅頭環，正面三枚琥珀火燼晶石 |
| 5 | 傳奇精華 `legendaryEssence`（材料） | 小玻璃瓶或琥珀晶核中流動的金白色餘燼精華，比一般材料更亮 |
| 6 | 誓約戟 `oathHalberd`（雙手長柄武器） | 黑鐵長柄戰戟，戟刃帶舊黃銅斷環紋與微弱燼光 |
| 7 | 木圓盾 `woodBuckler`（副手） | 小型舊木圓盾，鉚釘鐵邊、舊黃銅盾臍、磨損木紋 |
| 8 | 日紋鳶盾 `sunKiteShield`（副手） | 鳶形盾（上寬下尖），黑鐵面＋燼金日蝕／斷環日紋，黃銅邊 |

**提示詞（可直接貼）：**

```text
Premium dark-fantasy action RPG inventory icon sheet for an original IP, 16+ gothic tone without gore. Painterly realism with crisp pre-rendered game-icon finish, rich material detail, strong readable silhouettes, top-left key light, subtle ember rim light, 1:1, 2048x2048. Even 4x2 grid (4 columns, 2 rows) of eight game item icons, each centered at a consistent scale with about 10% margin on a flat dark charcoal background (#15151A), no frames, no labels, no text, no cell borders, nothing cropped. Left-to-right, top row then bottom row: (1) an oathkeeper's signet ring — a blackened-iron band with a tarnished-brass broken-ring face and a small glowing amber stone; (2) a pair of brandbearer's plate gauntlets — blackened iron with brass knuckle rivets and a glowing ember-gold brand mark on the back of each hand; (3) a last-ember pendant — a black-iron chain pendant with a small brass cage holding a single undying amber ember; (4) a cinder circlet — a slender blackened-iron and brass head ring set with three small amber ember crystals; (5) a legendary essence — a small glass vial cradling swirling pale-gold living ember essence, brighter than common materials; (6) an oath halberd — a long blackened-iron polearm with a brass broken-ring inlay on the blade and a faint ember glow along the edge; (7) a worn wooden round buckler — riveted iron rim, tarnished brass boss, scuffed planks; (8) a kite shield — dark iron face with an ember-gold eclipse and broken-ring sun motif, brass rim. Palette: blackened steel, charred wood, worn leather, tarnished brass, ember amber, pale ember gold. Three-quarter front views, crisp silhouettes, painterly detail. No letters, no numbers, no rarity frames. No gloss, no plastic, no cartoon, no anime, no neon.
```

負面提示詞（`NEG-ICON`，與 `ART_PROMPT_PACK.md` 既有物品表相同）：

```text
text, letters, numbers, captions, labels, logo, signature, watermark, frame, border, cell borders, rarity frames, white background, pure black background, pixel art, cartoon, anime, chibi, flat vector, neon, cyberpunk, sci-fi, glossy plastic, heavy bloom, lens flare, photo, 3D render look, mixed art styles, uneven cell sizes, overlapping objects, cropped icons, blurry, low resolution.
```

> 其他基底（布甲 `paddedHauberk`、皮盔、頭環等）目前可共用既有品類圖示，不急著補；若之後想每種基底都有專屬圖示，可再開一張 `ICON_SHEET_MISSING_02.png`。

### 5.2 第一章新敵人四向序列（2 張）：`SPR_BRIARHOUND.png`、`SPR_SHRIKE.png`

規格同 P0-D（4×4、灰底）。角色段落：

```text
THE CHARACTER — BRIAR HOUND: a gaunt wolfhound with charcoal bark-like hide, thorny briars erupting along its spine, splintered teeth, pale cyan-violet eyes, a few embers caught in the thorns, prowling low; 16+ dark fantasy without gore.
```

```text
THE CHARACTER — CARRION SHRIKE: an oversized ragged crow-like creature hovering on two broad torn black wings, a bone-plated beak, trailing ash feathers, pale violet eyes; 16+ dark fantasy without gore.
```

### 5.3 鳴鐘守 Boss 階段變體（2 張）：`B1_BELLWARDEN_P2.png`、`B1_BELLWARDEN_P3.png`

以 `art/raw/B1_BELLWARDEN.png` 為參考圖，規格同（1:1 2048×2048、平面中性灰底 `#7A7A7A`、2:1 等距、全身完整、置中、軟陰影、無場景無文字）。同一角色，只改階段狀態：
- **第二階段 `_P2`**：下身的青銅鐘出現更大裂縫、Gloam 墨黑紫霧大量外洩、眼中紫焰更亮、錘上琥珀與紫電火花更盛，構圖與比例不變。
- **第三階段 `_P3`**：狂暴狀態：鐘口碎裂、碎片與鎖鏈碎片浮空環繞、Gloam 觸手自鐘底盤旋、眼眶與裂縫噴出紫白強光，角色仍完整可辨識。

### 5.4 戰鬥特效貼圖（2 張）

`VFX_SHEET_01.png`（斬擊／命中／火焰系）與 `VFX_SHEET_02.png`（霜／毒／暮蝕／青藍箭系）：
- 規格：1:1、2048×2048、**純黑底 `#000000`**、4×4 共 16 格等格（無格線）、每格一個孤立特效（加法混色用）、每格邊緣保持純黑乾淨、特效不跨格、無文字無角色無場景。
- `VFX_SHEET_01`：琥珀橙與淡金火燼的斬擊弧光 ×2、命中閃光 ×2、爆裂衝擊環 ×2、飄散火花 ×2、灰燼煙塵 ×2、短火焰 ×2、衝鋒塵土 ×2、鐘鳴震波 ×2。
- `VFX_SHEET_02`：青綠／蒼青箭矢拖尾 ×2、毒霧飛濺 ×2、霜環新星 ×2、冰晶碎片 ×2、暮蝕裂隙漩渦 ×2、暗紫衝擊 ×2、治療綠光 ×2、燼能光點 ×2。
- 共用提示詞骨架：
```text
Game VFX texture sheet on a pure flat black background (#000000), 1:1, 2048x2048, 4x4 grid of 16 equal cells, no borders, for additive blending in a 2.5D dark-fantasy ARPG. Each cell contains one isolated painted effect sprite: [EFFECT LIST]. Crisp glowing shapes with soft falloff, clean black cell edges, nothing crossing cell boundaries, no ground, no objects, no characters, no text, no numbers, no frames. Painterly realism, crisp pre-rendered game-asset finish.
```
負面：`text, letters, numbers, UI, characters, scenery, non-black background, gradients between cells, overlapping cells, cartoon, anime, pixel art, neon pink, cyberpunk, lens flare, blurry, low resolution, white background.`

### 5.5 UI 小圖示（2 張，選配但推薦）

- `UI_CLASS_CRESTS.png`：3×2 或 3×1（1:1 或 3:1、深炭底 `#17161C`、無框無字）— 三職業原創徽記：鐵誓者（黑鐵斷環＋琥珀火焰）、暮獵人（烏鴉羽＋荊棘與蒼青箭）、燼術師（黃銅提燈＋霜晶與紫暮蝕焰），各做一枚亮色正常版與一枚同造型暗色版（2 列 × 3 欄）。
- `UI_TAB_ICONS.png`：4×2（1:1 2048×2048、深炭底 `#17161C`、無框無字）— 8 個介面小圖示：交叉劍（技能）、荊棘環（天賦）、四芒星（屬性）、背包、卷軸（任務）、書本（圖鑑）、鑰匙（存檔）、齒輪（設定），黃銅＋鐵灰單色調、粗線可讀。
- （可選）`PWA_ICON_512.png`：512×512，可用 `EMBLEM` 延伸（我們可自行從 `emblem.jpg` 產生，非必須）。

### 5.6 第二～四章可玩地圖底板（12 張）與新敵人／Boss sprite

- 地圖底板（每章 4 張，規格與 P0-C 完全相同）：`MAP_CH2_HUB／A／B／BOSS`、`MAP_CH3_HUB／A／B／BOSS`、`MAP_CH4_HUB／A／B／BOSS`。場景主題與色盤見 `docs/FULL_GAME_PLAN.md` 與 `ART_PROMPT_PACK.md` 第 5–7 節（CH2 鹽霧鎮／霧潮沼／沉海書庫／沉讀深淵；CH3 燼門關／燼脈礦坑／深爐工坊／心爐王座；CH4 最後壁壘／寂靜長堤／空殼大教堂／灰燼王座），可直接沿用原 `ENV_CH*_*` 提示詞的 Scene 段落，但鏡頭改成 P0-C 的正交俯視地圖規則。
- 敵人 sprite：每章先各 2 隻（4×4 規格同 P0-D），Boss 立繪先沿用 raw `B2_TIDEBOUND_CURATOR`、`B3_MOLTEN_REGENT`、`B4_HOLLOW_SOVEREIGN`（驗收後去背）。

### 5.7 可選加分（P2，有空再做）

- `MAP_WORLD_OVERVIEW.png`：世界地圖／章節選擇底圖（灰燼堡→泣松林→沉鐘禮拜堂→鳴鐘塔的路線，原創手繪風地圖，無文字無標記；標記由 DOM 疊加）。
- `UI_CURSOR.png`：自訂游標（64×64 或 128×128、透明底 PNG 可接受；琥珀色箭頭或斷環造型）。
- 章節結算插圖 `KEY_CHAPTER_CLEAR_CH1.png`（16:9，鳴鐘守倒下、晨光灑落灰燼堡；無文字）— 目前可先用 `KEY_LOADING_CH1`。
- NPC 表情差分（微笑／擔憂／嚴肅）— 目前每位 1 張胸像即可。
- 商店／鐵匠鋪／藏書閣的 UI 橫幅插圖（16:9 或 3:1，暗色調，可先用 `ENV_CH1_HUB` 裁切替代）。
- PWA 圖示 `PWA_ICON_512.png`（可由 `EMBLEM` 延伸，專案端可自行處理）。

---

## 6. 非圖檔需求（可選；若你能一起提供）

> **完整交付清單（逐檔檔名、時長、格式、優先順序、授權與交付方式）已整理在 [`AUDIO_BRIEF.md`](./AUDIO_BRIEF.md)** — **2026-12-23 已收到 `DUSKHOLLOW_Audio_Pack.zip` 全清單交付（65 個音訊檔，收於 `art/incoming/audio/`，驗證通過，並已於同日 D-6 輸出到 `public/assets/audio/` 接入遊戲）**；以下為原始摘要：

- **配樂 4 首（原創、可商用授權）**：`music_title.ogg`（標題：低沉弦樂＋空靈女聲合成＋遠處鐘聲）、`music_hub.ogg`（灰燼堡：安靜、溫暖、略帶憂鬱的手搖琴／魯特琴）、`music_ch1_explore.ogg`（第一章探索：冷、空靈、低沉節奏）、`music_boss_bellwarden.ogg`（Boss：鐵砧、鐘聲、急促打擊樂）。格式 OGG 或 MP3、可無縫循環、每首 1.5–3 分鐘起。放 `art/incoming/audio/`，`notes.md` 註明來源與授權。
- **音效**：目前 25 種事件由程式合成（WebAudio），可不提供；若要升級，優先：箭矢發射／命中、毒瓶碎裂、霜凍新星、隕星落下、暮蝕裂隙、鐘聲、Boss 蓄力警示。**逐檔檔名（`sfx_arrow_fire.wav` 等）、既有 25 事件清單、樞紐 UI 與環境音 → 見 [`AUDIO_BRIEF.md`](./AUDIO_BRIEF.md) §2–§5。**
- **字型**：`Cinzel`（英文標題）、`Noto Serif TC`、`Noto Sans TC`（OFL 開源字型）— 專案端可自行處理，**不需要你提供**。

---

## 7. 共用提示詞積木（生圖時整段貼）

### 7.1 STYLE DNA
```text
Premium 2.5D dark-fantasy action RPG art for an original IP, 16+ gothic tone without gore. Painterly realism with a crisp pre-rendered game-asset finish; strong readable silhouettes, believable weathered materials, refined detail, heroic proportions with slightly elongated gothic forms. Palette: obsidian black, charred iron grey, cold slate blue, damp moss green, aged parchment, bone ivory, tarnished brass, dried gold, ember amber and pale ember gold, with muted rust-crimson as a rare accent; corruption and enemy magic are ink-black with cold violet and pale cyan glints. Lighting: cool pale key light from the upper-left, soft teal-violet ambient fill, warm amber pools from torches, candles and embers, gentle ambient occlusion, clean rim light, deep readable shadows, never crushed black. Materials: blackened iron, riveted brass, worn leather, aged parchment, rough stone, charred wood, wet moss, soot, wax, glass, ash. Original motifs only: twin-tailed embers, broken oath-rings, eclipses, bells, keys, ravens, candles, thorns, falling ash. Mood: solemn, mysterious, ominous, melancholic, quietly heroic. Never glossy, plastic, cartoon, anime, chibi, pixel art, flat vector, photo, neon or cyberpunk. No text, letters, numbers, logos or watermarks.
```

### 7.2 鏡頭規則
```text
[ISO-ASSET / SPRITE SHEET] Isolated game asset on a flat uniform neutral mid-gray background (#7A7A7A), 2:1 dimetric isometric projection, fixed camera pitched down about 30 to 35 degrees and yawed 45 degrees, complete subject fully inside the frame, consistent scale, soft contact shadow directly beneath, no scenery, no UI, no text, nothing cropped, no ground plane.

[MAP / ENV] Fixed 2:1 dimetric isometric top-down gameplay map plate, classic isometric ARPG camera, orthographic with no vanishing point and no perspective, pitched down about 35 degrees and yawed 45 degrees, 2:1 diamond-aligned ground plane, vertical trees/architecture upright, no horizon line, sharp focus everywhere, EMPTY of characters, creatures, UI and text.
```

### 7.3 負面提示詞

`NEG-SHEET`（角色／敵人／NPC／Boss sprite 表共用）：
```text
text, letters, numbers, labels, captions, UI, HUD, frame, border, cell borders, scenery, ground plane, background objects, inconsistent character design, changing costume, changing scale, missing frames, extra limbs, cropped feet, cropped head, overlapping cells, misaligned grid, cartoon, anime, chibi, cute, pixel art, low-poly, flat vector, glossy plastic, neon, cyberpunk, sci-fi, lens flare, heavy bloom, oversaturated colors, crushed black shadows, gore, blood spray, exposed organs, dismemberment, photo, modern clothing, existing franchise characters, distorted anatomy, blurry, low resolution, watermark, signature.
```

`NEG-MAP`（地圖底板）、`NEG-ICON`（物品圖示）見 §4 P0-C 與 §5.1。

---

## 8. 交付前自查清單（生圖 AI 用）

- [ ] 圖上沒有任何文字、字母、數字、浮水印、可讀符文、UI 框線、格線。
- [ ] 不是卡通、動漫、Q 版、像素、低多邊形、塑膠玻璃感、霓虹賽博風。
- [ ] 角色／敵人／NPC 表：格子數正確（4×4 或 2×2）、每格都是同一角色、全身入鏡未被裁切、四向正確、比例一致、灰底 `#7A7A7A` 乾淨、腳底有柔和陰影、無場景。
- [ ] 地圖底板：正交 2:1 等距俯視（非透視、非斜側視、無地平線）、無角色／怪物、中央可走地面乾淨寬闊、外圍才是障礙物、滿版 16:9。
- [ ] 物品圖示表：深炭底 `#15151A`、每格一個物品、置中、無框無字、無相鄰格混入。
- [ ] 16+ 尺度：無噴血、斷肢、臟器、性化；完全原創，無既有作品角色／標誌／場景構圖。
- [ ] 檔名與存放位置正確（`art/incoming/ASSET_ID.png`），`notes.md` 已記錄工具／seed／不滿意項目。

---

## 附錄 B：固定角色設定（造型一致用；摘自 ART_PROMPT_PACK 1.6）

| 角色 | 固定外觀 |
|---|---|
| **鐵誓者 Ironbound** | 40 多歲、寬肩老練女性；鐵灰色短髮、深褐膚色、臉上有戰痕；厚重焦黑板甲、不對稱多層肩甲、褪色銹紅誓約腰帶、破舊炭灰戰袍（小型燼金斷環徽記）；右手有裂痕的厚重巨劍（血槽微燼光），左臂傷痕累累的黑鐵塔盾（舊黃銅邊、燼金誓約環紋）。務實、不性化。 |
| **暮獵人 Gloamhunter** | 30 多歲精瘦男性；橄欖膚色、輪廓銳利、深色短鬍渣；深炭灰兜帽、烏黑帶虹彩的鴉羽披肩；燻灰皮甲、不對稱黃銅扣帶、破舊長斗篷、舊黃銅護腕；手持緊湊連弩，腰掛玻璃箭頭弩矢袋（淡青微光）。 |
| **燼術師 Cinderweaver** | 30 多歲高挑女性；蒼白象牙膚色、顴骨分明；墨黑長髮以舊黃銅誓約環束起；高領炭灰毛料法袍、暗紅內襯、燼金細繡；露指皮手套、腰間黃銅黑鐵法器燈；手持頂端黃銅籠罩住琥珀水晶的長法杖；空閒手旁漂浮少量灰燼光點。不性化。 |
| **瑪拉 Mara（點燈人）** | 約 50 歲，青銅膚色，灰白相間深髮，煤灰亞麻兜帽，披肩掛黃銅點燈桿，琥珀暖光，疲憊但溫柔。 |
| **奧林 Orrin（鐵匠）** | 約 40 歲，魁梧落腮鬍，紅潤風霜臉，深髮束起，焦痕皮圍裙，肩上扛重槌，熔爐暖光。 |
| **佩爾 Old Pell（藏書人）** | 年邁瘦小，禿頂亂灰髮，圓形舊黃銅眼鏡，多層旅行袍與卷軸筒、書袋，墨漬手指夾著小黑鐵鑰匙，冷燭光。 |
| **艾洛溫 Sister Elowen（司火者）** | 約 30 歲，蒼白寧靜，灰金髮，酒紅頭紗繡燼金線，乳白平靜雙眼，樸素毛料修女服與黑鐵誓約環扣，身後黃銅香爐微光。 |
| **鳴鐘守 The Bellwarden** | 巨大乾瘦不死祭司（人類 3 倍高），乾灰皮膚、空洞面孔＋熾亮淡紫眼點、破碎青銅鐘片王冠；肩上披重鏽鎖鏈與小香爐；下半身融入一隻巨大破裂舊銅鐘，墨黑紫霧自鐘口湧出；雙手巨槌（槌頭如破裂青銅鐘舌），帶微弱琥珀與紫電火花。 |
| **空殼奴 Hollow Thrall** | 瘦削駝背人形空殼，灰燼結塊灰皮，破爛農民布衣，一隻過長手臂，生鏽鐮刀，空洞眼窩中淡紫光點，肩上飄灰。 |
| **墓縛騎士 Gravebound Knight** | 高大精銳空殼騎士，凹痕板岩黑甲長苔，破舊炭灰戰袍（燼金斷環紋），喉甲嵌破裂青銅鐘片，封閉面甲後紫眼，手持舊長戟。 |
| **棘犬 Briar Hound** | 瘦削狼犬，炭黑樹皮狀皮，脊背長出荊棘，碎裂牙齒，淡青紫眼，荊棘間夾著餘燼，低伏潛行。 |
| **屍鴉 Carrion Shrike** | 過大破爛烏鴉狀生物，一對寬大破黑翼懸浮，骨板喙，拖尾灰羽，淡紫眼。 |
