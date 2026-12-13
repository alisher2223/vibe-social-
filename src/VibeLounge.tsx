import { useEffect, useRef, useState } from 'react'
import { Radio, Sparkles, MessageCircle, Users } from 'lucide-react'

const words=['Космос','Лето','Дружба','Ночь','Мечта','Путешествие','Океан','Свобода','Улыбка','Город','Танец','Звезда','Секрет','Приключение']
const pickWord=()=>words[Math.floor(Math.random()*words.length)]

export default function VibeLounge({onNotice}:{onNotice:(message:string)=>void}) {
 const [taps,setTaps]=useState(0)
 const [bestTap,setBestTap]=useState(0)
 const [word,setWord]=useState('Космос')
 const [chain,setChain]=useState<string[]>([])
 const [entry,setEntry]=useState('')
 const [reaction,setReaction]=useState<'ready'|'go'|'done'>('ready')
 const [reactionTime,setReactionTime]=useState<number|null>(null)
 const [reactionBest,setReactionBest]=useState<number|null>(null)
 const startRef=useRef(0)
 const timeoutRef=useRef<number|null>(null)
 useEffect(()=>()=>{if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current)},[])
 const addWord=()=>{const v=entry.trim();if(!v)return;if(chain.some(x=>x.toLowerCase()===v.toLowerCase())){onNotice('Это слово уже было в цепочке.');return}setChain(x=>[...x,v]);setEntry('')}
 const startReaction=()=>{if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);setReaction('ready');setReactionTime(null);const delay=1500+Math.random()*3500;timeoutRef.current=window.setTimeout(()=>{setReaction('go');startRef.current=performance.now()},delay)}
 const tapReaction=()=>{if(reaction==='ready'){if(timeoutRef.current!==null)window.clearTimeout(timeoutRef.current);setReaction('done');setReactionTime(null);return}if(reaction==='go'){const ms=Math.round(performance.now()-startRef.current);setReactionTime(ms);setReactionBest(b=>b===null?ms:Math.min(b,ms));setReaction('done')}}
 return <section className="vibe-lounge">
  <div className="lounge-hero"><div className="lounge-hero-copy"><span className="lounge-kicker"><Radio size={13}/> VIBE AFTER HOURS</span><h2>Залетай. Играй. Общайся.</h2><p>Мини-игры, быстрые челленджи и время с друзьями — без музыкального плеера.</p><div className="lounge-live"><span/> PLAY TOGETHER</div></div><div className="lounge-orb"><div className="lounge-orb-core">V</div><i/><b/><em/></div></div>
  <div className="lounge-content">
   <div className="lounge-game-heading"><div><span>PLAY TOGETHER</span><h3>Чем займёмся?</h3></div><Sparkles size={22}/></div>
   <div className="lounge-mini-grid">
    <section className="lounge-mini-card word-card"><div className="lounge-mini-icon">🧩</div><span>КОМАНДНАЯ ИГРА</span><h4>Цепочка ассоциаций</h4><p>Продолжайте цепочку слов. Не повторяйтесь — посмотрите, насколько далеко зайдёт ваша компания.</p><div className="word-current"><small>ТЕКУЩЕЕ СЛОВО</small><strong>{chain.length?chain[chain.length-1]:word}</strong></div><div className="lounge-input-row"><input value={entry} onChange={e=>setEntry(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addWord()} placeholder="Твоя ассоциация…"/><button onClick={addWord} disabled={!entry.trim()}>→</button></div><div className="word-chain">{chain.slice(-5).map((w,i)=><span key={i}>{w}</span>)}</div><button className="lounge-reset" onClick={()=>{setChain([]);setWord(pickWord())}}>Новая цепочка ↻</button></section>
    <section className="lounge-mini-card rhythm-card"><div className="lounge-mini-icon">⚡</div><span>БЫСТРЫЙ ЧЕЛЛЕНДЖ</span><h4>Скорость кликов</h4><p>Проверь, сколько раз успеешь нажать за 5 секунд. Соревнуйся с друзьями.</p><div className="rhythm-score"><strong>{taps}</strong><small>ТВОИ НАЖАТИЯ</small><b>Рекорд: {bestTap}</b></div><button className="rhythm-tap" onClick={()=>{setTaps(v=>v+1);setBestTap(v=>Math.max(v,taps+1))}}>НАЖМИ</button><button className="lounge-reset" onClick={()=>{setTaps(0);setBestTap(0)}}>Сбросить счёт</button></section>
    <section className="lounge-mini-card reaction-card"><div className="lounge-mini-icon">🎯</div><span>РЕАКЦИЯ · ДУЭЛЬ</span><h4>Не моргни</h4><p>Нажми «Старт» и жми на большую кнопку, как только она загорится. Не торопись!</p><button className={'reaction-target '+(reaction==='go'?'go':'')} onClick={tapReaction}>{reaction==='go'?'ЖМИ!':reaction==='done'?(reactionTime===null?'Рано! Ещё раз':reactionTime+' мс'):'ЖДИ СИГНАЛА'}</button><div className="reaction-actions"><button onClick={startReaction}>Старт раунда</button><small>Рекорд: {reactionBest===null?'—':reactionBest+' мс'}{reactionTime!==null?' · '+reactionTime+' мс':''}</small></div></section>
   </div>
   <div className="lounge-chat-note"><div><MessageCircle size={19}/><div><strong>Общайтесь параллельно</strong><p>Открой личные сообщения или групповой чат VIBE, чтобы играть и общаться с друзьями.</p></div></div><span><Users size={15}/> VIBE COMMUNITY</span></div>
  </div>
 </section>
}
