import { copyFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { build } from 'rolldown'
import { defineConfig } from 'tsdown'
import apiSnapshot from 'tsnapi/rolldown'

/**
 * Register native presets with their local component dependencies.
 * @param dir - Mini program output directory.
 */
function writePresets(dir: string) {
  for (const [name, factory, usingComponents] of [
    [
      'image-preview',
      "require('./gallery.js').createGallery(true)",
      {
        'ot-transform': './transform',
      },
    ],
    ['carousel', "require('./gallery.js').createGallery(false)", {}],
    [
      'bottom-sheet',
      "require('./panels.js').createBottomSheet()",
      {
        'ot-draggable': './draggable',
      },
    ],
    [
      'swipe-cell',
      "require('./panels.js').createSwipeCell()",
      {
        'ot-draggable': './draggable',
      },
    ],
  ] as const) {
    copyFileSync(`src/presets/${name}.wxml`, `${dir}/${name}.wxml`)
    writeFileSync(
      `${dir}/${name}.json`,
      JSON.stringify({
        component: true,
        usingComponents,
      }),
    )
    writeFileSync(`${dir}/${name}.js`, `Component(${factory})\n`)
  }
}

export default defineConfig({
  clean: true,
  dts: true,
  entry: ['src/index.ts'],
  async onSuccess() {
    // WeChat copies the miniprogram directory verbatim. Bundle all dependencies locally.
    const dir = 'dist/miniprogram'

    // Each entry must also load independently in hosts without chunk resolution.
    await Promise.all(
      [
        'index',
        'components/motion',
        'components/coordinator',
        'components/group',
        'presets/gallery',
        'presets/panels',
      ].map(entry =>
        build({
          input: `src/${entry}.ts`,
          output: {
            file: `${dir}/${basename(entry)}.js`,
            format: 'cjs',
          },
          platform: 'neutral',
          transform: {
            target: 'es2018',
          },
        }),
      ),
    )

    writePresets(dir)
    copyFileSync('../miniprogram/transform.wxs', `${dir}/transform.wxs`)

    // The fallback runs the same state transition function in the logic layer.
    copyFileSync('../miniprogram/transform.wxs', `${dir}/engine.js`)

    copyFileSync(
      'src/components/coordinator.wxml',
      `${dir}/scroll-coordinator.wxml`,
    )
    writeFileSync(`${dir}/scroll-coordinator.json`, '{"component":true}\n')
    writeFileSync(
      `${dir}/scroll-coordinator.js`,
      "Component(require('./coordinator.js').createCoordinator())\n",
    )

    writeFileSync(`${dir}/gesture-group.json`, '{"component":true}\n')
    writeFileSync(`${dir}/gesture-group.wxml`, '<view><slot /></view>\n')
    writeFileSync(
      `${dir}/gesture-group.js`,
      "Component(require('./group.js').createGestureGroup(require('./engine.js')))\n",
    )

    for (const name of ['gesture', 'draggable', 'transform']) {
      const gesture = name === 'gesture'

      copyFileSync(
        gesture ? 'src/components/gesture.wxml' : 'src/components/motion.wxml',
        `${dir}/${name}.wxml`,
      )
      writeFileSync(`${dir}/${name}.json`, '{"component":true}\n')
      writeFileSync(
        `${dir}/${name}.js`,
        gesture
          ? "Component({behaviors:[Behavior(require('./index.js').createGestureBehavior())]})\n"
          : `Component(require('./motion.js').createMotionComponent(${name === 'draggable'}, require('./engine.js'), typeof wx === 'undefined' ? undefined : wx.worklet))\n`,
      )
    }
  },
  platform: 'neutral',
  plugins: [
    apiSnapshot({
      omitArgumentNames: false,
      transformSnapshot: ({ content }) => `// @ts-nocheck\n${content}`,
      typeWidening: false,
    }),
  ],
})
