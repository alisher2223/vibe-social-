import { useEffect, useRef, useState } from 'react'
import { Headphones, Music2, Pause, Play, Radio, Sparkles, MessageCircle, AudioWaveform, Zap, Users } from 'lucide-react'

type Mood = 'lofi'|'dream'|'night'
const tracks: Record<Mood,{name:string;subtitle:string;notes:number[];color:string}> = {
  lofi:{name:'Midnight Lo-fi',subtitle:'Мягкий бит для долгих разговоров',notes:[220,261.63,329.63,392,329.63,261.63,196,261.63],color:'violet'},
  dream:{name:'Dream Waves',subtitle:'Воздушные синтезаторные волны',notes:[261.63,329.63,392,493.88,392,329.63,293.66,349.23],color:'cyan'},
  night:{name:'Neon Night',subtitle:'Ночной городской вайб',notes:[196,246.94,293.66,369.99,293.66,246.94,220,293.66],color:'pink'}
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
 const audioRef=useRef<AudioContext|null>(null)
 const timerRef=useRef<number|null>(null)
 const gainRef=useRef<GainNode|null>(null)
 const noteRef=useRef(0)
 const startRef=useRef(0)
 const timeoutRef=useRef<number|null>(null)

 useEffect(()=>()=>{if(timerRef.current!==null)window.clearInterval(timerRef.current);if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);audioRef.current?.close()},[])
 const stopMusic=()=>{if(timerRef.current!==null)window.clearInterval(timerRef.current);timerRef.current=null;if(gainRef.current&&audioRef.current){const g=gainRef.current;g.gain.cancelScheduledValues(audioRef.current.currentTime);g.gain.setTargetAtTime(0,audioRef.current.currentTime,.18)}setPlaying(false)}
 const startMusic=()=>{
  const Ctx=window.AudioContext||(window as any).webkitAudioContext
  if(!Ctx){onNotice('Твой браузер не поддерживает встроенную музыку.');return}
  const ctx=audioRef.current||new Ctx();audioRef.current=ctx
  void ctx.resume()
  if(timerRef.current!==null)window.clearInterval(timerRef.current)
  const master=ctx.createGain();master.gain.value=volume/100*.18;master.connect(ctx.destination);gainRef.current=master
  const playNote=()=>{
   if(!audioRef.current||!gainRef.current)return
   const now=ctx.currentTime;const track=tracks[mood];const freq=track.notes[noteRef.current%track.notes.length];noteRef.current++
   const osc=ctx.createOscillator();const env=ctx.createGain();const low=ctx.createOscillator();const lowGain=ctx.createGain()
   osc.type='sine';osc.frequency.value=freq;env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(.34,now+.035);env.gain.exponentialRampToValueAtTime(.001,now+1.05);osc.connect(env);env.connect(master);osc.start(now);osc.stop(now+1.1)
   low.type='triangle';low.frequency.value=freq/2;lowGain.gain.setValueAtTime(.0,now);lowGain.gain.linearRampToValueAtTime(.08,now+.05);lowGain.gain.exponentialRampToValueAtTime(.001,now+.8);low.connect(lowGain);lowGain.connect(master);low.start(now);low.stop(now+.85)
  }
  playNote();timerRef.current=window.setInterval(playNote,560);setPlaying(true)
 }
 const changeMood=(next:Mood)=>{setMood(next);if(playing){stopMusic();window.setTimeout(()=>{const Ctx=window.AudioContext||(window as any).webkitAudioContext;if(!Ctx)return;const ctx=audioRef.current||new Ctx();audioRef.current=ctx;void ctx.resume();const master=ctx.createGain();master.gain.value=volume/100*.18;master.connect(ctx.destination);gainRef.current=master;const play=()=>{const t=tracks[next];const f=t.notes[noteRef.current++%t.notes.length];const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.001,ctx.currentTime);g.gain.linearRampToValueAtTime(.28,ctx.currentTime+.04);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+1);o.connect(g);g.connect(master);o.start();o.stop(ctx.currentTime+1)};play();timerRef.current=window.setInterval(play,560);setPlaying(true)},220)}}
 const updateVolume=(v:number)=>{setVolume(v);if(gainRef.current&&audioRef.current)gainRef.current.gain.setTargetAtTime(v/100*.18,audioRef.current.currentTime,.08)}
 const addWord=()=>{const v=entry.trim();if(!v)return;if(chain.some(x=>x.toLowerCase()===v.toLowerCase())){onNotice('Это слово уже было в цепочке.');return}setChain(x=>[...x,v]);setEntry('')}
 const startReaction=()=>{if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);setReaction('ready');setReactionTime(null);const delay=1500+Math.random()*3500;timeoutRef.current=window.setTimeout(()=>{setReaction('go');startRef.current=performance.now()},delay)}
 const tapReaction=()=>{if(reaction==='ready'){if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);setReaction('done');setReactionTime(null);return}if(reaction==='go'){const ms=Math.round(performance.now()-startRef.current);setReactionTime(ms);setBest(b=>b?Math.min(b,ms):ms);setReaction('done')}}
 return <section className="vibe-lounge">
  <div className="lounge-hero"><div className="lounge-hero-copy"><span className="lounge-kicker"><Radio size={13}/> VIBE AFTER HOURS</span><h2>Залетай. Включай вайб.</h2><p>Своя музыка, мини-игры и время с друзьями. Оставайся в комнате и просто кайфуй.</p><div className="lounge-live"><span/> CHILL MODE · NOW PLAYING</div></div><div className="lounge-orb"><div className="lounge-orb-core">V</div><i/><b/><em/></div></div>
  <div className="lounge-content">
   <section className="lounge-player"><div className="lounge-player-top"><span><Headphones size={16}/> VIBE SOUNDROOM</span><small>ORIGINAL SYNTH AMBIENT</small></div><div className={'lounge-track-art '+tracks[mood].color}><div className="lounge-equalizer"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><span>VIBE<br/>RADIO</span><b>♫</b></div><div className="lounge-track-info"><div><strong>{tracks[mood].name}</strong><small>{tracks[mood].subtitle}</small></div><span className="lounge-now"><i/> LIVE</span></div><div className="lounge-moods">{(['lofi','dream','night'] as Mood[]).map(m=><button key={m} className={mood===m?'active':''} onClick={()=>changeMood(m)}>{m==='lofi'?'☁️ Lo-fi':m==='dream'?'🌊 Dream':'🌃 Neon'}</button>)}</div><div className="lounge-controls"><button className="lounge-play" onClick={()=>playing?stopMusic():startMusic()}>{playing?<Pause size={18}/>:<Play size={18}/>} {playing?'Пауза':'Включить музыку'}</button><label><span>Громкость</span><input type="range" min="0" max="70" value={volume} onChange={e=>updateVolume(Number(e.target.value))}/><b>{volume}%</b></label></div><p className="lounge-disclaimer">Это оригинальная фоновая мелодия, создаваемая прямо в браузере. Можно слушать, пока открыт VIBE.</p></section>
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
