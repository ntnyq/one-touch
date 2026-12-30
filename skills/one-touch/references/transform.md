# Transform and coordinate spaces

Choose one rendering path per object. `onTransform` combines translation, scale and rotation. Applying pinch and rotate callbacks to the same object as well duplicates motion.

## Bounded image preview

Use [mountPreview](../examples/imagePreview.ts) with a stationary, overflow-hidden frame and a centered child of the same fitted size, default center transform origin and no initial transform. Call the returned cleanup on removal. The sample handles pan and zoom, ignores rotation and limits scale to 1–4. Recalculate fitted dimensions after layout changes.

- Save viewport state at `onTransformStart`. Convert the client center to a pivot relative to the frame center. Pass current scale times `deltaScale` and the incremental `delta` to `viewport.zoom`. It clamps translation. Restore the saved state on cancel.
- By default one or two contacts are allowed. Adding or replacing contacts resets the baseline. Lifts first measure the previous IDs using both contact lists. Use their combined center as the pivot for that step, then track the remaining contacts. Apply the matrix in `onTransformEnd` even when there was no move. Separations below 0.000001 input units suppress scale and rotation for that step. Use `transform.shouldPreserveMotion: false` for separate gestures. Test one-to-two-to-one transitions and cancellation.
- For individual measurements, pair recognizers activate independently. Pinch threshold is distance from scale 1, rotation uses clockwise degrees and two-finger pan uses center travel. Pinch limits apply to pinch output alone.

## Canvas, CSS and WebGL

For a six-value affine matrix `[a,b,c,d,e,f]`, x maps to `a*x + c*y + e` and y to `b*x + d*y + f`. Apply the accumulated event matrix once against the transform saved at gesture start. For a canvas in buffer coordinates use `ctx.setTransform(...event.matrix)` followed by `ctx.transform(...startMatrix)` before drawing. CSS matrix uses origin `0 0` for this convention.

Import `createCanvasMapper` from `one-touch/math`. Set `mapPoint` to `createCanvasMapper({ left: rect.left, top: rect.top, pixelRatio: canvas.width / rect.width, matrix })` for scene coordinates with uniform pixel scaling. It subtracts the client origin, scales to buffer pixels and inverts the scene-to-buffer matrix. Omit `matrix` for buffer coordinates. Use a positive ratio and invertible matrix. Keep mapping stable during a gesture and avoid applying the same conversion again in the renderer.

### Verify a fixed zoom pivot

On a 2× canvas at client position (100, 60), a pinch centered at (130, 80) should keep buffer point (60, 40) fixed. Doubling the scale at that pivot produces the matrix `[2, 0, 0, 2, -60, -40]`.

```ts
import { composeTransform, createCanvasMapper } from 'one-touch/math'

const bounds = { left: 100, top: 60, pixelRatio: 2 }
const center = { x: 130, y: 80 }
const pivot = createCanvasMapper(bounds)(center)
const matrix = composeTransform([1, 0, 0, 1, 0, 0], pivot, pivot, {
  deltaScale: 2,
  deltaRotation: 0,
})
const toScene = createCanvasMapper({ ...bounds, matrix })
console.log(matrix)
console.log(toScene(center)) // { x: 60, y: 40 }
console.log(toScene({ x: 140, y: 80 })) // { x: 70, y: 40 }
```

If the center moves, check the origin and pixel ratio first. If the second point moves by 20 scene units, check whether the mapper received the updated matrix.

### WebGL

For WebGL convert buffer coordinates to clip coordinates with `2*x/width - 1` and `1 - 2*y/height` for a full-buffer viewport. Preserve fractional coordinates. Test a stationary off-center pinch pivot before adding [inertia](physics.md).

For multiple WebGL objects, inverse-map the first contact into each local space, front to back. Keep one base matrix per selection. On context loss prevent default, disable input and preserve committed matrices. Rebuild shaders and buffers before resuming.
