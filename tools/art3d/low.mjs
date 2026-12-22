// The lighter triangle list a body's ink outline and shadow are drawn from (js/sculpt/fuse.js). Both are flat shapes, so
// they need about a third of the triangles: this drops those that move the surface by less than 0.002 of a body's
// units, a sixth of a pixel in a fight. The painted surface keeps every triangle.
export function lowIndex(MS, P, N, index, err = 0.002) {
  const [out] = MS.simplifyWithAttributes(index, P, 3, N, 3, [0.1, 0.1, 0.1], null, 0, err, ['ErrorAbsolute']);
  return out;
}
