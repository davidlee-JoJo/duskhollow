/**
 * D-16: dedicated map plate for the Ashen Proving Grounds (灰燼試煉場).
 * The plate is an original ComfyUI Z-Image-Turbo painting (`map-proving.jpg`); the hub reuses the
 * proving simulation behind its DOM overlay, so this plate is also the dormant backdrop in the hub.
 */
export interface ProvingArenaPlate {
  /** Passed to `mapArtUrl()` → `art/maps/map-proving.jpg`. */
  mapId: string;
  /** Darkening overlay alpha placed over the plate for actor readability. */
  shade: number;
  /** Shade overlay colour (warm ember-black). */
  shadeColor: number;
}

export const PROVING_ARENA_PLATE: ProvingArenaPlate = {
  mapId: 'proving',
  shade: 0.28,
  shadeColor: 0x0b0a10,
};
