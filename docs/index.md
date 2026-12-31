---
layout: home
hero:
  name: OneTouch
  text: Touch gestures in TypeScript
  tagline: Type-safe, composable multi-touch gestures for the web and mini programs.
  image:
    src: /logo.svg
    alt: OneTouch
  actions:
    - theme: brand
      text: Quick start
      link: /guide/quick-start
    - theme: alt
      text: API reference
      link: /guide/api
    - theme: alt
      text: Playground
      link: /guide/playground
features:
  - title: Track each finger
    details: Keep contact order stable when a platform reorders its touch list or one finger lifts.
  - title: Recognize ten gestures
    details: Handle taps, holds, pans, swipes, pinch, rotation, two-finger pan and continuous transforms.
  - title: Use only the core
    details: Process frames or calculate distances without browser globals, DOM types or framework dependencies.
---

## Select recognizers for a swipe row

The default `createGesture` installs the preset. Use `createManager` with explicit factories to reduce the bundle. Runtime `disable()` keeps the code. With a 9 px move before release, the default 8 px Pan suppresses Tap even if only Tap has a listener. Tap alone accepts up to 10 px. With the same displacement reported only at release, both configurations emit Tap.

[Use the same swipe row on Web and WeChat](guide/quick-start.md)

The [npm release v0.0.1](https://www.npmjs.com/package/one-touch/v/0.0.1) predates these input and binding fixes. Use the workspace build for trials. WeChat device checks on iOS and Android are pending.
