export const commentSectionSelector = '#commentapp, #commentApp, #comment-module, bili-comments, .bb-comment, .comment-bilibili-fold'

const rootSelector
  = '.root-reply-container, .bb-comment .comment-list > .list-item > .con, .comment-bilibili-fold .comment-list > .list-item > .con, bili-comment-renderer'
const repliesSelector = '#replies, bili-comment-replies-renderer, .sub-reply-container, .sub-reply-list, .sub-reply-item, .reply-box'
const pinnedBadgeSelector = '#top:not([hidden])'

function bodyText(element: Element): string {
  if (element.matches('style, script'))
    return ''
  let text = ''
  for (const node of Array.from(element.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE)
      text += node.textContent || ''
    else if (node instanceof Element && !node.matches('style, script'))
      text += bodyText(node)
  }
  if (element.shadowRoot)
    text += Array.from(element.shadowRoot.children).map(bodyText).join('')
  return text
}

function getThread(element: HTMLElement): HTMLElement | null {
  const root = element.getRootNode()
  if (root instanceof ShadowRoot && root.host.matches('bili-comment-thread-renderer'))
    return root.host as HTMLElement
  return element.closest<HTMLElement>('.list-item, .reply-item')
}

function isPinnedUploaderComment(comment: HTMLElement) {
  const shadow = comment.shadowRoot
  if (shadow) {
    const author = shadow.querySelector('bili-comment-user-info')?.shadowRoot
    return !!shadow.querySelector(pinnedBadgeSelector) && !!author?.querySelector('#user-up')
  }
  return !!comment.querySelector('.top-icon, .stick')
    && !!comment.querySelector(':is(.user, .user-info) :is(.up-icon, .up-icon-svg)')
}

function isCommentReady(comment: HTMLElement) {
  if (!comment.matches('bili-comment-renderer'))
    return true
  const shadow = comment.shadowRoot
  if (!shadow?.querySelector('#content'))
    return false
  const author = shadow.querySelector('bili-comment-user-info')
  return !shadow.querySelector(pinnedBadgeSelector) || !author || !!author.shadowRoot?.querySelector('#info')
}

function getLoadedComments(section: HTMLElement): HTMLElement[] | null {
  const host = section.matches('bili-comments') ? section : section.querySelector('bili-comments')
  if (!host) {
    const comments = [...section.querySelectorAll<HTMLElement>(rootSelector)]
    return comments.length || section.querySelector('.no-reply, .no-comment') ? comments : null
  }

  const shadow = host.shadowRoot
  if (!shadow || shadow.querySelector('#spinner-container'))
    return null
  const threads = shadow.querySelectorAll('bili-comment-thread-renderer')
  const comments: HTMLElement[] = []
  for (const thread of threads) {
    const comment = thread.shadowRoot?.querySelector<HTMLElement>('bili-comment-renderer')
    if (!comment || !isCommentReady(comment))
      return null
    comments.push(comment)
  }
  return comments.length || shadow.querySelector('#feed, #continuations, #end') ? comments : null
}

export function startCommentFilter({ blockAtComments = true, onlyShowPinnedUploaderComments = false } = {}) {
  const hostsSelector = `bili-comments, bili-comment-thread-renderer, bili-comment-renderer${blockAtComments ? ', bili-rich-text' : ''}${onlyShowPinnedUploaderComments ? ', bili-comment-user-info' : ''}`
  const hidden = new Map<HTMLElement, { value: string, priority: string }>()
  const observers = new Map<Element | ShadowRoot, MutationObserver>()
  const pending = new Set<ShadowRoot | Element>()
  const waiting = new Set<Element>()
  const sections = new Set<HTMLElement>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let queued = false
  let stopped = false

  function restore(element: HTMLElement) {
    const previous = hidden.get(element)
    if (!previous)
      return
    if (previous.value)
      element.style.setProperty('display', previous.value, previous.priority)
    else element.style.removeProperty('display')
    hidden.delete(element)
  }

  function setHidden(element: HTMLElement, hide: boolean) {
    if (!hide) {
      restore(element)
      return
    }
    if (!hidden.has(element)) {
      hidden.set(element, {
        value: element.style.getPropertyValue('display'),
        priority: element.style.getPropertyPriority('display'),
      })
      element.style.setProperty('display', 'none', 'important')
    }
  }

  function commentRoot(element: Element): Element | null {
    const comment = element.closest(rootSelector)
    if (comment)
      return comment
    const thread = onlyShowPinnedUploaderComments && element.closest('bili-comment-thread-renderer, .comment-list > .list-item, .reply-list > .reply-item')
    const topComment = thread && (thread.shadowRoot || thread).querySelector(rootSelector)
    if (topComment)
      return topComment
    const root = element.getRootNode()
    return root instanceof ShadowRoot ? commentRoot(root.host) : null
  }

  function observe(root: Element | ShadowRoot) {
    if (!observers.has(root)) {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          const target = mutation.target
          const element = target instanceof ShadowRoot ? target.host : target instanceof Element ? target : target.parentElement
          const comment = element && commentRoot(element)
          if (comment)
            pending.add(comment)
          for (const node of mutation.addedNodes) {
            if (node instanceof Element)
              pending.add(node)
          }
        }
        schedule()
      })
      observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: blockAtComments,
        attributes: onlyShowPinnedUploaderComments,
        attributeFilter: onlyShowPinnedUploaderComments ? ['id', 'class', 'hidden'] : undefined,
      })
      observers.set(root, observer)
    }
  }

  function scan(root: Element | ShadowRoot) {
    const comments = [...root.querySelectorAll<HTMLElement>(rootSelector)]
    if (root instanceof HTMLElement && root.matches(rootSelector))
      comments.unshift(root)
    for (const element of comments) {
      const target = getThread(element) || element
      if (onlyShowPinnedUploaderComments && !isCommentReady(element)) {
        restore(target)
        continue
      }
      const content
        = element.shadowRoot?.querySelector('#content')
          || element.querySelector('.root-reply .reply-content, :scope > .text, :scope > .text-con')
      const blocked = blockAtComments && !!content && bodyText(content).includes('@')
      const hideThread = blocked || (onlyShowPinnedUploaderComments && !isPinnedUploaderComment(element))
      setHidden(target, hideThread)
      if (onlyShowPinnedUploaderComments && !hideThread) {
        for (const replies of (target.shadowRoot || target).querySelectorAll<HTMLElement>(repliesSelector))
          setHidden(replies, true)
      }
    }
    const hosts = [...root.querySelectorAll(hostsSelector)]
    if (root instanceof Element && root.matches(hostsSelector))
      hosts.unshift(root)
    for (const element of hosts) {
      if (element.shadowRoot) {
        waiting.delete(element)
        const fresh = !observers.has(element.shadowRoot)
        if (fresh) {
          observe(element.shadowRoot)
          scan(element.shadowRoot)
        }
        const comment = commentRoot(element)
        if (fresh && comment && comment !== root)
          pending.add(comment)
      }
      else {
        waiting.add(element)
      }
    }
    scheduleWaiting()
  }

  function checkWaiting() {
    for (const element of waiting) {
      if (!element.isConnected)
        waiting.delete(element)
      else if (element.shadowRoot)
        pending.add(element)
    }
    if (pending.size)
      schedule()
    scheduleWaiting()
  }

  function scheduleWaiting() {
    if (!waiting.size || timer || document.hidden)
      return
    timer = setTimeout(() => {
      timer = undefined
      if (!document.hidden)
        checkWaiting()
    }, 500)
  }

  function refresh() {
    if (stopped)
      return
    for (const [root, observer] of observers) {
      if (!root.isConnected) {
        observer.disconnect()
        observers.delete(root)
      }
    }
    for (const element of hidden.keys()) {
      if (!element.isConnected)
        restore(element)
    }
    const roots = [...pending]
    pending.clear()
    for (const root of roots) {
      if (root.isConnected)
        scan(root)
    }
    if (pending.size) {
      schedule()
      return
    }
    for (const section of sections) {
      if (!section.isConnected) {
        sections.delete(section)
        continue
      }
      const comments = getLoadedComments(section)
      setHidden(section, comments !== null && comments.every(comment => hidden.has(getThread(comment) || comment)))
    }
  }

  function schedule() {
    if (queued || stopped)
      return
    queued = true
    queueMicrotask(() => {
      queued = false
      refresh()
      if (pending.size)
        schedule()
    })
  }

  const containerSelector = `${commentSectionSelector}, bili-comment-thread-renderer, ${rootSelector}`
  function enqueueContainer(element: Element) {
    if (onlyShowPinnedUploaderComments && element instanceof HTMLElement && element.matches(commentSectionSelector))
      sections.add(element)
    observe(element)
    pending.add(element)
  }

  function discover(root: Element) {
    if (root.matches(containerSelector)) {
      enqueueContainer(root)
      return
    }
    for (const element of root.querySelectorAll(containerSelector)) {
      if (!element.parentElement?.closest(containerSelector))
        enqueueContainer(element)
    }
  }

  const discovery = new MutationObserver((records) => {
    for (const record of records) {
      if (record.target instanceof Element && record.target.closest(containerSelector))
        continue
      for (const node of record.addedNodes) {
        if (node instanceof Element && node.isConnected)
          discover(node)
      }
    }
    if (pending.size || records.some(record => Array.from(record.removedNodes).some(node =>
      node instanceof Element && (node.matches(containerSelector) || node.querySelector(containerSelector))))) {
      schedule()
    }
  })
  discover(document.documentElement)
  discovery.observe(document, { childList: true, subtree: true })
  refresh()
  const resume = () => {
    if (!document.hidden)
      checkWaiting()
  }
  document.addEventListener('visibilitychange', resume)
  return () => {
    stopped = true
    discovery.disconnect()
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', resume)
    waiting.clear()
    sections.clear()
    pending.clear()
    observers.forEach(observer => observer.disconnect())
    observers.clear()
    for (const element of hidden.keys()) restore(element)
  }
}
