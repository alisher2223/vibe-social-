import { useEffect, useRef, useState } from 'react'
import { Headphones, Pause, Play, Radio, Sparkles, MessageCircle, AudioWaveform, Users } from 'lucide-react'

type Mood = 'lofi'|'dream'|'night'
const tracks: Record<Mood,{name:string;subtitle:string;url:string;color:string}> = {
  lofi:{name:'Chill & Lo-fi',subtitle:'Спокойный фон для долгих разговоров',url:'https://ice.somafm.com/groovesalad',color:'violet'},
  dream:{name:'Dream Pop',subtitle:'Мягкие мелодии и атмосферное звучание',url:'https://ice.somafm.com/lush',color:'cyan'},
  night:{name:'Night Drive',subtitle:'Музыка для ночного города',url:'https://ice.somafm.com/secretagent',color:'pink'}
}
const words=['Музыка','Космос','Лето','Дружба','Ночь','Мечта','Путешествие','Океан','Свобода','Улыбка','Город','Танец','Звезда','Секрет','Приключение']
const pickWord=()=>words[Math.floor(Math.random()*words.length)]

export default function VibeLounge({onNotice}:{onNotice:(message:string)=>void}) {
 const [mood,setMood]=useState<Mood>('lofi')
 const [playing,setPlaying]=useState(false)
 const [volume,setVolume]=useState(28)
 const [taps,setTaps]=useState(0)
 const [best,setBest]=useState(0)
 const [word,setWord]=useState('Музыка')
 const [chain,setChain]=useState<string[]>([])
 const [entry,setEntry]=useState('')
 const [reaction,setReaction]=useState<'ready'|'go'|'done'>('ready')
 const [reactionTime,setReactionTime]=useState<number|null>(null)
 const audioRef=useRef<HTMLAudioElement|null>(null)
 const startRef=useRef(0)
 const timeoutRef=useRef<number|null>(null)

 useEffect(()=>()=>{if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);audioRef.current?.pause();if(audioRef.current){audioRef.current.removeAttribute('src');audioRef.current.load()}},[])
 useEffect(()=>{if(audioRef.current)audioRef.current.volume=volume/70},[volume])
 const stopMusic=()=>{audioRef.current?.pause();setPlaying(false)}
 const startMusic=()=>{
  const audio=audioRef.current
  if(!audio)return
  audio.src=tracks[mood].url;audio.load();audio.volume=volume/70
  void audio.play().then(()=>setPlaying(true)).catch(()=>{setPlaying(false);onNotice('Не удалось запустить радиопоток. Проверь интернет и попробуй ещё раз.')})
 }
 const changeMood=(next:Mood)=>{
  setMood(next)
  if(playing&&audioRef.current){const audio=audioRef.current;audio.pause();audio.src=tracks[next].url;audio.load();audio.volume=volume/70;void audio.play().then(()=>setPlaying(true)).catch(()=>{setPlaying(false);onNotice('Не удалось переключить радиостанцию.')})}
 }
 const updateVolume=(v:number)=>{setVolume(v);if(audioRef.current)audioRef.current.volume=v/70}
 const addWord=()=>{const v=entry.trim();if(!v)return;if(chain.some(x=>x.toLowerCase()===v.toLowerCase())){onNotice('Это слово уже было в цепочке.');return}setChain(x=>[...x,v]);setEntry('')}
 const startReaction=()=>{if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);setReaction('ready');setReactionTime(null);const delay=1500+Math.random()*3500;timeoutRef.current=window.setTimeout(()=>{setReaction('go');startRef.current=performance.now()},delay)}
 const tapReaction=()=>{if(reaction==='ready'){if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);setReaction('done');setReactionTime(null);return}if(reaction==='go'){const ms=Math.round(performance.now()-startRef.current);setReactionTime(ms);setBest(b=>b?Math.min(b,ms):ms);setReaction('done')}}
 return <section className="vibe-lounge">
  <audio ref={audioRef} preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>{setPlaying(false);onNotice('Радиопоток временно недоступен. Попробуй другую волну.')}}/>
  <div className="lounge-hero"><div className="lounge-hero-copy"><span className="lounge-kicker"><Radio size={13}/> VIBE AFTER HOURS</span><h2>Залетай. Включай вайб.</h2><p>Своя музыка, мини-игры и время с друзьями. Оставайся в комнате и просто кайфуй.</p><div className="lounge-live"><span/> CHILL MODE · NOW PLAYING</div></div><div className="lounge-orb"><div className="lounge-orb-core">V</div><i/><b/><em/></div></div>
  <div className="lounge-content">
   <section className="lounge-player"><div className="lounge-player-top"><span><Headphones size={16}/> VIBE SOUNDROOM</span><small>SOMAFM · LIVE RADIO</small></div><div className={'lounge-track-art '+tracks[mood].color}><div className="lounge-equalizer"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><span>VIBE<br/>RADIO</span><b>♫</b></div><div className="lounge-track-info"><div><strong>{tracks[mood].name}</strong><small>{tracks[mood].subtitle}</small></div><span className="lounge-now"><i/> LIVE</span></div><div className="lounge-moods">{(['lofi','dream','night'] as Mood[]).map(m=><button key={m} className={mood===m?'active':''} onClick={()=>changeMood(m)}>{m==='lofi'?'☁️ Lo-fi':m==='dream'?'🌊 Dream':'🌃 Neon'}</button>)}</div><div className="lounge-controls"><button className="lounge-play" onClick={()=>playing?stopMusic():startMusic()}>{playing?<Pause size={18}/>:<Play size={18}/>} {playing?'Пауза':'Включить музыку'}</button><label><span>Громкость</span><input type="range" min="0" max="70" value={volume} onChange={e=>updateVolume(Number(e.target.value))}/><b>{volume}%</b></label></div><p className="lounge-disclaimer">Настоящие интернет-радиостанции SomaFM. Переключай настроение и слушай музыку фоном.</p></section>
   <div className="lounge-game-heading"><div><span>PLAY TOGETHER</span><h3>Чем займёмся?</h3></div><Sparkles size={22}/></div>
   <div className="lounge-mini-grid">
    <section className="lounge-mini-card word-card"><div className="lounge-mini-icon">🧩</div><span>КОМАНДНАЯ ИГРА</span><h4>Цепочка ассоциаций</h4><p>Продолжайте цепочку слов. Не повторяйтесь — посмотрите, насколько далеко зайдёт ваша компания.</p><div className="word-current"><small>ТЕКУЩЕЕ СЛОВО</small><strong>{chain.length?chain[chain.length-1]:word}</strong></div><div className="lounge-input-row"><input value={entry} onChange={e=>setEntry(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addWord()} placeholder="Твоя ассоциация…"/><button onClick={addWord}>→</button></div><div className="word-chain">{chain.slice(-5).map((w,i)=><span key={i}>{w}</span>)}</div><button className="lounge-reset" onClick={()=>{setChain([]);setWord(pickWord())}}>Новая цепочка ↻</button></section>
    <section className="lounge-mini-card rhythm-card"><div className="lounge-mini-icon">🥁</div><span>РИТМ-ЧЕЛЛЕНДЖ</span><h4>Поймай бит</h4><p>Включи музыку, слушай ритм и нажимай в такт. Устройте соревнование на точность.</p><div className="rhythm-score"><strong>{taps}</strong><small>ТВОИ ТАПЫ</small><b>Рекорд: {best||0} мс</b></div><button className="rhythm-tap" onClick={()=>{setTaps(v=>v+1);setBest(v=>Math.max(v,taps+1))}}><AudioWaveform size={20}/> TAP THE BEAT</button><button className="lounge-reset" onClick={()=>setTaps(0)}>Сбросить счёт</button></section>
    <section className="lounge-mini-card reaction-card"><div className="lounge-mini-icon">⚡</div><span>РЕАКЦИЯ · ДУЭЛЬ</span><h4>Не моргни</h4><p>Нажми «Старт» и жми на большую кнопку, как только она загорится. Не торопись!</p><button className={'reaction-target '+(reaction==='go'?'go':'')} onClick={tapReaction}>{reaction==='go'?'ЖМИ!':reaction==='done'?(reactionTime===null?'Рано! Ещё раз':reactionTime+' мс'):'ЖДИ СИГНАЛА'}</button><div className="reaction-actions"><button onClick={startReaction}>Старт раунда</button><small>Рекорд: {best||'—'}{reactionTime!==null?' · '+reactionTime+' мс':''}</small></div></section>
   </div>
   <div className="lounge-chat-note"><div><MessageCircle size={19}/><div><strong>Общайтесь параллельно</strong><p>Открой личные сообщения или групповой чат VIBE — музыка продолжит играть, пока ты переключаешься по разделам.</p></div></div><span><Users size={15}/> VIBE COMMUNITY</span></div>
  </div>
 </section>
}
