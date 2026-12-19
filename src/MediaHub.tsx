import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { BookOpen, Clapperboard, Film, Library, LoaderCircle, Plus, Search, Star, Tv, X } from 'lucide-react'
import { supabase } from './lib/supabase'

type MediaType = 'all' | 'movie' | 'anime' | 'drama' | 'manga'
type MediaStatus = 'want' | 'in_progress' | 'completed' | 'paused' | 'dropped'
type MediaTitle = {
  id: string
  media_type: Exclude<MediaType, 'all'>
  title: string
  synopsis: string
  cover_url: string | null
  genres: string[]
  release_year: number | null
  created_by: string
}
type MediaProgress = { media_title_id: string; status: MediaStatus; rating: number | null }

const categories: { id: MediaType; label: string; icon: typeof Film }[] = [
  { id: 'all', label: 'Всё', icon: Library },
  { id: 'movie', label: 'Фильмы', icon: Film },
  { id: 'anime', label: 'Аниме', icon: Clapperboard },
  { id: 'drama', label: 'Дорамы', icon: Tv },
  { id: 'manga', label: 'Манга', icon: BookOpen },
]
const statusLabels: Record<MediaStatus, string> = {
  want: 'Хочу посмотреть',
  in_progress: 'Сейчас смотрю',
  completed: 'Завершено',
  paused: 'На паузе',
  dropped: 'Бросил',
}
const typeLabels: Record<Exclude<MediaType, 'all'>, string> = {
  movie: 'Фильм', anime: 'Аниме', drama: 'Дорама', manga: 'Манга',
}

export default function MediaHub({ userId, onLogin }: { userId: string | null; onLogin: () => void }) {
  const [items, setItems] = useState<MediaTitle[]>([])
  const [progress, setProgress] = useState<Record<string, MediaProgress>>({})
  const [category, setCategory] = useState<MediaType>('all')
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<Exclude<MediaType, 'all'>>('anime')
  const [year, setYear] = useState('')
  const [genres, setGenres] = useState('')
  const [cover, setCover] = useState('')
  const [synopsis, setSynopsis] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    if (!supabase) { setLoading(false); setNotice('Подключение к базе данных не настроено.'); return }
    setLoading(true)
    const { data, error } = await supabase.from('media_titles')
      .select('id,media_type,title,synopsis,cover_url,genres,release_year,created_by')
      .order('created_at', { ascending: false }).limit(250)
    if (error) setNotice('Не удалось загрузить каталог: ' + error.message)
    else setItems((data || []) as MediaTitle[])
    if (userId) {
      const { data: mine, error: progressError } = await supabase.from('media_progress')
        .select('media_title_id,status,rating').eq('user_id', userId)
      if (progressError) setNotice('Не удалось загрузить твой список: ' + progressError.message)
      else setProgress(Object.fromEntries((mine || []).map((row: MediaProgress) => [row.media_title_id, row])))
    } else setProgress({})
    setLoading(false)
  }

  useEffect(() => { void load() }, [userId])

  const visible = useMemo(() => items.filter(item =>
    (category === 'all' || item.media_type === category) &&
    (item.title + ' ' + item.synopsis + ' ' + item.genres.join(' ')).toLowerCase().includes(query.trim().toLowerCase())
  ), [items, category, query])

  const addTitle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!userId || !supabase) { onLogin(); return }
    if (!title.trim()) return
    setBusy(true); setNotice('')
    const { error } = await supabase.from('media_titles').insert({
      media_type: type,
      title: title.trim(),
      synopsis: synopsis.trim(),
      cover_url: cover.trim() || null,
      genres: genres.split(',').map(value => value.trim()).filter(Boolean).slice(0, 8),
      release_year: year ? Number(year) : null,
      created_by: userId,
    })
    if (error) setNotice(error.code === '23505' ? 'Такое произведение уже есть в каталоге.' : 'Не удалось добавить: ' + error.message)
    else {
      setTitle(''); setYear(''); setGenres(''); setCover(''); setSynopsis(''); setShowForm(false)
      setNotice('Добавлено в каталог.')
      await load()
    }
    setBusy(false)
  }

  const saveProgress = async (item: MediaTitle, status: MediaStatus, rating?: number | null) => {
    if (!userId || !supabase) { onLogin(); return }
    const current = progress[item.id]
    const next = { media_title_id: item.id, user_id: userId, status, rating: rating === undefined ? (current?.rating ?? null) : rating, updated_at: new Date().toISOString() }
    const { error } = await supabase.from('media_progress').upsert(next, { onConflict: 'media_title_id,user_id' })
    if (error) setNotice('Не удалось сохранить список: ' + error.message)
    else setProgress(value => ({ ...value, [item.id]: { media_title_id: item.id, status, rating: next.rating } }))
  }

  return <section className="tab-panel media-hub">
    <header className="media-hero">
      <div className="media-hero-orb media-hero-orb-one"/><div className="media-hero-orb media-hero-orb-two"/>
      <span className="eyebrow">VIBE UNIVERSE · MEDIA</span>
      <h1>Твоя <em>медиа-вселенная</em></h1>
      <p>Фильмы, аниме, дорамы и манга — собирай коллекцию, делись открытиями и отмечай свой прогресс.</p>
      <button className="publish-button" onClick={() => userId ? setShowForm(value => !value) : onLogin()}><Plus size={16}/> Добавить произведение</button>
    </header>

    {showForm && <form className="media-add-form card" onSubmit={addTitle}>
      <div className="media-form-heading"><div><span className="eyebrow">COMMUNITY CATALOG</span><h2>Новое произведение</h2></div><button type="button" className="icon-button" onClick={() => setShowForm(false)} aria-label="Закрыть"><X size={18}/></button></div>
      <div className="media-form-grid">
        <label>Раздел<select value={type} onChange={e => setType(e.target.value as Exclude<MediaType, 'all'>)}><option value="movie">Фильм</option><option value="anime">Аниме</option><option value="drama">Дорама</option><option value="manga">Манга</option></select></label>
        <label>Название<input value={title} onChange={e => setTitle(e.target.value)} placeholder="Название произведения" maxLength={160} required/></label>
        <label>Год выпуска<input type="number" min="1800" max="2200" value={year} onChange={e => setYear(e.target.value)} placeholder="Например, 2024"/></label>
        <label>Жанры<input value={genres} onChange={e => setGenres(e.target.value)} placeholder="Фэнтези, драма, приключения"/></label>
        <label className="media-form-wide">Ссылка на обложку<input type="url" value={cover} onChange={e => setCover(e.target.value)} placeholder="https://..."/></label>
        <label className="media-form-wide">Описание<textarea value={synopsis} onChange={e => setSynopsis(e.target.value)} rows={3} maxLength={3000} placeholder="Краткое описание без спойлеров"/></label>
      </div>
      <div className="media-form-actions"><span>Добавлять произведения могут авторизованные пользователи.</span><button className="publish-button" disabled={busy || !title.trim()}>{busy ? 'Сохраняю…' : 'Добавить в каталог'}</button></div>
    </form>}

    <div className="media-toolbar">
      <div className="media-categories">{categories.map(({ id, label, icon: Icon }) => <button key={id} className={category === id ? 'active' : ''} onClick={() => setCategory(id)}><Icon size={16}/>{label}</button>)}</div>
      <label className="media-search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Поиск по названию и жанру"/></label>
    </div>

    {notice && <div className="media-notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Скрыть">×</button></div>}
    {loading ? <div className="media-empty card"><LoaderCircle className="media-spin" size={24}/>Загружаем каталог…</div> :
      visible.length ? <div className="media-grid">{visible.map(item => {
        const mine = progress[item.id]
        return <article className="media-card card" key={item.id}>
          <div className="media-cover">{item.cover_url ? <img src={item.cover_url} alt={item.title} loading="lazy"/> : <div className={'media-cover-placeholder media-cover-' + item.media_type}><span>{item.media_type === 'manga' ? '漫' : item.media_type === 'anime' ? 'アニメ' : item.media_type === 'drama' ? 'ドラマ' : 'CINEMA'}</span></div>}<span className="media-type-pill">{typeLabels[item.media_type]}</span></div>
          <div className="media-card-body"><div className="media-card-title"><h3>{item.title}</h3>{item.release_year && <small>{item.release_year}</small>}</div>
            {item.synopsis && <p>{item.synopsis}</p>}
            <div className="media-genres">{item.genres.map(genre => <span key={genre}>{genre}</span>)}</div>
            <div className="media-progress-control"><select aria-label={'Статус: ' + item.title} value={mine?.status || ''} onChange={e => e.target.value && void saveProgress(item, e.target.value as MediaStatus)}><option value="">Добавить в мой список</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
            {mine && <div className="media-rating"><span>{statusLabels[mine.status]}</span><label><Star size={14}/><select aria-label={'Оценка: ' + item.title} value={mine.rating ?? ''} onChange={e => void saveProgress(item, mine.status, e.target.value ? Number(e.target.value) : null)}><option value="">Оценка</option>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}/10</option>)}</select></label></div>}
          </div>
        </article>
      })}</div> :
      <div className="media-empty card"><div className="media-empty-icon"><Library size={27}/></div><h3>{query ? 'Ничего не найдено' : 'Каталог пока пуст'}</h3><p>{query ? 'Попробуй другое название или жанр.' : 'Добавь первое произведение — фильм, аниме, дораму или мангу. Потом его смогут найти и добавить в свой список другие участники VIBE.'}</p><button className="publish-button" onClick={() => userId ? setShowForm(true) : onLogin()}><Plus size={16}/> Добавить первое произведение</button></div>
    }
  </section>
}
