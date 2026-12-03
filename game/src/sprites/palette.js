export const SPRITE_PALETTE = [null, '#101b24', '#284857', '#65f4d0', '#e5ffe8', '#7596a1', '#ff684f', '#ffc66a'];
export function carPalette(color) {
  return SPRITE_PALETTE.map((value, index) => index === 3 ? color : value);
}
