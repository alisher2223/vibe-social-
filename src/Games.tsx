import { useMemo, useState } from 'react'
import { Dices, RotateCcw, Users, Crown, Gamepad2 } from 'lucide-react'

type Game = 'bottle' | 'tic' | 'mafia'
const defaultNames = 'Алишер, Мадина, Тимур, Самира'

export default function GamesSection({ onNotice, onOpenGroups }: { onNotice: (message: string) => void; onOpenGroups: () => void }) {
  const [game, setGame] = useState<Game>('bottle')
  const [namesText, setNamesText] = useState(defaultNames)
  const [bottleResult, setBottleResult] = useState('')
  const [cells, setCells] = useState<string[]>(Array(9).fill(''))
  const [turn, setTurn] = useState<'X'|'O'>('X')
  const [roles, setRoles] = useState<string[]>([])
  const [mafiaStarted, setMafiaStarted] = useState(false)
  const names = useMemo(() => namesText.split(',').map(x => x.trim()).filter(Boolean).slice(0,20), [namesText])
  const winner = (() => {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
    for (const [a,b,c] of lines) if (cells[a] && cells[a]===cells[b] && cells[b]===cells[c]) return cells[a]
    return cells.every(Boolean) ? 'draw' : ''
  })()
  const spinBottle = () => {
    if (names.length < 2) { onNotice('Для игры в бутылочку добавь минимум двух игроков через запятую.'); return }
    const picked = names[Math.floor(Math.random()*names.length)]
    setBottleResult(picked)
  }
  const startMafia = () => {
    if (names.length < 4) { onNotice('Для мафии нужно минимум 4 игрока.'); return }
    const deck: string[] = names.map((_,i) => i===0 ? 'Мафия' : i===1 ? 'Детектив' : 'Мирный житель')
    for (let i=deck.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [deck[i],deck[j]]=[deck[j],deck[i]] }
    setRoles(deck); setMafiaStarted(true)
  }
  return <section className="tab-panel games-panel">
    <div className="feed-heading games-heading"><div><span className="eyebrow">VIBE PLAY</span><h2>Игры и компании</h2><p>Выбирай игру, находи игроков и создавай свои группы.</p></div><button className="outline-button" onClick={onOpenGroups}><Users size={15}/> Игровые группы</button></div>
    <div className="game-selector">
      <button className={game==='bottle'?'active':''} onClick={()=>setGame('bottle')}><Dices size={17}/>Бутылочка</button>
      <button className={game==='tic'?'active':''} onClick={()=>setGame('tic')}><Gamepad2 size={17}/>Крестики-нолики</button>
      <button className={game==='mafia'?'active':''} onClick={()=>setGame('mafia')}><Users size={17}/>Мафия</button>
    </div>
    <section className="game-card card">
      {game==='bottle' && <><div className="game-card-head"><Dices/><div><h3>Бутылочка</h3><p>Добавь имена участников и крути.</p></div></div><label>Игроки — через запятую<textarea value={namesText} onChange={e=>setNamesText(e.target.value)} rows={3} maxLength={500}/></label><div className="bottle-stage"><div className="bottle-icon">🍾</div>{bottleResult ? <strong>Выбран: {bottleResult}</strong> : <span>Кто следующий?</span>}</div><button className="publish-button" onClick={spinBottle}><Dices size={16}/> Крутить бутылочку</button></>}
      {game==='tic' && <><div className="game-card-head"><Gamepad2/><div><h3>Крестики-нолики</h3><p>Два игрока на одном устройстве.</p></div></div><div className="tic-board">{cells.map((cell,i)=><button key={i} onClick={()=>{if(cell||winner)return;setCells(old=>old.map((v,j)=>j===i?turn:v));setTurn(v=>v==='X'?'O':'X')}}>{cell}</button>)}</div><strong className="game-status">{winner ? winner==='draw'?'Ничья!':'Победил '+winner : 'Ход игрока '+turn}</strong><button className="outline-button" onClick={()=>{setCells(Array(9).fill(''));setTurn('X')}}><RotateCcw size={15}/> Новая игра</button></>}
      {game==='mafia' && <><div className="game-card-head"><Crown/><div><h3>Мафия</h3><p>Раздай роли компании. Каждый открывает свою роль по очереди.</p></div></div><label>Игроки — через запятую<textarea value={namesText} onChange={e=>{setNamesText(e.target.value);setMafiaStarted(false)}} rows={3} maxLength={500}/></label><button className="publish-button" onClick={startMafia}>Раздать роли</button>{mafiaStarted && <div className="mafia-list">{names.map((name,i)=><div key={name+i}><strong>{name}</strong><span>{roles[i]}</span></div>)}</div>}</>}
    </section>
    <a className="chess-link card" href="https://lichess.org" target="_blank" rel="noreferrer"><span>♟️</span><div><strong>Шахматы онлайн</strong><small>Играй с друзьями или соперниками на Lichess</small></div><span>↗</span></a>
    <p className="store-footnote">Сейчас это быстрые игры на одном устройстве. Онлайн-комнаты, приглашения друзьям, общий стол шахмат и голосование в мафии — следующий этап.</p>
  </section>
}
