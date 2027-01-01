/**
 * Directional controls and queue editing.
 */
export const EN_CONTROL_MESSAGES = {
  joystick: 'Joystick',
  joystickHint:
    'Drag the left stick to steer. Hold the right button with another finger to boost.',
  joystickAction: 'Tune the dead zone',
  joystickTip:
    'Inside the inner circle the craft stays still. Push farther to increase speed. Release to spring back to center.',
  joystickObserve: 'Watch the vector',
  joystickDetails:
    'The X and Y components measure steering strength. Boost doubles travel speed without changing the vector. Fly through an edge to reappear opposite.',
  joystickKeys:
    'Focus the flight area. Hold arrow keys to fly, combine them for diagonals and hold Space to boost. Esc stops movement.',
  stickZone: 'Dead zone',
  stickBoost: 'Boost',
  stickPower: 'Strength',
  stickSpeed: 'Speed',
  sort: 'Sort list',
  sortHint:
    'Hold a row for 300 ms, then drag. Use the grip on touchscreens to keep control near the edges.',
  sortAction: 'Move between distant rows',
  sortTip:
    'Hold the dragged row near the top or bottom. The closer you get to the edge, the faster the queue scrolls. Release to place it.',
  sortObserve: 'Preview the new order',
  sortDetails:
    'The surrounding rows make room as the destination changes. Cancel to keep the old order. You can also select a row and use the move buttons.',
  sortKeys:
    'Use arrows to select. Space or Enter picks up and places an item. Use Up, Down, Home or End to preview its destination. Esc cancels.',
  sortQueue: 'Play queue',
  sortMove: 'Moving',
  sortPlaced: 'Placed',
  sortUp: 'Move up',
  sortDown: 'Move down',
  sortSelect: 'Selected',
  wheelZoom: 'Mouse wheel',
  padPan: 'Trackpad',
  wheelMode: 'Scroll mode',
  coastMode: 'Inertia',
  coastDemo: 'Flick down',
  coastStop: 'Stop motion',
}
/**
 * Chinese labels for the same input modes.
 */
export const ZH_CONTROL_MESSAGES = {
  joystick: '虚拟摇杆',
  joystickHint: '拖动左侧摇杆控制方向，同时用另一根手指按住右侧按钮加速。',
  joystickAction: '调整中心死区',
  joystickTip:
    '摇杆位于内圈时飞行器静止。向外推得越远，速度越快。松手后摇杆通过弹簧回中。',
  joystickObserve: '观察方向向量',
  joystickDetails:
    'X 和 Y 表示两个方向的输入强度。加速时速度翻倍，方向向量保持不变。飞出画布后会从对侧返回。',
  joystickKeys:
    '聚焦飞行区域，按住方向键移动，组合方向键斜向飞行。按住空格键加速，按 Esc 停止。',
  stickZone: '中心死区',
  stickBoost: '加速',
  stickPower: '强度',
  stickSpeed: '速度',
  sort: '列表排序',
  sortHint: '长按一行 300 毫秒后拖动排序。触屏上请从左侧手柄开始拖动。',
  sortAction: '跨屏移动曲目',
  sortTip: '拖动曲目靠近列表上下边缘，越靠近边缘滚动越快。松手后确认新位置。',
  sortObserve: '预览排序结果',
  sortDetails:
    '周围曲目会随目标位置移动。取消后保留原顺序。也可先选中曲目，再用按钮调整位置。',
  sortKeys:
    '用方向键选择曲目，空格键或回车键拿起和放下。用上下方向键、Home 或 End 预览目标位置，按 Esc 取消。',
  sortQueue: '播放队列',
  sortMove: '正在移动',
  sortPlaced: '已放置',
  sortUp: '上移',
  sortDown: '下移',
  sortSelect: '已选中',
  wheelZoom: '鼠标滚轮',
  padPan: '触控板',
  wheelMode: '滚动模式',
  coastMode: '惯性传递',
  coastDemo: '快速下拉',
  coastStop: '停止滑动',
} satisfies typeof EN_CONTROL_MESSAGES
