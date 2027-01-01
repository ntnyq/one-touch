/**
 * Gesture samples, track controls, geometry and profiling instructions.
 */
export const EN_LAB_MESSAGES = {
  advanced: 'Gesture lab',
  advancedHint:
    'Try a three-finger gesture or run a sample to see each contact path.',
  advancedAction: 'Change the input',
  advancedTip:
    'Try a quick swipe from the left edge, a firm pen press, or hold for 500 ms before dragging up to zoom.',
  advancedObserve: 'Check the event',
  advancedDetails:
    'The same recognizers process samples and live input. Raise the minimum flick speed and repeat the flick to compare.',
  advancedKeys:
    'Select a sample and press Enter on Run sample. Hold Space and use arrows on the pad to drag. Esc cancels.',
  labSample: 'Run sample',
  labInput: 'Sample',
  labKinds: [
    'Three-finger transform',
    'Three-finger swipe',
    'Three-finger tap',
    'Flick',
    'Left edge swipe',
    'Firm press',
    'Drag and hold',
    'Hold to zoom',
  ],
  labSpeed: 'Minimum flick speed',
  labWaiting: 'Ready',
  labSlow: 'Release speed below threshold',
  labPressure: 'Peak pressure',
  labMotion: 'Average speed',
  labDistance: 'Travel',
  labMiss: 'No matching gesture',
  labContacts: 'Contacts',
  labEvents: 'Events',
  timeline: 'Timeline',
  timelineHint:
    'Play the animation or scrub the tracks to inspect the same moment in each.',
  timelineAction: 'Change the order',
  timelineTip:
    'Run the tracks in sequence or together. Each track lasts 800 ms. Delay adds a pause before each pass.',
  timelineObserve: 'Compare motion',
  timelineDetails:
    'A linear tween moves at constant speed. The spring slows near the target. Drag the artwork to pause and scrub.',
  timelineKeys:
    'Toggle playback with Enter. Use arrows, Home or End on the time slider.',
  tlSeries: 'Sequential',
  tlParallel: 'Parallel',
  tlDelay: 'Delay 300 ms',
  tlRepeat: 'Repeat twice',
  tlSpring: 'Spring',
  tlTracks: ['Travel', 'Rotation', 'Scale'],
  constraints: 'Constraints',
  constraintsHint:
    'Drag anywhere. The hollow ring marks your input and the solid dot shows the constrained position.',
  constraintsAction: 'Change the boundary',
  constraintsTip:
    'Compare the filled disc with its rim. The polygon accepts points inside it. The path always projects onto its closest segment.',
  constraintsObserve: 'Watch the gap',
  constraintsDetails:
    'Distance is measured in artwork units. Angle mode snaps within 8° of each 45° mark. Grid mode snaps first and then applies the polygon boundary.',
  constraintsKeys:
    'Focus the diagram and use the arrow keys to move. Esc restores the starting position during a drag.',
  boundMode: 'Constraint',
  boundKinds: [
    'Path',
    'Line',
    'Disc',
    'Rim',
    'Polygon',
    'Angle snap',
    'Grid + polygon',
  ],
  boundGap: 'Distance',
  boundRaw: 'Input',
  boundResult: 'Result',
  profiler: 'Profiler',
  profilerHint:
    'Start a capture, drag or pinch on the pad, then stop to inspect timings.',
  profilerAction: 'Compare recognizers',
  profilerTip:
    'Run the same sample with the default preset and with pan alone. Each capture replaces the last one.',
  profilerObserve: 'Read the timings',
  profilerDetails:
    'Recognition measures synchronous processing. P95 is the 95th percentile. Timers can round short operations to zero. Import the JSON in Recording replay.',
  profilerKeys:
    'Use Run sample for an automatic capture, or hold Space and press arrows in the capture area. Esc cancels the gesture.',
  profStart: 'Start capture',
  profStop: 'Stop capture',
  profPreset: 'Default preset',
  profPan: 'Pan only',
  profFrames: 'Frames',
  profMean: 'Mean',
  profMax: 'Max',
  profPhase: 'Plugin / phase',
  profCount: 'Calls',
  profCurve: 'Total onFrame time per frame',
  profTime: 'Recognition',
  profPad: 'Capture area',
  profLimit: 'Frame limit reached',
  profIdle: 'Start a capture or run a sample',
  profRunning: 'Capturing',
  profDone: 'Capture complete',
  profLatency: 'Input latency',
}

/**
 * Chinese labels in the same sample and track order.
 */
export const ZH_LAB_MESSAGES = {
  advanced: '高级手势',
  advancedHint: '在高级手势实验室尝试三指操作，或运行示例查看各触点轨迹。',
  advancedAction: '切换输入方式',
  advancedTip:
    '从左边缘快速向右滑动，用触控笔用力按压，或按住 500 毫秒后向上拖动缩放。',
  advancedObserve: '查看识别事件',
  advancedDetails:
    '示例和实际输入使用同一组识别器。调高甩动速度阈值后重新运行甩动示例，比较识别结果。',
  advancedKeys:
    '选择示例，按回车运行。在触控区按住空格键并按方向键拖动，按 Esc 取消。',
  labSample: '运行示例',
  labInput: '输入示例',
  labKinds: [
    '三指变换',
    '三指滑动',
    '三指点击',
    '快速甩动',
    '左边缘滑动',
    '用力按压',
    '拖动后停留',
    '长按缩放',
  ],
  labSpeed: '甩动速度阈值',
  labWaiting: '等待输入',
  labSlow: '松手速度低于阈值',
  labPressure: '峰值压力',
  labMotion: '平均速度',
  labDistance: '位移',
  labMiss: '未匹配手势',
  labContacts: '触点数',
  labEvents: '事件数',
  timeline: '动画时间线',
  timelineHint: '播放动画或拖动时间轴，查看各轨道在同一时刻的状态。',
  timelineAction: '调整播放顺序',
  timelineTip:
    '切换串行与并行播放。每条轨道持续 800 毫秒，可在每轮开始前添加延迟。',
  timelineObserve: '对比运动过程',
  timelineDetails:
    '线性补间保持匀速，弹簧接近目标时逐渐减速。拖动画面可暂停并定位到指定时刻。',
  timelineKeys: '用回车键控制播放，在时间滑块上按方向键、Home 或 End 定位。',
  tlSeries: '串行',
  tlParallel: '并行',
  tlDelay: '延迟 300 毫秒',
  tlRepeat: '重复两次',
  tlSpring: '弹簧',
  tlTracks: ['位移', '旋转', '缩放'],
  constraints: '路径约束',
  constraintsHint:
    '在画布任意位置拖动，空心圆表示输入位置，实心点表示约束后的位置。',
  constraintsAction: '切换边界',
  constraintsTip:
    '对比圆形区域和圆周的差异。多边形允许在内部自由移动，折线路径始终投影到最近的线段。',
  constraintsObserve: '观察偏移距离',
  constraintsDetails:
    '距离使用画布坐标。角度模式在每隔 45° 的刻度附近 8° 内吸附。组合模式先吸附网格，再限制在多边形内。',
  constraintsKeys: '聚焦画布，用方向键移动。拖动期间按 Esc 恢复起点。',
  boundMode: '约束类型',
  boundKinds: [
    '折线路径',
    '直线',
    '圆形区域',
    '圆周',
    '多边形',
    '角度吸附',
    '网格与多边形',
  ],
  boundGap: '偏移距离',
  boundRaw: '输入',
  boundResult: '结果',
  profiler: '性能分析',
  profilerHint: '开始采样，在操作区拖动或捏合，停止后查看识别耗时。',
  profilerAction: '比较识别器',
  profilerTip:
    '分别选择默认预设和仅拖动，运行相同的示例。每次采样会替换上次结果。',
  profilerObserve: '查看耗时',
  profilerDetails:
    '识别耗时统计同步处理过程，P95 为第 95 百分位数。计时精度可能使短操作显示为零。导出的 JSON 可在录制回放中导入。',
  profilerKeys:
    '运行示例可自动采样。手动采样时，在操作区按住空格键并按方向键拖动，按 Esc 取消手势。',
  profStart: '开始采样',
  profStop: '停止采样',
  profPreset: '默认预设',
  profPan: '仅拖动',
  profFrames: '输入帧数',
  profMean: '平均',
  profMax: '最大',
  profPhase: '插件 / 阶段',
  profCount: '次数',
  profCurve: '每帧 onFrame 回调总耗时',
  profTime: '识别耗时',
  profPad: '采样区域',
  profLimit: '已达到帧数上限',
  profIdle: '开始采样或运行示例',
  profRunning: '正在采样',
  profDone: '采样完成',
  profLatency: '输入延迟',
} satisfies typeof EN_LAB_MESSAGES
