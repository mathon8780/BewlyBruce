import type { FontSelection, FontSettingKey } from '~/logic/fontSettings'

const fontRanges: Record<FontSettingKey, { alias: string, unicodeRange: string }> = {
  chineseFont: {
    alias: 'Bewly Chinese',
    unicodeRange: 'U+2014, U+2E3A-2E3B, U+2E80-303F, U+31C0-31EF, U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF, U+FE10-FE1F, U+FE30-FE4F, U+FF01-FF0F, U+FF1A-FF20, U+FF3B-FF40, U+FF5B-FF65, U+20000-2FFFF, U+30000-323AF',
  },
  latinFont: {
    alias: 'Bewly Latin',
    unicodeRange: 'U+0020-002F, U+003A-007E, U+00A0-024F, U+0300-036F, U+1D00-1DBF, U+1E00-1EFF, U+2C60-2C7F, U+A720-A7FF, U+AB30-AB6F, U+FF21-FF3A, U+FF41-FF5A, U+10780-107BF, U+1DF00-1DFFF',
  },
  numberFont: {
    alias: 'Bewly Digits',
    unicodeRange: 'U+0030-0039, U+FF10-FF19',
  },
}

export function registerLocalFont(key: FontSettingKey, font: FontSelection) {
  const { alias, unicodeRange } = fontRanges[key]
  const regularSource = [...new Set([font.regular, font.family])]
    .map(name => `local(${JSON.stringify(name)})`)
    .join(', ')
  const faces = [
    new FontFace(alias, regularSource, { unicodeRange, display: 'swap' }),
  ]
  if (font.bold) {
    faces.push(new FontFace(alias, `local(${JSON.stringify(font.bold)})`, {
      unicodeRange,
      display: 'swap',
      weight: '700',
    }))
  }
  faces.forEach(face => document.fonts.add(face))
  return () => faces.forEach(face => document.fonts.delete(face))
}
