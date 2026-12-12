export interface FontSelection {
  family: string
  regular: string
  bold?: string
}

export const fontDefaults = {
  chineseFont: { family: 'Microsoft YaHei', regular: 'MicrosoftYaHei', bold: 'MicrosoftYaHei-Bold' },
  latinFont: { family: 'Segoe UI', regular: 'SegoeUI', bold: 'SegoeUI-Bold' },
  numberFont: { family: 'Segoe UI', regular: 'SegoeUI', bold: 'SegoeUI-Bold' },
} satisfies Record<string, FontSelection>

export type FontSettingKey = keyof typeof fontDefaults

function isFontName(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\r\n\0]/.test(value)
}

export function parseFontSelection(input: unknown, key: FontSettingKey): FontSelection {
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    const { family, regular, bold } = input as Partial<Record<keyof FontSelection, unknown>>
    if (isFontName(family) && isFontName(regular) && (bold === undefined || isFontName(bold)))
      return { family, regular, ...(bold === undefined ? {} : { bold }) }
  }
  throw new Error(`Invalid setting: ${key}`)
}

export async function canLoadFont(name: string) {
  try {
    await new FontFace('Bewly Font Check', `local(${JSON.stringify(name)})`).load()
    return true
  }
  catch {
    return false
  }
}
