const playerSelector = '#bilibili-player.mode-webscreen:has(.bpx-player-container[data-screen="web"])'
const fullscreenPlayer = '#bilibili-player .bpx-player-container:is([data-screen="web"], [data-screen="full"])'
const heightProperty = '--bewly-web-fullscreen-height'
const resizeSettleDelay = 160

export function stabilizeWebFullscreen() {
  const root = document.documentElement
  const style = document.createElement('style')
  style.textContent = `
    html ${playerSelector} { height: var(${heightProperty}) !important; }

    ${fullscreenPlayer} .bpx-player-dm-root {
      justify-content: center;
    }
    ${fullscreenPlayer} :is(.bpx-player-dm-switch, .bpx-player-dm-setting) {
      margin-right: 8px !important;
    }
    ${fullscreenPlayer} .bpx-player-video-inputbar {
      box-sizing: border-box;
      flex: 0 1 auto !important;
      width: 550px !important;
      min-width: 0 !important;
      margin-inline: 0 !important;
    }
    ${fullscreenPlayer} .bpx-player-ctrl-time:has(+ .bpx-player-ctrl-viewpoint) {
      margin-right: 0 !important;
    }
    ${fullscreenPlayer} .bpx-player-ctrl-time + .bpx-player-ctrl-viewpoint {
      margin-left: 50px !important;
    }
    ${fullscreenPlayer} .bpx-player-dm-hint,
    ${fullscreenPlayer} .bpx-player-ctrl-viewpoint-text {
      display: none !important;
    }
    ${fullscreenPlayer} .bpx-player-ctrl-viewpoint-content::before {
      content: "章节";
    }
  `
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
