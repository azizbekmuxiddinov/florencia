import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Browse, RealLetters } from './Browse'
import { byId, CHANNEL, HOURS, ORDER, PHONES } from './data'
import { Feed } from './Feed'
import { Hero, type Planted } from './Hero'
import { T, type Lang } from './i18n'
import { roseField } from './roses'
import { Saved } from './Saved'
import { backButton, haptic, initTelegram, openTelegram } from './telegram'
import { Heart, StoreContext, useStore, type Store } from './ui'

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private mode: the choice lasts for this visit only */
  }
}
const readSaved = (): number[] => {
  try {
    const v = JSON.parse(read('florencia:saved') ?? '[]')
    return Array.isArray(v) ? v.filter((n) => byId.has(n)) : []
  } catch {
    return []
  }
}

type Overlay = { kind: 'feed'; ids: number[]; start: number } | { kind: 'saved' } | null

export function App() {
  const [lang, setLangState] = useState<Lang>(() => (read('florencia:lang') === 'ru' ? 'ru' : 'uz'))
  const [saved, setSaved] = useState<number[]>(readSaved)
  const [planted, setPlanted] = useState<Planted>({ letter: 'F', red: false })
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [note, setNote] = useState<{ text: string; n: number } | null>(null)
  const [inTelegram, setInTelegram] = useState(false)
  const t = T[lang]

  useEffect(() => initTelegram(() => setInTelegram(true)), [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t.title
  }, [lang, t])
  useEffect(() => write('florencia:saved', JSON.stringify(saved)), [saved])
  useEffect(() => {
    if (!note) return
    const id = setTimeout(() => setNote(null), 2600)
    return () => clearTimeout(id)
  }, [note])

  // An open sheet is one history step, so the phone's back gesture closes it.
  const isOpen = overlay !== null
  useEffect(() => {
    if (!isOpen) return
    history.pushState({ sheet: true }, '')
    const onPop = () => setOverlay(null)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [isOpen])
  const close = useCallback(() => {
    if (history.state?.sheet) history.back()
    else setOverlay(null)
  }, [])
  useEffect(() => (isOpen ? backButton(close) : undefined), [isOpen, inTelegram, close])

  const store = useMemo<Store>(
    () => ({
      lang,
      setLang: (l) => {
        setLangState(l)
        write('florencia:lang', l)
      },
      saved,
      toggleSaved: (id) => {
        haptic('medium')
        setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
      },
      toast: (text) => setNote({ text, n: Date.now() }),
      openFeed: (ids, id) => setOverlay({ kind: 'feed', ids, start: id }),
    }),
    [lang, saved],
  )
  const plant = useCallback((p: Planted) => {
    haptic()
    setPlanted(p)
  }, [])

  const toast = note && (
    <p key={note.n} role="status" className="toast fixed top-[calc(68px+var(--safe-top))] left-1/2 z-50 w-max max-w-[92vw] -translate-x-1/2 bg-black px-5 py-3 text-center font-bold text-white">
      {note.text}
    </p>
  )

  return (
    <StoreContext value={store}>
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-30 h-[var(--safe-top)] bg-pink" />
      <p className="mt-[var(--safe-top)] bg-green-deep px-4 py-1.5 text-[12px] leading-[13px] text-white lg:px-8 lg:text-note lg:leading-[18px]">{t.demo}</p>
      <Header onSaved={() => setOverlay({ kind: 'saved' })} />
      <main>
        <Hero planted={planted} setPlanted={plant} />
        <RealLetters />
        <Browse />
      </main>
      <Footer planted={planted} />
      {overlay?.kind === 'feed' && <Feed key="feed" ids={overlay.ids} start={overlay.start} onClose={close} />}
      {overlay?.kind === 'saved' && <Saved onClose={close} />}
      <ToastHost>{toast}</ToastHost>
    </StoreContext>
  )
}

/** The top layer of a modal dialog hides everything else, so the toast is a popover above it. */
function ToastHost({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const show = Boolean(children)
  useEffect(() => {
    const el = ref.current
    if (!el?.showPopover) return
    if (show) {
      if (el.matches(':popover-open')) el.hidePopover()
      el.showPopover()
    } else if (el.matches(':popover-open')) el.hidePopover()
  }, [show, children])
  return (
    <div ref={ref} popover="manual" className="pointer-events-none inset-0 m-0 size-full border-0 bg-transparent p-0">
      {children}
    </div>
  )
}

function Header({ onSaved }: { onSaved: () => void }) {
  const { t, lang, setLang, saved } = useStore()
  return (
    <header className="sticky top-[var(--safe-top)] z-30 flex h-[var(--bar)] items-stretch bg-pink">
      <a href="#top" className="flex min-w-0 flex-1 items-center gap-2.5 pl-3 focus-visible:outline-offset-[-4px] lg:pl-7">
        <img src="./img/avatar.webp" width="42" height="42" alt="" className="size-[42px] rounded-full" />
        <span className="font-sign text-[14px] leading-[1.02] lg:text-lead">
          Florencia
          <br />
          Tashkent
        </span>
      </a>
      <div role="group" aria-label="Til / Язык" className="flex">
        {(['uz', 'ru'] as const).map((l) => (
          <button key={l} type="button" lang={l} data-lang={l} aria-pressed={lang === l} aria-label={T[l].langName} onClick={() => setLang(l)} className={`w-12 text-body font-extrabold uppercase focus-visible:outline-offset-[-5px] ${lang === l ? 'underline decoration-[3px] underline-offset-[6px]' : ''}`}>
            {l}
          </button>
        ))}
      </div>
      <button type="button" data-saved="" aria-label={`${t.savedTitle}: ${saved.length}`} onClick={onSaved} className="flex min-w-16 items-center justify-center gap-2 bg-black px-4 text-body font-extrabold text-white hover:bg-red focus-visible:outline-offset-[-5px]">
        <Heart full={saved.length > 0} />
        {saved.length > 0 && <span>{saved.length}</span>}
      </button>
    </header>
  )
}

function Footer({ planted }: { planted: Planted }) {
  const { t } = useStore()
  const canvas = useRef<HTMLCanvasElement>(null)
  const { letter, red } = planted
  useEffect(() => {
    const c = canvas.current!
    const f = roseField(c, {
      slot: () => {
        const b = c.getBoundingClientRect()
        const s = Math.min(b.width * 0.5, b.height * 0.62)
        return { x: (b.width - s) / 2, y: b.height * 0.26, w: s, h: s }
      },
      inside: (x, y, w, h) => ((x - w / 2) / (w * 0.47)) ** 2 + ((y - h * 1.04) / (h * 0.94)) ** 2 < 1,
    })
    let begun = false
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || begun) return
        begun = true
        void f.start(letter, red ? 'red' : 'pink')
      },
      { rootMargin: '-15% 0px' },
    )
    io.observe(c)
    return () => {
      io.disconnect()
      f.destroy()
    }
  }, [letter, red])

  return (
    <footer className="on-dark bg-green pt-16 text-white lg:pt-24">
      <div className="mx-auto max-w-[980px]">
        <canvas ref={canvas} aria-hidden="true" className="block h-[56vw] max-h-[430px] w-full" />
        <div className="crate relative -mt-3 px-[12%] pt-9 pb-10 text-black [--taper:8%] lg:pt-12 lg:pb-14">
          <p className="text-center font-sign text-[9.4vw] leading-[0.98] lg:text-[84px]">
            Florencia
            <br />
            Tashkent
          </p>
          <div className="mt-8 grid gap-7 lg:mt-11 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
            <dl className="grid content-start gap-4 text-body">
              <div>
                <dt className="font-bold">{t.hours}</dt>
                <dd className="font-sign text-[25px] leading-tight lg:text-[30px]">{HOURS}</dd>
              </div>
              <div>
                <dt className="font-bold">{t.phones}</dt>
                {PHONES.map((p) => (
                  <dd key={p}>
                    <a href={`tel:${p.replaceAll(' ', '')}`} className="inline-flex min-h-11 items-center text-lead font-extrabold whitespace-nowrap underline decoration-2 underline-offset-4">
                      {p}
                    </a>
                  </dd>
                ))}
              </div>
            </dl>
            <div>
              <p className="text-body font-bold">{t.contactTitle}</p>
              {[...ORDER, CHANNEL].map((u, i) => (
                <a
                  key={u}
                  href={`https://t.me/${u}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => openTelegram(`https://t.me/${u}`) && e.preventDefault()}
                  className={`btn mt-2 w-full !justify-start !px-4 ${i === 2 ? 'border-[3px] border-black hover:bg-white' : 'bg-black text-white hover:bg-green-deep'}`}
                >
                  {i === 2 ? t.channel : `@${u}`}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-8 bg-green-deep px-5 py-5 pb-[calc(20px+var(--safe-bottom))] text-note lg:px-8">{t.demo}</p>
    </footer>
  )
}
