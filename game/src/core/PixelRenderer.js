export function renderPixelArt(context, rows, palette, pixelSize = 1) {
  rows.forEach((row, y) => {
    [...row].forEach((value, x) => {
      const color = palette[Number(value)];
      if (color) {
        context.fillStyle = color;
        context.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
      }
    });
  });
}
