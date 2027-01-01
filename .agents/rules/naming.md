# Naming and renaming

Apply these guidelines to package source files, examples, documentation tooling, benchmarks, test fixtures and scripts. Check that callers can tell what an operation acts on, what it returns and which side effects it has. Keep short names when the receiver makes the context clear, as in `driver.press()` and `driver.release()`.

Use camelCase for files and functions (`longPress.ts`, `createPress`) and PascalCase for types (`GestureFrame`).

## Functions and callbacks

- Start with a verb and include the object when callers need it. For example, rename `runGenerated` to `runGeneratedGestureTests` and the `drive` fixture to `createGestureDriver` to clarify their purpose across modules.
- Use `createTriangleRenderer` for construction, `bindContextEvents` for listener registration and `mountWebglDemo` for mounting the entire example. Name paired lifecycle operations consistently, as in `startInertia` and `stopInertia`.
- Use `get` to access an existing value, `read` to read a file or live state and `find` for a search that can miss. Examples include `getTransformPivot`, `readJsonRecord` and `findRetainedTouch`.
- Distinguish parsing, mapping, computation and formatting, as in `parseDeviceRuns`, `mapGestureInput`, `computeArchiveSha256` and `formatP95LatencyUs`. Include units, coordinate spaces or formats when they could be confused, as in `measureGzipBytes`, `projectTouchToPlot` and `exportSeriesJsonl`.
- Name predicates after the condition that makes them true, as in `isPointInTriangle`, `hasGestureFactory` and `shouldAnimateRelease`. Use names such as `getSampleError` for functions that return a reason and `assertRecord` for assertions that throw on failure.
- Name handlers after the events they receive and operations after their effects, as in `handleContextRestored` and `refreshCanvasMapping`. Distinguish applying a delta from setting a final value, as in `applyTransformDelta` and `commitTrackIndex`.

## Rename checks

Trace definitions, callers, re-exports and tests. Check Vue templates, destructured Playwright fixtures, dynamic imports and generated test source. Preserve external protocol fields, platform callback names and published import paths. When public names or declarations change, follow the [package export guidelines](exports.md) to check compatibility and documentation.
