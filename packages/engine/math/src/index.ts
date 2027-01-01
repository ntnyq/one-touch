export { createCanvasMapper } from './canvas.ts'
export { TURN_DEGREES } from './constants.ts'
export { getAngle, getCenter, composeTransform, getDistance } from './core.ts'
export type { Matrix, Point } from './types.ts'
export {
  containsPoint,
  getIntersectionArea,
  getBoundingRect,
  getUnionRect,
  getIntersectionRect,
  intersectsRect,
} from './rect.ts'
export type { Rect } from './rect.ts'
export {
  lerp,
  inverseLerp,
  mapRange,
  normalizeAngle,
  getAngleDelta,
} from './scalar.ts'
export {
  invertMatrix,
  multiplyMatrix,
  transformPoint,
  transformRect,
} from './matrix.ts'
export { add, subtract, multiply, normalize, dot, cross } from './vector.ts'
export {
  getClosestPointOnSegment,
  containsCirclePoint,
  containsPolygonPoint,
} from './shapes.ts'
