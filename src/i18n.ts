import type { Group } from './data'

export type Lang = 'uz' | 'ru'

type Dict = {
  demo: string
  title: string
  ask: string
  lead: string
  letterLabel: string
  sketch: string
  sketchAlt: (l: string, red: boolean) => string
  pinkField: string
  redField: string
  fieldLabel: string
  letterCta: (l: string) => string
  or: string
  realTitle: string
  realText: string
  shelfTitle: string
  all: string
  groups: Record<Group, string>
  priceLabel: string
  prices: [string, string, string, string]
  pricesShort: [string, string, string, string]
  count: (n: number) => string
  more: (n: number) => string
  empty: string
  reset: string
  save: string
  unsave: string
  savedTitle: string
  savedEmpty: string
  sendList: string
  copy: string
  copied: string
  copyFail: string
  close: string
  next: string
  prev: string
  openVideo: string
  openPost: string
  published: (d: string) => string
  askPrice: string
  sizesAt: string
  atDate: string
  promo: string
  askItem: string
  photo: (n: number) => string
  contactTitle: string
  hours: string
  phones: string
  channel: string
  rest: string
  langName: string
  msgLetter: (l: string, red: boolean, link: string) => string
  msgItems: (lines: string) => string
  msgNoPrice: string
  position: (i: number, n: number) => string
}

const months = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
}

export function formatDate(iso: string, lang: Lang) {
  const [y, m, d] = iso.split('-').map(Number)
  return lang === 'uz' ? `${y}-yil ${d}-${months.uz[m - 1]}` : `${d} ${months.ru[m - 1]} ${y}`
}

const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 10
  const b = n % 100
  if (a === 1 && b !== 11) return one
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few
  return many
}

export const T: Record<Lang, Dict> = {
  uz: {
    demo: 'Demo versiya. FLORENCIA Tashkent rasmiy sayti emas. Rasm va narxlar ochiq Telegram kanaldan olingan.',
    title: 'FLORENCIA Tashkent, demo',
    ask: 'Kimning harfi?',
    lead: 'Bitta harf yozing va uni oq atirgulda ko‘ring.',
    letterLabel: 'Harfingiz',
    sketch: 'Eskiz, foto emas',
    sketchAlt: (l, red) => `Eskiz: ${red ? 'qizil' : 'pushti'} atirgullar ichida oq atirguldan ${l} harfi`,
    pinkField: 'Pushti',
    redField: 'Qizil',
    fieldLabel: 'Atrofidagi atirgullar',
    letterCta: (l) => `«${l}» harfini so‘rash`,
    or: 'yoki',
    realTitle: 'Mana, haqiqiylari',
    realText: 'Do‘kon kanalidan olingan kadrlar. Bosing, postni ko‘rasiz.',
    shelfTitle: 'Qutida nima bo‘lsin?',
    all: 'Hammasi',
    groups: { harf: 'Harf', yurak: 'Yurak', qulupnay: 'Qulupnay', mandarin: 'Mandarin', atirgul: 'Atirgul', guldasta: 'Guldasta', lola: 'Lola', shirinlik: 'Shirinlik', oyinchoq: 'O‘yinchoq' },
    priceLabel: 'Narx bo‘yicha',
    prices: ['Har qanday narx', '500 minggacha', '500 mingdan 1 mln gacha', '1 mln dan yuqori'],
    pricesShort: ['Narx', '500 gacha', '500–1 mln', '1 mln+'],
    count: (n) => `${n} ta post`,
    more: (n) => `Yana ${n} ta`,
    empty: 'Bu narxda post topilmadi.',
    reset: 'Hammasini ko‘rsatish',
    save: 'Saqlash',
    unsave: 'Saqlanganlardan olib tashlash',
    savedTitle: 'Saqlanganlar',
    savedEmpty: 'Hali hech narsa yo‘q. Rasmdagi yurakchani bossangiz, shu yerga tushadi.',
    sendList: 'Ro‘yxatni yuborish',
    copy: 'Matnni nusxalash',
    copied: 'Xabar matni nusxalandi',
    copyFail: 'Nusxalab bo‘lmadi, Telegramdagi matnni yuboring',
    close: 'Yopish',
    next: 'Keyingisi',
    prev: 'Oldingisi',
    openVideo: 'Videoni Telegramda ochish',
    openPost: 'Postni Telegramda ochish',
    published: (d) => `${d} e’lon qilingan`,
    askPrice: 'Narxi do‘kondan so‘raladi',
    sizesAt: 'Narxlar e’lon qilingan sanada shunday edi.',
    atDate: 'e’lon qilingan sanada',
    promo: 'Postda aksiya narxi deb yozilgan.',
    askItem: 'Shuni so‘rash',
    photo: (n) => `${n}-rasm`,
    contactTitle: 'Telegramda yozing',
    hours: 'Ish vaqti',
    phones: 'Telefon',
    channel: 'Telegram kanal',
    rest: 'Qolganlari Telegram kanalda',
    langName: 'O‘zbekcha',
    msgLetter: (l, red, link) =>
      `Assalomu alaykum! Oq atirguldan «${l}» harfi kerak, atrofi ${red ? 'qizil' : 'pushti'} atirgul. O‘lchamlari va narxi qanday?\n\nKanaldagi misol: ${link}`,
    msgItems: (lines) => `Assalomu alaykum! Kanalingizdagi shu postlar bo‘yicha so‘ramoqchiman:\n\n${lines}\n\nHozir qilib bera olasizmi, narxi qancha?`,
    msgNoPrice: 'narxi yozilmagan',
    position: (i, n) => `${n} tadan ${i}-si`,
  },
  ru: {
    demo: 'Демо-версия. Не официальный сайт FLORENCIA Tashkent. Фото и цены из открытого Telegram-канала.',
    title: 'FLORENCIA Tashkent, демо',
    ask: 'Чья буква?',
    lead: 'Напишите одну букву и посмотрите её в белых розах.',
    letterLabel: 'Ваша буква',
    sketch: 'Эскиз, не фото',
    sketchAlt: (l, red) => `Эскиз: буква ${l} из белых роз среди ${red ? 'красных' : 'розовых'}`,
    pinkField: 'Розовые',
    redField: 'Красные',
    fieldLabel: 'Розы вокруг',
    letterCta: (l) => `Спросить про «${l}»`,
    or: 'или',
    realTitle: 'А вот настоящие',
    realText: 'Кадры из канала магазина. Нажмите, чтобы открыть пост.',
    shelfTitle: 'Что положить в коробку?',
    all: 'Всё',
    groups: { harf: 'Буквы', yurak: 'Сердца', qulupnay: 'Клубника', mandarin: 'Мандарин', atirgul: 'Розы', guldasta: 'Букеты', lola: 'Тюльпаны', shirinlik: 'Сладости', oyinchoq: 'Игрушки' },
    priceLabel: 'По цене',
    prices: ['Любая цена', 'До 500 тысяч', 'От 500 тысяч до 1 млн', 'Больше 1 млн'],
    pricesShort: ['Цена', 'До 500', '500–1 млн', '1 млн+'],
    count: (n) => `${n} ${plural(n, 'пост', 'поста', 'постов')}`,
    more: (n) => `Ещё ${n}`,
    empty: 'С такой ценой постов нет.',
    reset: 'Показать всё',
    save: 'Сохранить',
    unsave: 'Убрать из сохранённых',
    savedTitle: 'Сохранённое',
    savedEmpty: 'Пока пусто. Нажмите на сердечко на кадре, и он появится здесь.',
    sendList: 'Отправить список',
    copy: 'Скопировать текст',
    copied: 'Текст сообщения скопирован',
    copyFail: 'Скопировать не вышло, отправьте текст из Telegram',
    close: 'Закрыть',
    next: 'Дальше',
    prev: 'Назад',
    openVideo: 'Открыть видео в Telegram',
    openPost: 'Открыть пост в Telegram',
    published: (d) => `Опубликовано ${d}`,
    askPrice: 'Цену подскажет магазин',
    sizesAt: 'Цены на дату публикации.',
    atDate: 'на дату публикации',
    promo: 'В посте указано, что это цена по акции.',
    askItem: 'Спросить про это',
    photo: (n) => `Фото ${n}`,
    contactTitle: 'Напишите в Telegram',
    hours: 'Часы работы',
    phones: 'Телефон',
    channel: 'Telegram-канал',
    rest: 'Остальное в Telegram-канале',
    langName: 'Русский',
    msgLetter: (l, red, link) =>
      `Здравствуйте! Хочу букву «${l}» из белых роз, вокруг ${red ? 'красные' : 'розовые'} розы. Какие есть размеры и сколько это стоит?\n\nПример из канала: ${link}`,
    msgItems: (lines) => `Здравствуйте! Хочу спросить про эти посты из вашего канала:\n\n${lines}\n\nСможете сделать сейчас и сколько это стоит?`,
    msgNoPrice: 'цена не указана',
    position: (i, n) => `${i} из ${n}`,
  },
}
