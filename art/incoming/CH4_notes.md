# DUSKHOLLOW: Oath of the Last Ember — CH4 Missing Art Pack (`art/incoming/`) Notes

- **Generated Date (UTC)**: 2026-12-24 04:41:51 UTC
- **Generator**: Gemini Image Generation (2K `2048x2048`, lossless PNG conversion, seed not exposed by API)
- **Scope**: 4 Chapter 4 assets (`B4_HOLLOW_SOVEREIGN_P2.png`, `B4_HOLLOW_SOVEREIGN_P3.png`, `SPR_HOLLOW_SENTINEL.png`, `SPR_ECLIPSE_ACOLYTE.png`).
- **Format**: Lossless PNG (`compress_level=6`), flat `#7A7A7A` background, no auto-cutout, no cropping, no borders, no gridlines, no text.

## Asset Inventory & Reference Mapping

| # | Asset ID | Type | Resolution | Reference Used | Description |
|---|----------|------|------------|----------------|-------------|
| 1 | `B4_HOLLOW_SOVEREIGN_P2.png` | Boss P2 | 2048x2048 | B4_HOLLOW_SOVEREIGN.png | The Hollow Sovereign Phase 2 portrait (violet spirit-flame crown, wider molten armor cracks, wilder violet tendrils) |
| 2 | `B4_HOLLOW_SOVEREIGN_P3.png` | Boss P3 | 2048x2048 | B4_HOLLOW_SOVEREIGN.png | The Hollow Sovereign Phase 3 final portrait (eclipse halo, blazing crown, floating chains, shattered blazing greatsword) |
| 3 | `SPR_HOLLOW_SENTINEL.png` | Enemy 4x4 | 2048x2048 | None (original design) | CH4 Hollow Sentinel 4x4 4-directional sprite sheet (headless silver-plate sentinel with two-handed greatsword) |
| 4 | `SPR_ECLIPSE_ACOLYTE.png` | Enemy 4x4 | 2048x2048 | None (original design) | CH4 Eclipse Acolyte 4x4 4-directional sprite sheet (miter-hooded void priest cradling eclipse censer) |

## Self-QA Notes
- **Boss Portraits (`B4_HOLLOW_SOVEREIGN_P2/P3`)**: Conditioned on `art/raw/B4_HOLLOW_SOVEREIGN.png`; silhouette, pose, greatsword hand, and left tendril arm remain consistent across P1→P2→P3 with generous `#7A7A7A` margin on all four sides.
- **Enemy 4×4 Sprite Sheets (`SPR_HOLLOW_SENTINEL`, `SPR_ECLIPSE_ACOLYTE`)**: Clean 4×4 equal-cell layout with `#7A7A7A` gutters, zero gridlines, exact facing order (down-right, down-left, up-right, up-left), consistent two-handed weapon/censer grip, and clear idle/walk gait columns.
