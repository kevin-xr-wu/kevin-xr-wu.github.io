// Makes pixel art half as big again without blocky corners: three times the size
// with the Scale3x rules, which round off corners, and then every second pixel.
// Pictures are { width, height, pixels }, one number for each pixel.

export function enlarge(picture) {
  const { width, height } = picture;
  const big = scale3x(picture);
  const out = { width: Math.round(width * 1.5), height: Math.round(height * 1.5) };
  out.pixels = new Uint32Array(out.width * out.height);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      out.pixels[y * out.width + x] = big[y * 2 * width * 3 + x * 2];
    }
  }
  return out;
}

function scale3x({ width, height, pixels }) {
  const out = new Uint32Array(width * height * 9);
  const at = (x, y) => pixels[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [a, b, c] = [at(x - 1, y - 1), at(x, y - 1), at(x + 1, y - 1)];
      const [d, e, f] = [at(x - 1, y), at(x, y), at(x + 1, y)];
      const [g, h, i] = [at(x - 1, y + 1), at(x, y + 1), at(x + 1, y + 1)];
      const cell = [e, e, e, e, e, e, e, e, e];
      if (b !== h && d !== f) {
        if (d === b) cell[0] = d;
        if ((d === b && e !== c) || (b === f && e !== a)) cell[1] = b;
        if (b === f) cell[2] = f;
        if ((d === b && e !== g) || (d === h && e !== a)) cell[3] = d;
        if ((b === f && e !== i) || (h === f && e !== c)) cell[5] = f;
        if (d === h) cell[6] = d;
        if ((d === h && e !== i) || (h === f && e !== g)) cell[7] = h;
        if (h === f) cell[8] = f;
      }
      cell.forEach((pixel, n) => {
        out[(y * 3 + Math.floor(n / 3)) * width * 3 + x * 3 + (n % 3)] = pixel;
      });
    }
  }
  return out;
}
