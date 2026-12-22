/**
 * Resolves collision between a circular entity and an axis-aligned rectangle.
 * Pushes the circle out along the minimum penetration axis for smooth sliding.
 * @param {{ x: number, y: number, radius: number }} circle
 * @param {{ x: number, y: number, width: number, height: number }} rect
 * @returns {boolean} True if a collision occurred.
 */
export function resolveCircleRectCollision(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));

  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= circle.radius * circle.radius) {
    return false;
  }

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const overlap = circle.radius - dist;
    circle.x += (dx / dist) * overlap;
    circle.y += (dy / dist) * overlap;
  } else {
    // Circle center is inside the rectangle; push out along nearest edge
    const leftPen = circle.x - rect.x;
    const rightPen = rect.x + rect.width - circle.x;
    const topPen = circle.y - rect.y;
    const bottomPen = rect.y + rect.height - circle.y;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

    if (minPen === leftPen) circle.x = rect.x - circle.radius;
    else if (minPen === rightPen) circle.x = rect.x + rect.width + circle.radius;
    else if (minPen === topPen) circle.y = rect.y - circle.radius;
    else circle.y = rect.y + rect.height + circle.radius;
  }

  return true;
}

/**
 * Checks whether a line segment (x1, y1) -> (x2, y2) intersects an AABB rectangle.
 * Uses the Liang-Barsky / slab clipping algorithm.
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @param {{ x: number, y: number, width: number, height: number }} rect
 * @returns {boolean}
 */
export function segmentIntersectsRect(x1, y1, x2, y2, rect) {
  const dx = x2 - x1;
  const dy = y2 - y1;

  let tMin = 0;
  let tMax = 1;

  const checks = [
    [-dx, x1 - rect.x],
    [dx, rect.x + rect.width - x1],
    [-dy, y1 - rect.y],
    [dy, rect.y + rect.height - y1],
  ];

  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > tMax) return false;
        if (r > tMin) tMin = r;
      } else {
        if (r < tMin) return false;
        if (r < tMax) tMax = r;
      }
    }
  }

  return tMin <= tMax;
}
