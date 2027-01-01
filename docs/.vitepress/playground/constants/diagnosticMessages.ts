/**
 * Input diagnostics and plugin lifecycle controls.
 */
export const EN_DIAGNOSTIC_MESSAGES = {
  intent: 'Pan intent and velocity',
  intentHint:
    'Drag, reverse direction or pause before lifting. Select X or Y to compare three signed velocities.',
  intentAction: 'Find the first intentional movement',
  intentTip:
    'Change the distance thresholds in settings. Play the diagonal sample with axis locking on and off to see when the dominant axis changes.',
  intentObserve: 'Read the velocity curves',
  intentDetails:
    'The gray band ends at activation. The vertical line marks the selected frame. Average velocity uses the entire gesture, instantaneous velocity the last interval, and release velocity smooths recent changes. The readout shows initial direction, current direction and axis.',
  intentKeys:
    'Use Tab to select a sample or component. Use arrow keys on the frame slider to inspect the curves.',
  traceReverse: 'Reverse',
  traceDiagonal: 'Diagonal',
  traceSlow: 'Slow start',
  tracePause: 'Pause before release',
  traceHold: 'Hold then drag',
  traceLive: 'Recording…',
  traceDraw: 'Draw a new trace here',
  tracePrev: 'Previous frame',
  decideAxis: 'Axis decision distance',
  lockPan: 'Lock the first axis',
  meanVelocity: 'Average',
  instantVelocity: 'Instantaneous',
  endVelocity: 'Release',
  intentStart: 'Activation',
  coordinates: 'Coordinate mapping',
  coordinatesHint:
    'Move the gold crosshair over the chip. Change pixel density, zoom and rotation in settings to compare five coordinate systems.',
  coordinatesAction: 'Locate both origins',
  coordinatesTip:
    'The grid marks the world origin. The dot on the chip marks its local origin. Changing the pixel ratio resizes the backing bitmap while preserving the CSS size.',
  coordinatesObserve: 'Check the inverse mapping',
  coordinatesDetails:
    'Subtract the canvas offset, scale to backing pixels and invert the world and object matrices. The last value is the distance back to the original point in CSS pixels.',
  coordinatesKeys:
    'Focus the canvas and move the crosshair with arrows. Use the sliders to adjust the transformations.',
  canvasSize: 'Canvas width',
  pixelRatioLabel: 'Backing pixel ratio',
  canvasOrigin: 'World origin X',
  canvasAngle: 'World rotation',
  canvasScale: 'World scale',
  clientSpace: 'Client',
  localSpace: 'Element',
  pixelSpace: 'Backing pixels',
  worldSpace: 'World',
  objectSpace: 'Object',
  roundTrip: 'Round-trip error',
  comparison: 'Gesture configuration comparison',
  comparisonHint:
    'Record once and run the same frames through A and B. Jump to the first difference or change either configuration in settings.',
  comparisonAction: 'Change one variable',
  comparisonTip:
    'Copy A to B with A → B. Select B in settings and change the drag threshold, hold delay or competition between pan and swipe.',
  comparisonObserve: 'Inspect the first divergence',
  comparisonDetails:
    'Orange bars flag differences in events, timestamps or failure reasons. Each column shows the latest six entries through the current frame. Export saves the complete input, settings and both results as JSON.',
  comparisonKeys:
    'Tab to a sample, the frame slider, a difference or an event. Press Enter to jump and arrows to step through frames.',
  compareConfig: 'Configuration',
  savePair: 'Export JSON',
  lifecycle: 'Plugin dependencies and lifecycle',
  lifecycleHint:
    'Run a drag and inspect the installed dependencies. Update the shortcut, simulate a failed installation or destroy and reinstall the chain.',
  lifecycleAction: 'Remove the optional provider',
  lifecycleTip:
    'In settings, remove direction and run again. The distance still works without an arrow. Turn off the session filter to skip the shortcut on the next press.',
  lifecycleObserve: 'Follow the cleanup order',
  lifecycleDetails:
    'The newest hook is first. A failed setup disposes the partial installation and retains the previous threshold. Checking the reversed order validates the required dependency without changing the running manager.',
  lifecycleKeys:
    'Use Tab to choose a lifecycle action and Space to run it. Use the sample button for keyboard input.',
  chainReady: 'Installed',
  chainStopped: 'Destroyed',
  chainUpdated: 'Update applied',
  chainRollback: 'Setup failed, previous configuration retained',
  chainThreshold: 'Next distance threshold',
  chainAccept: 'Accept new sessions',
  chainDirection: 'Install optional direction plugin',
  chainRequired: 'Required',
  chainOptional: 'Optional',
  chainMissing: 'Absent',
  chainDrag: 'Drag horizontally',
  chainRun: 'Run 120 px drag',
  chainDisable: 'Disable shortcut',
  chainEnable: 'Enable shortcut',
  chainApply: 'Apply',
  chainFail: 'Fail update',
  chainCheck: 'Check reversed order',
  chainDestroy: 'Destroy',
  chainInstall: 'Reinstall',
}
/**
 * Input diagnostics and plugin lifecycle controls.
 */
export const ZH_DIAGNOSTIC_MESSAGES = {
  intent: '手势意图与速度分析器',
  intentHint: '拖动时反向移动，或停顿后松手。选择 X 或 Y，对比三个速度分量。',
  intentAction: '定位拖动激活帧',
  intentTip:
    '调整拖动距离和轴向判定阈值，切换锁轴并播放斜向示例，观察主轴何时变化。',
  intentObserve: '读取速度曲线',
  intentDetails:
    '灰色区域结束处为激活帧，竖线标记当前帧。平均速度按全程计算，瞬时速度取相邻帧，松手速度对近期变化做平滑处理。方向栏依次显示初始方向、当前方向和主轴。',
  intentKeys: '用 Tab 选择示例或速度分量，在帧滑块上用方向键查看曲线。',
  traceReverse: '快速反向',
  traceDiagonal: '斜向拖动',
  traceSlow: '缓慢起步',
  tracePause: '停顿松手',
  traceHold: '长按后拖动',
  traceLive: '正在录制',
  traceDraw: '在这里拖动录制新轨迹',
  tracePrev: '上一帧',
  decideAxis: '轴向判定距离',
  lockPan: '锁定初始主轴',
  meanVelocity: '平均速度',
  instantVelocity: '瞬时速度',
  endVelocity: '松手速度',
  intentStart: '激活帧',
  coordinates: '坐标转换实验室',
  coordinatesHint:
    '拖动金色光标，在设置中调整像素比、缩放和旋转，对比五个坐标系。',
  coordinatesAction: '找到两个原点',
  coordinatesTip:
    '网格交叉点标出世界原点，芯片上的圆点标出对象原点。改变像素比会调整画布位图的分辨率，CSS 尺寸保持不变。',
  coordinatesObserve: '检查逆向映射',
  coordinatesDetails:
    '先扣除画布偏移，再换算为位图像素，并对世界矩阵和对象矩阵求逆。末项显示正向映射回原位置的误差，单位为 CSS 像素。',
  coordinatesKeys: '聚焦画布后用方向键移动光标，使用设置滑块调整变换。',
  canvasSize: '画布宽度',
  pixelRatioLabel: '画布像素比',
  canvasOrigin: '世界原点横向位置',
  canvasAngle: '世界旋转角度',
  canvasScale: '世界缩放倍率',
  clientSpace: '浏览器客户区',
  localSpace: '元素局部',
  pixelSpace: '画布像素',
  worldSpace: '世界坐标',
  objectSpace: '对象局部',
  roundTrip: '往返误差',
  comparison: '手势配置对比器',
  comparisonHint:
    '录制一次，让 A、B 两组配置处理相同的输入帧。可跳转到首个差异，也可在设置中分别调整两组参数。',
  comparisonAction: '调整单个变量',
  comparisonTip:
    '用 A → B 复制配置，再在设置中选择 B，单独调整拖动阈值、长按延迟或拖动与滑动的竞争规则。',
  comparisonObserve: '查看首个差异',
  comparisonDetails:
    '橙色竖线标记事件、时间或失败原因的差异。每列展示截至当前帧最近的六条记录。导出文件包含完整输入、配置和两组结果。',
  comparisonKeys:
    '用 Tab 选择示例、帧滑块、差异或事件。按回车跳转，用方向键逐帧查看。',
  compareConfig: '配置',
  savePair: '导出 JSON',
  lifecycle: '插件依赖与生命周期',
  lifecycleHint:
    '运行拖动示例，查看已安装的依赖。可以更新快捷操作插件、模拟安装失败，或销毁后重新安装。',
  lifecycleAction: '移除可选依赖',
  lifecycleTip:
    '在设置中移除方向插件后重新运行，距离仍能显示，箭头消失。关闭会话准入后，下次按下会跳过快捷操作插件。',
  lifecycleObserve: '查看清理顺序',
  lifecycleDetails:
    '最新的钩子排在最前。安装失败会清理未完成的实例，并保留原阈值。检查逆序注册只验证必需依赖，当前管理器保持运行。',
  lifecycleKeys:
    '按 Tab 选择生命周期操作，按空格执行。可以使用示例按钮模拟拖动。',
  chainReady: '已安装',
  chainStopped: '已销毁',
  chainUpdated: '更新已生效',
  chainRollback: '安装失败，已保留原配置',
  chainThreshold: '新距离阈值',
  chainAccept: '允许新会话',
  chainDirection: '安装可选方向插件',
  chainRequired: '必需',
  chainOptional: '可选',
  chainMissing: '未安装',
  chainDrag: '在此横向拖动',
  chainRun: '模拟拖动 120 px',
  chainDisable: '停用快捷操作',
  chainEnable: '启用快捷操作',
  chainApply: '应用',
  chainFail: '模拟更新失败',
  chainCheck: '检查逆序注册',
  chainDestroy: '销毁',
  chainInstall: '重新安装',
} satisfies typeof EN_DIAGNOSTIC_MESSAGES
