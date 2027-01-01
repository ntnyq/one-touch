/**
 * Instructions for pen, canvas, spatial and accessible editing examples.
 */
export const EN_SURFACE_MESSAGES = {
  stylus: 'Stylus and pressure',
  stylusHint:
    'Draw a stroke and scrub the recording. With a mouse or finger, adjust the simulated pen axes in settings.',
  stylusAction: 'Change the nib',
  stylusTip:
    'Pressure sets width, tilt flattens the nib, twist turns it and barrel pressure shifts the hue. Hover to preview the nib.',
  stylusObserve: 'Replay the last stroke',
  stylusDetails:
    'A new stroke replaces the last recording on release. Replay reads the recorded samples, including the pen axes, even after the settings change.',
  stylusKeys:
    'Tab to the sample, playback button or time slider. Use arrows to inspect the recording.',
  penDemo: 'Play sample',
  penExample: 'Sample stroke',
  penHardware: 'Stylus input',
  penModel: 'Simulated axes',
  penOverride: 'Override stylus readings',
  infinite: 'Infinite canvas',
  infiniteHint:
    'Drag a note into an edge band and hold it there. Try a corner to scroll in both directions, or drag empty space to pan.',
  infiniteAction: 'Keep the note under the pointer',
  infiniteTip:
    'Zoom out to find more notes. The overview tracks the viewport and highlights the selected note in gold.',
  infiniteObserve: 'Compare edge speeds',
  infiniteDetails:
    'The band width, maximum speed and acceleration exponent determine the speed on each axis. The readout shows world coordinates and screen velocity.',
  infiniteKeys:
    'Focus the canvas and use the arrow keys to pan. Home returns to the origin. Escape cancels the current drag.',
  boardSpeed: 'Maximum speed',
  boardCurve: 'Acceleration exponent',
  boardHome: 'Origin',
  boardCenter: 'Center',
  spatial: 'Spatial queries and snapping',
  spatialHint:
    'Move the crosshair to snap the wire to a nearby port. Select Move nodes to drag a port and update its index.',
  spatialAction: 'Change the search radius',
  spatialTip:
    'The teal ports intersect the search square. The wire connects to the nearest port within the circular range. Tap to select a port for removal.',
  spatialObserve: 'Compare 2,000 point queries',
  spatialDetails:
    'Run the same point queries against the index and a linear scan. Results list elapsed time followed by total hits, index first. Timing varies by device.',
  spatialKeys:
    'Use arrows to move the crosshair, Enter to select the nearest port, or enable Move nodes to move the selection with arrows.',
  queryDensity: 'Reset node density',
  queryRadius: 'Search radius',
  queryMove: 'Move nodes',
  queryAdd: 'Add here',
  queryRemove: 'Remove',
  queryNodes: 'nodes',
  queryHit: 'Hits',
  queryNearby: 'Candidates',
  querySnap: 'Snap',
  queryCompare: 'Index / scan',
  grid: 'Accessible grid editor',
  gridHint:
    'Drag two apps to swap their positions, or pick one up with Space and move to another slot with the arrows.',
  gridAction: 'Navigate with one tab stop',
  gridTip:
    'Arrow keys skip the locked slot. Home and End move to the first and last available positions. Shift plus an arrow swaps immediately.',
  gridObserve: 'Track focus and feedback',
  gridDetails:
    'The live region announces the row and column. Cancel to restore focus. The system preference and the checkbox can both turn off motion.',
  gridKeys:
    'Tab into the grid. Space or Enter picks up and drops an app. Use arrows to choose a slot and Escape to cancel.',
  tileReduce: 'Reduce motion',
  tileReady: 'Choose an app to move.',
  tilePick: 'Picked up',
  tileMoving: 'Target',
  tileDone: 'Placed',
  tileBack: 'Cancelled',
  tileCamera: 'Camera',
  tileDate: 'Date',
  tileCompass: 'Compass',
  tileCloud: 'Cloud',
  tileHeart: 'Health',
  tileLock: 'Locked',
  tileMail: 'Mail',
  tileMap: 'Maps',
  tileMusic: 'Music',
  tilePaint: 'Paint',
  tileSun: 'Weather',
  tileTimer: 'Timer',
  tilePosition: (row: number, column: number) => `row ${row}, column ${column}`,
}
/**
 * Instructions for pen, canvas, spatial and accessible editing examples.
 */
export const ZH_SURFACE_MESSAGES = {
  stylus: '触控笔与压感实验室',
  stylusHint:
    '画一笔，再拖动时间轴回放。使用鼠标或手指时，可在设置中调整模拟笔轴数据。',
  stylusAction: '调整笔尖',
  stylusTip:
    '压力改变笔宽，倾角改变笔尖扁平程度，旋转改变朝向，侧压力改变颜色。悬停可预览笔尖。',
  stylusObserve: '回放最近一笔',
  stylusDetails:
    '抬笔后用新笔画替换上次录制。即使修改模拟参数，回放仍读取原笔画的压力和笔轴数据。',
  stylusKeys: '用 Tab 选择示例、播放按钮或时间轴，用方向键查看录制数据。',
  penDemo: '播放示例',
  penExample: '示例笔画',
  penHardware: '触控笔输入',
  penModel: '模拟笔轴',
  penOverride: '用模拟参数覆盖触控笔读数',
  infinite: '无限画布与边缘自动滚动',
  infiniteHint:
    '拖动便签到边缘并停留，移到角落可沿两个方向同时滚动。拖动空白区域可平移画布。',
  infiniteAction: '保持便签与指针的相对位置',
  infiniteTip:
    '缩小画布可看到更多便签。小地图显示当前视口，金色圆点标出选中的便签。',
  infiniteObserve: '比较边缘滚动速度',
  infiniteDetails:
    '边缘宽度、最大速度和加速指数分别控制两轴速度。底部显示世界坐标和屏幕滚动速度。',
  infiniteKeys: '聚焦画布后用方向键平移，Home 返回原点，Esc 取消本次拖动。',
  boardSpeed: '最大滚动速度',
  boardCurve: '加速指数',
  boardHome: '返回原点',
  boardCenter: '视口中心',
  spatial: '空间查询与动态吸附',
  spatialHint:
    '移动十字光标，让连线吸附到附近端口。启用移动节点后，拖动端口可更新空间索引。',
  spatialAction: '调整搜索半径',
  spatialTip:
    '青色端口与搜索方框相交，连线吸附到圆形范围内最近的端口。轻点可选中待删除的端口。',
  spatialObserve: '比较 2000 次点查询',
  spatialDetails:
    '用相同坐标分别查询索引和逐个遍历。结果依次显示耗时和命中总数，每组左侧为索引，右侧为遍历。耗时随设备变化。',
  spatialKeys:
    '用方向键移动光标，回车选择最近端口。启用移动节点后可用方向键移动选中节点。',
  queryDensity: '重置节点密度',
  queryRadius: '搜索半径',
  queryMove: '移动节点',
  queryAdd: '在此添加',
  queryRemove: '删除',
  queryNodes: '个节点',
  queryHit: '命中',
  queryNearby: '候选',
  querySnap: '吸附',
  queryCompare: '索引与遍历',
  grid: '无障碍网格编辑器',
  gridHint: '拖动图标交换位置，或按空格拿起图标，用方向键选择目标位置。',
  gridAction: '用单个 Tab 停靠点导航',
  gridTip:
    '方向键跳过锁定位置。Home 和 End 跳到首尾可用位置。按住 Shift 再按方向键可直接交换。',
  gridObserve: '观察焦点与反馈',
  gridDetails:
    '实时区域播报行列位置。取消操作后焦点回到原位。系统偏好或减少动态效果开关均可关闭动画。',
  gridKeys:
    '按 Tab 进入网格，空格或回车拿起和放下图标，方向键选择位置，Esc 取消。',
  tileReduce: '减少动态效果',
  tileReady: '选择要移动的图标。',
  tilePick: '已拿起',
  tileMoving: '目标位置',
  tileDone: '已放下',
  tileBack: '已取消',
  tileCamera: '相机',
  tileDate: '日历',
  tileCompass: '指南针',
  tileCloud: '云盘',
  tileHeart: '健康',
  tileLock: '已锁定',
  tileMail: '邮件',
  tileMap: '地图',
  tileMusic: '音乐',
  tilePaint: '画板',
  tileSun: '天气',
  tileTimer: '计时器',
  tilePosition(row: number, column: number) {
    return `第 ${row} 行，第 ${column} 列`
  },
} satisfies typeof EN_SURFACE_MESSAGES
