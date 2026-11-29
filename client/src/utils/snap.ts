/**
 * Snaps a coordinate or dimension to the nearest grid increment if snapping is enabled.
 */
export function snap(val: number, gridSize: number, enabled: boolean): number {
  if (!enabled || gridSize <= 0) return val;
  return Math.round(val / gridSize) * gridSize;
}
