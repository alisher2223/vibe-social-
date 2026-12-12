import { useMemo, useState } from 'react'
import { Dices, RotateCcw, Users, Crown, Gamepad2, Coins, Search, Trophy, Eye, EyeOff } from 'lucide-react'

type Game = 'bottle' | 'tic' | 'mafia' | 'coin' | 'dice'
const gameCatalog = [
  { id: 'bottle', title: 'Бутылочка', description: 'Случайный выбор участника', category: 'Компания', icon: '🍾' },
  { id: 'tic', title: 'Крестики-нолики', description: 'Дуэль на одном устройстве', category: 'Дуэль', icon: '⭕' },
  { id: 'mafia', title: 'Мафия', description: 'Роли для компании от 4 игроков', category: 'Компания', icon: '🕵️' },
  { id: 'coin', title: 'Монетка', description: 'Орёл или решка — решай спор', category: 'Быстрая', icon: '🪙' },
  { id: 'dice', title: 'Кости', description: 'Бросай кубики и сравнивай результат', category: 'Быстрая', icon: '🎲' },
] as const
const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
const roleDeck = (count: number) => {
  const roles = Array(count).fill('Мирный житель')
  roles[0] = 'Мафия'
  if (count >= 5) roles[1] = 'Детектив'
  if (count >= 7) roles[2] = 'Доктор'
  for (let i = roles.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [roles[i], roles[j]] = [roles[j], roles[i]] }
  return roles
}
export default function GamesSection({ onNotice, onOpenGroups }: { onNotice: (message: string) => void; onOpenGroups: () => void }) {
  const [game, setGame] = useState<Game>('bottle')
  const [namesText, setNamesText] = useState('Игрок 1, Игрок 2, Игрок 3, Игрок 4')
  const [newName, setNewName] = useState('')
  const [bottleResult, setBottleResult] = useState('')
  const [bottleHistory, setBottleHistory] = useState<string[]>([])
  const [cells, setCells] = useState<string[]>(Array(9).fill(''))
  const [turn, setTurn] = useState<'X'|'O'>('X')
  const [score, setScore] = useState({ X: 0, O: 0, draw: 0 })
  const [roles, setRoles] = useState<string[]>([])
  const [mafiaStarted, setMafiaStarted] = useState(false)
  const [revealedRole, setRevealedRole] = useState<number | null>(null)
  const [revealedPlayers, setRevealedPlayers] = useState<number[]>([])
  const [coinResult, setCoinResult] = useState('')
  const [diceResult, setDiceResult] = useState<number[]>([])
  const [catalogSearch, setCatalogSearch] = useState('')
  const [category, setCategory] = useState('Все')
  const names = useMemo(() => {
    const seen = new Set<string>()
    return namesText.split(',').map(x => x.trim()).filter(x => {
      const key = x.toLocaleLowerCase()
      if (!x || seen.has(key)) return false
      seen.add(key); return true
    }).slice(0,20)
  }, [namesText])
  const winner = useMemo(() => {
    for (const [a,b,c] of lines) if (cells[a] && cells[a] === cells[b] && cells[b] === cells[c]) return cells[a]
    return cells.every(Boolean) ? 'draw' : ''
  }, [cells])
  const filteredGames = gameCatalog.filter(item => (category === 'Все' || item.category === category) && (item.title + ' ' + item.description).toLowerCase().includes(catalogSearch.toLowerCase()))
  const spinBottle = () => {
    if (names.length < 2) { onNotice('Добавь минимум двух разных игроков.'); return }
    const candidates = names.length > 1 ? names.filter(n => n !== bottleHistory[0]) : names
    const picked = candidates[Math.floor(Math.random() * candidates.length)]
    setBottleResult(picked); setBottleHistory(current => [picked, ...current].slice(0,8))
  }
  const startMafia = () => {
    if (names.length < 4) { onNotice('Для мафии нужно минимум 4 разных игрока.'); return }
    setRoles(roleDeck(names.length)); setMafiaStarted(true); setRevealedRole(null); setRevealedPlayers([])
  }
  const playCell = (index: number) => {
    if (cells[index] || winner) return
    const next = cells.map((value, i) => i === index ? turn : value)
    setCells(next)
    const result = lines.some(([a,b,c]) => next[a] && next[a] === next[b] && next[b] === next[c]) ? turn : next.every(Boolean) ? 'draw' : ''
    if (result) setScore(current => ({ ...current, [result]: current[result as keyof typeof current] + 1 }))
    else setTurn(turn === 'X' ? 'O' : 'X')
  }
  const resetTic = () => { setCells(Array(9).fill('')); setTurn('X') }
  const addPlayer = () => {
    const clean = newName.trim().replace(/,/g, ' ').slice(0,32)
    if (!clean) return
    if (names.some(n => n.toLocaleLowerCase() === clean.toLocaleLowerCase())) { onNotice('Такой игрок уже есть в списке.'); return }
    if (names.length >= 20) { onNotice('В одной игре можно добавить не больше 20 игроков.'); return }
    setNamesText([...names, clean].join(', ')); setNewName('')
  }
  const removePlayer = (name: string) => { setNamesText(names.filter(n => n !== name).join(', ')); setMafiaStarted(false) }
  const changeGame = (id: string) => { setGame(id as Game); setBottleResult(''); setCoinResult(''); setDiceResult([]); setRevealedRole(null) }
  return <section className="tab-panel games-panel">
    <div className="feed-heading games-heading"><div><span className="eyebrow">VIBE PLAY</span><h2>Игры и компании</h2><p>Выбирай игру, находи игроков и создавай свои группы.</p></div><button className="outline-button" onClick={onOpenGroups}><Users size={15}/> Игровые группы</button></div>
    <div className="game-catalog-tools"><label className="game-search"><Search size={15}/><input value={catalogSearch} onChange={e=>setCatalogSearch(e.target.value)} placeholder="Найти игру…"/></label><div className="game-categories">{['Все','Компания','Дуэль','Быстрая'].map(item=><button key={item} className={category===item?'active':''} onClick={()=>setCategory(item)}>{item}</button>)}</div></div>
    <div className="game-catalog-grid">{filteredGames.map(item=><button key={item.id} className={game===item.id?'game-catalog-card selected':'game-catalog-card'} onClick={()=>changeGame(item.id)}><span>{item.icon}</span><strong>{item.title}</strong><small>{item.description}</small></button>)}</div>
    {filteredGames.length===0&&<div className="empty-state card">Игры не найдены. Попробуй другое название.</div>}
    <section className="game-card card">
      {game==='bottle' && <><div className="game-card-head"><Dices/><div><h3>Бутылочка</h3><p>Добавь участников — VIBE выберет случайного игрока.</p></div></div><div className="game-player-editor"><label>Список игроков</label><div className="game-add-player"><input value={newName} onChange={e=>setNewName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addPlayer()}}} placeholder="Имя нового игрока" maxLength={32}/><button className="outline-button" onClick={addPlayer} disabled={!newName.trim()}>Добавить</button></div><div className="game-player-chips">{names.map(name=><button key={name} onClick={()=>removePlayer(name)} title="Убрать игрока">{name} ×</button>)}</div><small>{names.length}/20 игроков · нажми на имя, чтобы убрать</small></div><div className="bottle-stage"><div className="bottle-icon">🍾</div>{bottleResult ? <strong>Выбран: {bottleResult}</strong> : <span>Кто следующий?</span>}</div><button className="publish-button" onClick={spinBottle} disabled={names.length<2}><Dices size={16}/> Крутить бутылочку</button>{bottleHistory.length>0&&<div className="game-history"><strong>Последние результаты</strong>{bottleHistory.map((name,i)=><span key={i}>{name}</span>)}</div>}</>}
      {game==='tic' && <><div className="game-card-head"><Gamepad2/><div><h3>Крестики-нолики</h3><p>Два игрока на одном устройстве.</p></div></div><div className="tic-scoreboard"><span>❌ X: {score.X}</span><span>⭕ O: {score.O}</span><span>Ничьи: {score.draw}</span></div><div className="tic-board">{cells.map((cell,i)=><button key={i} aria-label={'Клетка '+(i+1)+(cell?', '+cell:' пустая')} disabled={Boolean(cell)||Boolean(winner)} onClick={()=>playCell(i)}>{cell}</button>)}</div><strong className="game-status">{winner ? winner==='draw'?'Ничья!':'Победил '+winner : 'Ход игрока '+turn}</strong><div className="game-controls"><button className="outline-button" onClick={resetTic}><RotateCcw size={15}/> Следующий раунд</button><button className="outline-button" onClick={()=>{resetTic();setScore({X:0,O:0,draw:0})}}>Сбросить счёт</button></div></>}
      {game==='mafia' && <><div className="game-card-head"><Crown/><div><h3>Мафия</h3><p>Роли открываются по одному игроку — не показывай экран всем сразу.</p></div></div><div className="game-player-editor"><label>Игроки — через запятую</label><textarea value={namesText} onChange={e=>{setNamesText(e.target.value);setMafiaStarted(false);setRevealedRole(null)}} rows={3} maxLength={700}/><small>{names.length} уникальных игроков · максимум 20</small></div><button className="publish-button" onClick={startMafia}>Перемешать и раздать роли</button>{mafiaStarted&&<div className="mafia-list">{names.map((name,i)=><div key={name+i}><strong>{name}</strong>{revealedPlayers.includes(i)?<span>Роль уже просмотрена</span>:revealedRole===i?<span>{roles[i]}</span>:<button className="outline-button" disabled={revealedRole!==null} onClick={()=>setRevealedRole(i)}><Eye size={13}/> Посмотреть роль</button>}</div>)}</div>}{revealedRole!==null&&<div className="mafia-reveal"><strong>{names[revealedRole]}</strong><span>{roles[revealedRole]}</span><button className="outline-button" onClick={()=>{setRevealedPlayers(v=>[...v,revealedRole]);setRevealedRole(null)}}><EyeOff size={14}/> Скрыть роль и передать телефон</button></div>}</>}
      {game==='coin'&&<><div className="game-card-head"><Coins/><div><h3>Монетка</h3><p>Быстрый честный выбор между двумя вариантами.</p></div></div><div className="quick-game-result">{coinResult||'🪙'}</div><button className="publish-button" onClick={()=>setCoinResult(Math.random()<.5?'Орёл 🦅':'Решка 🌙')}><Coins size={16}/> Подбросить монетку</button></>}
      {game==='dice'&&<><div className="game-card-head"><Dices/><div><h3>Кости</h3><p>Брось два кубика и посмотри сумму.</p></div></div><div className="dice-result">{diceResult.length?diceResult.map((n,i)=><span key={i}>{['⚀','⚁','⚂','⚃','⚄','⚅'][n-1]}</span>):'🎲 🎲'}</div>{diceResult.length>0&&<strong className="game-status">Сумма: {diceResult.reduce((a,b)=>a+b,0)}</strong>}<button className="publish-button" onClick={()=>setDiceResult([1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)])}><Dices size={16}/> Бросить кости</button></>}
    </section>
    <a className="chess-link card" href="https://lichess.org" target="_blank" rel="noreferrer"><span>♟️</span><div><strong>Шахматы онлайн</strong><small>Играй с друзьями или соперниками на Lichess</small></div><span>↗</span></a>
    <p className="store-footnote">Мини-игры работают прямо в VIBE. Игровые сообщества помогают найти команду; полноценные сетевые матчи и голосовые комнаты — отдельный следующий этап.</p>
  </section>
}
