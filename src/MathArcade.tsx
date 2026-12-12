import { useState } from 'react'
import { Calculator, Trophy, Sparkles, RefreshCw, Users, Crown } from 'lucide-react'

type Mode = 'battle' | 'speed' | 'sequence' | 'beauty'
type Question = { text: string; answer: number }
type Player = { name: string; score: number }
const makeQuestion = (): Question => {
  const a = Math.floor(Math.random() * 30) + 2
  const b = Math.floor(Math.random() * 20) + 2
  const op = ['+', '−', '×'][Math.floor(Math.random() * 3)]
  return { text: op === '+' ? a + ' + ' + b : op === '−' ? Math.max(a,b) + ' − ' + Math.min(a,b) : a + ' × ' + b, answer: op === '+' ? a+b : op === '−' ? Math.abs(a-b) : a*b }
}
const sequences = [
  {q:'3, 6, 12, 24, ?',a:48,h:'Каждый раз умножаем на 2.'},
  {q:'2, 5, 10, 17, 26, ?',a:37,h:'Прибавляем 3, 5, 7, 9, 11.'},
  {q:'1, 1, 2, 3, 5, 8, ?',a:13,h:'Каждое число — сумма двух предыдущих.'},
  {q:'100, 90, 81, 73, 66, ?',a:60,h:'Вычитаем 10, 9, 8, 7, затем 6.'},
]
const BATTLE_ROUNDS = 5

export default function MathArcade({onNotice}:{onNotice:(message:string)=>void}) {
  const [mode,setMode]=useState<Mode>('battle')
  const [question,setQuestion]=useState<Question>(makeQuestion)
  const [answer,setAnswer]=useState('')
  const [score,setScore]=useState(0)
  const [round,setRound]=useState(1)
  const [checked,setChecked]=useState(false)
  const [seq,setSeq]=useState(0)
  const [seqAnswer,setSeqAnswer]=useState('')
  const [beauty,setBeauty]=useState('')
  const [beautyVotes,setBeautyVotes]=useState<number[]>([])
  const [showHint,setShowHint]=useState(false)

  const [playersText,setPlayersText]=useState('Игрок 1, Игрок 2')
  const [players,setPlayers]=useState<Player[]>([])
  const [playerIndex,setPlayerIndex]=useState(0)
  const [battleRound,setBattleRound]=useState(1)
  const [battleQuestion,setBattleQuestion]=useState<Question>(makeQuestion)
  const [battleAnswer,setBattleAnswer]=useState('')
  const [battleChecked,setBattleChecked]=useState(false)
  const [battleFinished,setBattleFinished]=useState(false)
  const [lastCorrect,setLastCorrect]=useState(false)

  const current=sequences[seq]
  const next=()=>{setQuestion(makeQuestion());setAnswer('');setChecked(false);setRound(r=>r+1)}
  const reset=()=>{setScore(0);setRound(1);setQuestion(makeQuestion);setAnswer('');setChecked(false);setSeq(0);setSeqAnswer('');setBeauty('');setBeautyVotes([]);setShowHint(false)}
  const vote=()=>{const n=Number(beauty);if(!Number.isInteger(n)||n<1||n>10){onNotice('Введи целое число от 1 до 10.');return}setBeautyVotes(v=>[...v,n]);setBeauty('')}
  const startBattle=()=>{
    const names=playersText.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean).filter((x,i,a)=>a.findIndex(y=>y.toLowerCase()===x.toLowerCase())===i).slice(0,8)
    if(names.length<2){onNotice('Для математического баттла нужно минимум 2 игрока.');return}
    setPlayers(names.map(name=>({name,score:0})));setPlayerIndex(0);setBattleRound(1);setBattleQuestion(makeQuestion());setBattleAnswer('');setBattleChecked(false);setBattleFinished(false);setLastCorrect(false)
  }
  const submitBattleAnswer=()=>{
    if(!battleAnswer.trim()||battleChecked)return
    const correct=Number(battleAnswer)===battleQuestion.answer
    setLastCorrect(correct)
    setPlayers(prev=>prev.map((p,i)=>i===playerIndex?{...p,score:p.score+(correct?2:0)}:p))
    setBattleChecked(true)
  }
  const nextBattleTurn=()=>{
    if(playerIndex+1<players.length){setPlayerIndex(i=>i+1)}
    else if(battleRound<BATTLE_ROUNDS){setBattleRound(r=>r+1);setPlayerIndex(0)}
    else {setBattleFinished(true);return}
    setBattleQuestion(makeQuestion());setBattleAnswer('');setBattleChecked(false);setLastCorrect(false)
  }
  const resetBattle=()=>{setPlayers([]);setBattleFinished(false);setBattleChecked(false);setBattleAnswer('');setPlayersText('Игрок 1, Игрок 2')}

  return <div className="math-arcade">
    <div className="math-arcade-head"><div><span className="eyebrow">VIBE BRAIN · PLAY SMART</span><h3>Математическая арена</h3><p>Собирай друзей, соревнуйся в скорости и забирай победу.</p></div><Calculator size={28}/></div>
    <div className="math-mode-tabs">
      <button className={mode==='battle'?'active':''} onClick={()=>setMode('battle')}>⚔️ Баттл друзей</button>
      <button className={mode==='speed'?'active':''} onClick={()=>setMode('speed')}>⚡ Быстрый счёт</button>
      <button className={mode==='sequence'?'active':''} onClick={()=>setMode('sequence')}>🧩 Числовой ряд</button>
      <button className={mode==='beauty'?'active':''} onClick={()=>setMode('beauty')}>👑 Красота чисел</button>
    </div>

    {mode==='battle'&&<div className="math-challenge math-battle">
      {players.length===0&&<div className="battle-setup"><div className="battle-icon"><Users size={24}/></div><span className="math-label">VIBE MULTIPLAYER · PASS THE PHONE</span><h4>Математический баттл</h4><p>Добавьте от 2 до 8 игроков. Каждый отвечает по очереди на одном устройстве. За правильный ответ — 2 очка. Пять раундов решат, кто чемпион.</p><label htmlFor="battle-players">Имена игроков</label><textarea id="battle-players" value={playersText} onChange={e=>setPlayersText(e.target.value)} placeholder="Алишер, Мадина, ..." /><small>Разделяй имена запятыми или с новой строки.</small><button className="publish-button" onClick={startBattle}>Начать баттл <Trophy size={15}/></button></div>}
      {players.length>0&&!battleFinished&&<><div className="battle-topline"><span>Раунд {battleRound} из {BATTLE_ROUNDS}</span><b>Ход {playerIndex+1} / {players.length}</b></div><div className="battle-scoreboard">{players.map((p,i)=><div key={p.name} className={i===playerIndex?'current':''}><span>{i===playerIndex?'▶ ':''}{p.name}</span><b>{p.score}</b></div>)}</div><div className="battle-turn-card"><span className="math-label">СЕЙЧАС ИГРАЕТ</span><h4>{players[playerIndex]?.name}</h4><div className="math-equation">{battleQuestion.text} <span>= ?</span></div><div className="math-answer-row"><input type="number" inputMode="numeric" value={battleAnswer} onChange={e=>setBattleAnswer(e.target.value)} onKeyDown={e=>e.key==='Enter'&&submitBattleAnswer()} placeholder="Твой ответ" disabled={battleChecked}/>{!battleChecked?<button className="publish-button" onClick={submitBattleAnswer}>Ответить</button>:<button className="publish-button" onClick={nextBattleTurn}>{playerIndex+1===players.length&&battleRound===BATTLE_ROUNDS?'Результаты':'Передать ход'} <RefreshCw size={14}/></button>}</div>{battleChecked&&<p className={lastCorrect?'math-correct':'math-wrong'}>{lastCorrect?'Верно! +2 очка ✨':'Неверно. Правильный ответ: '+battleQuestion.answer}</p>}<small>Передай устройство следующему игроку после ответа.</small></div></>}
      {battleFinished&&<div className="battle-results"><div className="battle-icon"><Crown size={27}/></div><span className="math-label">BATTLE COMPLETE</span><h4>Итоги баттла</h4>{[...players].sort((a,b)=>b.score-a.score).map((p,i)=><div className={'battle-result-row '+(i===0?'winner':'')} key={p.name}><span>{i===0?'👑':i+1+'.'} {p.name}</span><b>{p.score} очков</b></div>)}<p>{[...players].filter(p=>p.score===Math.max(...players.map(x=>x.score))).length>1?'Ничья! Отличная игра.':'Победитель — '+[...players].sort((a,b)=>b.score-a.score)[0]?.name+'! Поздравляем 🎉'}</p><button className="publish-button" onClick={resetBattle}>Новый баттл</button></div>}
    </div>}

    {mode==='speed'&&<div className="math-challenge"><div className="math-score-line"><span>Раунд {round}</span><b><Trophy size={15}/> {score} очков</b></div><div className="math-equation">{question.text} <span>= ?</span></div><div className="math-answer-row"><input type="number" inputMode="numeric" value={answer} onChange={e=>setAnswer(e.target.value)} onKeyDown={e=>e.key==='Enter'&&!checked&&setChecked(true)} placeholder="Твой ответ" disabled={checked}/>{checked?<button className="publish-button" onClick={next}>Дальше <RefreshCw size={15}/></button>:<button className="publish-button" onClick={()=>{if(answer.trim()){if(Number(answer)===question.answer)setScore(s=>s+1);setChecked(true)}}}>Проверить</button>}</div>{checked&&<p className={Number(answer)===question.answer?'math-correct':'math-wrong'}>{Number(answer)===question.answer?'Верно! +1 очко ✨':'Пока мимо. Правильный ответ: '+question.answer}</p>}</div>}
    {mode==='sequence'&&<div className="math-challenge"><span className="math-label">НАЙДИ ЗАКОНОМЕРНОСТЬ</span><div className="math-equation math-sequence">{current.q}</div><div className="math-answer-row"><input type="number" value={seqAnswer} onChange={e=>setSeqAnswer(e.target.value)} placeholder="Следующее число"/><button className="publish-button" onClick={()=>{if(Number(seqAnswer)===current.a){setScore(s=>s+1);onNotice('Правильно! +1 очко ✨')}else onNotice('Попробуй ещё раз.');setSeqAnswer('')}}>Ответить</button></div><button className="outline-button" onClick={()=>setShowHint(v=>!v)}>{showHint?current.h:'Подсказка'}</button><button className="outline-button" onClick={()=>{setSeq(i=>(i+1)%sequences.length);setSeqAnswer('');setShowHint(false)}}>Следующая загадка →</button><p className="math-score-caption">Твои очки: {score}</p></div>}
    {mode==='beauty'&&<div className="math-challenge beauty-contest"><div className="beauty-crown">👑</div><span className="math-label">ЧИСЛОВОЙ БАТТЛ</span><h4>Конкурс красоты чисел</h4><p>Каждый участник выбирает число от 1 до 10 — какое число сегодня самое красивое? Передавайте телефон по кругу и голосуйте за число раунда.</p><div className="beauty-number-row">{Array.from({length:10},(_,i)=>i+1).map(n=><button key={n} className={beauty===String(n)?'selected':''} onClick={()=>setBeauty(String(n))}>{n}</button>)}</div><div className="math-answer-row"><input type="number" min="1" max="10" value={beauty} onChange={e=>setBeauty(e.target.value)} placeholder="Число 1–10"/><button className="publish-button" onClick={vote}>Голосовать</button></div>{beautyVotes.length>0&&<div className="beauty-results"><strong>Рейтинг чисел</strong>{Array.from({length:10},(_,i)=>i+1).map(n=>{const count=beautyVotes.filter(v=>v===n).length;return <div className="beauty-result-row" key={n}><span>{n}</span><i><b style={{width:(count/beautyVotes.length*100)+'%'}}/></i><small>{count}</small></div>})}<p>{beautyVotes.length} голосов · победит число с наибольшим количеством голосов.</p></div>}</div>}
    <div className="math-arcade-bottom"><span><Sparkles size={14}/> Мини-игры VIBE</span><button onClick={()=>{reset();resetBattle()}}>Сбросить результат</button></div>
  </div>
}