import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { BookOpen, Clapperboard, Film, Library, LoaderCircle, Plus, Search, Star, Tv, X, Pencil, Trash2, UploadCloud } from 'lucide-react'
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
  created_by: string | null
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
  want: 'В планах',
  in_progress: 'Смотрю / читаю',
  completed: 'Завершено',
  paused: 'На паузе',
  dropped: 'Не продолжаю',
}
const typeLabels: Record<Exclude<MediaType, 'all'>, string> = {
  movie: 'Фильм', anime: 'Аниме', drama: 'Дорама', manga: 'Манга',
}

async function optimizeCover(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('Выбери изображение обложки.')
  if (file.size > 25 * 1024 * 1024) throw new Error('Размер изображения не должен превышать 25 МБ.')
  if (file.size <= 5 * 1024 * 1024 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return file
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) { bitmap.close(); throw new Error('Браузер не смог обработать изображение.') }
  ctx.fillStyle = '#111522'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Не удалось подготовить изображение.')), 'image/jpeg', 0.88))
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
}

export default function MediaHub({ userId, onLogin }: { userId: string | null; onLogin: () => void }) {
  const [items, setItems] = useState<MediaTitle[]>([])
  const [progress, setProgress] = useState<Record<string, MediaProgress>>({})
  const [category, setCategory] = useState<MediaType>('all')
  const [query, setQuery] = useState('')
  const [mineOnly, setMineOnly] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<Exclude<MediaType, 'all'>>('anime')
  const [year, setYear] = useState('')
  const [genres, setGenres] = useState('')
  const [cover, setCover] = useState('')
  const [coverFile, setCoverFile] = useState<File | null>(null)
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
    (!mineOnly || item.created_by === userId) &&
    (item.title + ' ' + item.synopsis + ' ' + item.genres.join(' ')).toLowerCase().includes(query.trim().toLowerCase())
  ), [items, category, query, mineOnly, userId])

  const resetForm = () => {
    setEditingId(null); setTitle(''); setType('anime'); setYear(''); setGenres(''); setCover(''); setCoverFile(null); setSynopsis(''); setShowForm(false)
  }

  const startEdit = (item: MediaTitle) => {
    setEditingId(item.id); setTitle(item.title); setType(item.media_type); setYear(item.release_year ? String(item.release_year) : '')
    setGenres(item.genres.join(', ')); setCover(item.cover_url || ''); setCoverFile(null); setSynopsis(item.synopsis || ''); setShowForm(true)
    document.querySelector('.media-add-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const addTitle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!userId || !supabase) { onLogin(); return }
    if (!title.trim()) return
    setBusy(true); setNotice('')
    try {
      let coverUrl = cover.trim() || null
      if (coverFile) {
        const prepared = await optimizeCover(coverFile)
        const ext = prepared.name.split('.').pop()?.toLowerCase() || 'jpg'
        const path = userId + '/media-covers/' + crypto.randomUUID() + '.' + ext
        const { error: uploadError } = await supabase.storage.from('vibe-media').upload(path, prepared, { upsert: false, contentType: prepared.type })
        if (uploadError) throw new Error('Не удалось загрузить обложку: ' + uploadError.message)
        coverUrl = supabase.storage.from('vibe-media').getPublicUrl(path).data.publicUrl
      }
      const values = {
        media_type: type, title: title.trim(), synopsis: synopsis.trim(),
        cover_url: coverUrl, genres: genres.split(',').map(value => value.trim()).filter(Boolean).slice(0, 8),
        release_year: year ? Number(year) : null,
      }
      const result = editingId
        ? await supabase.from('media_titles').update(values).eq('id', editingId).eq('created_by', userId)
        : await supabase.from('media_titles').insert({ ...values, created_by: userId })
      if (result.error) throw new Error(result.error.code === '23505' ? 'Такое произведение уже есть в каталоге.' : result.error.message)
      setNotice(editingId ? 'Изменения сохранены.' : 'Добавлено в общий каталог VIBE.')
      resetForm()
      await load()
    } catch (error) {
      setNotice('Не удалось сохранить: ' + (error instanceof Error ? error.message : 'проверь соединение и попробуй ещё раз'))
    } finally { setBusy(false) }
  }

  const deleteTitle = async (item: MediaTitle) => {
    if (!userId || !supabase) { onLogin(); return }
    if (!window.confirm('Удалить «' + item.title + '» из общего каталога?')) return
    setBusy(true)
    const { error } = await supabase.from('media_titles').delete().eq('id', item.id).eq('created_by', userId)
    if (error) setNotice('Не удалось удалить произведение: ' + error.message)
    else { setNotice('Произведение удалено.'); await load() }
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
      <div className="media-hero-actions">
        <button className="publish-button" onClick={() => userId ? setShowForm(value => !value) : onLogin()}><Plus size={16}/> Добавить произведение</button>
        <button className={mineOnly ? 'media-mine-filter active' : 'media-mine-filter'} onClick={() => userId ? setMineOnly(value => !value) : onLogin()}>Мои добавления</button>
      </div>
    </header>

    {showForm && <form className="media-add-form card" onSubmit={addTitle}>
      <div className="media-form-heading"><div><span className="eyebrow">COMMUNITY CATALOG</span><h2>{editingId ? 'Редактировать произведение' : 'Новое произведение'}</h2></div><button type="button" className="icon-button" onClick={resetForm} aria-label="Закрыть"><X size={18}/></button></div>
      <div className="media-form-grid">
        <label>Раздел<select value={type} onChange={e => setType(e.target.value as Exclude<MediaType, 'all'>)}><option value="movie">Фильм</option><option value="anime">Аниме</option><option value="drama">Дорама</option><option value="manga">Манга</option></select></label>
        <label>Название<input value={title} onChange={e => setTitle(e.target.value)} placeholder="Название произведения" maxLength={160} required/></label>
        <label>Год выпуска<input type="number" min="1800" max="2200" value={year} onChange={e => setYear(e.target.value)} placeholder="Например, 2024"/></label>
        <label>Жанры<input value={genres} onChange={e => setGenres(e.target.value)} placeholder="Фэнтези, драма, приключения"/></label>
        <label className="media-form-wide">Ссылка на обложку (необязательно)<input type="url" value={cover} onChange={e => setCover(e.target.value)} placeholder="https://..."/></label>
        <label className="media-cover-upload media-form-wide"><UploadCloud size={18}/><span>{coverFile ? coverFile.name : 'Загрузить обложку с телефона или компьютера'}</span><small>JPG, PNG, WEBP · до 25 МБ</small><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => { setCoverFile(e.target.files?.[0] || null); if (e.target.files?.[0]) setCover('') }}/></label>
        <label className="media-form-wide">Описание<textarea value={synopsis} onChange={e => setSynopsis(e.target.value)} rows={3} maxLength={3000} placeholder="Краткое описание без спойлеров"/></label>
      </div>
      <div className="media-form-actions"><span>Обложка загружается в хранилище VIBE и будет видна всем.</span><button className="publish-button" disabled={busy || !title.trim()}>{busy ? 'Сохраняю…' : editingId ? 'Сохранить изменения' : 'Добавить в каталог'}</button></div>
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
          <div className="media-cover">{item.cover_url ? <img src={item.cover_url} alt={item.title} loading="lazy"/> : <div className={'media-cover-placeholder media-cover-' + item.media_type}><span>{item.media_type === 'manga' ? '漫' : item.media_type === 'anime' ? 'アニメ' : item.media_type === 'drama' ? 'ドラマ' : 'CINEMA'}</span></div>}<span className="media-type-pill">{typeLabels[item.media_type]}</span>{!item.created_by && <span className="media-featured-pill">VIBE PICK</span>}</div>
          <div className="media-card-body"><div className="media-card-title"><h3>{item.title}</h3>{item.release_year && <small>{item.release_year}</small>}</div>
            {item.synopsis && <p>{item.synopsis}</p>}
            <div className="media-genres">{item.genres.map(genre => <span key={genre}>{genre}</span>)}</div>
            <div className="media-progress-control"><select aria-label={'Статус: ' + item.title} value={mine?.status || ''} onChange={e => e.target.value && void saveProgress(item, e.target.value as MediaStatus)}><option value="">Добавить в мой список</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
            {mine && <div className="media-rating"><span>{statusLabels[mine.status]}</span><label><Star size={14}/><select aria-label={'Оценка: ' + item.title} value={mine.rating ?? ''} onChange={e => void saveProgress(item, mine.status, e.target.value ? Number(e.target.value) : null)}><option value="">Оценка</option>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}/10</option>)}</select></label></div>}
            {userId === item.created_by && <div className="media-owner-actions"><button type="button" onClick={() => startEdit(item)}><Pencil size={14}/> Изменить</button><button type="button" onClick={() => void deleteTitle(item)} disabled={busy}><Trash2 size={14}/> Удалить</button></div>}
          </div>
        </article>
      })}</div> :
      <div className="media-empty card"><div className="media-empty-icon"><Library size={27}/></div><h3>{query ? 'Ничего не найдено' : mineOnly ? 'Ты ещё ничего не добавил' : 'Каталог пока пуст'}</h3><p>{query ? 'Попробуй другое название или жанр.' : mineOnly ? 'Добавленные тобой фильмы, аниме, дорамы и манга будут собраны здесь.' : 'Добавь первое произведение — фильм, аниме, дораму или мангу. Другие участники смогут найти его и добавить в свой список.'}</p><button className="publish-button" onClick={() => userId ? setShowForm(true) : onLogin()}><Plus size={16}/> Добавить произведение</button></div>
    }
  </section>
}
