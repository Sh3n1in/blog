import * as OpenCC from 'opencc-js'

let converter: ((text: string) => string) | null = null

/** 简体 → 繁体（台湾标准 + 台湾常用词汇） */
export function toTraditional(text: string): string {
  if (!text) return text
  if (!converter) {
    converter = OpenCC.Converter({ from: 'cn', to: 'twp' })
  }
  return converter(text)
}
