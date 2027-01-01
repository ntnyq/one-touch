/**
 * English controls, operating instructions and results for the interactive scenes.
 */
export const EN_SCENE_MESSAGES = {
  relatedApis: 'API reference',
  motion: 'Motion',
  motionHint: 'Flick any track to compare three responses to the same release.',
  motionAction: 'Change the release speed',
  motionTip:
    'Drag slowly, then flick. All three tracks start at the same position with the same horizontal velocity.',
  motionObserve: 'Compare stopping positions',
  motionDetails:
    'Inertia slows exponentially. Friction slows at a constant rate. Snapping uses a spring to settle on a marked stop. Drag the timeline to compare positions at any time.',
  motionKeys:
    'Use the speed slider, press Play, then step through time with the timeline slider.',
  inertia: 'Inertia',
  friction: 'Friction',
  snapping: 'Snap',
  releaseSpeed: 'Release velocity',
  elapsed: 'Elapsed time',
  trajectory: 'Position over time',
  ink: 'Ink',
  inkHint:
    'Sketch with a mouse, touch or pen. Faster strokes leave a thinner line.',
  inkAction: 'Vary speed and pressure',
  inkTip:
    'Draw a slow loop, then a fast one. A pressure-sensitive pen also changes the width. The brush slider sets the maximum width for new strokes.',
  inkObserve: 'Inspect a stroke',
  inkDetails:
    'The eraser removes whole strokes when it touches their outlines. Scrub the timeline to see how the outline grows between samples.',
  inkKeys:
    'Focus the canvas. Hold Space and use the arrows to draw from the center. Release to finish or press Esc to cancel.',
  brush: 'Pen',
  brushWidth: 'Max width',
  eraser: 'Eraser',
  undoStroke: 'Undo',
  clearInk: 'Clear',
  strokes: (count: number) => (count === 1 ? '1 stroke' : `${count} strokes`),
  board: 'Board',
  boardHint:
    'Drag a photo to reorder it or change columns. Tap it to show move buttons.',
  boardAction: 'Aim for the insertion line',
  boardTip:
    'Move above or below a photo’s midpoint. The insertion line shows where it will land, even in an empty column.',
  boardObserve: 'Cancel before dropping',
  boardDetails:
    'The original list stays intact while dragging. Release outside the columns or press Esc to discard the preview.',
  boardKeys:
    'Focus a photo. Press Space or Enter to pick it up, use arrows to move, then press Space or Enter to drop. Esc cancels.',
  ArrowLeft: 'Move left',
  ArrowRight: 'Move right',
  ArrowUp: 'Move up',
  ArrowDown: 'Move down',
  dropPhoto: 'Drop',
  inbox: 'Inbox',
  picked: 'Picks',
  ready: 'Ready',
  dropHere: 'Drop here',
  pickUp: 'Moving',
  placed: 'Placed',
  boardPosition(name: string, lane: string, index: number) {
    return `${name} · ${lane}, position ${index}`
  },
  crop: 'Crop',
  cropHint:
    'Drag inside the frame to move it. Pull an edge or corner to resize.',
  cropAction: 'Lock the aspect ratio',
  cropTip:
    'Try a square or widescreen crop. Resizing keeps the opposite edge or corner anchored and stops at the image boundary.',
  cropObserve: 'Check the source pixels',
  cropDetails:
    'The preview and coordinates use the original 960 × 500 image. Resizing the browser keeps the same selection.',
  cropKeys:
    'Focus Move or Resize. Press Space or Enter to begin, use the arrows to adjust, then confirm with Space or Enter. Esc cancels.',
  ratio: 'Aspect ratio',
  free: 'Free',
  moveCrop: 'Move',
  resizeCrop: 'Resize',
  cropResult: 'Crop preview',
  adjustCrop: 'Use the arrow keys to adjust. Enter confirms and Esc cancels.',
}

/**
 * Chinese controls, operating instructions and results for the interactive scenes.
 */
export const ZH_SCENE_MESSAGES = {
  relatedApis: '相关 API',
  motion: '运动对比',
  motionHint: '横向滑动任一轨道，观察同一次松手在三种运动模型下的结果。',
  motionAction: '改变松手速度',
  motionTip:
    '先缓慢拖动，再快速滑动。三条轨道共用松手位置和水平速度，向左滑动时速度为负。',
  motionObserve: '比较停止位置',
  motionDetails:
    '惯性运动的速度按指数衰减，摩擦模型按固定减速度减速，吸附模型通过弹簧停在刻度上。拖动时间轴可对比同一时刻的位置。',
  motionKeys: '用方向键调整松手速度，按播放按钮，再用时间轴的方向键逐步查看。',
  inertia: '惯性',
  friction: '摩擦',
  snapping: '吸附',
  releaseSpeed: '松手速度',
  elapsed: '经过时间',
  trajectory: '位置随时间的变化',
  ink: '压感画板',
  inkHint: '用鼠标、手指或压感笔绘制。移动越快，笔迹越细。',
  inkAction: '改变速度和压力',
  inkTip:
    '分别快速和缓慢地画圈。使用压感笔时，压力也会改变线宽。滑块控制下一笔的最大宽度。',
  inkObserve: '查看笔画轮廓',
  inkDetails:
    '橡皮擦碰到笔画轮廓就会移除整笔。拖动时间轴可查看相邻采样点之间的笔迹变化。',
  inkKeys:
    '聚焦画板后，按住空格键并用方向键从中心绘制，松开空格键完成，按 Esc 取消。',
  brush: '画笔',
  brushWidth: '最大笔宽',
  eraser: '橡皮擦',
  undoStroke: '撤销',
  clearInk: '清空',
  strokes: (count: number) => `${count} 笔`,
  board: '拖拽看板',
  boardHint: '拖动照片调整顺序或移入另一列。点击照片可显示移动按钮。',
  boardAction: '对准插入线',
  boardTip:
    '将触点移到照片中线上方或下方，观察插入线的位置。也可以把照片拖入空列。',
  boardObserve: '取消拖放',
  boardDetails:
    '拖动时保留原顺序，松手后才提交新位置。移到列外松手或按 Esc 可取消。',
  boardKeys:
    '聚焦照片后按空格键或 Enter 选取，用方向键移动，再按空格键或 Enter 放下。按 Esc 取消。',
  ArrowLeft: '向左移',
  ArrowRight: '向右移',
  ArrowUp: '向上移',
  ArrowDown: '向下移',
  dropPhoto: '放下',
  inbox: '待选',
  picked: '入选',
  ready: '定稿',
  dropHere: '拖到此处',
  pickUp: '移动中',
  placed: '已放置',
  boardPosition(name: string, lane: string, index: number) {
    return `${name} · ${lane}第 ${index} 位`
  },
  crop: '图片裁剪',
  cropHint: '拖动选区内部移动裁剪框，拖动边缘或角点调整尺寸。',
  cropAction: '锁定宽高比',
  cropTip:
    '选择正方形或宽屏比例，再拖动边缘或角点。对边或对角保持固定，裁剪框在图片边界处停止。',
  cropObserve: '查看原图坐标',
  cropDetails:
    '预览和坐标以 960 × 500 的原图为准。改变浏览器窗口大小，选区保持不变。',
  cropKeys:
    '聚焦移动或调整尺寸按钮，按空格键或 Enter 开始，用方向键调整，再按空格键或 Enter 确认。按 Esc 取消。',
  ratio: '宽高比',
  free: '自由',
  moveCrop: '移动',
  resizeCrop: '调整尺寸',
  cropResult: '裁剪预览',
  adjustCrop: '用方向键调整，按 Enter 确认，按 Esc 取消。',
} satisfies typeof EN_SCENE_MESSAGES
