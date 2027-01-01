export function createPanTrace() {
  const positions = [0, -3, -12, -96, -112, -100, -110]

  return positions.map((y, index) => {
    const end = index === positions.length - 1
    const phase = end ? 'touchend' : 'touchmove'
    const contact = {
      identifier: 1,
      clientX: index === 1 ? 4 : 0,
      clientY: 160 + y,
    }

    return {
      type: index === 0 ? 'touchstart' : phase,
      timeStamp: index * 16,
      touches: end ? [] : [contact],
      changedTouches: [contact],
    }
  })
}
