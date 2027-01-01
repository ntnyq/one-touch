import { expect, it, vi } from 'vitest'
import { createMotionComponent } from '../../src/components/motion.ts'

it.each([
  [true, 'dragend'],
  [false, 'transformend'],
] as const)(
  'isolates committed views and rejects stale WXS results (dragOnly=%s)',
  (dragOnly, event) => {
    const component = createMotionComponent(dragOnly, {
      advance: () => undefined,
      sample: plan => plan.from,
    })
    const { methods, lifetimes, pageLifetimes } = component

    function mount() {
      const host = {
        data: structuredClone(component.data),
        setData(patch: Partial<typeof component.data>) {
          Object.assign(this.data, patch)
        },
        triggerEvent: vi.fn<(name: string, detail: object) => void>(),
      }

      lifetimes.attached.call(host)

      return host
    }

    const a = mount()
    const b = mount()
    const view = {
      ...a.data.view,
      x: 40,
    }
    const result = {
      ...view,
      id: a.data.revision,
      cancelled: false,
    }

    methods.commitTransform.call(a, result)
    expect(a.triggerEvent).toHaveBeenCalledExactlyOnceWith(event, {
      ...view,
      cancelled: false,
    })
    expect(a.data.view).toStrictEqual(view)
    expect(b.data.view.x).toBe(0)
    pageLifetimes.hide.call(a)
    expect(a.data.visible).toBe(false)
    pageLifetimes.show.call(a)
    methods.commitTransform.call(a, {
      ...result,
      x: 70,
    })
    expect(a.data.view).toStrictEqual(view)
    expect(a.triggerEvent).toHaveBeenCalledOnce()
    methods.commitTransform.call(a, {
      ...result,
      id: a.data.revision,
      cancelled: true,
    })
    expect(a.triggerEvent).toHaveBeenCalledTimes(2)
    lifetimes.detached.call(b)
    methods.commitTransform.call(b, result)
    expect(b.triggerEvent).not.toHaveBeenCalled()
  },
)
