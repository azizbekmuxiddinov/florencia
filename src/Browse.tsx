import { useEffect, useMemo, useRef, useState } from 'react'
import { CHANNEL, GROUPS, ITEMS, REAL, byId, img, type Group, type Item } from './data'
import { openTelegram } from './telegram'
import { Caption, SaveButton, useStore } from './ui'

export function RealLetters() {
  const { t, openFeed } = useStore()
  const ids = REAL.map((r) => r.id)
  return (
    <section aria-labelledby="real" className="bg-pink lg:grid lg:grid-cols-[1.15fr_repeat(4,1fr)]">
      <div className="px-5 pt-10 pb-7 lg:flex lg:flex-col lg:justify-end lg:p-8 lg:pr-6">
        <h2 id="real" className="text-[31px] lg:text-[2.5vw]">
          {t.realTitle}
        </h2>
        <p className="mt-3 max-w-[34ch] text-body">{t.realText}</p>
      </div>
      <ul className="contents max-lg:grid max-lg:grid-cols-2">
        {REAL.map(({ id, letter }) => {
          const it = byId.get(id)!
          return (
            <li key={id} className="frame !aspect-[3/4] lg:!aspect-[9/15]">
              <button type="button" aria-label={`${letter}: ${t.realTitle}`} onClick={() => openFeed(ids, id)} className="block size-full">
                <Photo item={it} sizes="(min-width:1024px) 20vw, 50vw" />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Photo({ item, sizes, index = 0 }: { item: Item; sizes: string; index?: number }) {
  const { lang } = useStore()
  const [base, w, h, sw] = item.images[index]
  return <img src={img(base, true)} srcSet={`${img(base, true)} ${sw}w, ${img(base)} ${w}w`} sizes={sizes} width={w} height={h} loading="lazy" decoding="async" alt={item.name[lang]} />
}

type Cat = Group | null
const fits = (it: Item, band: number) => {
  if (band === 0) return true
  // With several sizes, a post fits when any of them does.
  const prices = it.sizes.length ? it.sizes.map((s) => s[2]) : it.price === null ? [] : [it.price]
  return prices.some((p) => (band === 1 ? p <= 500_000 : band === 2 ? p > 500_000 && p <= 1_000_000 : p > 1_000_000))
}
const STEP = 26
/** The sharpest recent photo opens the wall; the rest runs newest first. */
const LEAD = 1201

const WIDE = matchMedia('(min-width:1100px)')
const MID = matchMedia('(min-width:700px)')
const columns = () => (WIDE.matches ? 6 : MID.matches ? 4 : 2)

function useColumns() {
  const [n, set] = useState(columns)
  useEffect(() => {
    const on = () => set(columns())
    WIDE.addEventListener('change', on)
    MID.addEventListener('change', on)
    return () => {
      WIDE.removeEventListener('change', on)
      MID.removeEventListener('change', on)
    }
  }, [])
  return n
}

/** Cuts the wall where its last row is full, and says how many cells are left over when it can't. */
function layWall(list: Item[], want: number, cols: number) {
  const all = list.length <= want
  const cells = (n: number) => {
    let c = 0
    for (let i = 0; i < n; i++) c += isBig(list, i, n, cols) ? 4 : 1
    return c
  }
  if (all) return { n: list.length, left: (cols - (cells(list.length) % cols)) % cols }
  let n = want
  while (n > want - 12 && cells(n) % cols) n--
  return { n, left: 0 }
}
/** Large frames, but never in the last rows, where they would leave a hole. */
const isBig = (list: Item[], i: number, n: number, cols: number) => list[i].big && list.length > 6 && i < n - cols * 1.5

export function Browse() {
  const { t, openFeed } = useStore()
  const [cat, setCat] = useState<Cat>(null)
  const [band, setBand] = useState(0)
  const [shown, setShown] = useState(STEP)
  const wall = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  // The shelf already offers the categories, so the bar repeats them only once the shelf has scrolled away.
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 200), { rootMargin: '-60px 0px 0px' })
    io.observe(mark.current!)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const row = chips.current
    const on = row?.querySelector<HTMLElement>('[aria-checked=true]')
    if (row && on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2
  }, [stuck, cat])

  const list = useMemo(() => {
    const l = ITEMS.filter((i) => (!cat || i.groups.includes(cat)) && fits(i, band))
    // Unfiltered, licensed toys wait until after the first screens of the wall.
    const rank = (i: Item) => (i.id === LEAD ? -1 : i.groups.includes('oyinchoq') ? 1 : 0)
    return cat || band ? l : [...l].sort((a, b) => rank(a) - rank(b) || b.id - a.id)
  }, [cat, band])
  const ids = list.map((i) => i.id)
  const cols = useColumns()
  const { n: count, left } = layWall(list, shown, cols)
  const visible = list.slice(0, count)

  const pick = (c: Cat, jump: boolean) => {
    setCat(c)
    setShown(STEP)
    if (jump) requestAnimationFrame(() => wall.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
  }

  return (
    <>
      <section aria-labelledby="shelf" className="on-dark bg-green pt-12 text-white lg:pt-16">
        <h2 id="shelf" className="px-5 text-[31px] lg:px-8 lg:text-[52px]">
          {t.shelfTitle}
        </h2>
        <ul className="strip mt-7 flex items-end px-3 lg:mt-10 lg:px-6">
          {GROUPS.map((g, i) => (
            <li key={g} className="w-[158px] shrink-0 px-1.5 lg:w-auto lg:min-w-0 lg:flex-1">
              <button
                type="button"
                data-box={g}
                aria-pressed={cat === g}
                onClick={() => pick(cat === g ? null : g, cat !== g)}
                className="group block w-full text-black outline-offset-4"
              >
                <span className="block overflow-hidden px-[2%]">
                  <img
                    src={`./img/box-${g}.webp`}
                    width="360"
                    height="360"
                    alt=""
                    loading="lazy"
                    className="aspect-[1/.82] w-full translate-y-2 rounded-t-[50%] object-cover transition-transform duration-200 group-hover:translate-y-0 group-aria-pressed:translate-y-0"
                  />
                </span>
                <span
                  className="crate flex h-[92px] items-center justify-center px-3 text-center font-sign text-[15px] leading-tight [--taper:9%] group-aria-pressed:text-black lg:h-[110px] lg:text-[clamp(12px,1.12vw,19px)]"
                  style={{ '--crate': cat === g ? 'var(--color-white)' : i % 3 === 1 ? 'var(--color-wine)' : i % 3 === 2 ? 'var(--color-white)' : 'var(--color-pink)', color: cat !== g && i % 3 === 1 ? 'var(--color-white)' : 'var(--color-black)' } as React.CSSProperties}
                >
                  {t.groups[g]}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="h-4 bg-green-deep" />
      </section>

      <section ref={wall} aria-label={t.shelfTitle} className="scroll-mt-[calc(var(--bar)+var(--safe-top))]">
        <div ref={mark} aria-hidden="true" className="h-px" />
        <div className="sticky top-[calc(var(--bar)+var(--safe-top))] z-20 flex items-stretch bg-white">
          {!stuck && (
            <p className="flex h-[52px] flex-1 items-center px-5 text-body font-extrabold lg:px-8">
              {cat ? `${t.groups[cat]}: ` : ''}
              {t.count(list.length)}
            </p>
          )}
          <div ref={chips} hidden={!stuck} role="radiogroup" aria-label={t.shelfTitle} className="strip relative flex flex-1 [&[hidden]]:hidden">
            {([null, ...GROUPS] as Cat[]).map((c) => (
              <button
                key={c ?? 'all'}
                type="button"
                role="radio"
                aria-checked={cat === c}
                data-cat={c ?? 'all'}
                onClick={() => pick(c, true)}
                className={`h-[52px] shrink-0 px-4 text-body font-extrabold ${cat === c ? 'bg-black text-white' : 'hover:bg-pink'}`}
              >
                {c ? t.groups[c] : t.all}
              </button>
            ))}
          </div>
          <label className="relative flex w-[132px] shrink-0 items-center justify-between gap-2 border-l-[3px] border-black px-4 text-body font-extrabold focus-within:bg-pink hover:bg-pink lg:w-[290px]">
            <span className="sr-only">{t.priceLabel}</span>
            <span aria-hidden="true" className="whitespace-nowrap lg:hidden">
              {t.pricesShort[band]}
            </span>
            <span aria-hidden="true" className="hidden lg:inline">
              {t.prices[band]}
            </span>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="shrink-0">
              <path d="M3 8l9 9 9-9" stroke="currentColor" strokeWidth="4" fill="none" />
            </svg>
            <select
              value={band}
              data-price=""
              onChange={(e) => {
                setBand(Number(e.target.value))
                setShown(STEP)
              }}
              className="absolute inset-0 size-full cursor-pointer appearance-none text-body opacity-0"
            >
              {t.prices.map((p, i) => (
                <option key={p} value={i}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="sr-only" role="status">
          {t.count(list.length)}
        </p>

        {list.length === 0 ? (
          <div className="flex min-h-[46vh] flex-col items-start justify-center gap-5 px-5 lg:px-8">
            <p className="font-sign text-[26px]">{t.empty}</p>
            <button type="button" className="btn bg-black text-white" onClick={() => (setCat(null), setBand(0))}>
              {t.reset}
            </button>
          </div>
        ) : (
          <ul className="wall">
            {visible.map((it, i) => {
              const big = isBig(list, i, count, cols)
              return (
                <li key={it.id} className={`frame ${big ? 'frame-big' : ''}`}>
                  <button type="button" data-item={it.id} onClick={() => openFeed(ids, it.id)} className="group block size-full text-left focus-visible:outline-offset-[-6px]">
                    <Photo item={it} sizes={big ? '(min-width:1100px) 34vw, (min-width:700px) 50vw, 100vw' : '(min-width:1100px) 17vw, (min-width:700px) 25vw, 50vw'} />
                    <Caption item={it} className={`absolute left-0 max-w-[96%] ${it.capTop ? 'top-0 pr-12' : 'bottom-[4%]'}`} />
                  </button>
                  <SaveButton id={it.id} bare className="absolute top-0 right-0" />
                </li>
              )
            })}
            {left > 0 && (
              <li style={{ gridColumn: `span ${left}` }}>
                <a
                  href={`https://t.me/${CHANNEL}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => openTelegram(`https://t.me/${CHANNEL}`) && e.preventDefault()}
                  className="flex size-full min-h-44 items-end bg-pink p-4 font-sign text-[17px] leading-tight hover:bg-white lg:p-7 lg:text-[clamp(17px,2.4vw,40px)] focus-visible:outline-offset-[-6px]"
                >
                  <span className={left > 2 ? '' : 'lg:text-body'}>{t.rest}</span>
                </a>
              </li>
            )}
            {list.length > count && (
              <li className="col-span-full">
                <button type="button" data-more="" onClick={() => setShown(count + STEP)} className="on-dark h-24 w-full bg-magenta-deep font-sign text-[22px] text-white hover:bg-black focus-visible:outline-offset-[-6px] lg:h-32 lg:text-[34px]">
                  {t.more(Math.min(STEP, list.length - count))}
                </button>
              </li>
            )}
          </ul>
        )}
      </section>
    </>
  )
}
