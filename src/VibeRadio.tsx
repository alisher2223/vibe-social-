import { useEffect, useRef, useState } from 'react'
import { Radio, Headphones, Play, Pause, Heart, SkipBack, SkipForward, Volume2, ListMusic, Upload, Music2, Trash2 } from 'lucide-react'

const stations = [
  {id:'groovesalad',name:'Chill & Lo-fi',genre:'DOWNTEMPO · CHILL',desc:'Спокойный фон для общения, игр и ночных разговоров.',url:'https://ice5.somafm.com/groovesalad-128-mp3',fallback:['https://ice6.somafm.com/groovesalad-128-mp3','https://ice4.somafm.com/groovesalad-128-mp3','https://ice1.somafm.com/groovesalad-128-mp3','https://ice2.somafm.com/groovesalad-128-mp3'],tone:'lilac',icon:'🌙'},
  {id:'lush',name:'Dream Pop',genre:'DREAM · INDIE',desc:'Мягкие мелодии и атмосферное звучание.',url:'https://ice5.somafm.com/lush-128-mp3',fallback:['https://ice6.somafm.com/lush-128-mp3','https://ice4.somafm.com/lush-128-mp3','https://ice1.somafm.com/lush-128-mp3','https://ice2.somafm.com/lush-128-mp3'],tone:'pink',icon:'🌸'},
  {id:'beatblender',name:'VIBE Flow',genre:'DEEP · ELECTRONIC',desc:'Ритм для долгих игровых сессий.',url:'https://ice5.somafm.com/beatblender-128-mp3',fallback:['https://ice4.somafm.com/beatblender-128-mp3','https://ice6.somafm.com/beatblender-128-mp3','https://ice1.somafm.com/beatblender-128-mp3','https://ice2.somafm.com/beatblender-128-mp3'],tone:'blue',icon:'💿'},
  {id:'dronezone',name:'Space Ambient',genre:'AMBIENT · SPACE',desc:'Космическая атмосфера, чтобы перезагрузиться.',url:'https://ice5.somafm.com/dronezone-128-mp3',fallback:['https://ice6.somafm.com/dronezone-128-mp3','https://ice4.somafm.com/dronezone-128-mp3','https://ice1.somafm.com/dronezone-128-mp3','https://ice2.somafm.com/dronezone-128-mp3'],tone:'cyan',icon:'🪐'},
  {id:'secretagent',name:'Night Drive',genre:'CINEMATIC · JAZZ',desc:'Музыка для ночного города и дороги.',url:'https://ice5.somafm.com/secretagent-128-mp3',fallback:['https://ice6.somafm.com/secretagent-128-mp3','https://ice4.somafm.com/secretagent-128-mp3','https://ice1.somafm.com/secretagent-128-mp3','https://ice2.somafm.com/secretagent-128-mp3'],tone:'amber',icon:'🌃'},
  {id:'defcon',name:'Cyber Pulse',genre:'SYNTH · ELECTRO',desc:'Электронная энергия и цифровой вайб.',url:'https://ice5.somafm.com/defcon-128-mp3',fallback:['https://ice6.somafm.com/defcon-128-mp3','https://ice4.somafm.com/defcon-128-mp3','https://ice1.somafm.com/defcon-128-mp3','https://ice2.somafm.com/defcon-128-mp3'],tone:'violet',icon:'⚡'}
] as const
type StationId = (typeof stations)[number]['id']
type LocalTrack = {id:string;name:string;url:string;size:number}
type StoredTrack = {id:string;name:string;blob:Blob;size:number}

const openLibraryDatabase = (): Promise<IDBDatabase> => new Promise((resolve,reject)=>{
 if(typeof indexedDB==='undefined'){reject(new Error('IndexedDB недоступен'));return}
 const request=indexedDB.open('vibe-audio-library',1)
 request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('tracks'))db.createObjectStore('tracks',{keyPath:'id'})}
 request.onsuccess=()=>resolve(request.result)
 request.onerror=()=>reject(request.error||new Error('Не удалось открыть библиотеку'))
})
const readLibraryFiles = async (): Promise<StoredTrack[]> => {
 const db=await openLibraryDatabase()
 try{return await new Promise((resolve,reject)=>{const request=db.transaction('tracks','readonly').objectStore('tracks').getAll();request.onsuccess=()=>resolve(request.result as StoredTrack[]);request.onerror=()=>reject(request.error)})}
 finally{db.close()}
}
const saveLibraryFile = async (id:string,name:string,file:File): Promise<void> => {
 const db=await openLibraryDatabase()
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('tracks','readwrite');tx.objectStore('tracks').put({id,name,blob:file,size:file.size});tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Сохранение отменено'))})}
 finally{db.close()}
}
const deleteLibraryFile = async (id:string): Promise<void> => {
 const db=await openLibraryDatabase()
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('tracks','readwrite');tx.objectStore('tracks').delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Удаление отменено'))})}
 finally{db.close()}
}

export default function VibeRadio({onNotice,compact=false,onOpen}:{onNotice:(message:string)=>void;compact?:boolean;onOpen?:()=>void}) {
 const audioRef=useRef<HTMLAudioElement|null>(null)
 const fileInputRef=useRef<HTMLInputElement|null>(null)
 const objectUrls=useRef<string[]>([])
 const streamSources=useRef<string[]>([])
 const streamIndex=useRef(0)
 const [active,setActive]=useState<StationId>('groovesalad')
 const [mode,setMode]=useState<'radio'|'library'>('radio')
 const [playing,setPlaying]=useState(false)
 const [volume,setVolume]=useState(72)
 const [favorites,setFavorites]=useState<StationId[]>([])
 const [favoritesLoaded,setFavoritesLoaded]=useState(false)
 const [showFavorites,setShowFavorites]=useState(false)
 const [tracks,setTracks]=useState<LocalTrack[]>([])
 const [libraryLoaded,setLibraryLoaded]=useState(false)
 const [currentTrackId,setCurrentTrackId]=useState<string|null>(null)
 const station=stations.find(item=>item.id===active) || stations[0]
 const currentTrack=tracks.find(track=>track.id===currentTrackId) || null

 useEffect(()=>{
  try {
   const saved=JSON.parse(localStorage.getItem('vibe-radio-favorites')||'[]')
   if(Array.isArray(saved))setFavorites(saved.filter((id):id is StationId=>stations.some(item=>item.id===id)))
  } catch { /* Ignore invalid local preference data. */ }
  finally { setFavoritesLoaded(true) }
 },[])
 useEffect(()=>{if(!favoritesLoaded)return;try{localStorage.setItem('vibe-radio-favorites',JSON.stringify(favorites))}catch{/* Storage may be unavailable. */}},[favorites,favoritesLoaded])
 useEffect(()=>{
  let cancelled=false
  void readLibraryFiles().then(saved=>{
   if(cancelled)return
   const restored=saved.filter(item=>item.blob instanceof Blob).map(item=>{const url=URL.createObjectURL(item.blob);objectUrls.current.push(url);return{id:item.id,name:item.name,url,size:item.size||item.blob.size}})
   setTracks(restored);setCurrentTrackId(restored[0]?.id||null);setLibraryLoaded(true)
  }).catch(()=>{if(!cancelled){setLibraryLoaded(true);onNotice('Не удалось открыть локальную музыкальную библиотеку. Проверь доступное место в памяти браузера.')}})
  return()=>{cancelled=true}
 },[])
 useEffect(()=>{if(audioRef.current)audioRef.current.volume=volume/100},[volume])
 useEffect(()=>()=>{const audio=audioRef.current;if(audio){audio.pause();audio.removeAttribute('src');audio.load()}objectUrls.current.forEach(url=>URL.revokeObjectURL(url))},[])
 const startSource=(source:string, fallback:string[] = [])=>{
  const audio=audioRef.current
  if(!audio)return
  streamSources.current=[source,...fallback]
  streamIndex.current=0
  audio.pause();audio.src=source;audio.load()
  void audio.play().then(()=>setPlaying(true)).catch(()=>{
   if(streamSources.current.length>1){
    streamIndex.current=1;audio.src=streamSources.current[1];audio.load()
    void audio.play().then(()=>setPlaying(true)).catch(()=>{setPlaying(false);onNotice('Радиопоток не отвечает. Попробуй другую станцию или проверь интернет.')})
   }else{setPlaying(false);onNotice('Не удалось начать воспроизведение. Проверь файл или интернет.')}
  })
 }
 const play=async()=>{
  const audio=audioRef.current
  if(!audio)return
  if(playing){audio.pause();setPlaying(false);return}
  if(mode==='library'&&!currentTrack){onNotice('Сначала добавь аудиофайлы в свою библиотеку.');fileInputRef.current?.click();return}
  const source=mode==='radio'?station.url:currentTrack?.url
  if(!source){onNotice('Сначала выбери музыку для воспроизведения.');return}
  if(audio.src!==source){startSource(source,mode==='radio'?[...station.fallback]:[]);return}
  try{await audio.play();setPlaying(true)}
  catch{setPlaying(false);onNotice('Не удалось начать воспроизведение. Проверь файл или интернет.')}
 }
 const choose=(id:StationId)=>{
  const selected=stations.find(item=>item.id===id)||stations[0]
  setMode('radio');setActive(id)
  if(id===active&&mode==='radio'){if(!playing)void play();return}
  setPlaying(true);startSource(selected.url,[...selected.fallback])
 }
 const chooseTrack=(track:LocalTrack)=>{
  if(mode==='library'&&currentTrackId===track.id){if(!playing)void play();return}
  setCurrentTrackId(track.id);setMode('library');setPlaying(true);startSource(track.url)
 }
 const step=(direction:number)=>{
  if(mode==='library'&&tracks.length){
   const index=tracks.findIndex(item=>item.id===currentTrackId)
   const next=tracks[(Math.max(0,index)+direction+tracks.length)%tracks.length]
   chooseTrack(next);return
  }
  const list=showFavorites?stations.filter(item=>favorites.includes(item.id)):stations
  if(!list.length){onNotice('Добавь станции в избранное, чтобы собрать свою подборку.');return}
  const index=list.findIndex(item=>item.id===active)
  const base=index<0?(direction>0?-1:0):index
  choose(list[(base+direction+list.length)%list.length].id)
 }
 const toggleFavorite=(id:StationId)=>setFavorites(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id])
 const addFiles=async(files:FileList|null)=>{
  if(!files)return
  const accepted=Array.from(files).filter(file=>file.type.startsWith('audio/')||/\.(mp3|wav|m4a|ogg|flac|aac|opus)$/i.test(file.name))
  if(!accepted.length){onNotice('Выбери аудиофайлы: MP3, WAV, M4A, OGG, FLAC и другие поддерживаемые форматы.');return}
  const tooLarge=accepted.filter(file=>file.size>50*1024*1024)
  if(tooLarge.length)onNotice('Файлы больше 50 МБ пропущены: '+tooLarge.map(file=>file.name).join(', '))
  const added:LocalTrack[]=[]
  for(const file of accepted.filter(item=>item.size<=50*1024*1024)){
   const id=typeof crypto!=='undefined'&&'randomUUID' in crypto?crypto.randomUUID():`${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2)}`
   try{await saveLibraryFile(id,file.name.replace(/\.[^.]+$/,''),file);const url=URL.createObjectURL(file);objectUrls.current.push(url);added.push({id,name:file.name.replace(/\.[^.]+$/,''),url,size:file.size})}
   catch{onNotice('Не удалось сохранить «'+file.name+'». Возможно, в памяти браузера недостаточно места.');break}
  }
  if(added.length){setTracks(current=>[...current,...added]);if(!currentTrackId){setCurrentTrackId(added[0].id);setMode('library')}onNotice(`Сохранено треков: ${added.length}. Они останутся в библиотеке на этом устройстве после перезапуска браузера.`)}
  if(fileInputRef.current)fileInputRef.current.value=''
 }
 const removeTrack=async(id:string)=>{
  try{await deleteLibraryFile(id)}catch{onNotice('Не удалось удалить трек из сохранённой библиотеки.');return}
  const removed=tracks.find(track=>track.id===id)
  if(removed){URL.revokeObjectURL(removed.url);objectUrls.current=objectUrls.current.filter(url=>url!==removed.url)}
  const next=tracks.filter(track=>track.id!==id)
  setTracks(next)
  if(currentTrackId===id){audioRef.current?.pause();audioRef.current?.removeAttribute('src');audioRef.current?.load();setPlaying(false);setCurrentTrackId(next[0]?.id||null);if(next[0])setMode('library')}
 }
 const visibleStations=showFavorites?stations.filter(item=>favorites.includes(item.id)):stations
 const displayTitle=mode==='library'?(currentTrack?.name||'Моя музыка'):station.name
 const displayGenre=mode==='library'?'ЛОКАЛЬНАЯ БИБЛИОТЕКА':station.genre
 const displayDesc=mode==='library'?'Твой трек · воспроизведение с этого устройства':station.desc

 return <section className={'vibe-radio'+(compact?' is-compact':'')}>
  <div className="vibe-radio-mini"><div className="vibe-radio-mini-art">{mode==='radio'?station.icon:'🎧'}</div><div className="vibe-radio-mini-info"><strong>{displayTitle}</strong><small>{mode==='radio'?'VIBE RADIO':'МОЯ МУЗЫКА'} · {playing?'ИГРАЕТ':'ПАУЗА'}</small></div><button type="button" aria-label="Предыдущий трек" onClick={()=>step(-1)}><SkipBack size={17}/></button><button type="button" className="vibe-radio-mini-play" aria-label={playing?'Пауза':'Воспроизвести'} onClick={()=>void play()}>{playing?<Pause size={17}/>:<Play size={17}/>}</button><button type="button" aria-label="Следующий трек" onClick={()=>step(1)}><SkipForward size={17}/></button><button type="button" className="vibe-radio-mini-open" onClick={onOpen}>Открыть плеер</button></div>
  <audio ref={audioRef} controls preload="none" aria-label="Аудиоплеер VIBE" playsInline onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>step(1)} onError={()=>{const audio=audioRef.current;if(mode==='radio'&&audio&&streamIndex.current+1<streamSources.current.length){streamIndex.current+=1;audio.src=streamSources.current[streamIndex.current];audio.load();void audio.play().then(()=>setPlaying(true)).catch(()=>{setPlaying(false);onNotice('Оба сервера радиостанции недоступны. Попробуй другую волну.')})}else{setPlaying(false);onNotice(mode==='radio'?'Радиопоток временно недоступен. Проверь интернет или выбери другую волну.':'Не удалось воспроизвести этот аудиофайл.')}}}/>
  <input ref={fileInputRef} className="vibe-radio-file-input" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" multiple onChange={event=>void addFiles(event.target.files)}/>
  <div className="vibe-radio-head"><div><span className="eyebrow">VIBE MUSIC · PLAYER</span><h3>Твоя музыка. Твой вайб.</h3><p>Слушай радио или включай собственные аудиофайлы прямо здесь.</p></div><div className="vibe-radio-mark"><Radio size={23}/><span>{playing?'PLAYING':'READY'}</span></div></div>
  <div className={'vibe-radio-now radio-'+(mode==='radio'?station.tone:'violet')}>
   <div className="vibe-radio-art"><span>{mode==='radio'?station.icon:'🎧'}</span><div className={'vibe-radio-eq'+(playing?' is-playing':'')}><i/><i/><i/><i/><i/><i/><i/></div></div>
   <div className="vibe-radio-info"><small>{playing?'СЕЙЧАС ИГРАЕТ':'ВЫБРАНО'} · {displayGenre}</small><strong>{displayTitle}</strong><p>{displayDesc}</p>
    <div className="vibe-radio-player-controls">
     <button type="button" aria-label="Предыдущий трек или станция" onClick={()=>step(-1)}><SkipBack size={18}/></button>
     <button type="button" className="vibe-radio-play" aria-label={playing?'Пауза':'Воспроизвести'} onClick={()=>void play()}>{playing?<Pause size={20} fill="currentColor"/>:<Play size={20} fill="currentColor"/>}</button>
     <button type="button" aria-label="Следующий трек или станция" onClick={()=>step(1)}><SkipForward size={18}/></button>
     <div className="vibe-radio-volume"><Volume2 size={16}/><input aria-label="Громкость" type="range" min="0" max="100" value={volume} onChange={e=>setVolume(Number(e.target.value))}/></div>
     {mode==='radio'&&<button type="button" aria-label={favorites.includes(active)?'Убрать из избранного':'Добавить в избранное'} className={favorites.includes(active)?'is-favorite':''} onClick={()=>toggleFavorite(active)}><Heart size={18} fill={favorites.includes(active)?'currentColor':'none'}/></button>}
    </div>
    <span className="vibe-radio-credit">{mode==='radio'?'Интернет-радио SomaFM · внешние live-потоки':'Локальные файлы · доступны только на этом устройстве'}</span>
   </div>
  </div>
  <div className="vibe-radio-tabs"><button type="button" className={mode==='radio'?'active':''} onClick={()=>{audioRef.current?.pause();setMode('radio');setPlaying(false)}}><Radio size={15}/> Радио</button><button type="button" className={mode==='library'?'active':''} onClick={()=>{audioRef.current?.pause();setMode('library');setPlaying(false)}}><ListMusic size={15}/> Моя музыка <span>{tracks.length}</span></button><button type="button" className="vibe-radio-upload" onClick={()=>fileInputRef.current?.click()}><Upload size={15}/> Добавить треки</button></div>
  {mode==='radio'?<>
   <div className="vibe-radio-list-head"><div><ListMusic size={16}/><strong>Станции</strong><span>{visibleStations.length}</span></div><button type="button" className={showFavorites?'active':''} onClick={()=>setShowFavorites(value=>!value)}><Heart size={14} fill={showFavorites?'currentColor':'none'}/> Избранное</button></div>
   <div className="vibe-radio-stations">{visibleStations.map(item=><div key={item.id} className={'vibe-radio-station radio-'+item.tone+(active===item.id?' active':'')}><button type="button" className="vibe-radio-station-main" onClick={()=>choose(item.id)}><span>{item.icon}</span><div><strong>{item.name}</strong><small>{item.genre}</small></div><b>{active===item.id&&mode==='radio'&&playing?'♫':'›'}</b></button><button type="button" className={'vibe-radio-station-fav'+(favorites.includes(item.id)?' is-favorite':'')} aria-label={favorites.includes(item.id)?'Убрать из избранного':'В избранное'} onClick={()=>toggleFavorite(item.id)}><Heart size={16} fill={favorites.includes(item.id)?'currentColor':'none'}/></button></div>)}{visibleStations.length===0&&<div className="vibe-radio-empty">В избранном пока пусто. Нажми на сердечко у любой станции, чтобы сохранить её здесь.</div>}</div>
  </>:<>
   <div className="vibe-radio-list-head"><div><Music2 size={16}/><strong>Твоя библиотека</strong><span>{tracks.length}</span></div><span className="vibe-radio-library-note">Локально · без синхронизации</span></div>
   <div className="vibe-radio-library">{!libraryLoaded&&<div className="vibe-radio-empty">Загружаем сохранённую библиотеку…</div>}{tracks.map((track,index)=><div key={track.id} className={'vibe-radio-track'+(currentTrackId===track.id?' active':'')}><button type="button" className="vibe-radio-track-play" onClick={()=>chooseTrack(track)} aria-label={'Слушать '+track.name}>{currentTrackId===track.id&&playing?<span className="vibe-radio-track-bars">♫</span>:<Play size={16}/>}</button><button type="button" className="vibe-radio-track-info" onClick={()=>chooseTrack(track)}><strong>{track.name}</strong><small>Трек {index+1} · {(track.size/1024/1024).toFixed(1)} МБ</small></button><button type="button" className="vibe-radio-track-remove" onClick={()=>removeTrack(track.id)} aria-label={'Удалить '+track.name}><Trash2 size={16}/></button></div>)}{tracks.length===0&&<div className="vibe-radio-empty"><Headphones size={24}/><strong>Здесь пока нет музыки</strong><p>Добавь MP3, WAV, M4A или другой аудиофайл и слушай его в плеере.</p><button type="button" onClick={()=>fileInputRef.current?.click()}><Upload size={15}/> Выбрать музыку</button></div>}</div>
  </>}
  <div className="vibe-radio-foot"><Headphones size={14}/> Переключай треки и станции, регулируй громкость и собирай любимую музыку.</div>
 </section>
}
