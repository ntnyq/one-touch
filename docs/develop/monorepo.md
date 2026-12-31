# Workspace

Every library under `packages/` is published to npm. Install `one-touch` for the aggregate API or individual packages such as `@one-touch/core`. Each package owns its sources, tests and tsdown configuration. Run tests and builds from the repository root.

## Directory structure

Directory groups organize source files. Import packages by name, such as `@one-touch/core`.

```text
packages/
├── engine/        core, manager, math, physics, plugin, recognizers
├── platforms/     dom, miniprogram
├── integrations/  bindings, react, vue
├── tooling/       devtools, test-utils
└── one-touch/
```

| Package     | Responsibility                                           | Direct workspace dependencies                                                             | Aggregate entry       |
| ----------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------- |
| math        | Point, distance, angle, center                           | None                                                                                      | one-touch/math        |
| core        | Input normalization, contact tracking, session lifecycle | math                                                                                      | one-touch/core        |
| plugin      | Plugin contracts and protocol version                    | core, math (types only)                                                                   | one-touch/plugin      |
| manager     | Registration, dispatch, composition and cleanup          | core, plugin                                                                              | one-touch/manager     |
| recognizers | Single-contact gestures, pair gestures and transforms    | core, math, plugin, manager                                                               | one-touch/recognizers |
| dom         | Pointer capture, Touch Events and cleanup                | core                                                                                      | one-touch/dom         |
| miniprogram | Touch handlers for components                            | core                                                                                      | one-touch/miniprogram |
| physics     | Bounds, snapping, inertia and springs                    | None                                                                                      | one-touch/physics     |
| devtools    | Recording, playback and debugging                        | core, manager                                                                             | one-touch/devtools    |
| test-utils  | Synthetic input and logical time                         | core, manager                                                                             | None                  |
| bindings    | Shared framework bindings                                | core, dom, manager, miniprogram, plugin, recognizers                                      | None                  |
| vue         | Vue composable and directive                             | bindings, dom, manager                                                                    | one-touch/vue         |
| react       | React hooks                                              | bindings, dom, manager                                                                    | one-touch/react       |
| one-touch   | Aggregate entry and subpaths                             | core, math, plugin, manager, recognizers, dom, miniprogram, vue, react, devtools, physics | one-touch             |

Scoped packages reference each other using `workspace:*`. During packing, pnpm replaces local source entry points with the compiled exports in `publishConfig` and pins workspace dependencies to the release version. The core never imports a recognizer. Examples use public imports only.

## Dependency boundaries

Import lower layers through workspace package names. Avoid direct references to another package’s source or imports from the aggregate package inside a scoped library. The plugin package defines the protocol, the manager implements arbitration and the recognizers package supplies the preset. The root `createGesture` installs that preset. The `one-touch/core` factory tracks sessions without loading recognizers.

Verify framework compilers and event forwarding in the Taro React, Taro Vue and uni-app examples before introducing a platform adapter. Install `@one-touch/test-utils` separately. The release workflow verifies package versions against the Git tag and publishes in dependency order. The workspace root, documentation and examples stay private.

## Verification

Run `pnpm run release:check` to check source, documentation, archives, examples and device records for both platforms. See [release checks and device sign-off](release.md) for the version and tag workflow.

Run `pnpm run test:contracts` for the skill examples and bilingual export lists. CI also checks the same API manifest against packed runtime entries and declarations with `pnpm run test:packages`.

## Browser tests {#browser-tests}

Run `pnpm run test:e2e` at the repository root. The suite covers the main document. Use unit tests for millisecond timing thresholds.

- Synthetic events reach the target element directly and do not trigger native scrolling. With CDP, the browser determines the target from the coordinates and assigns pointer IDs. When some fingers lift, send Chromium the contacts that just lifted. When the last finger lifts, send an empty list. Verify this behavior after browser upgrades.
- Replacing a DOM node interrupts an active gesture. A synthetic `pagehide` event tests the page's event handler. Verify touch input on physical devices and browser back/forward cache behavior separately.

The tests use the public driver entry point `@one-touch/test-utils/playwright`. The `e2e/fixtures.ts` module is for this repository's tests only. Playwright is a development dependency of the workspace root only.
