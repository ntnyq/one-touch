export function formatTransformMatrix(matrix: readonly number[]) {
  return matrix.map(value => value.toFixed(2)).join(' ')
}
