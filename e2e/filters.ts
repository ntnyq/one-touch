import { mountGestureFixture } from './mountGestureFixture.ts'

mountGestureFixture(
  'filters',
  140,
  surface => {
    surface.insertAdjacentHTML(
      'afterbegin',
      '<button><span>Ignore me</span></button>',
    )

    return {
      pan: {
        threshold: [12, 8],
      },
      onTap: () => surface.setAttribute('data-state', 'tap'),
      onPanStart: () => surface.setAttribute('data-state', 'drag'),
      onPanCancel: () => surface.setAttribute('data-state', 'cancel'),
      onPanEnd: () => surface.setAttribute('data-state', 'end'),
    }
  },
  {
    ignore: 'button',
    buttons: 3,
    preventContextMenu: true,
    cancelOnLeave: true,
  },
)
