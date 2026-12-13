import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, Play, Pause, SkipBack, SkipForward, Heart, ListMusic, Disc3, Volume2, Plus, ChevronDown, LoaderCircle, Headphones, X } from 'lucide-react'

type AudiusTrack = {
  id: string
  title: string
  duration?: number
  artwork?: Record<string, string> | null
  user?: { name?: string; handle?: string }
  genre?: string
  mood?: string
  album?: { title?: string } | null
  permalink?: string
}
type Playlist = { id: string; name: string; trackIds: string[] }
type Tab = 'discover' | 'search' | 'playlists' | 'favorites' | 'albums'
const API = 'https://discoveryprovider.audius.co/v1'
const APP_NAME = 'VIBE'

async function audius(path: string): Promise<any> {
  const response = await fetch(`${API}${path}`)
  if (!response.ok) throw new Error(`Музыкальный каталог временно недоступен (${response.status}).`)
  const json = await response.json()
  if (json?.data === undefined) throw new Error('Музыкальный сервис вернул пустой ответ.')
  return json.data
}
const artwork = (track: AudiusTrack) => track.artwork?.['480x480'] || track.artwork?.['150x150'] || ''
const formatTime = (seconds = 0) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}
const readStored = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback } catch { return fallback }
}

export default function VibeRadio({ onNotice, compact = false, onOpen }: { onNotice: (message: string) => void; compact?: boolean; onOpen: () => void }) {
  const [tab, setTab] = useState<Tab>('discover')
  const [tracks, setTracks] = useState<AudiusTrack[]>([])
  const [cachedTracks, setCachedTracks] = useState<AudiusTrack[]>(() => readStored('vibe-music-track-cache', []))
  const [searchResults, setSearchResults] = useState<AudiusTrack[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [catalogError, setCatalogError] = useState('')
  const [current, setCurrent] = useState<AudiusTrack | null>(null)
  const [playing, setPlaying] = useState(false)
  const [playerVisible, setPlayerVisible] = useState(true)
  const [favorites, setFavorites] = useState<string[]>(() => readStored('vibe-music-favorites', []))
  const [playlists, setPlaylists] = useState<Playlist[]>(() => readStored('vibe-music-playlists', []))
  const [activePlaylist, setActivePlaylist] = useState<string | null>(null)
  const [newPlaylist, setNewPlaylist] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [volume, setVolume] = useState(75)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const audioRef = useRef<HTMLAudioElement>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    audius(`/tracks/trending?limit=24&app_name=${APP_NAME}`)
      .then((data: AudiusTrack[]) => { if (!cancelled) { setTracks(data || []); setCachedTracks(old => [...(data || []), ...old].filter((t, i, a) => a.findIndex(x => x.id === t.id) === i).slice(0, 250)); setCatalogError('') } })
      .catch(error => { if (!cancelled) setCatalogError(error instanceof Error ? error.message : 'Не удалось загрузить каталог.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => { localStorage.setItem('vibe-music-favorites', JSON.stringify(favorites)) }, [favorites])
  useEffect(() => { localStorage.setItem('vibe-music-track-cache', JSON.stringify(cachedTracks)) }, [cachedTracks])
  useEffect(() => { localStorage.setItem('vibe-music-playlists', JSON.stringify(playlists)) }, [playlists])
  useEffect(() => { if (audioRef.current) audioRef.current.volume = volume / 100 }, [volume])
  useEffect(() => () => { if (searchTimer.current) clearTimeout(searchTimer.current) }, [])

  const runSearch = (value: string) => {
    setQuery(value)
    if (searchTimer.current) clearTimeout(searchTimer.current)
    if (!value.trim()) { setSearchResults([]); return }
    searchTimer.current = setTimeout(async () => {
      setLoading(true); setCatalogError('')
      try {
        const data = await audius(`/tracks/search?query=${encodeURIComponent(value.trim())}&limit=30&app_name=${APP_NAME}`)
        setSearchResults(data || []); setCachedTracks(old => [...(data || []), ...old].filter((t, i, a) => a.findIndex(x => x.id === t.id) === i).slice(0, 250))
      } catch (error) { setCatalogError(error instanceof Error ? error.message : 'Поиск временно недоступен.') }
      finally { setLoading(false) }
    }, 350)
  }

  const playTrack = async (track: AudiusTrack) => {
    const audio = audioRef.current
    if (!audio) return
    if (current?.id === track.id && playing) { audio.pause(); setPlaying(false); return }
    if (current?.id === track.id && audio.src) {
      try { await audio.play(); setPlaying(true) } catch { onNotice('Браузер не разрешил воспроизведение. Нажми Play ещё раз.'); }
      return
    }
    setCurrent(track); setPlaying(false); setPlayerVisible(true); setProgress(0)
    audio.pause()
    audio.src = `${API}/tracks/${encodeURIComponent(track.id)}/stream?app_name=${APP_NAME}`
    audio.load()
    try { await audio.play(); setPlaying(true) }
    catch { setPlaying(false); onNotice('Не удалось запустить этот трек. Попробуй другой — доступность зависит от автора и источника.'); }
  }

  const nextTrack = (direction: number) => {
    const list = tab === 'search' ? searchResults : tab === 'favorites' ? tracks.filter(t => favorites.includes(t.id)) : tracks
    if (!list.length) return
    const index = list.findIndex(t => t.id === current?.id)
    const next = list[(Math.max(0, index) + direction + list.length) % list.length]
    void playTrack(next)
  }
  const toggleFavorite = (id: string) => setFavorites(items => items.includes(id) ? items.filter(x => x !== id) : [...items, id])
  const createPlaylist = () => {
    const name = newPlaylist.trim()
    if (!name) return
    const item = { id: `pl-${Date.now()}`, name, trackIds: [] }
    setPlaylists(items => [...items, item]); setActivePlaylist(item.id); setNewPlaylist(''); setShowCreate(false); setTab('playlists')
  }
  const addToPlaylist = (playlistId: string, trackId: string) => {
    setPlaylists(items => items.map(p => p.id === playlistId ? { ...p, trackIds: p.trackIds.includes(trackId) ? p.trackIds : [...p.trackIds, trackId] } : p))
    onNotice('Трек добавлен в плейлист.')
  }
  const allKnown = useMemo(() => [...tracks, ...searchResults, ...cachedTracks].filter((t, i, arr) => arr.findIndex(x => x.id === t.id) === i), [tracks, searchResults, cachedTracks])
  const displayed = tab === 'search' ? searchResults : tab === 'favorites' ? allKnown.filter(t => favorites.includes(t.id)) : tab === 'playlists' && activePlaylist ? allKnown.filter(t => playlists.find(p => p.id === activePlaylist)?.trackIds.includes(t.id)) : tracks
  const albums = useMemo(() => {
    const map = new Map<string, AudiusTrack>()
    allKnown.forEach(t => { const name = t.album?.title; if (name) map.set(name, t) })
    return [...map.entries()]
  }, [allKnown])
  const currentArtwork = current ? artwork(current) : ''
  const dismissPlayer = () => { audioRef.current?.pause(); setPlaying(false); setPlayerVisible(false) }
  const sharedAudio = <audio className="vibe-music-audio" ref={audioRef} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={e => setProgress(e.currentTarget.currentTime)} onLoadedMetadata={e => setDuration(e.currentTarget.duration || 0)} onEnded={() => nextTrack(1)} onError={() => { setPlaying(false); onNotice('Поток этого трека недоступен. Попробуй другой трек.') }}/>

  if (compact) return <>
    {sharedAudio}
    {current && playerVisible && <section className="vibe-music-mini">
    <div className="vibe-music-mini-cover">{currentArtwork ? <img src={currentArtwork} alt=""/> : <Disc3 size={22}/>}</div>
    <div className="vibe-music-mini-meta"><strong>{current?.title || 'VIBE Music'}</strong><small>{current?.user?.name || (playing ? 'Сейчас играет' : 'Выбери музыку')}</small></div>
    <button type="button" aria-label="Предыдущий трек" onClick={() => nextTrack(-1)}><SkipBack size={17}/></button>
    <button type="button" className="vibe-music-mini-play" aria-label={playing ? 'Пауза' : 'Воспроизвести'} onClick={() => { if (current) void playTrack(current); else onOpen() }}>{playing ? <Pause size={17}/> : <Play size={17}/>}</button>
    <button type="button" aria-label="Следующий трек" onClick={() => nextTrack(1)}><SkipForward size={17}/></button>
    <button type="button" className="vibe-music-mini-open" onClick={onOpen}>Открыть</button>
    <button type="button" aria-label="Скрыть мини-плеер" onClick={dismissPlayer}><X size={16}/></button>
  </section>}
  </>

  return <>
    {sharedAudio}
    <section className="vibe-music-page">
    <div className="vibe-music-hero">
      <div><span className="vibe-music-kicker"><Headphones size={14}/> VIBE MUSIC</span><h1>Твоя музыка.<br/><em>Твой мир.</em></h1><p>Открывай новых артистов, находи любимые треки и собирай свои плейлисты.</p></div>
      <div className="vibe-music-hero-disc"><Disc3 size={118} strokeWidth={1}/><span>V</span></div>
    </div>
    <div className="vibe-music-search"><Search size={19}/><input value={query} onChange={e => { runSearch(e.target.value); if (e.target.value.trim()) setTab('search') }} onKeyDown={e => { if (e.key === 'Enter') setTab('search') }} placeholder="Найти песню, исполнителя или настроение…"/>{query && <button type="button" onClick={() => { setQuery(''); setSearchResults([]); setTab('discover') }}><X size={17}/></button>}</div>
    <nav className="vibe-music-tabs">
      {([['discover','Для тебя'],['search','Поиск'],['albums','Альбомы'],['playlists','Плейлисты'],['favorites','Избранное']] as [Tab,string][]).map(([id,label]) => <button type="button" key={id} className={tab===id?'active':''} onClick={() => setTab(id)}>{label}</button>)}
    </nav>
    {tab === 'albums' ? <div className="vibe-music-albums">{albums.length ? albums.map(([name,track]) => <button type="button" key={name} onClick={() => void playTrack(track)}><span className="vibe-music-album-art">{artwork(track) ? <img src={artwork(track)} alt=""/> : <Disc3/>}</span><strong>{name}</strong><small>{track.user?.name || 'Исполнитель'}</small></button>) : <p className="vibe-music-empty">Альбомы появятся вместе с найденными треками. Попробуй поиск.</p>}</div> :
      tab === 'playlists' && !activePlaylist ? <div className="vibe-music-playlists"><button type="button" className="vibe-music-create" onClick={() => setShowCreate(true)}><Plus size={20}/> Создать плейлист</button>{playlists.map(p => <button type="button" key={p.id} onClick={() => setActivePlaylist(p.id)}><ListMusic size={22}/><span><strong>{p.name}</strong><small>{p.trackIds.length} треков</small></span></button>)}{!playlists.length && <p className="vibe-music-empty">Создай первый плейлист и собирай музыку по настроению.</p>}</div> :
      <div className="vibe-music-track-section">
        <div className="vibe-music-section-title"><div><span>{tab === 'search' ? 'РЕЗУЛЬТАТЫ ПОИСКА' : tab === 'favorites' ? 'ТВОЯ КОЛЛЕКЦИЯ' : activePlaylist ? playlists.find(p => p.id === activePlaylist)?.name : 'СЕЙЧАС В ТРЕНДЕ'}</span><h2>{tab === 'search' ? 'Найдено для тебя' : tab === 'favorites' ? 'Избранные треки' : activePlaylist ? 'Твой плейлист' : 'Открой что-то новое'}</h2></div>{activePlaylist && <button type="button" onClick={() => setActivePlaylist(null)}><ChevronDown size={16}/> Все плейлисты</button>}</div>
        {loading && <div className="vibe-music-loading"><LoaderCircle size={18}/> Загружаем музыку…</div>}
        {catalogError && <div className="vibe-music-error">{catalogError}<button type="button" onClick={() => { setCatalogError(''); if (tab==='search' && query) runSearch(query) }}>Повторить</button></div>}
        {!loading && !catalogError && displayed.length === 0 && <p className="vibe-music-empty">{tab==='search'?'Введи название песни или исполнителя в строке поиска.':tab==='favorites'?'Пока нет избранных треков. Нажми на сердечко у песни.':'Пока нет треков в этом разделе.'}</p>}
        {displayed.map(track => <div className={'vibe-music-track'+(current?.id===track.id?' is-current':'')} key={track.id}>
          <button type="button" className="vibe-music-track-cover" onClick={() => void playTrack(track)}>{artwork(track) ? <img src={artwork(track)} alt="Обложка"/> : <Disc3/>}<span>{current?.id===track.id&&playing?<Pause size={18}/>:<Play size={18}/>}</span></button>
          <button type="button" className="vibe-music-track-info" onClick={() => void playTrack(track)}><strong>{track.title}</strong><small>{track.user?.name || 'Неизвестный исполнитель'}{track.album?.title ? ` · ${track.album.title}` : ''}</small></button>
          <span className="vibe-music-track-duration">{formatTime(track.duration)}</span>
          <button type="button" className={favorites.includes(track.id)?'is-favorite':''} aria-label="В избранное" onClick={() => toggleFavorite(track.id)}><Heart size={17} fill={favorites.includes(track.id)?'currentColor':'none'}/></button>
          {playlists.length>0 && <details className="vibe-music-add"><summary aria-label="Добавить в плейлист"><Plus size={17}/></summary><div>{playlists.map(p=><button type="button" key={p.id} onClick={() => addToPlaylist(p.id,track.id)}>{p.name}</button>)}</div></details>}
        </div>)}
      </div>}
    {showCreate && <div className="vibe-music-dialog"><form onSubmit={e => { e.preventDefault(); createPlaylist() }}><button type="button" className="vibe-music-dialog-close" onClick={() => setShowCreate(false)}><X size={18}/></button><h3>Новый плейлист</h3><input autoFocus maxLength={48} value={newPlaylist} onChange={e => setNewPlaylist(e.target.value)} placeholder="Например, Ночной вайб"/><button type="submit" disabled={!newPlaylist.trim()}>Создать</button></form></div>}
    {current && playerVisible && <div className="vibe-music-player">
      <div className="vibe-music-player-track"><div className="vibe-music-player-cover">{currentArtwork ? <img src={currentArtwork} alt=""/> : <Disc3/>}</div><div><strong>{current?.title || 'Выбери свой трек'}</strong><small>{current?.user?.name || 'VIBE Music'}</small></div></div>
      <div className="vibe-music-player-center"><div className="vibe-music-controls"><button type="button" onClick={() => nextTrack(-1)}><SkipBack size={19}/></button><button type="button" className="vibe-music-main-play" onClick={() => current ? void playTrack(current) : onNotice('Сначала выбери трек из каталога.')}>{playing ? <Pause size={21} fill="currentColor"/> : <Play size={21} fill="currentColor"/>}</button><button type="button" onClick={() => nextTrack(1)}><SkipForward size={19}/></button></div><div className="vibe-music-timeline"><span>{formatTime(progress)}</span><input aria-label="Перемотка" type="range" min="0" max={duration || 0} step="1" value={Math.min(progress,duration||0)} onChange={e => { const value=Number(e.target.value); if(audioRef.current) audioRef.current.currentTime=value; setProgress(value) }}/><span>{formatTime(duration)}</span></div></div>
      <div className="vibe-music-player-volume"><Volume2 size={17}/><input aria-label="Громкость" type="range" min="0" max="100" value={volume} onChange={e => setVolume(Number(e.target.value))}/><button type="button" aria-label="Скрыть плеер" onClick={dismissPlayer}><X size={17}/></button></div>
    </div>}
    <p className="vibe-music-attribution">Музыкальный каталог Audius · доступность треков и права на воспроизведение определяются авторами.</p>
    
  </section>
  </>
}
