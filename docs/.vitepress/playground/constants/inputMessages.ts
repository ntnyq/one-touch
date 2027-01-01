/**
 * Instructions and controls for pointer and touch comparisons.
 */
export const EN_INPUT_MESSAGES = {
  zoom: 'One-handed zoom',
  zoomHint:
    'Tap once, then press again and drag up to zoom in or down to zoom out. You can also hold for half a second and drag.',
  zoomAction: 'Zoom around one point',
  zoomTip:
    'Tap to mark a detail, double-tap to magnify it and triple-tap to reset. Drag the enlarged view to pan.',
  zoomObserve: 'Compare competing drags',
  zoomDetails:
    'Turn off double-tap dragging in settings to give panning the second drag. The readout shows the winning event and scale.',
  zoomKeys:
    'Focus the picture. Use + or − to zoom, arrows to pan, 0 to reset and Esc to cancel.',
  zoomInterval: 'Tap interval',
  zoomRadius: 'Tap distance',
  zoomSensitivity: 'Zoom sensitivity',
  zoomPriority: 'Enable double-tap drag',
  zoomMore: 'Zoom in',
  zoomLess: 'Zoom out',
  shortcuts: 'Multi-finger shortcuts',
  shortcutsHint:
    'Draw with one finger. Tap with two to undo, double-tap with two to redo by default. The numbered buttons simulate each gesture.',
  shortcutsAction: 'Work with two layers',
  shortcutsTip:
    'Drag with two fingers to move both layers. Swipe with three to change layers or hold with three to choose a pen. By default, tap with four to hide the layer label.',
  shortcutsObserve: 'Compare contact times',
  shortcutsDetails:
    'Each contact shows its press and release times from the start. Adjust the allowed gaps in settings. Undo waits 300 ms for a second tap.',
  shortcutsKeys:
    'Tab to a numbered simulation or a pen color. Press Space or Enter to activate it.',
  redoTaps: 'Taps to redo',
  focusFingers: 'Fingers for focus mode',
  pressGap: 'Maximum press gap',
  releaseGap: 'Maximum release gap',
  undoStroke: 'Undo',
  redoStroke: 'Redo',
  panSheet: 'Pan',
  nextLayer: 'Switch layer',
  brushMenu: 'Palette',
  focusSheet: 'Focus mode',
  sheetLayer: 'Layer',
  sheetLines: 'strokes',
  sheetPen: 'Pen color',
  touchTimes: 'Press and release times',
  continuity: 'Continuous transforms',
  continuityHint:
    'Drag in the dotted pad. Add a finger, spread, rotate and lift one finger. Or step through a sample below.',
  continuityAction: 'Send the same contacts to both views',
  continuityTip:
    'Add or lift a finger without ending the gesture. Both views use the same coordinates and timestamps.',
  continuityObserve: 'Watch the start count',
  continuityDetails:
    'With shouldPreserveMotion enabled, movement accumulates across contact changes. With it disabled each new set starts at zero rotation, zero offset and unit scale.',
  continuityKeys:
    'Use Tab and Enter to advance one sample frame or clear both views.',
  keepMotion: 'Keep motion',
  restartMotion: 'Restart on change',
  motionStarts: 'Starts',
  motionPad: 'Drag here or add another contact',
  motionNext: 'Next frame',
  motionClear: 'Clear views',
  browser: 'Browser input policies',
  browserHint:
    'Drag the photo strip left. Try starting on the note or button. Change the accepted devices and mouse buttons in settings.',
  browserAction: 'Compare native and recognized events',
  browserTip:
    'Detach the binding to keep only the DOM log. Reattach it to restore the selected policies. The dashed border follows mouse or pen hover.',
  browserObserve: 'Check cancellation and clicks',
  browserDetails:
    'Enable cancelOnLeave to roll back when you drag out. Turn off ignore to start on a control. preventClick blocks the click after a pan while keyboard clicks still work.',
  browserKeys:
    'Use Tab to reach the settings, binding switch and form controls. Space activates a button.',
  btnLeft: 'Primary',
  btnRight: 'Secondary',
  btnMiddle: 'Middle',
  btnAll: 'All three',
  btnNone: 'Disabled',
  bindInput: 'Attach binding',
  unbindInput: 'Detach binding',
  inputClick: 'Click',
  inputNote: 'Type a note',
  inputLog: 'Event log',
}
/**
 * Instructions and controls for pointer and touch comparisons.
 */
export const ZH_INPUT_MESSAGES = {
  zoom: '单手缩放浏览器',
  zoomHint:
    '轻点一次，再按住上下拖动。向上放大，向下缩小。也可以长按半秒后拖动。',
  zoomAction: '围绕触点缩放',
  zoomTip: '单击标记细节，双击放大，三击复位。放大后可以拖动画面。',
  zoomObserve: '比较拖动行为',
  zoomDetails:
    '在设置中关闭双击拖动，第二次按下后拖动即可平移。底部显示识别事件与倍率。',
  zoomKeys: '聚焦图片后用加减键缩放、方向键平移、0 复位、Esc 取消。',
  zoomInterval: '连击间隔',
  zoomRadius: '连击位置容差',
  zoomSensitivity: '缩放灵敏度',
  zoomPriority: '启用双击拖动',
  zoomMore: '放大',
  zoomLess: '缩小',
  shortcuts: '多指快捷操作面板',
  shortcutsHint:
    '单指绘制，双指单击撤销，默认双指双击重做。按钮数字表示模拟触点数。',
  shortcutsAction: '操作两个图层',
  shortcutsTip:
    '双指平移画布，三指滑动换层，三指长按选色，默认四指点击切换图层标记的显示状态。',
  shortcutsObserve: '比较触点时间',
  shortcutsDetails:
    '每个触点显示相对本次操作开始的按下和抬起时间。设置中可限制指间时间差。撤销会等待 300 毫秒以区分双击。',
  shortcutsKeys: '用 Tab 选择手势模拟按钮或笔色，按空格或回车执行。',
  redoTaps: '重做连击次数',
  focusFingers: '专注模式触点数',
  pressGap: '最大按下时间差',
  releaseGap: '最大抬起时间差',
  undoStroke: '撤销',
  redoStroke: '重做',
  panSheet: '平移',
  nextLayer: '换层',
  brushMenu: '选色',
  focusSheet: '专注模式',
  sheetLayer: '图层',
  sheetLines: '笔',
  sheetPen: '笔色',
  touchTimes: '按下与抬起时间',
  continuity: '触点切换与连续变换',
  continuityHint:
    '在点阵区域拖动，加入第二指，缩放旋转后抬起一指。也可以逐步播放示例。',
  continuityAction: '将同一组触点送入两个视图',
  continuityTip:
    '在手势尚未结束时增加或移除触点。两个视图使用相同的坐标和时间戳。',
  continuityObserve: '观察启动次数',
  continuityDetails:
    '启用 shouldPreserveMotion 时，触点变化后继续累计变换。关闭后，每组新触点从零旋转、零位移和原始倍率开始。',
  continuityKeys: '用 Tab 和回车逐帧播放或清空两个视图。',
  keepMotion: '保留累计变换',
  restartMotion: '换指时重算',
  motionStarts: '启动次数',
  motionPad: '在这里拖动或增加触点',
  motionNext: '下一帧',
  motionClear: '清空视图',
  browser: '浏览器输入策略实验室',
  browserHint:
    '向左拖动照片带，再从输入框或按钮开始拖动。在设置中切换设备类型和鼠标按键。',
  browserAction: '对照原始事件与识别结果',
  browserTip:
    '解绑后仅保留 DOM 事件记录，重新绑定会恢复所选策略。鼠标或笔悬停时虚线边框变色。',
  browserObserve: '检查取消与点击',
  browserDetails:
    '打开 cancelOnLeave 后移出边界会回滚。关闭 ignore 后可从控件开始拖动。preventClick 拦截拖动后的指针点击，键盘点击仍然有效。',
  browserKeys: '用 Tab 访问设置、绑定开关和表单控件，空格触发按钮。',
  btnLeft: '主键',
  btnRight: '次键',
  btnMiddle: '中键',
  btnAll: '左中右键',
  btnNone: '禁用鼠标',
  bindInput: '重新绑定',
  unbindInput: '解除绑定',
  inputClick: '点击',
  inputNote: '输入备注',
  inputLog: '事件记录',
} satisfies typeof EN_INPUT_MESSAGES
