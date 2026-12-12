export function findLeafActiveElement(doc: DocumentOrShadowRoot): Element | undefined {
  const active = doc?.activeElement
  if (!active)
    return

  const shadowRoot = active.shadowRoot
  if (shadowRoot && shadowRoot.activeElement)
    return findLeafActiveElement(shadowRoot)

  return active
}
