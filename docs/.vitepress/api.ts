/**
 * Shared topic order and localized titles for the API sidebar and index.
 */
export const apiGroups = [
  {
    en: 'Core API',
    zh: '核心 API',
    pages: [
      {
        path: 'basic',
        en: 'Basic gestures',
        zh: '基础手势',
      },
      {
        path: 'core',
        en: 'Input & sessions',
        zh: '输入与会话',
      },
      {
        path: 'manager',
        en: 'Gesture management',
        zh: '手势管理',
      },
      {
        path: 'composition',
        en: 'Composition rules',
        zh: '组合规则',
      },
      {
        path: 'registrations',
        en: 'Plugin registration',
        zh: '插件注册',
      },
    ],
  },
  {
    en: 'Recognizers',
    zh: '手势识别器',
    pages: [
      {
        path: 'recognizers-press',
        en: 'Tap & press',
        zh: '点击与长按',
      },
      {
        path: 'recognizers-pan',
        en: 'Pan & swipe',
        zh: '拖动与滑动',
      },
      {
        path: 'recognizers-transform',
        en: 'Two-finger gestures & transforms',
        zh: '双指手势与复合变换',
      },
      {
        path: 'recognizers-multiple',
        en: 'Multi-touch gestures',
        zh: '多指手势',
      },
      {
        path: 'recognizers-path',
        en: 'Path recognition',
        zh: '轨迹识别',
      },
      {
        path: 'motion-events',
        en: 'Motion events',
        zh: '运动事件',
      },
    ],
  },
  {
    en: 'Plugins',
    zh: '插件系统',
    pages: [
      {
        path: 'plugin',
        en: 'Plugin definitions',
        zh: '插件定义',
      },
      {
        path: 'plugin-context',
        en: 'Lifecycle & callbacks',
        zh: '生命周期与回调',
      },
      {
        path: 'plugin-registry',
        en: 'Type registries',
        zh: '类型注册表',
      },
      {
        path: 'plugin-options',
        en: 'Recognizer options',
        zh: '识别器选项',
      },
    ],
  },
  {
    en: 'Platforms',
    zh: '平台适配',
    pages: [
      {
        path: 'dom',
        en: 'Browser input',
        zh: '浏览器输入',
      },
      {
        path: 'dom-types',
        en: 'DOM targets & samples',
        zh: '元素与输入样本',
      },
      {
        path: 'miniprogram',
        en: 'Mini programs & games',
        zh: '小程序与小游戏',
      },
      {
        path: 'wechat',
        en: 'WeChat components',
        zh: '微信原生组件',
      },
      {
        path: 'wechat-motion',
        en: 'WeChat motion',
        zh: '微信组件运动',
      },
      {
        path: 'wechat-replay',
        en: 'WeChat replay',
        zh: '微信组件回放',
      },
    ],
  },
  {
    en: 'Frameworks',
    zh: '框架集成',
    pages: [
      {
        path: 'vue',
        en: 'Vue',
        zh: 'Vue',
      },
      {
        path: 'react',
        en: 'React',
        zh: 'React',
      },
      {
        path: 'solid',
        en: 'Solid',
        zh: 'Solid',
      },
      {
        path: 'svelte',
        en: 'Svelte',
        zh: 'Svelte',
      },
      {
        path: 'angular',
        en: 'Angular',
        zh: 'Angular',
      },
      {
        path: 'bindings',
        en: 'Shared bindings',
        zh: '共享绑定',
      },
      {
        path: 'react-native',
        en: 'React Native',
        zh: 'React Native',
      },
      {
        path: 'react-native-reanimated',
        en: 'Reanimated',
        zh: 'Reanimated',
      },
    ],
  },
  {
    en: 'Interactions',
    zh: '交互控制',
    pages: [
      {
        path: 'movement',
        en: 'Move, resize & rotate',
        zh: '移动、缩放与旋转',
      },
      {
        path: 'selection',
        en: 'Selection & alignment',
        zh: '选择与对齐',
      },
      {
        path: 'sorting',
        en: 'Sorting & drop targets',
        zh: '排序与放置',
      },
      {
        path: 'controls',
        en: 'Sliders & joysticks',
        zh: '滑块与摇杆',
      },
      {
        path: 'edge-scroll',
        en: 'Edge scrolling',
        zh: '边缘滚动',
      },
      {
        path: 'scroll',
        en: 'Nested scrolling',
        zh: '嵌套滚动',
      },
      {
        path: 'constraints',
        en: 'Position & size constraints',
        zh: '位置与尺寸约束',
      },
      {
        path: 'snapping',
        en: 'Snapping',
        zh: '吸附',
      },
      {
        path: 'accessibility',
        en: 'Keyboard & accessibility',
        zh: '键盘与无障碍',
      },
    ],
  },
  {
    en: 'Animation & physics',
    zh: '动画与物理',
    pages: [
      {
        path: 'animation',
        en: 'Timelines',
        zh: '时间线',
      },
      {
        path: 'playback',
        en: 'Playback controls',
        zh: '播放控制',
      },
      {
        path: 'physics',
        en: 'Inertia & friction',
        zh: '惯性与摩擦',
      },
      {
        path: 'spring',
        en: 'Springs & interpolation',
        zh: '弹簧与插值',
      },
      {
        path: 'viewport',
        en: 'Viewport & boundaries',
        zh: '视口与边界',
      },
    ],
  },
  {
    en: 'Math & geometry',
    zh: '数学与几何',
    pages: [
      {
        path: 'math-geometry',
        en: 'Geometry',
        zh: '几何计算',
      },
      {
        path: 'math-rect',
        en: 'Rectangles',
        zh: '矩形',
      },
      {
        path: 'math-matrix',
        en: 'Affine transforms',
        zh: '仿射变换',
      },
      {
        path: 'math-vector',
        en: 'Vectors',
        zh: '向量',
      },
      {
        path: 'math-scalar',
        en: 'Interpolation & angles',
        zh: '插值与角度',
      },
      {
        path: 'path',
        en: 'Paths',
        zh: '路径',
      },
      {
        path: 'ink',
        en: 'Digital ink',
        zh: '笔迹',
      },
      {
        path: 'spatial',
        en: 'Spatial index',
        zh: '空间索引',
      },
    ],
  },
  {
    en: 'Presets',
    zh: '场景预设',
    pages: [
      {
        path: 'presets-media',
        en: 'Images & canvas',
        zh: '图片与画布',
      },
      {
        path: 'presets-layout',
        en: 'Carousel & panels',
        zh: '轮播与面板',
      },
      {
        path: 'presets-sort',
        en: 'Sorting & boards',
        zh: '排序与看板',
      },
    ],
  },
  {
    en: 'Developer tools',
    zh: '开发工具',
    pages: [
      {
        path: 'devtools',
        en: 'Recording & replay',
        zh: '录制与回放',
      },
      {
        path: 'debugging',
        en: 'Debugging & profiling',
        zh: '调试与性能分析',
      },
      {
        path: 'test-utils',
        en: 'Test drivers',
        zh: '测试驱动器',
      },
      {
        path: 'test-platforms',
        en: 'Platform testing',
        zh: '平台测试',
      },
    ],
  },
]
