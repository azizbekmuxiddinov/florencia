import raw from './items.json'
import type { Lang } from './i18n'

export const GROUPS = ['harf', 'yurak', 'qulupnay', 'mandarin', 'atirgul', 'guldasta', 'lola', 'shirinlik', 'oyinchoq'] as const
export type Group = (typeof GROUPS)[number]

export type Item = {
  id: number
  date: string
  video: boolean
  /** Caption words exactly as posted; empty when the post had only a price or an emoji. */
  cap: string
  capPrice: string[]
  name: Record<Lang, string>
  price: number | null
  /** [label uz, label ru, price] */
  sizes: [string, string, number][]
  note: 'from' | 'promo' | null
  groups: Group[]
  /** [file base, width, height, small width] */
  images: [string, number, number, number][]
  big: boolean
  capTop: boolean
}

export const ITEMS = raw as unknown as Item[]
export const byId = new Map(ITEMS.map((i) => [i.id, i]))

export const CHANNEL = 'florencia_telegram'
export const ORDER = ['florencia_asror', 'florencia_avaz'] as const
export const PHONES = ['+998 97 414 13 14', '+998 93 538 78 77']
export const HOURS = '9:30–21:30'

export const postUrl = (id: number) => `https://t.me/${CHANNEL}/${id}`
export const orderUrl = (user: string, text: string) => `https://t.me/${user}?text=${encodeURIComponent(text)}`
export const img = (base: string, small = false) => `./img/${base}${small ? '-s' : ''}.webp`

/** Letters the shop has really made, with the post that shows each. */
export const REAL = [
  { id: 1084, image: 0, letter: 'M' },
  { id: 1076, image: 0, letter: 'Z' },
  { id: 1008, image: 0, letter: 'S' },
  { id: 1054, image: 0, letter: 'F' },
]

export const money = (n: number, lang: Lang) =>
  `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0${lang === 'uz' ? 'so‘m' : 'сум'}`

export const LETTERS: Record<Lang, string[]> = {
  uz: ['A', 'B', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'X', 'Y', 'Z', 'O‘', 'G‘', 'Sh', 'Ch'],
  ru: [...'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ'],
}

/** Reads the letter just typed. Sh, Ch, O‘ and G‘ are single letters in Uzbek. */
export function parseLetter(input: string): string | null {
  const s = input.trim()
  const pair = s.match(/(sh|ch)$/i)
  if (pair) return pair[0][0].toUpperCase() + 'h'
  const comma = s.match(/([og])['‘’ʻʼ`]$/i)
  if (comma) return comma[1].toUpperCase() + '‘'
  const last = [...s].reverse().find((c) => /\p{L}/u.test(c))
  return last ? last.toUpperCase().slice(0, 1) : null
}

/** Every posted size with its price, or the single price. Null when the post gave none. */
export function priceText(it: Item, lang: Lang): string | null {
  if (it.sizes.length) return it.sizes.map(([uz, ru, p]) => `${lang === 'uz' ? uz : ru}: ${money(p, lang)}`).join(', ')
  if (it.price === null) return null
  const m = money(it.price, lang)
  return it.note !== 'from' ? m : lang === 'uz' ? `${m}dan` : `от ${m}`
}
