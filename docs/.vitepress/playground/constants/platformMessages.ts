/**
 * Input controls and platform comparisons.
 */
export const EN_PLATFORM_MESSAGES = {
  wheel: 'Station wheel',
  wheelHint:
    'Drag the station list or scroll over it. The selected stop settles on the center line.',
  wheelAction: 'Compare release speeds',
  wheelTip:
    'A quick flick projects the destination from your release velocity. Turn prediction off to snap to the nearest stop instead.',
  wheelObserve: 'Interrupt a spring',
  wheelDetails:
    'Press the list during a transition to take control from its current position. The target marker shows where it would have stopped.',
  wheelKeys:
    'Focus the station list and use Up or Down. Home and End jump to the first and last stops.',
  wheelProject: 'Predict destination',
  wheelTarget: 'Destination',
  wheelBack: 'Previous stop',
  wheelNext: 'Next stop',
  wheelRun: 'Flick forward',
  range: 'Time range',
  rangeHint:
    'Drag either boundary to filter the sample passenger counts for a day.',
  rangeAction: 'Adjust the interval',
  rangeTip:
    'Drag the two handles together or tap the chart to move the closer one. The handles stop at each other.',
  rangeObserve: 'Change the step',
  rangeDetails:
    'Switch between one-hour and two-hour steps. The total includes the start hour and excludes the end hour.',
  rangeKeys:
    'Tab between the handles. Use arrows to adjust, Home and End for the limits or Esc to cancel a drag.',
  rangeStart: 'Start hour',
  rangeEnd: 'End hour',
  rangeStep: 'Step',
  rangeCount: 'Passengers',
  rangeDay: 'Full day',
  rangePeak: 'Morning peak',
  adapters: 'Adapters',
  adaptersHint:
    'Drag on the pad to compare browser input with simulated mini program and React Native events.',
  adaptersAction: 'Inspect the event shape',
  adaptersTip:
    'The browser supplies the path. The demo builds clientX/clientY contacts and nativeEvent pageX/pageY contacts from the same coordinates.',
  adaptersObserve: 'Compare recognition',
  adaptersDetails:
    'Three separate managers run the same pan recognizer. Compare their event sequences, frame centers and contact counts. The two native event streams are simulated locally.',
  adaptersKeys:
    'Run a sample or hold Space on the pad and move with the arrows. Press Esc to cancel.',
  adapterMini: 'Mini program',
  adapterWeb: 'Web',
  adapterMatch: 'Matching results',
  adapterDiff: 'Different results',
  adapterFields: 'Input fields',
  adapterTwo: 'Two contacts',
  adapterFrames: 'Frames',
  renderers: 'Renderers',
  renderersHint:
    'Drag, pinch or rotate the same pinwheel in either view. Both renderers follow one gesture.',
  renderersAction: 'Compare drawing methods',
  renderersTip:
    'SVG transforms a group of paths. Canvas 2D redraws the same paths using the six matrix coefficients.',
  renderersObserve: 'Track the center',
  renderersDetails:
    'Coordinates are in a shared 400 × 400 view. Cancel a drag to restore the last committed transform in both views.',
  renderersKeys:
    'Hold Space and press arrows to move. Esc cancels a drag. Use the buttons for rotation and scaling.',
  rendererCenter: 'Center',
  rendererMatrix: 'Matrix',
}
/**
 * Chinese labels for the same controls and adapters.
 */
export const ZH_PLATFORM_MESSAGES = {
  wheel: '站点滚轮',
  wheelHint: '拖动列表或滚动鼠标滚轮，松手后站点会吸附到中线。',
  wheelAction: '比较松手速度',
  wheelTip:
    '快速滑动时，滚轮根据松手速度预测目标站。关闭预测后，滚轮会停在最近的站点。',
  wheelObserve: '中断吸附动画',
  wheelDetails:
    '移动途中再次按下，可以从当前位置继续拖动。目标站显示本次滑动预计停靠的位置。',
  wheelKeys: '聚焦站点列表后按上下方向键切换。Home 和 End 分别定位首站和末站。',
  wheelProject: '预测目标站',
  wheelTarget: '目标站',
  wheelBack: '上一站',
  wheelNext: '下一站',
  wheelRun: '快速上滑',
  range: '时段筛选',
  rangeHint: '拖动任一端点，查看示例数据中所选时段的客流总量。',
  rangeAction: '调整时间范围',
  rangeTip:
    '可双指同时拖动两个端点，或点击图表移动较近的端点。两个端点不能交叉。',
  rangeObserve: '切换步长',
  rangeDetails:
    '步长可设为一小时或两小时。统计从起始时刻开始，到结束时刻之前为止。',
  rangeKeys:
    '按 Tab 切换端点，用方向键调整。Home 和 End 选择边界，按 Esc 取消拖动。',
  rangeStart: '起始时间',
  rangeEnd: '结束时间',
  rangeStep: '步长',
  rangeCount: '客流量',
  rangeDay: '全天',
  rangePeak: '早高峰',
  adapters: '跨端输入',
  adaptersHint:
    '在操作区拖动，对比浏览器输入与模拟的小程序和 React Native 事件。',
  adaptersAction: '查看输入字段',
  adaptersTip:
    '浏览器提供轨迹。示例用同一组坐标构造小程序的 clientX、clientY 和 React Native 的 nativeEvent.pageX、pageY 触点数据。',
  adaptersObserve: '比较识别结果',
  adaptersDetails:
    '三个独立管理器使用相同的拖动识别器。可对比事件顺序、中心坐标和触点数。两个原生平台的事件均在浏览器中模拟。',
  adaptersKeys: '运行示例，或在操作区按住空格键并按方向键拖动。按 Esc 取消。',
  adapterMini: '小程序',
  adapterWeb: '浏览器',
  adapterMatch: '结果一致',
  adapterDiff: '结果不同',
  adapterFields: '输入字段',
  adapterTwo: '双指示例',
  adapterFrames: '输入帧数',
  renderers: '同步渲染',
  renderersHint: '在任一视图拖动、捏合或旋转风车，观察两个渲染器同步更新。',
  renderersAction: '比较绘制方式',
  renderersTip:
    'SVG 对路径组应用变换，Canvas 2D 使用相同的六个矩阵系数重新绘制图形。',
  renderersObserve: '跟踪中心坐标',
  renderersDetails:
    '两个视图共用 400 × 400 坐标系。取消拖动时，两侧会同时恢复到上一次确认的位置。',
  renderersKeys: '按住空格键并按方向键移动，按 Esc 取消。使用按钮缩放和旋转。',
  rendererCenter: '中心点',
  rendererMatrix: '变换矩阵',
} satisfies typeof EN_PLATFORM_MESSAGES
