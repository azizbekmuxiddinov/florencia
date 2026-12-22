import { useEffect, useRef, useState } from 'react'
import { byId, img, money, postUrl, priceText, type Item } from './data'
import { formatDate, type Lang } from './i18n'
import { openTelegram } from './telegram'
import { Caption, Chevron, Cross, Dialog, OrderLinks, Play, SaveButton, useStore } from './ui'

const GROUND: Record<string, string> = { harf: 'bg-magenta-deep text-white on-dark', yurak: 'bg-magenta-deep text-white on-dark', qulupnay: 'bg-red text-white on-dark', mandarin: 'bg-green text-white on-dark', atirgul: 'bg-green-deep text-white on-dark' }

/** One post as a line of the order message. */
export function messageLine(it: Item, n: number, lang: Lang, none: string, at: string) {
  const price = priceText(it, lang)
  return `${n}. ${it.cap || it.name[lang]}, ${price ? `${price.replaceAll('\u00a0', ' ')} (${at})` : none}\n${postUrl(it.id)}`
}

/** Full-screen vertical feed: one post per screen, swipe or use the arrows. */
export function Feed({ ids, start, onClose }: { ids: number[]; start: number; onClose: () => void }) {
  const { t } = useStore()
  const track = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(() => Math.max(0, ids.indexOf(start)))
  const live = useRef(at)
  live.current = at

  useEffect(() => {
    const el = track.current!
    el.scrollTop = live.current * el.clientHeight
    // Keep the same post in view when the phone turns.
    const ro = new ResizeObserver(() => {
      el.scrollTop = live.current * el.clientHeight
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const go = (d: number) => {
    const el = track.current!
    const n = Math.min(ids.length - 1, Math.max(0, live.current + d))
    el.scrollTo({ top: n * el.clientHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  const next = byId.get(ids[at + 1])

  return (
    <Dialog label={t.position(at + 1, ids.length)} onClose={onClose} className="fixed inset-0 m-0 size-full bg-black p-0">
      <div
        className="relative size-full"
        onKeyDown={(e) => {
          const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]
          if (d) {
            e.preventDefault()
            go(d)
          }
        }}
      >
        <div
          ref={track}
          tabIndex={-1}
          className="feed size-full"
          onScroll={(e) => {
            const n = Math.round(e.currentTarget.scrollTop / e.currentTarget.clientHeight)
            if (n !== live.current) setAt(n)
          }}
        >
          {ids.map((id, i) => (
            <Slide key={id} item={byId.get(id)!} active={i === at} near={Math.abs(i - at) <= 1} />
          ))}
        </div>

        <button type="button" data-close="" autoFocus aria-label={t.close} onClick={onClose} className="absolute top-[var(--safe-top)] right-0 grid size-13 place-items-center bg-black text-white hover:bg-red focus-visible:outline-offset-[-5px]">
          <Cross />
        </button>
        <div className="absolute right-0 bottom-0 hidden items-end lg:flex">
          <button type="button" data-prev="" aria-label={t.prev} disabled={at === 0} onClick={() => go(-1)} className="grid size-16 place-items-center bg-white text-black hover:bg-pink disabled:invisible">
            <Chevron up />
          </button>
          {next && (
            <button type="button" data-next="" onClick={() => go(1)} className="group relative w-[150px] overflow-hidden bg-black text-left text-white">
              <img src={img(next.images[0][0], true)} alt="" className="h-[200px] w-full object-cover" />
              <span className="relative flex h-16 items-center justify-between bg-black px-4 text-body font-extrabold group-hover:bg-magenta-deep">
                {t.next}
                <Chevron />
              </span>
            </button>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {t.position(at + 1, ids.length)}
        </p>
      </div>
    </Dialog>
  )
}

function Slide({ item, active, near }: { item: Item; active: boolean; near: boolean }) {
  const { t, lang } = useStore()
  const [pic, setPic] = useState(0)
  const [base, w, h] = item.images[pic]
  const url = postUrl(item.id)
  const open = item.video ? t.openVideo : t.openPost
  const text = t.msgItems(messageLine(item, 1, lang, t.msgNoPrice, t.atDate))
  const title = item.cap || item.name[lang]
  const ground = GROUND[item.groups[0]] ?? 'bg-pink text-black'
  return (
    <article inert={!active} data-slide={item.id} aria-label={item.name[lang]} className={`relative flex h-full flex-col overflow-hidden lg:flex-row ${ground}`}>
      <div className="relative min-h-0 flex-1 lg:h-full lg:flex-none" style={{ '--ar': w / h } as React.CSSProperties}>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => openTelegram(url) && e.preventDefault()}
          className="group block size-full focus-visible:outline-offset-[-8px] lg:w-auto lg:max-w-[52vw]"
        >
          {near ? (
            <img src={img(base)} width={w} height={h} alt={item.name[lang]} className="size-full object-cover lg:w-auto lg:max-w-[52vw] lg:min-w-[34vw]" />
          ) : (
            <span className="block size-full" />
          )}
          <span className="absolute top-[var(--safe-top)] left-0 flex min-h-13 items-center gap-2.5 bg-white px-4 text-body font-extrabold text-black group-hover:bg-pink">
            <Play />
            {open}
          </span>
        </a>
        <div className={`pointer-events-none absolute bottom-3 left-0 max-w-[80%] lg:hidden ${item.capPrice.length > 1 ? 'text-lead' : 'text-[34px]'}`}>
          <Caption item={item} />
        </div>
        <SaveButton id={item.id} className="absolute right-0 bottom-0 !size-14 lg:hidden" />
        {item.images.length > 1 && (
          <div className="absolute right-0 bottom-14 flex flex-col lg:bottom-0">
            {item.images.map(([b], i) => (
              <button key={b} type="button" aria-label={t.photo(i + 1)} aria-pressed={i === pic} onClick={() => setPic(i)} className={`size-14 overflow-hidden border-[3px] lg:size-20 ${i === pic ? 'border-white' : 'border-black'}`}>
                {near && <img src={img(b, true)} alt="" className="size-full object-cover" />}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-5 pt-3.5 pb-[calc(2px+var(--safe-bottom))] lg:flex lg:max-w-[900px] lg:flex-1 lg:flex-col lg:justify-center lg:px-[5vw] lg:pr-[40px] lg:pb-[90px]">
        <h2 className={`hidden lg:block ${title.length < 10 ? 'text-[min(5.6vw,96px)]' : title.length < 20 ? 'text-[min(4vw,68px)]' : 'text-[min(2.9vw,48px)]'}`}>{title}</h2>
        <Price item={item} />
        <p className="text-note lg:mt-3 lg:text-body">
          {item.cap ? '' : <span className="lg:hidden">{item.name[lang]}. </span>}
          {t.published(formatDate(item.date, lang))}.{item.note === 'promo' && ` ${t.promo}`}
        </p>
        <div className="mt-2.5 lg:mt-9 lg:flex lg:items-start lg:gap-3">
          <div className="lg:w-[340px]">
            <OrderLinks label={t.askItem} text={text} tone={ground.includes('on-dark') ? 'white' : 'black'} />
          </div>
          <SaveButton id={item.id} className="hidden !size-[52px] lg:grid" />
        </div>
      </div>
    </article>
  )
}

function Price({ item }: { item: Item }) {
  const { t, lang } = useStore()
  if (item.sizes.length)
    return (
      <div className="lg:mt-7">
        <dl className="grid w-fit grid-cols-[auto_1fr] gap-x-4 text-body lg:text-[28px]">
          {item.sizes.map(([uz, ru, p]) => (
            <div key={uz} className="contents">
              <dt className="font-bold">{lang === 'uz' ? uz : ru}</dt>
              <dd className="font-extrabold">{money(p, lang)}</dd>
            </div>
          ))}
        </dl>
        <p className="text-note lg:mt-2 lg:text-body">{t.sizesAt}</p>
      </div>
    )
  if (item.price === null) return <p className="text-lead font-extrabold lg:mt-6 lg:text-[28px]">{t.askPrice}</p>
  return (
    <p className="text-lead font-extrabold lg:mt-7 lg:text-[40px]">
      {priceText(item, lang)} <span className="text-note font-medium lg:text-body">{t.atDate}</span>
    </p>
  )
}
