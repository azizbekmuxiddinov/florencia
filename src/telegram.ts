type WebApp = {
  platform: string
  ready(): void
  expand(): void
  isVersionAtLeast(v: string): boolean
  setHeaderColor(c: string): void
  setBackgroundColor(c: string): void
  setBottomBarColor?(c: string): void
  disableVerticalSwipes?(): void
  openTelegramLink(url: string): void
  BackButton: { show(): void; hide(): void; onClick(f: () => void): void; offClick(f: () => void): void }
  HapticFeedback: { impactOccurred(s: 'light' | 'medium'): void; notificationOccurred(s: 'success'): void }
}

/** The WebApp object, only when the page really runs inside Telegram. */
export function tg(): WebApp | null {
  const app = (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp
  return app && app.platform !== 'unknown' ? app : null
}

const since = (v: string) => tg()?.isVersionAtLeast(v) ?? false

export function initTelegram(onReady: () => void) {
  const s = document.createElement('script')
  s.src = 'https://telegram.org/js/telegram-web-app.js'
  s.async = true
  s.onload = () => {
    const app = tg()
    if (!app) return
    app.ready()
    app.expand()
    if (since('6.1')) {
      app.setHeaderColor('#E59CCA')
      app.setBackgroundColor('#0F6236')
    }
    if (since('7.10')) app.setBottomBarColor?.('#0F6236')
    // The feed is swiped vertically, which would otherwise close the app.
    if (since('7.7')) app.disableVerticalSwipes?.()
    onReady()
  }
  document.head.append(s)
}

export function haptic(kind: 'light' | 'medium' = 'light') {
  if (since('6.1')) tg()!.HapticFeedback.impactOccurred(kind)
}

/** Returns true when Telegram handled the link itself. */
export function openTelegram(url: string): boolean {
  const app = tg()
  if (!app) return false
  app.openTelegramLink(url)
  return true
}

export function backButton(handler: () => void): () => void {
  if (!since('6.1')) return () => {}
  const b = tg()!.BackButton
  b.onClick(handler)
  b.show()
  return () => {
    b.offClick(handler)
    b.hide()
  }
}
