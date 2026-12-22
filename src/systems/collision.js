/**
 * Resolves a circle-vs-AABB collision by pushing the circle out along
 * the shortest penetration axis, allowing smooth sliding along edges.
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

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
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

    if (minPen === leftPen) {
      circle.x = rect.x - circle.radius;
    } else if (minPen === rightPen) {
      circle.x = rect.x + rect.width + circle.radius;
    } else if (minPen === topPen) {
      circle.y = rect.y - circle.radius;
    } else {
      circle.y = rect.y + rect.height + circle.radius;
    }
  }

  return true;
}

/**
 * Checks whether a line segment intersects an axis-aligned rectangle.
 * Uses the slab method.
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @param {{ x: number, y: number, width: number, height: number }} rect
 * @returns {boolean}
 */
export function lineIntersectsRect(x1, y1, x2, y2, rect) {
  const dx = x2 - x1;
  const dy = y2 - y1;

  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (x1 < rect.x || x1 > rect.x + rect.width) return false;
  } else {
    const invD = 1 / dx;
    let t1 = (rect.x - x1) * invD;
    let t2 = (rect.x + rect.width - x1) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dy) < 1e-8) {
    if (y1 < rect.y || y1 > rect.y + rect.height) return false;
  } else {
    const invD = 1 / dy;
    let t1 = (rect.y - y1) * invD;
    let t2 = (rect.y + rect.height - y1) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  return true;
}
