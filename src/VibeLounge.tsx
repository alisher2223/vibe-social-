import { useEffect, useRef, useState } from 'react'
import { Headphones, Music2, Sparkles, MessageCircle, AudioWaveform, Users } from 'lucide-react'

const words=['Музыка','Космос','Лето','Дружба','Ночь','Мечта','Путешествие','Океан','Свобода','Улыбка','Город','Танец','Звезда','Секрет','Приключение']
const pickWord=()=>words[Math.floor(Math.random()*words.length)]

export default function VibeLounge({onNotice,onOpenMusic}:{onNotice:(message:string)=>void;onOpenMusic?:()=>void}) {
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

 useEffect(()=>()=>{if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current)},[])
 const addWord=()=>{const v=entry.trim();if(!v)return;if(chain.some(x=>x.toLowerCase()===v.toLowerCase())){onNotice('Это слово уже было в цепочке.');return}setChain(x=>[...x,v]);setEntry('')}
 const startReaction=()=>{if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);setReaction('ready');setReactionTime(null);const delay=1500+Math.random()*3500;timeoutRef.current=window.setTimeout(()=>{setReaction('go');startRef.current=performance.now()},delay)}
 const tapReaction=()=>{if(reaction==='ready'){if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);setReaction('done');setReactionTime(null);return}if(reaction==='go'){const ms=Math.round(performance.now()-startRef.current);setReactionTime(ms);setBest(b=>b?Math.min(b,ms):ms);setReaction('done')}}
 return <section className="vibe-lounge">
  <div className="lounge-hero"><div className="lounge-hero-copy"><span className="lounge-kicker"><Radio size={13}/> VIBE AFTER HOURS</span><h2>Залетай. Включай вайб.</h2><p>Своя музыка, мини-игры и время с друзьями. Оставайся в комнате и просто кайфуй.</p><div className="lounge-live"><span/> CHILL MODE · NOW PLAYING</div></div><div className="lounge-orb"><div className="lounge-orb-core">V</div><i/><b/><em/></div></div>
  <div className="lounge-content">
   <section className="lounge-player lounge-player-global"><div className="lounge-player-top"><span><Headphones size={16}/> VIBE SOUNDROOM</span><small>ONE PLAYER · ALL VIBE</small></div><div className="lounge-track-art violet"><div className="lounge-equalizer"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><span>VIBE<br/>MUSIC</span><b>♫</b></div><div className="lounge-track-info"><div><strong>Музыка всегда с тобой</strong><small>Радио, свои треки и управление воспроизведением в одном месте.</small></div><span className="lounge-now"><i/> PLAYER</span></div><div className="lounge-controls"><button className="lounge-play" onClick={onOpenMusic}><Music2 size={18}/> Открыть музыкальный плеер</button></div><p className="lounge-disclaimer">Основной плеер закрепляется внизу экрана и продолжает работать, когда ты переключаешься между разделами VIBE.</p></section>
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
