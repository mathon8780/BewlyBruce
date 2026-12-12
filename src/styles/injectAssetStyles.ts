import browser from 'webextension-polyfill'

import { injectCSS } from '~/utils/main'

injectCSS(`
  :root, :host {
    --bew-broken-image: url(${browser.runtime.getURL('/assets/broken-image.png')});
  }
`)
