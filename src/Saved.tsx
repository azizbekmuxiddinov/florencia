import { byId, img, priceText } from './data'
import { messageLine } from './Feed'
import { copyText, Cross, Dialog, OrderLinks, useStore } from './ui'

export function Saved({ onClose }: { onClose: () => void }) {
  const { t, lang, saved, toggleSaved, openFeed, toast } = useStore()
  const items = saved.map((id) => byId.get(id)!).filter(Boolean)
  const text = t.msgItems(items.map((it, i) => messageLine(it, i + 1, lang, t.msgNoPrice, t.atDate)).join('\n\n'))
  return (
    <Dialog label={t.savedTitle} onClose={onClose} className="fixed inset-x-0 top-auto bottom-0 m-0 h-[min(88%,760px)] w-full bg-white p-0 lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[520px]">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between bg-pink pl-5">
          <h2 className="text-lead">{t.savedTitle}</h2>
          <button type="button" data-close="" aria-label={t.close} onClick={onClose} className="grid size-14 place-items-center bg-black text-white hover:bg-red focus-visible:outline-offset-[-5px]">
            <Cross />
          </button>
        </div>
        {items.length === 0 ? (
          <p className="max-w-[30ch] px-5 py-10 text-lead">{t.savedEmpty}</p>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto overscroll-contain">
              {items.map((it) => (
                <li key={it.id} className="flex items-stretch border-b-[3px] border-black">
                  <button type="button" onClick={() => openFeed(saved, it.id)} className="flex min-w-0 flex-1 items-center gap-4 text-left hover:bg-pink focus-visible:outline-offset-[-5px]">
                    <img src={img(it.images[0][0], true)} width="78" height="104" alt="" className="h-26 w-19.5 shrink-0 object-cover" />
                    <span className="min-w-0 py-2">
                      <span className="block text-lead leading-tight font-extrabold">{it.cap || it.name[lang]}</span>
                      <span className="mt-1 block text-body">
                        {priceText(it, lang) ? `${priceText(it, lang)}, ${t.atDate}` : t.askPrice}
                      </span>
                    </span>
                  </button>
                  <button type="button" aria-label={`${t.unsave}: ${it.cap || it.name[lang]}`} onClick={() => toggleSaved(it.id)} className="grid w-13 shrink-0 place-items-center hover:bg-red hover:text-white focus-visible:outline-offset-[-5px]">
                    <Cross />
                  </button>
                </li>
              ))}
            </ul>
            <div className="bg-pink px-5 pt-4 pb-[calc(6px+var(--safe-bottom))]">
              <OrderLinks label={t.sendList} text={text} />
              <button type="button" className="min-h-11 w-full text-body font-bold underline decoration-2 underline-offset-4" onClick={() => void copyText(text).then((ok) => toast(ok ? t.copied : t.copyFail))}>
                {t.copy}
              </button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  )
}
