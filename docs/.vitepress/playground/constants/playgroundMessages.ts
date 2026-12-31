/**
 * @file I18n messages
 */

/**
 * English labels and formatter signatures shared by every locale.
 */
const EN_MESSAGES = {
  playground: 'Playground',
  preview: 'Image preview',
  carousel: 'Carousel',
  drawer: 'Drawer',
  swipe: 'Swipe to delete',
  previewHint:
    'Double-tap or pinch to zoom. Drag to explore the enlarged image.',
  carouselHint:
    'Drag left or right to browse. A short, quick flick also changes slides.',
  drawerHint: 'Pull the handle up for details. Drag down to collapse.',
  swipeHint: 'Swipe a row left to reveal Delete. Swipe right to close it.',
  previewDetails:
    'onTransform updates scale and translation incrementally from 1× to 4×. Double-tap to zoom around the contact, then double-tap again to reset.',
  carouselDetails:
    'pan.axis is x and touch-action is pan-y to keep vertical page scrolling. Each drag moves at most one slide and stops at either end.',
  drawerDetails:
    'The handle captures vertical drags and lets the browser scroll horizontally and zoom. onPanCancel restores the previous state. The button also opens and closes the drawer.',
  swipeDetails:
    'Each row handles horizontal drags independently. Only one row stays open. Deletions are local and switching scenes restores the list.',
  lake: 'Alpine lake',
  coast: 'Sunset beacon',
  night: 'Northern lights',
  reset: 'Reset',
  examples: 'Examples',
  howItWorks: 'How it works',
  snap: 'Move at least a third of the distance or release at 0.5 px/ms or faster in the same direction. Cancellation restores the starting position.',
  recognizers: 'Recognizer options',
  dom: 'Browser binding',
  close: 'Close',
  open: 'Open',
  description:
    'Aurora over a snowy valley with warm light in the cabin windows.',
  saved: 'Saved',
  undo: 'Undo delete',
  empty: 'No saved images. Undo a deletion or reset.',
  zoomOut: 'Zoom out',
  zoomIn: 'Zoom in',
  previous: 'Previous',
  next: 'Next',
  remove: 'Delete',
  invalid: 'Check the recording format and trace length.',
  inspector: 'Trace inspector',
  instructions:
    'Paste recording JSON or results from another build. Leave blank for the sample.',
  load: 'Load',
  exportJson: 'Export JSON',
  saveTest: 'Save Vitest',
  paths: 'Contact paths',
  back: 'Back',
  frame: 'Frame',
  nextFrame: 'Next',
  policy: 'Recognizers, composition and custom plugin',
  rule: 'Rule',
  first: 'First',
  second: 'Second',
  travel:
    'Enable travel to emit once when one finger reaches the selected distance along the chosen axis.',
  legacy: 'Legacy reference compares names and times only.',
  current: 'Current',
  reference: 'Reference',
  disabled: 'Disabled',
  recording: 'Recording JSON',
  identical: 'Identical events',
  actions: (title: string) => `Actions for ${title}`,
  difference: (frame: number) => `First difference at frame ${frame}`,
}

/**
 * Simplified Chinese labels for the same controls and scenes.
 */
const ZH_MESSAGES = {
  playground: '交互示例',
  preview: '图片预览',
  carousel: '轮播',
  drawer: '抽屉',
  swipe: '滑动删除',
  previewHint: '双击或双指捏合缩放，放大后拖动图片。',
  carouselHint: '左右拖动切换图片，短距离快速滑动也能翻页。',
  drawerHint: '向上拖动底部把手展开详情，向下拖动收起。',
  swipeHint: '向左滑动一行，点击删除。向右滑动可收回按钮。',
  previewDetails:
    'onTransform 按变化量更新缩放和平移，缩放范围为 1 到 4 倍。双击以触点为中心放大，再次双击复原。',
  carouselDetails:
    'pan.axis 设为 x，touch-action 设为 pan-y，保留页面纵向滚动。每次最多翻一页，首尾停止。',
  drawerDetails:
    '把手接管纵向拖动，保留浏览器横向滚动和双指缩放。onPanCancel 会恢复拖动前的状态，点击按钮也可展开或收起。',
  swipeDetails:
    '每行独立绑定横向拖动，同时只展开一行。删除只影响当前示例，切换场景会重置列表。',
  lake: '雪山湖畔',
  coast: '落日灯塔',
  night: '极光小屋',
  reset: '重置',
  examples: '交互示例',
  howItWorks: '实现说明',
  snap: '拖动达到行程的三分之一，或沿拖动方向以至少 0.5 px/ms 的速度松手，即可切换。取消时回到原位置。',
  recognizers: '识别器配置',
  dom: '浏览器绑定',
  close: '收起',
  open: '展开',
  description: '雪夜里，极光照亮山谷，小屋的窗户透出暖光。',
  saved: '收藏',
  undo: '撤销删除',
  empty: '收藏已清空，可撤销删除或重置。',
  zoomOut: '缩小',
  zoomIn: '放大',
  previous: '上一张',
  next: '下一张',
  remove: '删除',
  invalid: '录制或对比文件无效，请检查格式和轨迹长度。',
  inspector: '轨迹调试',
  instructions: '粘贴录制 JSON 或其他版本导出的结果，留空可载入示例。',
  load: '载入',
  exportJson: '导出结果',
  saveTest: '生成测试',
  paths: '触点轨迹',
  back: '上一帧',
  frame: '帧',
  nextFrame: '下一帧',
  policy: '识别器、组合规则与自定义插件',
  rule: '组合规则',
  first: '第一项',
  second: '第二项',
  travel: '启用 travel 后，单指沿指定轴首次达到阈值时触发一次。',
  legacy: '旧版记录仅比较事件名与时间。',
  current: '当前',
  reference: '基准',
  disabled: '已停用',
  recording: '录制 JSON',
  identical: '事件一致',
  actions: (title: string) => `操作 ${title}`,
  difference: (frame: number) => `首个差异在第 ${frame} 帧`,
} satisfies typeof EN_MESSAGES

/**
 * Translations keyed by the VitePress locale index.
 */
export const PLAYGROUND_MESSAGES = {
  root: EN_MESSAGES,
  zh: ZH_MESSAGES,
}
