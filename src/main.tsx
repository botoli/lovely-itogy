import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUp, Heart, Menu, X } from 'lucide-react'
import { PusheenMascot } from './components/PusheenMascot'
import { loadData, monthNames, number, prettyDate } from './lib/data'
import './styles.css'

type Data = Awaited<ReturnType<typeof loadData>>
const sections = [['numbers','Цифры'], ['calendar','Календарь'], ['rhythm','Ритм'], ['language','Слова'], ['months','Месяцы'], ['time','Машина времени'], ['letter','Письмо']] as const

function currentPage() {
  const hash = window.location.hash.slice(1)
  return sections.some(([id]) => id === hash) ? hash : 'top'
}

function Book({ page, children }: { page: string; children: React.ReactNode }) {
  return <main id="content" tabIndex={-1}>{React.Children.map(children, child => {
    if (!React.isValidElement<{ id?: string; className?: string; children?: React.ReactNode }>(child)) return child
    const id = child.props.id || (child.props.className?.includes('time') ? 'time' : '')
    const parts = React.Children.toArray(child.props.children)
    const heading = parts.findIndex(part => React.isValidElement<{ className?: string }>(part) && part.props.className === 'section-heading')
    if (id === 'time' && React.isValidElement<{ children?: React.ReactNode }>(parts[0])) {
      const timeParts = React.Children.toArray(parts[0].props.children)
      return React.cloneElement(child, {
        id, hidden: id !== page, className: `${child.props.className} book-page`,
        children: <div>{timeParts.slice(0, 3)}<details className="chapter-reveal"><summary>Открыть машину времени <span aria-hidden="true">+</span></summary><div className="chapter-content">{timeParts.slice(3)}</div></details></div>,
      } as React.HTMLAttributes<HTMLElement>)
    }
    return React.cloneElement(child, {
      id,
      hidden: id !== page,
      className: `${child.props.className || ''} book-page`,
      children: heading < 0 ? child.props.children : <>
        {parts[heading]}
        <details className="chapter-reveal" key={id}>
          <summary>Открыть главу <span aria-hidden="true">+</span></summary>
          <div className="chapter-content">{parts.filter((_, index) => index !== heading)}</div>
        </details>
      </>,
    } as React.HTMLAttributes<HTMLElement>)
  })}</main>
}

function App() {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [menu, setMenu] = useState(false)
  const [month, setMonth] = useState(0)
  const [selected, setSelected] = useState('2026-01-01')
  const [letter, setLetter] = useState(false)
  const [page, setPage] = useState(currentPage)
  const [last, setLast] = useState(() => {
    const saved = localStorage.getItem('nash-section') || ''
    return sections.some(([id]) => id === saved) ? saved : ''
  })
  useEffect(() => { loadData().then(setData).catch(() => setError('Не удалось загрузить данные. Запустите обработку и обновите страницу.')) }, [])
  useEffect(() => {
    const navigate = () => {
      const next = currentPage()
      setPage(next)
      setMenu(false)
      if (next !== 'top') { localStorage.setItem('nash-section', next); setLast(next) }
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const day = data?.calendar.find(d => d.date === selected)
  const visibleDays = useMemo(() => data?.calendar.filter(d => Number(d.date.slice(5, 7)) === month + 1) ?? [], [data, month])
  function travel() {
    if (!visibleDays.length) return
    setSelected(visibleDays[Math.floor(Math.random() * visibleDays.length)].date)
    window.location.hash = 'calendar'
  }
  if (error) return <main className="status"><h1>Наш 2026</h1><p role="alert">{error}</p></main>
  if (!data) return <main className="status"><h1>Наш 2026</h1><p>Открываем страницы года…</p></main>
  const { overview: o, statistics: stats, vocabulary: v } = data
  const maxHour = Math.max(...stats.hours)
  const maxMonth = Math.max(...stats.months)
  const firstOffset = (new Date('2026-' + String(month + 1).padStart(2, '0') + '-01T12:00:00Z').getUTCDay() + 6) % 7
  return <>
    <a className="skip" href="#content" onClick={event => { event.preventDefault(); document.getElementById('content')?.focus() }}>К содержанию</a>
    <header className="top"><a className="brand" href="#top">наш <b>2026</b></a><button className="menu-toggle" onClick={() => setMenu(!menu)} aria-expanded={menu}>Главы {menu ? <X size={19} aria-hidden="true"/> : <Menu size={19} aria-hidden="true"/>}</button><nav className={menu ? 'nav open' : 'nav'} aria-label="Главы">{sections.map(([id, label]) => <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined} onClick={() => setMenu(false)}>{label}</a>)}</nav></header>
    <Book page={page}>
      <section id="top" className="hero">
        <div className="hero-copy"><p className="hand">маленькая книга большого года</p><h1>Наш<br/><span>2026</span></h1><p className="hero-sub">360 дней нашей истории</p><p>1 января — 26 декабря 2026<br/><small>Последнее сообщение в экспорте: {prettyDate(o.last)}</small></p><a className="primary" href="#numbers">Начать путешествие</a>{last && last !== 'top' && <a className="resume" href={'#' + last}>Продолжить с последней главы</a>}</div>
        <div className="hero-art"><div className="mascot-backdrop"><span className="hand">для нас</span><PusheenMascot/><span className="mascot-caption">погладь меня</span></div><div className="stamp" aria-hidden="true">2026<br/>♥</div></div>
      </section>
      <section id="numbers" className="section numbers"><div className="section-heading"><span className="chapter">01 / наши страницы</span><h2>Год в цифрах</h2><p>За каждым числом здесь стоят обычные дни, слова и маленькие разговоры.</p></div><div className="number-feature"><span className="hand">сколько всего сказано</span><strong>{number(o.total)}</strong><span>сообщений за год</span></div><div className="number-line"><div><strong>{number(o.activeDays)}</strong><span>дней с перепиской</span></div><div><strong>{number(o.longestStreak)}</strong><span>дней подряд</span></div><div><strong>{number(o.words)}</strong><span>слов в сообщениях</span></div></div><details><summary>Посмотреть подробности</summary><div className="details-grid"><p>Текстовых сообщений: <b>{number(o.textMessages)}</b></p><p>Символов: <b>{number(o.characters)}</b></p><p>Реакций: <b>{number(o.reactions)}</b></p><p>Фото в экспорте: <b>{number(o.media.photo || 0)}</b></p><p>Голосовых: <b>{number(o.media.voice_message || 0)}</b></p><p>Видеосообщений: <b>{number(o.media.video_message || 0)}</b></p><p>Стикеров: <b>{number(o.media.sticker || 0)}</b></p></div><p className="fine">Слова выделены регулярным выражением, без лемматизации; реакции суммируются по полю count.</p></details></section>
      <section id="calendar" className="section calendar-section"><div className="section-heading"><span className="chapter">02 / день за днём</span><h2>Календарь истории</h2><p>Выбери день, чтобы увидеть, сколько сообщений он сохранил.</p></div><div className="calendar-layout"><div><label htmlFor="month">Месяц</label><select id="month" value={month} onChange={e => setMonth(Number(e.target.value))}>{monthNames.map((name,i) => <option value={i} key={name}>{name}</option>)}</select><div className="calendar-grid weekdays">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x => <span key={x}>{x}</span>)}</div><div className="calendar-grid">{Array.from({length:firstOffset},(_,i) => <span key={'blank'+i}/>)}{visibleDays.map(d => <button key={d.date} className={'day intensity-'+(d.total === 0 ? 0 : d.total < 100 ? 1 : d.total < 500 ? 2 : 3)} aria-label={`${prettyDate(d.date)}, сообщений: ${d.total}`} aria-pressed={selected === d.date} onClick={() => setSelected(d.date)}>{Number(d.date.slice(-2))}</button>)}</div><p className="fine">Цвет показывает число сообщений, не качество дня.</p></div><aside className="day-note" aria-live="polite"><span className="hand">открыта страница</span><h3>{prettyDate(selected)}</h3><strong>{number(day?.total ?? 0)}</strong><p>сообщений</p>{Object.entries(day?.people ?? {}).map(([id,count]) => <p key={id}>{o.participants[id] || 'Участник'}: {number(count)}</p>)}{selected > o.last.slice(0,10) && <p className="fine">Этот день выходит за пределы доступного экспорта.</p>}{data.memories.filter(m => m.date === selected).map(m => <blockquote key={m.id}>{m.text}</blockquote>)}</aside></div></section>
      <section id="rhythm" className="section rhythm"><div className="section-heading"><span className="chapter">03 / наш ритм</span><h2>Когда мы общались</h2><p>Даты и время указаны по Москве (МСК, UTC+3).</p></div><div className="rhythm-layout"><div><h3>Время суток</h3><div className="bars hours">{stats.hours.map((n,i) => <div className="bar-col" key={i} title={`${i}:00: ${number(n)}`}><span className="bar" style={{height: `${Math.max(1,n/maxHour*100)}%`}}/><small>{i % 3 === 0 ? i : ''}</small></div>)}</div><p className="fine">Каждый столбик показывает один час. Самый активный: {stats.hours.indexOf(maxHour)}:00, {number(maxHour)} сообщений.</p></div><div className="record"><span className="hand">день-рекорд</span><strong>{o.mostActiveDay ? prettyDate(o.mostActiveDay.date) : 'Нет данных'}</strong><p>{o.mostActiveDay && number(o.mostActiveDay.total)} сообщений</p><span className="moon" aria-hidden="true">☾</span></div></div></section>
      <section id="language" className="section language"><div className="section-heading"><span className="chapter">04 / наш язык</span><h2>Слова, которые<br/>остаются</h2><p>Частоты по написанию слов, без объединения словоформ. Это не оценка чувств.</p></div><div className="word-cloud">{v.words.slice(0,18).map(([word,count],i) => <span key={word} style={{fontSize: `${Math.max(1,2.4-i*.075)}rem`}} title={`${number(count)} раз`}>{word}</span>)}</div><div className="phrase-line"><p><b>{number(o.phrases.love || 0)}</b> сообщений с «люблю тебя», «люблю тя», «тя люблю» или «лю»</p><p><b>{number(o.phrases.morning || 0)}</b> пожеланий доброго утра</p><p><b>{number(o.phrases.night || 0)}</b> сообщений со словами «спокойной ночи»</p><p><b>{number(o.phrases.sweet_dreams || 0)}</b> сообщений со словами «сладких снов»</p></div><p className="fine">Считаются сообщения, а не количество повторов фразы. Одно сообщение может попасть в несколько групп. Поиск по шаблонам приблизительный: он не распознаёт контекст, все формы и опечатки.</p><p className="emoji-line">{v.emoji.slice(0,10).map(([e,n]) => <span key={e} title={number(n)}>{e}</span>)}</p></section>
      <section id="months" className="section months"><div className="section-heading"><span className="chapter">05 / двенадцать глав</span><h2>Месяц за месяцем</h2><p>Двенадцать маленьких глав. Истории и цитаты появятся после ручной проверки.</p></div><div className="month-list">{monthNames.map((name,i) => <button key={name} onClick={() => {setMonth(i); setSelected(`2026-${String(i+1).padStart(2,'0')}-01`); window.location.hash = 'calendar'}}><span>{String(i+1).padStart(2,'0')}</span><strong>{name}</strong><span className="month-bar"><i style={{width: `${stats.months[i]/maxMonth*100}%`}}/></span><small>{number(stats.months[i])}</small></button>)}</div></section>
      <section className="section time"><div><span className="chapter">07 / машина времени</span><h2>Вернуться в один день</h2><p>Выбери месяц или открой случайную страницу календаря.</p><label htmlFor="travelmonth">Месяц путешествия</label><select id="travelmonth" value={month} onChange={e => setMonth(Number(e.target.value))}>{monthNames.map((name,i) => <option key={name} value={i}>{name}</option>)}</select><button className="primary" onClick={travel}>Случайный день</button><label htmlFor="traveldate">Или выбрать дату</label><input id="traveldate" type="date" min="2026-01-01" max="2026-12-26" value={selected} onChange={e => { if (e.target.value) {setSelected(e.target.value); setMonth(Number(e.target.value.slice(5,7))-1)} }}/><a className="text-button" href="#calendar">Открыть день в календаре</a></div></section>
      <section id="letter" className="section final"><span className="chapter">последняя страница</span><h2>Письмо для нас</h2><p>Нажми на конверт, чтобы открыть письмо.</p><button className="envelope" aria-expanded={letter} onClick={() => setLetter(!letter)}><span><Heart size={36} fill="currentColor" aria-hidden="true"/></span><span className="sr-only">{letter ? 'Закрыть письмо' : 'Открыть письмо'}</span></button>{letter && <div className="letter"><Letter /></div>}<p className="ending">Продолжение следует · 2027</p></section>
    </Book><footer className="footer"><span>Наш 2026</span><a href="#top">На главную <ArrowUp size={17} aria-hidden="true"/></a></footer>
  </>
}
function Letter() {
  const [text, setText] = useState('')
  useEffect(() => { fetch('/letter.txt').then(r => r.ok ? r.text() : '').then(setText).catch(() => setText('')) }, [])
  return <p>{text || 'Напишите своё письмо в файле public/letter.txt.'}</p>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
