/**
 * Instructions shared by the three workshop scenes.
 */
export const EN_WORKSHOP_MESSAGES = {
  nested: 'Nested',
  nestedHint:
    'Pull down on the stops. At the first stop, the sheet follows your finger.',
  nestedAction: 'Reverse without lifting',
  nestedTip:
    'Drag up again. The sheet expands first, then the list takes the remaining movement.',
  nestedObserve: 'Watch the two offsets',
  nestedDetails:
    'Flick down. The list coasts to the top, then the sheet takes the remaining motion. Touch to stop. Compare with inertia off.',
  nestedKeys:
    'Focus the map and hold Space while pressing Up or Down. Esc restores both offsets.',
  stopList: 'Stops',
  stopSheet: 'Harbor line',
  pullDown: 'Pull down',
  pushUp: 'Push up',
  stations: [
    'West Park',
    'Museum',
    'Old Town',
    'Ferry Pier',
    'Riverbank',
    'East Market',
    'Marina',
    'Lighthouse',
  ],
  poster: 'Poster',
  posterHint: 'Drag a layer to align it with the poster or another layer.',
  posterAction: 'Compare snapping modes',
  posterTip:
    'Guides snap edges and centers. Grid snaps the top left corner every 40 units. Free allows precise placement.',
  posterObserve: 'Transform all layers',
  posterDetails:
    'Choose All and drag or scale the composition. Relative positions are preserved. Reset restores the original design.',
  posterKeys:
    'Choose a layer, focus the poster and move it with arrows. Use the plus and minus buttons to scale. Esc cancels a drag.',
  headingLayer: 'Title',
  printLayer: 'Art',
  dateLayer: 'Date',
  allLayers: 'All',
  snapMode: 'Snapping',
  guidesMode: 'Guides',
  gridMode: 'Grid',
  plugin: 'Plugins',
  pluginHint:
    'Drag horizontally. The milestone plugin listens to pan and emits reached once per gesture.',
  pluginAction: 'Change the threshold',
  pluginTip:
    'Run the 180 px sample, then set the threshold above 180 px. Switch off the plugin to see pan working alone.',
  pluginObserve: 'Check dependencies',
  pluginDetails:
    'Swap the order to validate a proposed registration. The subscriber needs pan first. The live manager keeps the working order.',
  pluginKeys:
    'Use the slider and sample button, or focus the track and hold Space while pressing Left or Right.',
  milestoneLabel: 'Milestone',
  samplePlugin: 'Try 180 px',
  limitLabel: 'Threshold',
  eventsLabel: 'Recent callbacks',
  checkOrder: 'Registration check',
  swapOrder: 'Swap order',
  validOrder: 'Valid',
}
/**
 * Chinese interaction instructions.
 */
export const ZH_WORKSHOP_MESSAGES = {
  nested: '嵌套手势',
  nestedHint: '向下拖动站点列表，到达首站后继续拖动即可收起面板。',
  nestedAction: '保持按下并反向拖动',
  nestedTip: '改为向上拖动时，面板先展开，剩余位移再交给列表。',
  nestedObserve: '查看两层位移',
  nestedDetails:
    '快速下拉后松手，列表滑到首站后，面板继续移动。再次按下可中断惯性。关闭惯性可对比松手后的变化。',
  nestedKeys: '聚焦地图，按住空格键并按上下方向键拖动。按 Esc 恢复两层的位置。',
  stopList: '站点列表',
  stopSheet: '滨海线面板',
  pullDown: '下拉',
  pushUp: '上推',
  stations: [
    '西岸公园',
    '博物馆',
    '老街',
    '渡口',
    '滨江步道',
    '东街市集',
    '游艇码头',
    '灯塔',
  ],
  poster: '海报排版',
  posterHint: '拖动图层，与海报边界、中心线或其他图层对齐。',
  posterAction: '对比吸附方式',
  posterTip:
    '参考线按边缘和中心吸附。网格将左上角吸附到间隔为 40 的格点。自由模式可微调位置。',
  posterObserve: '整体变换',
  posterDetails:
    '选择全部后拖动或缩放，各图层保持相对位置。重置可恢复初始版式。',
  posterKeys:
    '选择图层，聚焦海报后用方向键移动。使用加减按钮缩放，按 Esc 取消拖动。',
  headingLayer: '标题',
  printLayer: '图案',
  dateLayer: '日期',
  allLayers: '全部',
  snapMode: '吸附方式',
  guidesMode: '参考线',
  gridMode: '网格',
  plugin: '插件系统',
  pluginHint:
    '横向拖动，milestone 插件订阅 pan 事件，每次手势达到阈值时触发一次 reached。',
  pluginAction: '调整触发阈值',
  pluginTip:
    '先运行 180 px 示例，再把阈值调高到 180 px 以上。关闭距离插件后，可单独观察 pan 事件。',
  pluginObserve: '检查插件依赖',
  pluginDetails:
    '交换顺序可预检另一种注册方案。订阅方依赖先注册的 pan，运行中的管理器保留原有顺序。',
  pluginKeys: '使用滑块和示例按钮，或聚焦轨道后按住空格键并按左右方向键。',
  milestoneLabel: '距离插件',
  samplePlugin: '模拟 180 px',
  limitLabel: '触发阈值',
  eventsLabel: '最近的回调',
  checkOrder: '注册顺序检查',
  swapOrder: '交换顺序',
  validOrder: '检查通过',
} satisfies typeof EN_WORKSHOP_MESSAGES
