/**
 * Recognition rules, stroke templates and spatial interaction instructions.
 */
export const EN_RECOGNITION_MESSAGES = {
  rules: 'Rules',
  rulesHint:
    'Drag once to compare the events delivered by four different rules.',
  rulesAction: 'Compare a drag and a flick',
  rulesTip:
    'Pan starts after 100 px. Swipe needs at least 30 px and an average speed of 0.3 px/ms within 500 ms. Try a short flick, then a long one.',
  rulesObserve: 'Check when callbacks run',
  rulesDetails:
    'Race accepts the first recognizer to fire. Exclusive gives swipe priority and can hold back pan until swipe fails. During a slow drag, compare the panStart times.',
  rulesKeys:
    'Choose a sample with Enter. To make your own input, focus the ruler and hold Space while pressing the arrow keys.',
  longFlick: 'Long flick',
  shortFlick: 'Short flick',
  slowDrag: 'Slow drag',
  dragHere: 'Drag here',
  simultaneous: 'Simultaneous',
  simultaneousOrder: 'Allow both',
  race: 'Race',
  raceOrder: 'First to fire',
  exclusive: 'Exclusive',
  exclusiveOrder: 'Prefer swipe',
  sequence: 'Sequence',
  sequenceOrder: 'Require pan before swipe',
  path: 'Paths',
  pathHint: 'Trace the dotted line in one stroke or draw your own template.',
  pathAction: 'Try a different size',
  pathTip:
    'Start at the dot. Repeat the shape at another size or position. Forward and Reverse test smaller copies of the same shape.',
  pathObserve: 'Compare directions',
  pathDetails:
    'The template checks point order and reports the normalized error on a match. Circle accepts either direction and reports which way you drew.',
  pathKeys:
    'Select a shape and try Forward or Reverse. To draw on the pad, hold Space and use the arrows. Release Space to finish.',
  checkMark: 'Check',
  zigzag: 'Zigzag',
  circleShape: 'Circle',
  customShape: 'Custom',
  useTemplate: 'Use as template',
  traceForward: 'Forward',
  traceReverse: 'Reverse',
  drawing: 'Drawing…',
  traceGuide: 'Start at the dot',
  matchError: (value: string) => `Matched · Error ${value}`,
  noMatch: 'No match',
  clockwise: 'Circle · clockwise',
  anticlockwise: 'Circle · counterclockwise',
  stars: 'Star chart',
  starsHint:
    'Draw around a group of stars or drag a rectangle in either direction.',
  starsAction: 'Inspect the search area',
  starsTip:
    'The dashed rectangle encloses the lasso. The spatial index first finds stars whose bounds intersect this rectangle.',
  starsObserve: 'Compare the hit counts',
  starsDetails:
    'The lasso selects stars by their centers. The box must contain the whole star. Switch to Box to test the same bounding rectangle.',
  starsKeys:
    'Focus the chart, hold Space and move with the arrows. Release Space to select or press Esc to restore the previous region.',
  lasso: 'Lasso',
  marquee: 'Box',
  clearSelection: 'Clear',
  allStars: 'Stars',
  candidates: 'Candidates',
  hits: 'Selected',
  map: 'Map',
  mapHint:
    'Drag with a mouse or finger. Use the wheel to zoom at the pointer. Two fingers can zoom and rotate.',
  mapAction: 'Use a trackpad',
  mapTip:
    'Choose Trackpad for two-finger scrolling. Pinch or use Ctrl + wheel to zoom at the pointer. Dragging still works in either mode.',
  mapObserve: 'Follow a station',
  mapDetails:
    'The station labels stay upright as the map rotates. The inverse transform converts the fixed crosshair back to map coordinates.',
  mapKeys:
    'Focus the map and hold Space while using the arrows to pan. Esc cancels. Use the zoom and rotation buttons to simulate two fingers.',
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
  westPark: 'West Park',
  ferryPier: 'Ferry Pier',
  eastMarket: 'East Market',
  mapCenter: 'Map center',
}

/**
 * Chinese controls and descriptions for the same gestures.
 */
export const ZH_RECOGNITION_MESSAGES = {
  rules: '手势组合',
  rulesHint: '拖动一次，对比四种组合规则触发的事件及时间。',
  rulesAction: '比较快滑和慢拖',
  rulesTip:
    '移动 100 px 触发拖动。滑动需要在 500 ms 内移动至少 30 px，平均速度达到 0.3 px/ms。试着先短滑，再长滑。',
  rulesObserve: '查看回调时间',
  rulesDetails:
    '竞争规则采用最先触发的识别器。互斥规则优先识别滑动，滑动失败后才分发拖动事件。慢拖时可对比各行的 panStart 时间。',
  rulesKeys:
    '用 Enter 运行示例。也可以聚焦标尺，按住空格键并用方向键模拟拖动。',
  longFlick: '长距离快滑',
  shortFlick: '短距离快滑',
  slowDrag: '慢拖',
  dragHere: '在此拖动',
  simultaneous: '并行',
  simultaneousOrder: '两者都可触发',
  race: '竞争',
  raceOrder: '最先触发者优先',
  exclusive: '互斥',
  exclusiveOrder: '优先识别滑动',
  sequence: '顺序',
  sequenceOrder: '先拖动，再滑动',
  path: '轨迹识别',
  pathHint: '沿虚线一笔画完，也可以绘制自己的手势模板。',
  pathAction: '改变大小和位置',
  pathTip:
    '从圆点起笔，在其他位置画出相似形状。正向和反向示例会将模板缩小后再次输入。',
  pathObserve: '比较绘制方向',
  pathDetails:
    '折线模板按顺序匹配采样点，成功后显示归一化误差。圆形允许从任意角度起笔，并返回顺时针或逆时针方向。',
  pathKeys:
    '选好形状后运行正向或反向示例。也可以聚焦画布，按住空格键并用方向键绘制，松开空格键结束。',
  checkMark: '对勾',
  zigzag: '折线',
  circleShape: '圆形',
  customShape: '自定义',
  useTemplate: '设为模板',
  traceForward: '正向示例',
  traceReverse: '反向示例',
  drawing: '绘制中',
  traceGuide: '从圆点起笔',
  matchError: (value: string) => `匹配成功 · 误差 ${value}`,
  noMatch: '未匹配',
  clockwise: '圆形 · 顺时针',
  anticlockwise: '圆形 · 逆时针',
  stars: '星图圈选',
  starsHint: '用套索圈出一组星点，或从任意方向拖出矩形选区。',
  starsAction: '查看检索范围',
  starsTip:
    '虚线矩形包围整条套索。空间索引先找出与矩形相交的星点，作为候选项。',
  starsObserve: '比较命中数量',
  starsDetails:
    '套索按星点中心的位置判断，矩形框选要求完整包含星点。切换为框选后，可以对比相同包围框内的命中数量。',
  starsKeys:
    '聚焦星图后按住空格键，用方向键移动，松开空格键完成选择。按 Esc 恢复上次选区。',
  lasso: '套索',
  marquee: '框选',
  clearSelection: '清除选区',
  allStars: '全部星点',
  candidates: '候选星点',
  hits: '已选星点',
  map: '双指地图',
  mapHint: '用鼠标或单指拖动地图，滚轮围绕指针缩放，双指可同时缩放和旋转。',
  mapAction: '使用触控板',
  mapTip:
    '选择触控板模式后，双指滚动平移地图，捏合或按住 Ctrl 滚动可围绕指针缩放。两种模式都支持鼠标拖动。',
  mapObserve: '跟踪站点坐标',
  mapDetails:
    '旋转地图时，站名保持正向显示。通过逆变换，可以把固定的屏幕准星换算成地图上的坐标。',
  mapKeys:
    '聚焦地图后按住空格键，用方向键平移，按 Esc 取消。缩放和旋转按钮可以模拟双指操作。',
  rotateLeft: '向左旋转',
  rotateRight: '向右旋转',
  westPark: '西岸公园',
  ferryPier: '渡口',
  eastMarket: '东街市集',
  mapCenter: '中心坐标',
} satisfies typeof EN_RECOGNITION_MESSAGES
