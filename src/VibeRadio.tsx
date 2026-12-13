import { useEffect, useRef, useState } from 'react'
import { Radio, Headphones, Play, Pause, Heart, SkipBack, SkipForward, Volume2, ListMusic } from 'lucide-react'

const stations = [
  {id:'groovesalad',name:'Chill & Lo-fi',genre:'DOWNTEMPO · CHILL',desc:'Спокойный фон для общения, игр и ночных разговоров.',url:'https://ice.somafm.com/groovesalad',tone:'lilac',icon:'🌙'},
  {id:'lush',name:'Dream Pop',genre:'DREAM · INDIE',desc:'Мягкие мелодии и атмосферное звучание.',url:'https://ice.somafm.com/lush',tone:'pink',icon:'🌸'},
  {id:'beatblender',name:'VIBE Flow',genre:'DEEP · ELECTRONIC',desc:'Ритм для долгих игровых сессий.',url:'https://ice.somafm.com/beatblender',tone:'blue',icon:'💿'},
  {id:'dronezone',name:'Space Ambient',genre:'AMBIENT · SPACE',desc:'Космическая атмосфера, чтобы перезагрузиться.',url:'https://ice.somafm.com/dronezone',tone:'cyan',icon:'🪐'},
  {id:'secretagent',name:'Night Drive',genre:'CINEMATIC · JAZZ',desc:'Музыка для ночного города и дороги.',url:'https://ice.somafm.com/secretagent',tone:'amber',icon:'🌃'},
  {id:'defcon',name:'Cyber Pulse',genre:'SYNTH · ELECTRO',desc:'Электронная энергия и цифровой вайб.',url:'https://ice.somafm.com/defcon',tone:'violet',icon:'⚡'}
] as const

type StationId = (typeof stations)[number]['id']

export default function VibeRadio({onNotice}:{onNotice:(message:string)=>void}) {
 const audioRef=useRef<HTMLAudioElement|null>(null)
 const [active,setActive]=useState<StationId>('groovesalad')
 const [playing,setPlaying]=useState(false)
 const [volume,setVolume]=useState(72)
 const [favorites,setFavorites]=useState<StationId[]>([])
 const [favoritesLoaded,setFavoritesLoaded]=useState(false)
 const [showFavorites,setShowFavorites]=useState(false)
 const station=stations.find(item=>item.id===active) || stations[0]

 useEffect(()=>{
  try {
   const saved=JSON.parse(localStorage.getItem('vibe-radio-favorites')||'[]')
   if(Array.isArray(saved))setFavorites(saved.filter((id):id is StationId=>stations.some(item=>item.id===id)))
  } catch { /* Ignore invalid local preference data. */ }
  finally { setFavoritesLoaded(true) }
 },[])
 useEffect(()=>{if(!favoritesLoaded)return;try{localStorage.setItem('vibe-radio-favorites',JSON.stringify(favorites))}catch{/* Storage may be unavailable. */}},[favorites,favoritesLoaded])
 useEffect(()=>{if(audioRef.current)audioRef.current.volume=volume/100},[volume])
 useEffect(()=>()=>{const audio=audioRef.current;if(audio){audio.pause();audio.removeAttribute('src');audio.load()}},[])
 useEffect(()=>{
  const audio=audioRef.current
  if(!audio)return
  audio.pause()
  audio.src=station.url
  audio.load()
  if(playing)void audio.play().catch(()=>{setPlaying(false);onNotice('Не удалось запустить поток. Попробуй другую станцию.')})
 },[active])
 const play=async()=>{
  const audio=audioRef.current
  if(!audio)return
  if(playing){audio.pause();setPlaying(false);return}
  try{await audio.play();setPlaying(true)}catch{setPlaying(false);onNotice('Поток не запустился. Проверь интернет или выбери другую волну.')}
 }
 const choose=(id:StationId)=>{if(id===active){if(!playing)void play();return}setActive(id);setPlaying(true)}
 const step=(direction:number)=>{
  const list=showFavorites?stations.filter(item=>favorites.includes(item.id)):stations
  if(!list.length){onNotice('Добавь станции в избранное, чтобы собрать свою подборку.');return}
  const index=list.findIndex(item=>item.id===active)
  const base=index<0?(direction>0?-1:0):index
  const next=list[(base+direction+list.length)%list.length]
  choose(next.id)
 }
 const toggleFavorite=(id:StationId)=>{
  setFavorites(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id])
 }
 const visibleStations=showFavorites?stations.filter(item=>favorites.includes(item.id)):stations

 return <section className="vibe-radio">
  <audio ref={audioRef} preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>{setPlaying(false);onNotice('Поток временно недоступен. Попробуй другую волну.')}}/>
  <div className="vibe-radio-head"><div><span className="eyebrow">VIBE RADIO · LIVE STREAMS</span><h3>Твоя волна. Твой вайб.</h3><p>Музыка фоном, пока ты общаешься, играешь и знакомишься.</p></div><div className="vibe-radio-mark"><Radio size={23}/><span>{playing?'ON AIR':'READY'}</span></div></div>
  <div className={'vibe-radio-now radio-'+station.tone}>
   <div className="vibe-radio-art"><span>{station.icon}</span><div className={'vibe-radio-eq'+(playing?' is-playing':'')}><i/><i/><i/><i/><i/><i/><i/></div></div>
   <div className="vibe-radio-info"><small>{playing?'СЕЙЧАС В ЭФИРЕ':'ВЫБРАННАЯ СТАНЦИЯ'} · {station.genre}</small><strong>{station.name}</strong><p>{station.desc}</p>
    <div className="vibe-radio-player-controls">
     <button type="button" aria-label="Предыдущая станция" onClick={()=>step(-1)}><SkipBack size={18}/></button>
     <button type="button" className="vibe-radio-play" aria-label={playing?'Пауза':'Воспроизвести'} onClick={()=>void play()}>{playing?<Pause size={20} fill="currentColor"/>:<Play size={20} fill="currentColor"/>}</button>
     <button type="button" aria-label="Следующая станция" onClick={()=>step(1)}><SkipForward size={18}/></button>
     <div className="vibe-radio-volume"><Volume2 size={16}/><input aria-label="Громкость" type="range" min="0" max="100" value={volume} onChange={e=>setVolume(Number(e.target.value))}/></div>
     <button type="button" aria-label={favorites.includes(active)?'Убрать из избранного':'Добавить в избранное'} className={favorites.includes(active)?'is-favorite':''} onClick={()=>toggleFavorite(active)}><Heart size={18} fill={favorites.includes(active)?'currentColor':'none'}/></button>
    </div>
    <span className="vibe-radio-credit">Интернет-радио SomaFM · внешние live-потоки</span>
   </div>
  </div>
  <div className="vibe-radio-list-head"><div><ListMusic size={16}/><strong>Станции</strong><span>{visibleStations.length}</span></div><button type="button" className={showFavorites?'active':''} onClick={()=>setShowFavorites(value=>!value)}><Heart size={14} fill={showFavorites?'currentColor':'none'}/> Избранное</button></div>
  <div className="vibe-radio-stations">{visibleStations.map(item=><div key={item.id} className={'vibe-radio-station radio-'+item.tone+(active===item.id?' active':'')}><button type="button" className="vibe-radio-station-main" onClick={()=>choose(item.id)}><span>{item.icon}</span><div><strong>{item.name}</strong><small>{item.genre}</small></div><b>{active===item.id&&playing?'♫':'›'}</b></button><button type="button" className={'vibe-radio-station-fav'+(favorites.includes(item.id)?' is-favorite':'')} aria-label={favorites.includes(item.id)?'Убрать из избранного':'В избранное'} onClick={()=>toggleFavorite(item.id)}><Heart size={16} fill={favorites.includes(item.id)?'currentColor':'none'}/></button></div>)}{visibleStations.length===0&&<div className="vibe-radio-empty">В избранном пока пусто. Нажми на сердечко у любой станции, чтобы сохранить её здесь.</div>}</div>
  <div className="vibe-radio-foot"><Headphones size={14}/> Выбирай волну, управляй громкостью и сохраняй любимые станции.</div>
 </section>
}
