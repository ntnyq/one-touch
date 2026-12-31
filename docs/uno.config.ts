import {
  defineConfig,
  presetIcons,
  presetWind3,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss'

export default defineConfig({
  // Markdown prose can match the default theme’s container class.
  blocklist: ['container'],
  // Skip VitePress theme internals so its layout classes do not generate utilities.
  content: {
    pipeline: {
      exclude: [/node_modules/],
      include: [/\.(vue|md)($|\?)/, /\/playground\/constants\/scenes\.ts$/],
    },
  },
  presets: [
    presetWind3(),
    presetIcons({
      autoInstall: true,
      extraProperties: {},
      scale: 1.2,
    }),
  ],

  transformers: [transformerDirectives(), transformerVariantGroup()],
})
