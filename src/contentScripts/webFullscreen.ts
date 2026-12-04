const playerSelector = '#bilibili-player.mode-webscreen:has(.bpx-player-container[data-screen="web"])'
const heightProperty = '--bewly-web-fullscreen-height'
const resizeSettleDelay = 160

export function stabilizeWebFullscreen() {
  const root = document.documentElement
  const style = document.createElement('style')
  style.textContent = `html ${playerSelector} { height: var(${heightProperty}) !important; }`
  root.append(style)

  let width = window.innerWidth
  let height: number
  let resizeTimer: number | undefined

  function readHeight() {
    const viewport = window.visualViewport
    return viewport?.scale === 1 ? viewport.height : window.innerHeight
  }

  function updateHeight(nextHeight: number) {
    height = nextHeight
    root.style.setProperty(heightProperty, `${height}px`)
  }

  function onResize() {
    window.clearTimeout(resizeTimer)
    const nextWidth = window.innerWidth
    const nextHeight = readHeight()
    if (nextWidth !== width || !document.querySelector(playerSelector)) {
      width = nextWidth
      updateHeight(nextHeight)
    }
    else if (nextHeight !== height) {
      // 标签页恢复时，宿主可能短暂改变视口高度。等高度稳定后再调整全屏画面。
      resizeTimer = window.setTimeout(() => updateHeight(readHeight()), resizeSettleDelay)
    }
  }

  updateHeight(readHeight())
  window.addEventListener('resize', onResize)
  return () => {
    window.removeEventListener('resize', onResize)
    window.clearTimeout(resizeTimer)
    root.style.removeProperty(heightProperty)
    style.remove()
  }
}
