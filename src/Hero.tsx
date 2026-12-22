import { useEffect, useRef, useState } from 'react'
import { LETTERS, ORDER, parseLetter, postUrl } from './data'
import { roseField, type Rect } from './roses'
import { OrderLinks, useStore } from './ui'

export type Planted = { letter: string; red: boolean }

export function Hero({ planted, setPlanted }: { planted: Planted; setPlanted: (p: Planted) => void }) {
  const { t, lang } = useStore()
  const { letter, red } = planted
  const canvas = useRef<HTMLCanvasElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const field = useRef<ReturnType<typeof roseField> | null>(null)
  const keys = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<string | null>(null)

  useEffect(() => {
    const c = canvas.current!
    const rect = (): Rect => {
      const a = c.getBoundingClientRect()
      const b = slot.current!.getBoundingClientRect()
      return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }
    }
    const f = roseField(c, { slot: rect, interactive: true })
    field.current = f
    void f.start(letter, red ? 'red' : 'pink')
    return () => f.destroy()
    // The field is created once; later changes go through its own methods.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    void field.current?.setLetter(letter)
    const el = keys.current?.querySelector<HTMLElement>('[aria-pressed=true]')
    const row = keys.current
    if (el && row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + 22, behavior: 'smooth' })
  }, [letter])
  useEffect(() => field.current?.setColor(red ? 'red' : 'pink'), [red])

  // On a keyboard, any letter key plants, without looking for the input first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (window.scrollY > window.innerHeight * 0.6 || !/^\p{L}$/u.test(e.key)) return
      setPlanted({ letter: e.key.toUpperCase(), red })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [red, setPlanted])

  return (
    <section aria-labelledby="ask" className="on-dark relative isolate flex min-h-[calc(var(--screen)-var(--bar)-var(--safe-top)-38px)] flex-col overflow-hidden bg-green-deep lg:h-[calc(100svh-var(--bar)-30px)] lg:max-h-[960px] lg:min-h-[640px] lg:flex-row lg:items-end">
      <canvas ref={canvas} role="img" aria-label={t.sketchAlt(letter, red)} data-letter={letter} className="absolute inset-0 -z-10 size-full" />

      <div className="relative order-first min-h-[250px] flex-1 lg:order-last lg:h-full">
        <div ref={slot} className="absolute inset-x-[12%] top-[7%] bottom-[12%] lg:inset-x-[12%] lg:inset-y-[12%]" />
        <p className="absolute right-0 bottom-1 text-note leading-none lg:right-6 lg:bottom-6 lg:text-body">
          <span className="tag">{t.sketch}</span>
        </p>
      </div>

      <div className="crate w-full px-[9%] pt-5 pb-[calc(12px+var(--safe-bottom))] text-black [--taper:5%] lg:ml-[5vw] lg:w-[540px] lg:px-14 lg:pt-9 lg:pb-7">
        <div className="flex items-center gap-4 lg:gap-5">
          <input
            aria-label={t.letterLabel}
            value={draft ?? letter}
            onFocus={(e) => e.target.select()}
            onClick={(e) => e.currentTarget.select()}
            onBlur={() => setDraft(null)}
            onChange={(e) => {
              setDraft(e.target.value)
              const l = parseLetter(e.target.value)
              if (l) setPlanted({ letter: l, red })
            }}
            maxLength={4}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            className="size-[78px] shrink-0 border-[5px] border-black bg-white text-center font-sign text-[34px] caret-magenta lg:size-[104px] lg:text-[46px]"
          />
          <div>
            <h1 id="ask" className="text-[25px] lg:text-[39px]">
              {t.ask}
            </h1>
            <p className="mt-1.5 text-body leading-snug lg:text-body">{t.lead}</p>
          </div>
        </div>

        <div ref={keys} role="group" aria-label={t.letterLabel} className="strip relative -mx-[6%] mt-3 flex lg:mx-0 lg:mt-5 lg:grid lg:grid-cols-7">
          {LETTERS[lang].map((l) => (
            <button key={l} type="button" className="key hover:bg-white" aria-pressed={l === letter} onClick={() => setPlanted({ letter: l, red })}>
              {l}
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 lg:mt-5">
          <span id="around" className="text-body font-bold">
            {t.fieldLabel}
          </span>
          <div role="group" aria-labelledby="around" className="flex">
            {[false, true].map((r) => (
              <button
                key={String(r)}
                type="button"
                aria-pressed={red === r}
                data-field={r ? 'red' : 'pink'}
                onClick={() => setPlanted({ letter, red: r })}
                className={`min-h-11 border-[3px] px-3.5 text-body font-extrabold ${r ? 'bg-red' : 'bg-magenta-deep'} text-white ${red === r ? 'border-black' : 'border-transparent'}`}
              >
                {r ? t.redField : t.pinkField}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 px-[3%] lg:mt-5 lg:px-0" data-order-to={ORDER[0]}>
          <OrderLinks label={t.letterCta(letter)} text={t.msgLetter(letter, red, postUrl(red ? 1054 : 1084))} />
        </div>
      </div>
    </section>
  )
}
