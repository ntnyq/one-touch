---
layout: home
hero:
  name: OneTouch
  text: TypeScript 触控手势库
  tagline: 适用于 Web 和小程序的类型安全、可组合的多点触控手势库。
  image:
    src: /logo.svg
    alt: OneTouch
  actions:
    - theme: brand
      text: 快速开始
      link: /zh/guide/quick-start
    - theme: alt
      text: API 参考
      link: /zh/guide/api
    - theme: alt
      text: Playground
      link: /zh/guide/playground
features:
  - title: 多指跟踪
    details: 平台调整触点数组顺序或部分手指抬起时，仍按触点加入顺序输出坐标。
  - title: 十种内置手势
    details: 支持点击、长按、拖动、滑动、捏合、旋转、双指平移和连续复合变换。
  - title: 按需使用
    details: 单独处理会话帧或计算几何数据，无需浏览器全局对象、DOM 类型或框架依赖。
---

## 按需注册侧滑列表的识别器

`createGesture` 默认安装内置识别器。按需打包时用 `createManager` 显式注册工厂，运行时 `disable()` 仍会保留代码。若抬手前有 9 px 的移动帧，默认 Pan 达到 8 px 阈值，即使只订阅 Tap 也会抑制点击。仅注册 Tap 时容差为 10 px。若位移仅在抬手时上报，两种配置都会触发 Tap。

[在 Web 与微信复用侧滑列表](guide/quick-start.md)

[npm 已发布 v0.0.1](https://www.npmjs.com/package/one-touch/v/0.0.1)。本次输入校验与绑定修复请使用工作区构建产物试用。微信 iOS 和 Android 真机验收待完成。
