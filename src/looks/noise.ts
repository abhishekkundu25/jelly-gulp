/** Smooth and without a seam in all three directions, four of them at once. */
export function noise(N: number): Uint8Array {
  const data = new Uint8Array(4 * N ** 3);
  let seed = 7;
  const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let channel = 0; channel < 4; channel++) {
    const field = new Float32Array(N ** 3);
    for (const [cells, strength] of [[4, 0.62], [8, 0.38]] as const) {
      const grid = Float32Array.from({ length: cells ** 3 }, random), at = (x: number, y: number, z: number): number => grid[(x % cells) + cells * ((y % cells) + cells * (z % cells))]!;
      for (let i = 0; i < N ** 3; i++) {
        const p = [i % N, Math.floor(i / N) % N, Math.floor(i / N ** 2)].map((v) => (v * cells) / N), [x, y, z] = p.map(Math.floor) as [number, number, number], [u, v, w] = p.map((value) => ((f) => f * f * (3 - 2 * f))(value % 1)) as [number, number, number];
        let sum = 0;
        for (let c = 0; c < 8; c++) sum += at(x + (c & 1), y + ((c >> 1) & 1), z + (c >> 2)) * (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w);
        field[i]! += strength * sum;
      }
    }
    for (let i = 0; i < N ** 3; i++) data[4 * i + channel] = 255 * Math.max(0, Math.min(1, 0.5 + 1.5 * (field[i]! - 0.5)));
  }
  return data;
}
