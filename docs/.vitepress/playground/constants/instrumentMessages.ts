/**
 * English instructions for the interactive instruments.
 */
export const EN_INSTRUMENT_MESSAGES = {
  split: 'Split panes',
  splitHint:
    'Resize the file list, editor and console by dragging the two dividers.',
  splitAction: 'Snap the divider',
  splitTip:
    'Move near a third, half or two thirds of the available space. The divider snaps into place.',
  splitObserve: 'Restore the layout',
  splitDetails:
    'Double-click a divider to reset only that split. On narrow screens the files move above the editor.',
  splitKeys:
    'Focus a divider. Use arrows to resize, Home and End for limits, Enter to reset or Esc to cancel a drag.',
  splitFiles: 'Files',
  splitEditor: 'Editor',
  splitConsole: 'Console',
  splitMain: 'File pane',
  splitCode: 'Editor pane',
  dial: 'Rotary controls',
  dialHint:
    'Drag around each dial or hold a plus or minus button for fine control.',
  dialAction: 'Pass through zero',
  dialTip:
    'Temperature and brightness have stops. The angle keeps counting across full turns in either direction.',
  dialObserve: 'Snap to ticks',
  dialDetails:
    'Enable snapping to pull the pointer toward nearby 30° marks during a drag. Buttons still allow fine adjustment.',
  dialKeys:
    'Focus a dial and use arrows or the wheel to adjust it. Home resets it. Esc cancels a drag.',
  dialHeat: 'Temperature',
  dialLight: 'Brightness',
  dialAngle: 'Angle',
  dialSnap: 'Snap to ticks',
  processing: 'Path processing',
  processingHint:
    'Draw a path, then compare the original line with the processed points.',
  processingAction: 'Change the geometry',
  processingTip:
    'Smoothing reduces jitter. Simplification retains turns within the tolerance. Sampling places points at regular distances along the line.',
  processingObserve: 'Measure the path',
  processingDetails:
    'Tap to project a point onto the result. Move the distance slider to travel along it. End within 20 units of the start to measure enclosed area.',
  processingKeys:
    'Use the example buttons to load paths. Adjust the sliders with arrows. Hold Space and use arrows to draw, Esc to cancel.',
  procSmooth: 'Smooth',
  procSimple: 'Simplify',
  procSample: 'Resample',
  procGap: 'Spacing',
  procError: 'Tolerance',
  procTravel: 'Distance',
  procLine: 'Wave',
  procLoop: 'Loop',
  procNodes: 'Points',
  procLength: 'Length',
  procArea: 'Area',
  procCW: 'Clockwise',
  procCCW: 'Counterclockwise',
  procOpen: 'Open path',
  procDirection: 'Heading',
  sandbox: 'Physics sandbox',
  sandboxHint:
    'Drag and release to throw the ball. Switch modes to compare how it moves.',
  sandboxAction: 'Compare trajectories',
  sandboxTip:
    'Each wall reflects one velocity component. In decay mode the ring predicts the stopping point. Launch speed is limited to keep it in view.',
  sandboxObserve: 'Follow a moving target',
  sandboxDetails:
    'Drag the crosshair. The blue ball halves its remaining distance in the selected time. The orange ball takes three times as long.',
  sandboxKeys:
    'Run a sample with the button or hold Space and use arrows to drag. Esc cancels a drag.',
  simBounce: 'Bounce',
  simDecay: 'Decay',
  simFollow: 'Follow',
  simReturn: 'Restitution',
  simRate: 'Decay rate',
  simHalf: 'Half-life',
  simTarget: 'Target',
  simBall: 'Position',
  simStop: 'Stop',
  simLaunch: 'Run sample',
}
/**
 * Chinese instructions for the interactive instruments.
 */
export const ZH_INSTRUMENT_MESSAGES = {
  split: '分栏布局',
  splitHint: '拖动两条分隔线，调整文件列表、编辑区和控制台的大小。',
  splitAction: '吸附到常用比例',
  splitTip:
    '拖到可用空间的三分之一、二分之一或三分之二附近，分隔条会自动吸附。',
  splitObserve: '恢复布局',
  splitDetails:
    '双击分隔条可单独恢复该区域的默认比例。窄屏下文件列表会移到编辑区上方。',
  splitKeys:
    '聚焦分隔条后用方向键调整，Home 和 End 移至边界，Enter 复位，Esc 取消拖动。',
  splitFiles: '文件',
  splitEditor: '编辑区',
  splitConsole: '控制台',
  splitMain: '文件区比例',
  splitCode: '编辑区比例',
  dial: '旋钮与仪表盘',
  dialHint: '绕旋钮中心拖动，或长按加减按钮连续微调。',
  dialAction: '跨越零度',
  dialTip:
    '温度和亮度有上下限。角度旋钮可以沿任一方向连续旋转，跨越整圈后仍累计角度。',
  dialObserve: '吸附到刻度',
  dialDetails:
    '开启吸附后，拖动到每隔 30° 的主刻度附近会自动对齐。按钮仍可精细调节。',
  dialKeys: '聚焦旋钮后用方向键或滚轮调整，Home 复位，Esc 取消拖动。',
  dialHeat: '温度',
  dialLight: '亮度',
  dialAngle: '角度',
  dialSnap: '刻度吸附',
  processing: '路径处理实验室',
  processingHint: '绘制任意路径，对比原始轨迹和处理后的节点。',
  processingAction: '调整路径形状',
  processingTip:
    '平滑可减少抖动，简化按容差保留转折点，等距采样沿路径按指定间距取点。',
  processingObserve: '测量路径',
  processingDetails:
    '点击画布查看最近投影点。拖动行程滑块沿路径移动标记。首尾距离在 20 个单位内时显示围成的面积。',
  processingKeys:
    '可用示例按钮加载路径，方向键调整滑块。按住空格键配合方向键绘制，Esc 取消。',
  procSmooth: '平滑',
  procSimple: '简化',
  procSample: '等距采样',
  procGap: '采样间距',
  procError: '简化容差',
  procTravel: '行程',
  procLine: '波形',
  procLoop: '闭合曲线',
  procNodes: '节点',
  procLength: '长度',
  procArea: '面积',
  procCW: '顺时针',
  procCCW: '逆时针',
  procOpen: '开放路径',
  procDirection: '方向',
  sandbox: '物理碰撞与跟随',
  sandboxHint: '拖动后松手抛出小球，切换模式对比运动轨迹。',
  sandboxAction: '比较运动轨迹',
  sandboxTip:
    '碰壁时只有垂直于墙面的速度分量反向。衰减模式用圆环标出预测落点，初速度会限制在画布可见范围内。',
  sandboxObserve: '跟随移动目标',
  sandboxDetails:
    '拖动十字标记。蓝球与固定目标之间的距离每经过一个半衰期减半，橙球需要三倍时间。',
  sandboxKeys:
    '使用按钮运行示例，或按住空格键配合方向键拖动。按 Esc 取消拖动。',
  simBounce: '碰撞反弹',
  simDecay: '自由衰减',
  simFollow: '平滑跟随',
  simReturn: '恢复系数',
  simRate: '衰减率',
  simHalf: '半衰期',
  simTarget: '目标',
  simBall: '位置',
  simStop: '停止',
  simLaunch: '运行示例',
} satisfies typeof EN_INSTRUMENT_MESSAGES
