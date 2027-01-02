# Workspace

Every library under `packages/` is published to npm. Install `one-touch` for the aggregate API or individual packages such as `@one-touch/core`. Each package owns its sources, tests and tsdown configuration. Run tests and builds from the repository root.

## Directory structure

Directory groups organize source files. Import packages by name, such as `@one-touch/core`.

```text
packages/
├── engine/        accessibility, animation, constraints, core, ink, interactions, manager, math, path, physics, plugin, presets, recognizers, scroll, spatial
├── platforms/     dom, miniprogram, wechat
├── integrations/  angular, bindings, react, react-native, react-native-reanimated, solid, svelte, vue
├── tooling/       devtools, test-utils
└── one-touch/
```

| Package                                                           | Responsibility                                             | Direct workspace dependencies                                   | Aggregate entry                   |
| ----------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------- |
| [math](../packages/math.md)                                       | Point, distance, angle, center                             | None                                                            | one-touch/math                    |
| [core](../packages/core.md)                                       | Input normalization, contact tracking, session lifecycle   | math                                                            | one-touch/core                    |
| [plugin](../packages/plugin.md)                                   | Plugin contracts and protocol version                      | core, math (types only)                                         | one-touch/plugin                  |
| [manager](../packages/manager.md)                                 | Registration, dispatch, composition and cleanup            | core, plugin                                                    | one-touch/manager                 |
| [interactions](../packages/interactions.md)                       | Resize, edge scrolling and drop targets                    | constraints, math, physics                                      | one-touch/interactions            |
| [presets](../packages/presets.md)                                 | Interaction presets                                        | core, interactions, manager, math, physics, plugin, recognizers | one-touch/presets                 |
| [recognizers](../packages/recognizers.md)                         | Single-contact gestures, pair gestures and transforms      | core, manager, math, plugin                                     | one-touch/recognizers             |
| [dom](../packages/dom.md)                                         | Pointer capture, Touch Events and cleanup                  | core, interactions                                              | one-touch/dom                     |
| [miniprogram](../packages/miniprogram.md)                         | Touch handlers for components                              | core                                                            | one-touch/miniprogram             |
| [wechat](../packages/wechat.md)                                   | Native WeChat components, Behavior and WXS transforms.     | core, manager, miniprogram, recognizers                         | None                              |
| [animation](../packages/animation.md)                             | Schedule motion samples and control playback.              | None                                                            | one-touch/animation               |
| [constraints](../packages/constraints.md)                         | Combine position, size and snapping constraints.           | math, path, physics                                             | one-touch/constraints             |
| [accessibility](../packages/accessibility.md)                     | Keyboard editing, focus, announcements and reduced motion. | interactions, math                                              | one-touch/accessibility           |
| [scroll](../packages/scroll.md)                                   | Distribute nested scroll deltas and inertia.               | physics                                                         | one-touch/scroll                  |
| [ink](../packages/ink.md)                                         | Generate, hit-test and replay pressure-sensitive strokes.  | math, path                                                      | one-touch/ink                     |
| [spatial](../packages/spatial.md)                                 | Query rectangles by point, area or distance.               | math                                                            | one-touch/spatial                 |
| [path](../packages/path.md)                                       | Polyline geometry and sampling                             | math                                                            | one-touch/path                    |
| [physics](../packages/physics.md)                                 | Bounds, snapping, inertia and springs                      | None                                                            | one-touch/physics                 |
| [devtools](../packages/devtools.md)                               | Recording, replay, debugging and profiling                 | core, manager, plugin                                           | one-touch/devtools                |
| [test-utils](../packages/test-utils.md)                           | Synthetic input and logical time                           | core, manager                                                   | None                              |
| [bindings](../packages/bindings.md)                               | Shared framework bindings                                  | core, dom, manager, miniprogram, plugin, recognizers            | None                              |
| [vue](../packages/vue.md)                                         | Vue composable and directive                               | bindings, dom, manager                                          | one-touch/vue                     |
| [react](../packages/react.md)                                     | React hooks                                                | bindings, dom, manager                                          | one-touch/react                   |
| [react-native](../packages/react-native.md)                       | React Native touch handlers and Hook                       | bindings, core, manager, recognizers                            | one-touch/react-native            |
| [react-native-reanimated](../packages/react-native-reanimated.md) | UI-thread gestures for React Native                        | physics                                                         | one-touch/react-native-reanimated |
| [angular](../packages/angular.md)                                 | Angular reactive gesture bindings                          | bindings, manager                                               | one-touch/angular                 |
| [solid](../packages/solid.md)                                     | SolidJS reactive gesture bindings                          | bindings, manager                                               | one-touch/solid                   |
| [svelte](../packages/svelte.md)                                   | Svelte actions                                             | bindings, dom, manager                                          | one-touch/svelte                  |
| [one-touch](../packages/one-touch.md)                             | Aggregate entry and subpaths                               | All packages except bindings, test-utils and wechat             | one-touch                         |

Scoped packages reference each other using `workspace:*`. During packing, pnpm replaces local source entry points with the compiled exports in `publishConfig` and pins workspace dependencies to the release version. The core never imports a recognizer. Examples use public imports only.

## Dependency boundaries

Import lower layers through workspace package names. Avoid direct references to another package’s source or imports from the aggregate package inside a scoped library. The plugin package defines the protocol, the manager implements arbitration and the recognizers package supplies the preset. The root `createGesture` installs that preset. The `createSession` factory from `one-touch/core` tracks sessions without loading recognizers.

Verify framework compilers and event forwarding in the Taro React, Taro Vue and uni-app examples before introducing a platform adapter. Install `@one-touch/test-utils` separately. The release workflow verifies package versions against the Git tag and publishes in dependency order. The workspace root, documentation and examples stay private.

## Verification

Run `pnpm run release:check` to check source, documentation, archives and examples, with benchmarks and device checks based on risk. See [release checks and device sign-off](release.md) for the version and tag workflow.

Run `pnpm run test:contracts` for the skill examples and bilingual export lists. CI also checks the same API manifest against packed runtime entries and declarations with `pnpm run test:packages`.

### API reference {#api-reference}

Edit the matching files under `docs/api/` and `docs/zh/api/` together. Register new topics in `docs/.vitepress/api.ts`. Follow [createPan()](../api/recognizers-pan.md#create-pan) for the heading, summary, import paths, TypeScript signature, example and source link. Keep the explicit heading ID when changing a title so existing bookmarks still work.

- `pnpm run test:contracts` compares import paths and names with the public snapshots, checks both languages for matching signatures and verifies the [API overview](../guide/api.md#entry-points) anchors.
- `pnpm run typecheck` checks the examples against the packed declarations. Each example must include its own imports.
- `pnpm run docs:build` checks the rendered index against detail headings and verifies links to reference and overview sections.
- `pnpm run test:e2e e2e/apiReference.spec.ts` checks filtering, bookmarks, narrow screens and theme switching.

## Browser tests {#browser-tests}

Run `pnpm run test:e2e` at the repository root. The suite covers the main document. Use unit tests for millisecond timing thresholds.

- Synthetic events reach the target element directly and do not trigger native scrolling. With CDP, the browser determines the target from the coordinates and assigns pointer IDs. When some fingers lift, send Chromium the contacts that just lifted. When the last finger lifts, send an empty list. Verify this behavior after browser upgrades.
- Replacing a DOM node interrupts an active gesture. A synthetic `pagehide` event tests the page's event handler. Verify touch input on physical devices and browser back/forward cache behavior separately.

The tests use the public driver entry point `@one-touch/test-utils/playwright`. The `e2e/fixtures.ts` module is for this repository's tests only. Playwright is a development dependency of the workspace root only.
