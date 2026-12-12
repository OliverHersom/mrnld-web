/* Shape of the home grid's repeating block, from the number of tiles in Sanity.
   The tiles fill the block row by row (top-left first) and the block repeats endlessly.
   Picks the shape with the fewest empty slots, then the squarest one:
   9 → 3×3, 12 → 4×3, 16 → 4×4, 10 → 5×2, 8 → 4×2, 11 → 4×3 (one tile shown twice).
   Empty slots, if any, repeat the first tiles. `centre` is the tile the intro lands on. */
export function gridBlock(count: number) {
  const n = Math.max(1, count);
  const start = Math.ceil(Math.sqrt(n));
  let best = { cols: start, rows: Math.ceil(n / start), waste: Infinity, shape: Infinity };
  for (let cols = start; cols <= start + 2; cols++) {
    const rows = Math.ceil(n / cols);
    const waste = cols * rows - n;
    const shape = cols - rows;
    if (waste < best.waste || (waste === best.waste && shape < best.shape)) best = { cols, rows, waste, shape };
  }
  const { cols, rows } = best;
  return { cols, rows, centre: (Math.floor(rows / 2) * cols + Math.floor(cols / 2)) % n };
}
