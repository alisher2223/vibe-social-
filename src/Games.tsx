import { useMemo, useState } from 'react'
import { Dices, RotateCcw, Users, Crown, Gamepad2, Coins, Search, Eye, EyeOff } from 'lucide-react'

type Game = string
const gameCatalog = [
  { id: 'bottle', title: 'Бутылочка', description: 'Случайный выбор участника', category: 'Компания', icon: '🍾' },
  { id: 'tic', title: 'Крестики-нолики', description: 'Дуэль на одном устройстве', category: 'Дуэль', icon: '⭕' },
  { id: 'mafia', title: 'Мафия', description: 'Роли для компании от 4 игроков', category: 'Компания', icon: '🕵️' },
  { id: 'coin', title: 'Монетка', description: 'Орёл или решка — решай спор', category: 'Быстрая', icon: '🪙' },
  { id: 'dice', title: 'Кости', description: 'Бросай кубики и сравнивай результат', category: 'Быстрая', icon: '🎲' },
  { id: 'rps', title: 'Камень, ножницы, бумага', description: 'Сразись с компьютером', category: 'Дуэль', icon: '✊' },
  { id: 'number', title: 'Угадай число', description: 'Найди число от 1 до 100', category: 'Быстрая', icon: '🔢' },
  { id: 'memory', title: 'Память', description: 'Найди все одинаковые пары', category: 'Дуэль', icon: '🧠' },
  { id: 'cs2', title: 'Counter-Strike 2', description: 'Тактика, рейтинговые матчи и поиск команды', category: 'Онлайн', icon: '🎯' },
  { id: 'dota2', title: 'Dota 2', description: 'Собери команду и найди напарников', category: 'Онлайн', icon: '🛡️' },
  { id: 'valorant', title: 'VALORANT', description: 'Тактический шутер и командная игра', category: 'Онлайн', icon: '⚡' },
  { id: 'pubg', title: 'PUBG: Battlegrounds', description: 'Найди сквад для королевской битвы', category: 'Онлайн', icon: '🪖' },
  { id: 'minecraft', title: 'Minecraft', description: 'Выживание, строительство и сервера', category: 'Онлайн', icon: '⛏️' },
  { id: 'fortnite', title: 'Fortnite', description: 'Играй вместе и собирай отряд', category: 'Онлайн', icon: '🌀' },
  { id: 'gta5', title: 'GTA V / GTA Online', description: 'Ролевые серверы и совместные сессии', category: 'Онлайн', icon: '🚘' },
  { id: 'roblox', title: 'Roblox', description: 'Миры, режимы и новые друзья', category: 'Онлайн', icon: '🧩' },
  { id: 'apex', title: 'Apex Legends', description: 'Собери сильный трио-отряд', category: 'Онлайн', icon: '🔺' },
  { id: 'lol', title: 'League of Legends', description: 'Найди дуо или команду', category: 'Онлайн', icon: '🗡️' },
  { id: 'overwatch2', title: 'Overwatch 2', description: 'Подбери команду по ролям', category: 'Онлайн', icon: '🦾' },
  { id: 'r6', title: 'Rainbow Six Siege', description: 'Тактика и командная координация', category: 'Онлайн', icon: '🎧' },
  { id: 'rust', title: 'Rust', description: 'Клан, выживание и рейды', category: 'Онлайн', icon: '🏕️' },
  { id: 'warthunder', title: 'War Thunder', description: 'Экипажи и совместные бои', category: 'Онлайн', icon: '✈️' },
  { id: 'wot', title: 'World of Tanks', description: 'Взводы и командные бои', category: 'Онлайн', icon: '🛞' },
  { id: 'genshin', title: 'Genshin Impact', description: 'Кооп и совместные приключения', category: 'Онлайн', icon: '✨' },
  { id: 'pubgm', title: 'PUBG Mobile', description: 'Собери мобильный сквад', category: 'Онлайн', icon: '📱' },
  { id: 'mlbb', title: 'Mobile Legends', description: 'Найди напарников для рейтинга', category: 'Онлайн', icon: '⚔️' },
  { id: 'freefire', title: 'Free Fire', description: 'Играй в команде', category: 'Онлайн', icon: '🔥' },
  { id: 'brawlstars', title: 'Brawl Stars', description: 'Собери команду для событий', category: 'Онлайн', icon: '⭐' },
  { id: 'codm', title: 'Call of Duty: Mobile', description: 'Найди отряд для сетевой игры', category: 'Онлайн', icon: '🎖️' },
  { id: 'standoff2', title: 'Standoff 2', description: 'Команда и соревновательные матчи', category: 'Онлайн', icon: '🔫' },
  { id: 'clashroyale', title: 'Clash Royale', description: 'Дуэли и клановые активности', category: 'Онлайн', icon: '👑' },
  { id: 'amongus', title: 'Among Us', description: 'Собери компанию для игры', category: 'Онлайн', icon: '🚀' },
  { id: 'fc26', title: 'EA SPORTS FC 26', description: 'Найди соперников и собери клуб', category: 'Онлайн', icon: '⚽' },
  { id: 'efootball', title: 'eFootball', description: 'Матчи и совместная игра', category: 'Онлайн', icon: '🥅' },
  { id: 'warzone', title: 'Call of Duty: Warzone', description: 'Собери отряд для королевской битвы', category: 'Онлайн', icon: '🪂' },
  { id: 'thefinals', title: 'THE FINALS', description: 'Командный динамичный шутер', category: 'Онлайн', icon: '🏆' },
  { id: 'marvelrivals', title: 'Marvel Rivals', description: 'Собери команду героев', category: 'Онлайн', icon: '🦸' },
  { id: 'rocketleague', title: 'Rocket League', description: 'Футбол на машинах — найди дуо', category: 'Онлайн', icon: '🚗' },
  { id: 'dbd', title: 'Dead by Daylight', description: 'Найди команду выживших', category: 'Онлайн', icon: '👁️' },
  { id: 'terraria', title: 'Terraria', description: 'Совместное приключение', category: 'Онлайн', icon: '🌳' },
  { id: 'stardew', title: 'Stardew Valley', description: 'Ферма и кооператив', category: 'Онлайн', icon: '🌻' },
  { id: 'clashofclans', title: 'Clash of Clans', description: 'Клан и совместные войны', category: 'Онлайн', icon: '🏰' },
  { id: 'hearthstone', title: 'Hearthstone', description: 'Карточные дуэли', category: 'Онлайн', icon: '🃏' },
  { id: 'tft', title: 'Teamfight Tactics', description: 'Тактические автошахматы', category: 'Онлайн', icon: '♟️' },
] as const
const gameCovers: Record<string,string> = {
  cs2:'https://cdn.cloudflare.steamstatic.com/steam/apps/730/library_600x900.jpg',
  overwatch2:'https://cdn.cloudflare.steamstatic.com/steam/apps/2357570/library_600x900.jpg',
  thefinals:'https://cdn.cloudflare.steamstatic.com/steam/apps/2073850/library_600x900.jpg',
  marvelrivals:'https://cdn.cloudflare.steamstatic.com/steam/apps/2767030/library_600x900.jpg',
  dota2:'https://cdn.cloudflare.steamstatic.com/steam/apps/570/library_600x900.jpg',
  pubg:'https://cdn.cloudflare.steamstatic.com/steam/apps/578080/library_600x900.jpg',
  gta5:'https://cdn.cloudflare.steamstatic.com/steam/apps/271590/library_600x900.jpg',
  apex:'https://cdn.cloudflare.steamstatic.com/steam/apps/1172470/library_600x900.jpg',
  rust:'https://cdn.cloudflare.steamstatic.com/steam/apps/252490/library_600x900.jpg',
  r6:'https://cdn.cloudflare.steamstatic.com/steam/apps/359550/library_600x900.jpg',
  warthunder:'https://cdn.cloudflare.steamstatic.com/steam/apps/236390/library_600x900.jpg',
  terraria:'https://cdn.cloudflare.steamstatic.com/steam/apps/105600/library_600x900.jpg',
  stardew:'https://cdn.cloudflare.steamstatic.com/steam/apps/413150/library_600x900.jpg',
  rocketleague:'https://cdn.cloudflare.steamstatic.com/steam/apps/252950/library_600x900.jpg',
  dbd:'https://cdn.cloudflare.steamstatic.com/steam/apps/381210/library_600x900.jpg',
  amongus:'https://cdn.cloudflare.steamstatic.com/steam/apps/945360/library_600x900.jpg',
  hearthstone:'https://cdn.cloudflare.steamstatic.com/steam/apps/405640/library_600x900.jpg',
}
const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
const roleDeck = (count: number) => {
  const roles = Array(count).fill('Мирный житель')
  roles[0] = 'Мафия'
  if (count >= 5) roles[1] = 'Детектив'
  if (count >= 7) roles[2] = 'Доктор'
  for (let i = roles.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [roles[i], roles[j]] = [roles[j], roles[i]] }
  return roles
}
export default function GamesSection({ onNotice, onOpenGroups }: { onNotice: (message: string) => void; onOpenGroups: (gameId?: string) => void }) {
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
  const [rpsResult, setRpsResult] = useState('')
  const [numberTarget, setNumberTarget] = useState(() => 1 + Math.floor(Math.random() * 100))
  const [numberGuess, setNumberGuess] = useState('')
  const [numberHint, setNumberHint] = useState('Загадано число от 1 до 100')
  const [memoryCards, setMemoryCards] = useState(() => ['🍓','🐼','🌙','🎮','🍓','🐼','🌙','🎮'].sort(() => Math.random() - .5))
  const [memoryOpen, setMemoryOpen] = useState<number[]>([])
  const [memoryDone, setMemoryDone] = useState<number[]>([])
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
  const changeGame = (id: string) => { setGame(id as Game); setBottleResult(''); setCoinResult(''); setDiceResult([]); setRevealedRole(null); setRpsResult('') }
  const guessNumber = () => { const n = Number(numberGuess); if (!Number.isInteger(n) || n < 1 || n > 100) { onNotice('Введи целое число от 1 до 100.'); return }; setNumberHint(n === numberTarget ? '🎉 Верно! Ты угадал!' : n < numberTarget ? 'Больше ↑' : 'Меньше ↓') }
  const resetNumber = () => { setNumberTarget(1 + Math.floor(Math.random() * 100)); setNumberGuess(''); setNumberHint('Загадано новое число от 1 до 100') }
  const flipMemory = (index:number) => { if(memoryOpen.includes(index)||memoryDone.includes(index)||memoryOpen.length===2)return; const next=[...memoryOpen,index]; setMemoryOpen(next); if(next.length===2&&memoryCards[next[0]]===memoryCards[next[1]]){setMemoryDone(v=>[...v,...next]);setMemoryOpen([])}else if(next.length===2){window.setTimeout(()=>setMemoryOpen([]),750)} }
  return <section className="tab-panel games-panel">
    <div className="games-hero"><div><span className="eyebrow">VIBE PLAY · GAME HUB</span><h2>Найди свою команду.</h2><p>Выбирай любимую игру, находи игроков по стилю и собирай постоянный состав.</p><button className="publish-button" onClick={() => onOpenGroups()}><Users size={16}/> Игровые сообщества</button></div><div className="games-hero-art"><span>PLAY</span><i>V</i><b>TOGETHER</b></div></div>
    <div className="game-catalog-tools"><label className="game-search"><Search size={15}/><input value={catalogSearch} onChange={e=>setCatalogSearch(e.target.value)} placeholder="Найти игру…"/></label><div className="game-categories">{['Все','Онлайн','Компания','Дуэль','Быстрая'].map(item=><button key={item} className={category===item?'active':''} onClick={()=>setCategory(item)}>{item}</button>)}</div></div>
    <div className="game-discovery-list">{filteredGames.map(item=><button type="button" key={item.id} className={game===item.id?'game-discovery-item selected':'game-discovery-item'} onClick={()=>changeGame(item.id)}><span className="game-discovery-art">{gameCovers[item.id] ? <img src={gameCovers[item.id]} alt={item.title + " official game artwork"} loading="lazy" decoding="async"/> : <span className="game-wordmark">{item.title}</span>}</span><span className="game-discovery-copy"><small>{item.category === 'Онлайн' ? 'ПОИСК КОМАНДЫ' : item.category.toUpperCase()}</small><strong>{item.title}</strong><span>{item.description}</span></span><span className="game-discovery-action">{game===item.id?'Выбрано':'Открыть'} <span>›</span></span></button>)}</div>
    {filteredGames.length===0&&<div className="empty-state card">Игры не найдены. Попробуй другое название.</div>}
    <section className="game-card card">
      {game==='bottle' && <><div className="game-card-head"><Dices/><div><h3>Бутылочка</h3><p>Добавь участников — VIBE выберет случайного игрока.</p></div></div><div className="game-player-editor"><label>Список игроков</label><div className="game-add-player"><input value={newName} onChange={e=>setNewName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addPlayer()}}} placeholder="Имя нового игрока" maxLength={32}/><button className="outline-button" onClick={addPlayer} disabled={!newName.trim()}>Добавить</button></div><div className="game-player-chips">{names.map(name=><button key={name} onClick={()=>removePlayer(name)} title="Убрать игрока">{name} ×</button>)}</div><small>{names.length}/20 игроков · нажми на имя, чтобы убрать</small></div><div className="bottle-stage"><div className="bottle-icon">🍾</div>{bottleResult ? <strong>Выбран: {bottleResult}</strong> : <span>Кто следующий?</span>}</div><button className="publish-button" onClick={spinBottle} disabled={names.length<2}><Dices size={16}/> Крутить бутылочку</button>{bottleHistory.length>0&&<div className="game-history"><strong>Последние результаты</strong>{bottleHistory.map((name,i)=><span key={i}>{name}</span>)}</div>}</>}
      {game==='tic' && <><div className="game-card-head"><Gamepad2/><div><h3>Крестики-нолики</h3><p>Два игрока на одном устройстве.</p></div></div><div className="tic-scoreboard"><span>❌ X: {score.X}</span><span>⭕ O: {score.O}</span><span>Ничьи: {score.draw}</span></div><div className="tic-board">{cells.map((cell,i)=><button key={i} aria-label={'Клетка '+(i+1)+(cell?', '+cell:' пустая')} disabled={Boolean(cell)||Boolean(winner)} onClick={()=>playCell(i)}>{cell}</button>)}</div><strong className="game-status">{winner ? winner==='draw'?'Ничья!':'Победил '+winner : 'Ход игрока '+turn}</strong><div className="game-controls"><button className="outline-button" onClick={resetTic}><RotateCcw size={15}/> Следующий раунд</button><button className="outline-button" onClick={()=>{resetTic();setScore({X:0,O:0,draw:0})}}>Сбросить счёт</button></div></>}
      {game==='mafia' && <><div className="game-card-head"><Crown/><div><h3>Мафия</h3><p>Роли открываются по одному игроку — не показывай экран всем сразу.</p></div></div><div className="game-player-editor"><label>Игроки — через запятую</label><textarea value={namesText} onChange={e=>{setNamesText(e.target.value);setMafiaStarted(false);setRevealedRole(null)}} rows={3} maxLength={700}/><small>{names.length} уникальных игроков · максимум 20</small></div><button className="publish-button" onClick={startMafia}>Перемешать и раздать роли</button>{mafiaStarted&&<div className="mafia-list">{names.map((name,i)=><div key={name+i}><strong>{name}</strong>{revealedPlayers.includes(i)?<span>Роль уже просмотрена</span>:revealedRole===i?<span>{roles[i]}</span>:<button className="outline-button" disabled={revealedRole!==null} onClick={()=>setRevealedRole(i)}><Eye size={13}/> Посмотреть роль</button>}</div>)}</div>}{revealedRole!==null&&<div className="mafia-reveal"><strong>{names[revealedRole]}</strong><span>{roles[revealedRole]}</span><button className="outline-button" onClick={()=>{setRevealedPlayers(v=>[...v,revealedRole]);setRevealedRole(null)}}><EyeOff size={14}/> Скрыть роль и передать телефон</button></div>}</>}
      {game==='coin'&&<><div className="game-card-head"><Coins/><div><h3>Монетка</h3><p>Быстрый честный выбор между двумя вариантами.</p></div></div><div className="quick-game-result">{coinResult||'🪙'}</div><button className="publish-button" onClick={()=>setCoinResult(Math.random()<.5?'Орёл 🦅':'Решка 🌙')}><Coins size={16}/> Подбросить монетку</button></>}
      {game==='dice'&&<><div className="game-card-head"><Dices/><div><h3>Кости</h3><p>Брось два кубика и посмотри сумму.</p></div></div><div className="dice-result">{diceResult.length?diceResult.map((n,i)=><span key={i}>{['⚀','⚁','⚂','⚃','⚄','⚅'][n-1]}</span>):'🎲 🎲'}</div>{diceResult.length>0&&<strong className="game-status">Сумма: {diceResult.reduce((a,b)=>a+b,0)}</strong>}<button className="publish-button" onClick={()=>setDiceResult([1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)])}><Dices size={16}/> Бросить кости</button></>}
      {game==='rps'&&<><div className="game-card-head"><Gamepad2/><div><h3>Камень, ножницы, бумага</h3><p>Выбери ход и сыграй против VIBE.</p></div></div><div className="rps-choices">{[['Камень','✊'],['Ножницы','✌️'],['Бумага','✋']].map(([label,emoji])=><button className="outline-button" key={label} onClick={()=>{const choices=['Камень','Ножницы','Бумага'];const bot=choices[Math.floor(Math.random()*3)];const win=label===bot?'Ничья':(label==='Камень'&&bot==='Ножницы')||(label==='Ножницы'&&bot==='Бумага')||(label==='Бумага'&&bot==='Камень')?'Ты победил!':'Победил VIBE';setRpsResult(`${emoji} ${label} · 🤖 ${bot} — ${win}`)}}><span>{emoji}</span>{label}</button>)}</div>{rpsResult&&<div className="quick-game-result">{rpsResult}</div>}</>}
      {game==='number'&&<><div className="game-card-head"><Coins/><div><h3>Угадай число</h3><p>Я загадал число от 1 до 100. Попробуй найти его.</p></div></div><div className="quick-game-result">{numberHint}</div><div className="game-add-player"><input type="number" min="1" max="100" value={numberGuess} onChange={e=>setNumberGuess(e.target.value)} placeholder="Твоё число"/><button className="publish-button" onClick={guessNumber}>Проверить</button><button className="outline-button" onClick={resetNumber}>Заново</button></div></>}
      {game==='memory'&&<><div className="game-card-head"><Gamepad2/><div><h3>Тренировка памяти</h3><p>Открой карточки и найди 4 пары.</p></div></div><div className="memory-board">{memoryCards.map((emoji,index)=><button key={index} className="memory-card" onClick={()=>flipMemory(index)}>{memoryOpen.includes(index)||memoryDone.includes(index)?emoji:'?'}</button>)}</div><strong className="game-status">Найдено пар: {memoryDone.length/2} / 4</strong><button className="outline-button" onClick={()=>{setMemoryCards(['🍓','🐼','🌙','🎮','🍓','🐼','🌙','🎮'].sort(()=>Math.random()-.5));setMemoryOpen([]);setMemoryDone([])}}><RotateCcw size={15}/> Новая игра</button></>}
      {!['bottle','tic','mafia','coin','dice','rps','number','memory'].includes(game) && <div className="game-community-landing"><div className="game-community-art">{gameCovers[game] ? <img src={gameCovers[game]} alt={gameCatalog.find(item=>item.id===game)?.title || "Обложка игры"} loading="lazy"/> : gameCatalog.find(item=>item.id===game)?.icon || "🎮"}</div><h3>{gameCatalog.find(item=>item.id===game)?.title || 'Игровое сообщество'}</h3><p>{gameCatalog.find(item=>item.id===game)?.description || 'Найди игроков и собери команду.'}</p><button className="publish-button" onClick={()=>onOpenGroups(game)}><Users size={16}/> Найти команду и сообщества</button></div>}
    </section>
    <a className="chess-link card" href="https://lichess.org" target="_blank" rel="noreferrer"><span>♟️</span><div><strong>Шахматы онлайн</strong><small>Играй с друзьями или соперниками на Lichess</small></div><span>↗</span></a>
    <p className="store-footnote">Мини-игры работают прямо в VIBE. Игровые сообщества помогают найти команду; полноценные сетевые матчи и голосовые комнаты — отдельный следующий этап.</p>
  </section>
}
