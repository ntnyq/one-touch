# Refactoring and performance

## Module responsibilities

- Organize recognizers by gesture behavior in `packages/engine/recognizers/src/gestures/`. Move contact tracking, threshold validation, geometry and velocity calculations into the corresponding `shared/` modules when multiple recognizers follow the same rules. Keep session state and timers local to each recognizer instance.
- Coordinate DOM bindings in `core.ts`. Use `filter.ts` for input filtering, `touch.ts` for touch event conversion, `policy.ts` for browser default actions and `listeners.ts` for listener management. Handle host lifecycle events in framework adapters and reuse the applicable controller logic from `@one-touch/bindings`.
- In examples, separate gesture state updates, coordinate conversion, rendering and cleanup. Share binding and teardown logic across renderers. Let each renderer handle canvas scaling and local coordinate conversion. Test coordinate mapping with nonzero offsets and scale factors other than one.
- In release scripts, separate command-line handling and file I/O from parsing, comparison and aggregation. Treat external JSON as `unknown` and validate its structure before checking domain fields. Share sample factories across tests, override one field at a time to create invalid inputs and assert expected results independently.

## Input processing and lifecycle

- Resolve [defaults](constants.md) and validate fixed options when creating or installing a recognizer. Check only input-dependent conditions on each frame. Allow positive infinity for thresholds that support an unbounded range. Require finite, nonnegative timer delays. Test exact boundaries, reversed ranges and invalid numbers.
- On re-render, rebind only when binding options change. Keep a separate snapshot of browser options, compare `pointerTypes` element by element and update gesture callbacks independently. When adding an option, check how the controller stores, compares and forwards it. Verify that active gestures continue across updates with equivalent options.
- Register cleanup when adding listeners, starting subscriptions or scheduling animations. Cover partial setup failures, cancellation, target replacement and unmounting. Destroy gesture instances owned by the module even when unbinding throws. Add regression tests that verify old callbacks stop firing after cleanup and the next input works as expected.
- Measure performance before and after each optimization using the same environment, input sequence and sampling conditions. Report both measurements with units. Distinguish input processing time, callback latency percentiles and compressed bundle size. Use `compareDeviceLogs` to check that device runs are comparable.

## Directory organization

- Keep small directories flat. Use 10 direct files as a rough guide, review responsibilities above 12, and prefer grouping above 15 when several responsibilities are present. These counts are guidelines. Public entry points, generated files and snapshots are exempt.
- Group files that change together by feature. Keep related templates beside their implementations. Avoid repeating the directory name in file names when the shorter name is clear. Usually keep subdirectories within two levels below `src/`.
- Keep named public re-exports in the package's `src/index.ts`. Import internal modules directly without adding an `index.ts` for each directory.
- Group tests by the behavior they cover, following source directories where useful. Keep shared fixtures at the nearest common level. Preserve test discovery and update scripts, build entries, asset globs and relative paths when moving files.
