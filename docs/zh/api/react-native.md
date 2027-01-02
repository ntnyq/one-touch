---
outline: 2
pageClass: api-detail
---

# React Native {#overview}

## createNativeTouchHandlers() {#create-native-touch-handlers}

将 `View` 的触摸属性转发给已有会话。

- **导入** `one-touch/react-native`、`@one-touch/react-native`

- **类型**

  ```ts
  function createNativeTouchHandlers<TRaw>(gesture: GestureInstance<TRaw>): {
    onTouchStart: (
      event: TRaw & NativeTouchEvent,
    ) => GestureFrame<TRaw> | undefined
    onTouchMove: (
      event: TRaw & NativeTouchEvent,
    ) => GestureFrame<TRaw> | undefined
    onTouchEnd: (
      event: TRaw & NativeTouchEvent,
    ) => GestureFrame<TRaw> | undefined
    onTouchCancel: (
      event: TRaw & NativeTouchEvent,
    ) => GestureFrame<TRaw> | undefined
  }
  ```

- **参数**

  - `gesture` 调用方管理的手势会话。

- **返回值**

  返回可传给 `View` 的事件属性，保留宿主的响应者分配机制。

- **示例**

  ```ts
  import { createGesture } from 'one-touch'
  import { createNativeTouchHandlers } from 'one-touch/react-native'
  const gesture = createGesture()
  const handlers = createNativeTouchHandlers(gesture)
  gesture.destroy()
  ```

- **相关链接**

  [NativeTouchEvent](./react-native.md#native-touch-event) · [GestureFrame](./core.md#gesture-frame) · [包文档](../packages/react-native.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native/src/handlers.ts)

## useNativeGesture() {#use-native-gesture}

在已挂载的 React Native `View` 上管理预设和附加插件。

- **导入** `one-touch/react-native`、`@one-touch/react-native`

- **类型**

  ```ts
  function useNativeGesture<
    const TPlugins extends readonly PluginRegistration[] = readonly [],
    const TOnly extends NonNullable<GestureOptions['only']> = NonNullable<
      GestureOptions['only']
    >,
  >(
    options?: GestureOptions<NativeTouchEvent, TPlugins, TOnly>,
  ): {
    gesture: GestureBinding<NativeTouchEvent, TPlugins, true, TOnly>['gesture']
    handlers: ReturnType<typeof createNativeTouchHandlers<NativeTouchEvent>>
  }
  ```

- **参数**

  - `options` 识别器配置和当前回调。

- **返回值**

  返回稳定的触摸属性和会话控制接口，卸载时自动释放。

  通过 `only: ['pan', 'tap']` 选择内置识别器。省略 `only` 时安装全部九个，传入 `[]` 时仅安装追加的插件。选择 `tap` 即可监听单击和双击。名称顺序不影响派发顺序。 替换为相同名称集合会保留活动会话和定时器。增删名称会重建管理器。使用内联数组或 `as const` 保留事件和配置的类型推导。

- **示例**

  ```ts
  import { useNativeGesture } from 'one-touch/react-native'
  function useSurface() {
    return useNativeGesture({ onTap: frame => console.log(frame.center) })
      .handlers
  }
  ```

- **相关链接**

  [PluginRegistration](./registrations.md#plugin-registration) · [NativeTouchEvent](./react-native.md#native-touch-event) · [包文档](../packages/react-native.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native/src/core.ts)

## NativeTouchEvent {#native-touch-event}

描述 React Native 响应者事件中的触摸数据。

- **导入** `one-touch/react-native`、`@one-touch/react-native`

- **类型**

  ```ts
  interface NativeTouchEvent {
    readonly nativeEvent: {
      readonly timestamp: number
      readonly touches: readonly NativeContact[]
      readonly changedTouches: readonly NativeContact[]
    }
  }
  ```

- **详细信息**

  通过 `nativeEvent` 读取触点和时间信息。

- **成员**

  - `nativeEvent` 原生事件中的触点与时间信息。

- **示例**

  ```ts
  import type { NativeTouchEvent } from 'one-touch/react-native'

  type Payload = NativeTouchEvent['nativeEvent']
  ```

- **相关链接**

  [包文档](../packages/react-native.md) · [源码](https://github.com/ntnyq/one-touch/blob/main/packages/integrations/react-native/src/handlers.ts)
