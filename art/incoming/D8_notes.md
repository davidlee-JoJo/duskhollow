# DUSKHOLLOW: Oath of the Last Ember — D-8 Missing Art Pack (`art/incoming/`) Notes

- **Generated Date (UTC)**: 2026-12-24 01:43:22 UTC
- **Generator**: Gemini Image Generation (2K `2048x2048`, lossless PNG conversion, seed not exposed by API)
- **Scope**: All 8 required P0 assets from `ART_PROMPT_PACK_D8.md` (`B2_CURATOR_P2/P3`, `B3_REGENT_P2/P3`, `SPR_DROWNED`, `SPR_ARCHIVIST`, `SPR_SLAGHUSK`, `SPR_FURNACE_KNIGHT`).
- **Format**: Lossless PNG (`compress_level=6`), flat `#7A7A7A` background, no auto-cutout, no cropping, no borders, no gridlines, no text.
- **Optional P1 Not Included**: `B2_CURATOR_P1-v2.png`, `B3_REGENT_P1-v2.png`, and `KEY_CHAPTER_CLEAR_CH1..3.png` (optional P1 items in §1 without §4 prompts).

## Asset Inventory & Reference Mapping

| # | Asset ID | Priority | Type | Resolution | Reference Used | Description |
|---|----------|----------|------|------------|----------------|-------------|
| 1 | `B2_CURATOR_P2.png` | P0-1 | Boss P2 | 2048x2048 | B2_TIDEBOUND_CURATOR.png | The Tidebound Curator Phase 2 portrait (glowing cyan barnacle cracks, 3 floating books, teal mist) |
| 2 | `B2_CURATOR_P3.png` | P0-2 | Boss P3 | 2048x2048 | B2_TIDEBOUND_CURATOR.png | The Tidebound Curator Phase 3 final portrait (full tidal ascension, split reliquary, 6-7 burning books) |
| 3 | `B3_REGENT_P2.png` | P0-3 | Boss P2 | 2048x2048 | B3_MOLTEN_REGENT.png | The Molten Regent Phase 2 portrait (wider molten lava cracks, hotter furnace, glowing warhammer & censer) |
| 4 | `B3_REGENT_P3.png` | P0-4 | Boss P3 | 2048x2048 | B3_MOLTEN_REGENT.png | The Molten Regent Phase 3 final portrait (white-hot overdrive, dripping slag, blazing warhammer & ember ring) |
| 5 | `SPR_DROWNED.png` | P0-5 | Enemy 4x4 | 2048x2048 | SPR_THRALL.png, CH2_ENEMY_SHEET.png | CH2 Tide-Drowned 4x4 4-directional sprite sheet (down-right, down-left, up-right, up-left) |
| 6 | `SPR_ARCHIVIST.png` | P0-6 | Enemy 4x4 | 2048x2048 | SPR_KNIGHT.png, CH2_ENEMY_SHEET.png | CH2 Drowned Archivist 4x4 4-directional sprite sheet (waterlogged clerk with stone ledger) |
| 7 | `SPR_SLAGHUSK.png` | P0-7 | Enemy 4x4 | 2048x2048 | SPR_THRALL.png, CH3_ENEMY_SHEET.png | CH3 Slagbound 4x4 4-directional sprite sheet (slag-fused miner husk with smelter cleaver) |
| 8 | `SPR_FURNACE_KNIGHT.png` | P0-8 | Enemy 4x4 | 2048x2048 | SPR_KNIGHT.png, CH3_ENEMY_SHEET.png | CH3 Furnace Knight 4x4 4-directional sprite sheet (boiler-plate sentinel with anvil sledgehammer) |

## Self-QA Notes
- **Boss Portraits (`B2_CURATOR_P2/P3`, `B3_REGENT_P2/P3`)**: Silhouette, pose, camera angle, and character identity match P1 reference art closely across all phases; zero text or UI.
- **Top-Edge Smoke Note (`B3_REGENT_P2/P3`)**: The brass organ-pipe crown itself has generous top margin (~120+ px), though faint wispy gray smoke rising from the top pipe approaches the upper canvas border (easily keyed out by `CutGreyFigure`; regenerate as `-v2` if stricter smoke clearance is desired).
- **Enemy 4×4 Sprite Sheets (`SPR_DROWNED`, `SPR_ARCHIVIST`, `SPR_SLAGHUSK`, `SPR_FURNACE_KNIGHT`)**: All 4 sheets follow exact 4×4 equal-cell layout with clean `#7A7A7A` gutters, zero gridlines, consistent facing order (Row 1 down-right, Row 2 down-left, Row 3 up-right, Row 4 up-left), and idle/walk gait columns. Distinct original silhouettes from CH1 `thrall`/`knight`.
