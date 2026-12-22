import { createContext, useContext, useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { ORDER, orderUrl, type Item } from './data'
import { T, type Lang } from './i18n'
import { openTelegram } from './telegram'

export type Store = {
  lang: Lang
  setLang: (l: Lang) => void
  saved: number[]
  toggleSaved: (id: number) => void
  toast: (text: string) => void
  openFeed: (ids: number[], id: number) => void
}
export const StoreContext = createContext<Store>(null!)
export function useStore() {
  const s = useContext(StoreContext)
  return { ...s, t: T[s.lang] }
}

export const Heart = ({ full }: { full: boolean }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path
      d="M12 21C5.5 15.6 2.5 12.3 2.5 8.5 2.5 5.6 4.7 3.5 7.4 3.5c1.9 0 3.6 1 4.6 2.7 1-1.7 2.7-2.7 4.6-2.7 2.7 0 4.9 2.1 4.9 5 0 3.8-3 7.1-9.5 12.5Z"
      fill={full ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2.4"
    />
  </svg>
)
/** The heart straight on a photo: filled and outlined, so it reads on any picture. */
const Pin = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <path d="M12 21C5.5 15.6 2.5 12.3 2.5 8.5 2.5 5.6 4.7 3.5 7.4 3.5c1.9 0 3.6 1 4.6 2.7 1-1.7 2.7-2.7 4.6-2.7 2.7 0 4.9 2.1 4.9 5 0 3.8-3 7.1-9.5 12.5Z" fill={on ? 'var(--color-red)' : '#fff'} stroke={on ? '#fff' : '#000'} strokeWidth="2" />
  </svg>
)
export const Play = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M5 2.5v19L21.5 12z" fill="currentColor" />
  </svg>
)
export const Cross = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path d="M4 4l16 16M20 4L4 20" stroke="currentColor" strokeWidth="3.2" />
  </svg>
)
export const Chevron = ({ up }: { up?: boolean }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={up ? { transform: 'rotate(180deg)' } : undefined}>
    <path d="M3 8l9 9 9-9" stroke="currentColor" strokeWidth="3.2" fill="none" />
  </svg>
)

function copyNow(text: string) {
  const a = document.createElement('textarea')
  a.value = text
  a.readOnly = true
  a.style.cssText = 'position:fixed;top:0;opacity:0'
  const active = document.activeElement as HTMLElement | null
  // A modal dialog makes the rest of the page inert, so the helper has to live inside it.
  ;(document.querySelector('dialog[open]') ?? document.body).append(a)
  a.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  a.remove()
  active?.focus({ preventScroll: true })
  return ok
}

/** Copies at once, because the order link moves focus to Telegram before an async copy can finish. */
export async function copyText(text: string) {
  if (copyNow(text)) return true
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** Primary and second Telegram contact. Opens a chat with the text ready; the visitor presses send. */
export function OrderLinks({ text, label, tone = 'black' }: { text: string; label: string; tone?: 'black' | 'white' }) {
  const { t, toast } = useStore()
  const go = (user: string) => ({
    href: orderUrl(user, text),
    target: '_blank',
    rel: 'noreferrer',
    onClick: (e: React.MouseEvent) => {
      void copyText(text).then((ok) => toast(ok ? t.copied : t.copyFail))
      if (openTelegram(orderUrl(user, text))) e.preventDefault()
    },
  })
  return (
    <div>
      <a {...go(ORDER[0])} data-order="primary" className={`btn w-full ${tone === 'black' ? 'bg-black text-white hover:bg-green-deep' : 'bg-white text-black hover:bg-pink'}`}>
        {label}
      </a>
      <p className="mt-0.5 text-center text-note">
        {t.or}{' '}
        <a {...go(ORDER[1])} data-order="second" className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4">
          @{ORDER[1]}
        </a>
      </p>
    </div>
  )
}

export function SaveButton({ id, className = '', bare = false }: { id: number; className?: string; bare?: boolean }) {
  const { saved, toggleSaved, t } = useStore()
  const on = saved.includes(id)
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? t.unsave : t.save}
      data-save={id}
      onClick={() => toggleSaved(id)}
      className={`grid size-11 place-items-center ${bare ? '' : on ? 'bg-red text-white' : 'bg-white text-black'} ${className}`}
    >
      <span key={String(on)} className={on ? 'pop' : ''}>
        {bare ? <Pin on={on} /> : <Heart full={on} />}
      </span>
    </button>
  )
}

/** Words of the post on solid labels; falls back to a plain description when the post had none. */
export function Caption({ item, className = '' }: { item: Item; className?: string }) {
  const { lang } = useStore()
  const first = item.cap || (item.capPrice.length ? '' : item.name[lang])
  return (
    <span className={`cap block ${className}`}>
      {first && (
        <span className="block">
          <span className={item.cap ? 'tag' : 'tag tag-plain'}>{first}</span>
        </span>
      )}
      {item.capPrice.map((p) => (
        <span key={p} className="block">
          <span className="tag tag-price">{p}</span>
        </span>
      ))}
    </span>
  )
}

/** Native modal dialog: focus trap, Escape and focus return come with it. */
export function Dialog({ label, onClose, className, children, dialogRef }: { label: string; onClose: () => void; className: string; children: ReactNode; dialogRef?: RefObject<HTMLDialogElement | null> }) {
  const own = useRef<HTMLDialogElement>(null)
  const ref = dialogRef ?? own
  useEffect(() => {
    const el = ref.current!
    const before = document.activeElement as HTMLElement | null
    el.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = ''
      el.close()
      before?.focus({ preventScroll: true })
    }
  }, [ref])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`sheet ${className}`}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {children}
    </dialog>
  )
}
