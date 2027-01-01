import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'

/**
 * Shared shadcn-vue button styles using the active VitePress palette.
 */
export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg transition-colors disabled:cursor-default disabled:opacity-45',
  {
    variants: {
      variant: {
        ghost: 'enabled:hover:bg-[var(--vp-c-brand-soft)]',
        outline: 'border border-solid border-input bg-background',
      },
      size: {
        default: 'min-h-11 min-w-11',
        icon: 'size-9',
      },
    },
    defaultVariants: {
      variant: 'ghost',
      size: 'default',
    },
  },
)
export type ButtonVariants = VariantProps<typeof buttonVariants>
