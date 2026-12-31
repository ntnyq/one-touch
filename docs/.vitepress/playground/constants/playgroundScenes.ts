/**
 * Scene labels and icons in display order.
 */
export const PLAYGROUND_SCENES = [
  {
    key: 'preview',
    icon: 'i-lucide-image',
  },
  {
    key: 'carousel',
    icon: 'i-lucide-gallery-horizontal',
  },
  {
    key: 'drawer',
    icon: 'i-lucide-panel-bottom',
  },
  {
    key: 'swipe',
    icon: 'i-lucide-trash-2',
  },
] as const

/**
 * Artwork filenames and translation keys in carousel order.
 */
export const GALLERY_IMAGE_NAMES = ['lake', 'coast', 'night'] as const
/**
 * Palette displayed in the expanded drawer.
 */
export const DRAWER_COLORS = [
  '#131946',
  '#566ecc',
  '#7dfae1',
  '#c3e3f7',
  '#ffcf80',
] as const
/**
 * Drawer travel in CSS pixels, excluding the visible handle.
 */
export const DRAWER_HEIGHT = 152
/**
 * Width of the delete action in CSS pixels.
 */
export const DELETE_ACTION_WIDTH = 88
