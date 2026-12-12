import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import { Dices, RotateCcw, Users, Crown, Gamepad2, Coins, Search, Eye, EyeOff } from 'lucide-react'
import ChessGame from './ChessGame'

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
  { id: '2048', title: '2048', description: 'Соединяй плитки и набери 2048', category: 'Головоломка', icon: '🔢' },
  { id: 'connect4', title: 'Четыре в ряд', description: 'Собери четыре фишки подряд', category: 'Дуэль', icon: '🔴' },
  { id: 'reaction', title: 'Проверь реакцию', description: 'Нажми как можно быстрее на сигнал', category: 'Реакция', icon: '⚡' },
  { id: 'quiz', title: 'VIBE Викторина', description: 'Проверь знания в коротких раундах', category: 'Викторина', icon: '🧩' },
  { id: 'words', title: 'Собери слово', description: 'Расшифруй перемешанные буквы', category: 'Головоломка', icon: '🔤' },
  { id: 'chess', title: 'Шахматы', description: 'Полноценная партия по официальным правилам', category: 'Дуэль', icon: '♟️' },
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
const new2048Board=()=>{const b=Array(16).fill(0);for(let n=0;n<2;n++){const e=b.map((v,i)=>v===0?i:-1).filter(i=>i>=0);b[e[Math.floor(Math.random()*e.length)]]=Math.random()<.9?2:4}return b}
const slide2048=(b:number[],d:'left'|'right'|'up'|'down')=>{const n=Array(16).fill(0);let score=0;for(let l=0;l<4;l++){const ix=d==='left'?[0,1,2,3].map(x=>l*4+x):d==='right'?[3,2,1,0].map(x=>l*4+x):d==='up'?[0,1,2,3].map(y=>y*4+l):[3,2,1,0].map(y=>y*4+l);const vals=ix.map(i=>b[i]).filter(Boolean),m:number[]=[];for(let i=0;i<vals.length;i++){if(vals[i]===vals[i+1]){m.push(vals[i]*2);score+=vals[i]*2;i++}else m.push(vals[i])}ix.forEach((id,i)=>n[id]=m[i]||0)}if(n.includes(0)){const e=n.map((v,i)=>v===0?i:-1).filter(i=>i>=0);n[e[Math.floor(Math.random()*e.length)]]=Math.random()<.9?2:4}return{board:n,score}}
const connectWinner=(b:string[])=>{for(let r=0;r<6;r++)for(let c=0;c<7;c++){const v=b[r*7+c];if(!v)continue;for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]])if([0,1,2,3].every(k=>r+dr*k>=0&&r+dr*k<6&&c+dc*k>=0&&c+dc*k<7&&b[(r+dr*k)*7+c+dc*k]===v))return v}return b.every(Boolean)?'draw':''}
const quizQuestions=[{q:'Какая планета известна как Красная планета?',a:['Венера','Марс','Юпитер','Меркурий'],correct:1},{q:'Сколько сторон у шестиугольника?',a:['5','6','7','8'],correct:1},{q:'Какой океан самый большой?',a:['Атлантический','Индийский','Тихий','Северный Ледовитый'],correct:2},{q:'Сколько минут в двух часах?',a:['100','120','140','160'],correct:1},{q:'Столица Японии?',a:['Киото','Осака','Токио','Нагоя'],correct:2},{q:'Самое быстрое животное на суше?',a:['Лев','Гепард','Лошадь','Волк'],correct:1},{q:'Сколько будет 12 × 8?',a:['86','92','96','108'],correct:2},{q:'Какой газ нужен человеку для дыхания?',a:['Азот','Кислород','Гелий','Водород'],correct:1}]
const wordPuzzles=[{word:'КОМПЬЮТЕР',hint:'Устройство для работы и игр'},{word:'ПРИКЛЮЧЕНИЕ',hint:'Интересное путешествие или событие'},{word:'ДРУЖБА',hint:'Тёплые отношения между людьми'},{word:'КОСМОС',hint:'Пространство за пределами Земли'},{word:'МОЛНИЯ',hint:'Вспышка во время грозы'},{word:'ГИТАРА',hint:'Струнный музыкальный инструмент'},{word:'ПЛАНЕТА',hint:'Небесное тело вокруг звезды'}]

const roleDeck = (count: number) => {
  const roles = Array(count).fill('Мирный житель')
  roles[0] = 'Мафия'
  if (count >= 5) roles[1] = 'Детектив'
  if (count >= 7) roles[2] = 'Доктор'
  for (let i = roles.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [roles[i], roles[j]] = [roles[j], roles[i]] }
  return roles
}
type OnlineRoom = { id:string; game_id:'tic'|'number'; status:'waiting'|'playing'|'finished'|'cancelled'; host_id:string; guest_id:string|null; invite_code:string; state:Record<string,any>; turn_user_id:string|null; winner_id:string|null }
export default function GamesSection({ onNotice, onOpenGroups, userId, displayName }: { onNotice: (message: string) => void; onOpenGroups: (gameId?: string) => void; userId?: string; displayName?: string }) {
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
  const [board2048,setBoard2048]=useState<number[]>(()=>new2048Board())
  const [score2048,setScore2048]=useState(0)
  const [connectBoard,setConnectBoard]=useState<string[]>(Array(42).fill(''))
  const [connectTurn,setConnectTurn]=useState<'R'|'Y'>('R')
  const [reactionPhase,setReactionPhase]=useState<'idle'|'waiting'|'ready'|'early'>('idle')
  const [reactionStarted,setReactionStarted]=useState(0)
  const [reactionResult,setReactionResult]=useState<number|null>(null)
  const [quizIndex,setQuizIndex]=useState(0)
  const [quizScore,setQuizScore]=useState(0)
  const [quizAnswered,setQuizAnswered]=useState<number|null>(null)
  const [wordIndex,setWordIndex]=useState(0)
  const [wordGuess,setWordGuess]=useState('')
  const [wordFeedback,setWordFeedback]=useState('')
  const [catalogSearch, setCatalogSearch] = useState('')
  const [category, setCategory] = useState('Все')
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoom|null>(null)
  const [onlineCode, setOnlineCode] = useState('')
  const [onlineGuess, setOnlineGuess] = useState('')
  const [onlineBusy, setOnlineBusy] = useState(false)
  const [onlineMessage, setOnlineMessage] = useState('')
  useEffect(() => { if(reactionPhase!=='waiting')return; const timer=window.setTimeout(()=>{setReactionPhase('ready');setReactionStarted(Date.now())},1200+Math.random()*2600); return ()=>window.clearTimeout(timer) },[reactionPhase])
  useEffect(() => {
    if (!supabase || !onlineRoom?.id) return
    const channel = supabase.channel('vibe-game-room-'+onlineRoom.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'game_rooms', filter: 'id=eq.'+onlineRoom.id }, payload => {
        if (payload.new && (payload.new as OnlineRoom).id) setOnlineRoom(payload.new as OnlineRoom)
      })
      .subscribe()
    return () => { void supabase?.removeChannel(channel) }
  }, [onlineRoom?.id])
  const createOnlineRoom = async () => {
    if (!supabase || !userId) { onNotice('Войди в аккаунт, чтобы играть онлайн.'); return }
    setOnlineBusy(true); setOnlineMessage('')
    const { data, error } = await supabase.rpc('vibe_create_game_room', { p_game_id: game })
    setOnlineBusy(false)
    if (error) { onNotice(error.message); return }
    setOnlineRoom(data as OnlineRoom); setOnlineMessage('Комната создана. Отправь код другу.')
  }
  const joinOnlineRoom = async () => {
    if (!supabase || !userId) { onNotice('Войди в аккаунт, чтобы играть онлайн.'); return }
    if (!onlineCode.trim()) { onNotice('Введи код комнаты.'); return }
    setOnlineBusy(true); setOnlineMessage('')
    const { data, error } = await supabase.rpc('vibe_join_game_room', { p_invite_code: onlineCode.trim().toUpperCase() })
    setOnlineBusy(false)
    if (error) { onNotice(error.message); return }
    setOnlineRoom(data as OnlineRoom); setOnlineMessage('Ты присоединился к игре!')
  }
  const sendOnlineMove = async (move: Record<string,number>) => {
    if (!supabase || !onlineRoom) return
    setOnlineBusy(true)
    const { data, error } = await supabase.rpc('vibe_make_game_move', { p_room_id: onlineRoom.id, p_move: move })
    setOnlineBusy(false)
    if (error) { onNotice(error.message); return }
    setOnlineRoom(data as OnlineRoom); setOnlineGuess('')
  }
  const leaveOnlineRoom = async () => {
    if (!supabase || !onlineRoom) { setOnlineRoom(null); return }
    setOnlineBusy(true)
    const { error } = await supabase.rpc('vibe_leave_game_room', { p_room_id: onlineRoom.id })
    setOnlineBusy(false)
    if (error) onNotice(error.message)
    setOnlineRoom(null); setOnlineMessage('')
  }
  const copyInviteCode = async () => {
    if (!onlineRoom) return
    try { await navigator.clipboard.writeText(onlineRoom.invite_code); setOnlineMessage('Код скопирован — отправь его другу.') }
    catch { setOnlineMessage('Код комнаты: '+onlineRoom.invite_code) }
  }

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
  const play2048=(d:'left'|'right'|'up'|'down')=>{const m=slide2048(board2048,d);if(m.board.some((v,i)=>v!==board2048[i])){setBoard2048(m.board);setScore2048(s=>s+m.score)}}
  const dropConnect=(col:number)=>{if(connectWinner(connectBoard))return;const b=[...connectBoard];for(let r=5;r>=0;r--){const i=r*7+col;if(!b[i]){b[i]=connectTurn;setConnectBoard(b);if(!connectWinner(b))setConnectTurn(connectTurn==='R'?'Y':'R');return}}}
  const startReaction=()=>{setReactionResult(null);setReactionPhase('waiting')}
  const hitReaction=()=>{if(reactionPhase==='waiting'){setReactionPhase('early');setReactionResult(null)}else if(reactionPhase==='ready'){setReactionResult(Date.now()-reactionStarted);setReactionPhase('idle')}}
  const answerQuiz=(i:number)=>{if(quizAnswered!==null)return;setQuizAnswered(i);if(i===quizQuestions[quizIndex].correct)setQuizScore(s=>s+1)}
  const checkWord=()=>setWordFeedback(wordGuess.trim().toLocaleUpperCase('ru-RU')===wordPuzzles[wordIndex].word?'Верно! Отличная работа ✨':'Пока не получилось. Попробуй ещё!')

  const guessNumber = () => { const n = Number(numberGuess); if (!Number.isInteger(n) || n < 1 || n > 100) { onNotice('Введи целое число от 1 до 100.'); return }; setNumberHint(n === numberTarget ? '🎉 Верно! Ты угадал!' : n < numberTarget ? 'Больше ↑' : 'Меньше ↓') }
  const resetNumber = () => { setNumberTarget(1 + Math.floor(Math.random() * 100)); setNumberGuess(''); setNumberHint('Загадано новое число от 1 до 100') }
  const flipMemory = (index:number) => { if(memoryOpen.includes(index)||memoryDone.includes(index)||memoryOpen.length===2)return; const next=[...memoryOpen,index]; setMemoryOpen(next); if(next.length===2&&memoryCards[next[0]]===memoryCards[next[1]]){setMemoryDone(v=>[...v,...next]);setMemoryOpen([])}else if(next.length===2){window.setTimeout(()=>setMemoryOpen([]),750)} }
  return <section className="tab-panel games-panel">
    <div className="games-hero"><div><span className="eyebrow">VIBE PLAY · GAME HUB</span><h2>Найди свою команду.</h2><p>Выбирай любимую игру, находи игроков по стилю и собирай постоянный состав.</p><button className="publish-button" onClick={() => onOpenGroups()}><Users size={16}/> Игровые сообщества</button></div><div className="games-hero-art"><span>PLAY</span><i>V</i><b>TOGETHER</b></div></div>
    <div className="game-catalog-tools"><label className="game-search"><Search size={15}/><input value={catalogSearch} onChange={e=>setCatalogSearch(e.target.value)} placeholder="Найти игру…"/></label><div className="game-categories">{['Все','Онлайн','Компания','Дуэль','Быстрая','Головоломка','Реакция','Викторина'].map(item=><button key={item} className={category===item?'active':''} onClick={()=>setCategory(item)}>{item}</button>)}</div></div>
    <div className="game-discovery-list">{filteredGames.map(item=><button type="button" key={item.id} className={game===item.id?'game-discovery-item selected':'game-discovery-item'} onClick={()=>changeGame(item.id)}><span className="game-discovery-art">{gameCovers[item.id] ? <img src={gameCovers[item.id]} alt={item.title + " official game artwork"} loading="lazy" decoding="async"/> : <span className="game-wordmark">{item.title}</span>}</span><span className="game-discovery-copy"><small>{item.category === 'Онлайн' ? 'ПОИСК КОМАНДЫ' : item.category.toUpperCase()}</small><strong>{item.title}</strong><span>{item.description}</span></span><span className="game-discovery-action">{game===item.id?'Выбрано':'Открыть'} <span>›</span></span></button>)}</div>
    {filteredGames.length===0&&<div className="empty-state card">Игры не найдены. Попробуй другое название.</div>}

    {(game==='tic'||game==='number')&&<section className="online-game-panel card">
      <div className="game-card-head"><Users/><div><h3>Играть с человеком онлайн</h3><p>{game==='tic'?'Создай комнату и пригласи друга по коду. Ходы синхронизируются между аккаунтами.':'Соревнуйтесь: игроки по очереди угадывают секретное число. Ответ хранится на сервере.'}</p></div></div>
      {!onlineRoom ? <div className="online-game-actions">
        <button className="publish-button" onClick={createOnlineRoom} disabled={onlineBusy||!userId}>{onlineBusy?'Создаём…':'Создать комнату'}</button>
        <div className="online-join-row"><input value={onlineCode} onChange={e=>setOnlineCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8))} placeholder="Код приглашения" maxLength={8}/><button className="outline-button" onClick={joinOnlineRoom} disabled={onlineBusy||!userId||onlineCode.trim().length<6}>Войти</button></div>
        {!userId&&<small>Для онлайн-игры сначала войди в аккаунт VIBE.</small>}
      </div> : <div className="online-room">
        <div className="online-room-top"><span className="online-room-code">Код: <b>{onlineRoom.invite_code}</b></span><button className="outline-button" onClick={copyInviteCode}>Копировать</button></div>
        <div className="online-room-status">{onlineRoom.status==='waiting'?'Ждём второго игрока…':onlineRoom.status==='playing'?'Игра идёт':onlineRoom.status==='finished'?'Игра завершена':'Комната закрыта'}</div>
        {onlineRoom.status==='waiting'&&<p>Отправь код другу. Он должен открыть VIBE → Игры → {game==='tic'?'Крестики-нолики':'Угадай число'} и ввести код.</p>}
        {onlineRoom.status==='playing'&&game==='tic'&&<><div className="tic-scoreboard"><span>❌ {onlineRoom.host_id===userId?(displayName||'Ты'):'Игрок 1'}</span><span>⭕ {onlineRoom.guest_id===userId?(displayName||'Ты'):'Игрок 2'}</span></div><div className="tic-board">{(onlineRoom.state.board||Array(9).fill('')).map((cell:string,i:number)=><button key={i} disabled={Boolean(cell)||onlineRoom.turn_user_id!==userId||onlineBusy} onClick={()=>sendOnlineMove({index:i})}>{cell}</button>)}</div><strong className="game-status">{onlineRoom.turn_user_id===userId?'Твой ход': 'Ход соперника'}</strong></>}
        {onlineRoom.status==='playing'&&game==='number'&&<><div className="quick-game-result">{onlineRoom.state.last_guess ? 'Последняя попытка: '+onlineRoom.state.last_guess+' · '+(onlineRoom.state.hint==='higher'?'Нужно больше ↑':onlineRoom.state.hint==='lower'?'Нужно меньше ↓':'') : 'Число загадано. Начинайте угадывать по очереди.'}</div><div className="online-join-row"><input type="number" min="1" max="100" value={onlineGuess} onChange={e=>setOnlineGuess(e.target.value)} placeholder="Число от 1 до 100"/><button className="publish-button" disabled={onlineBusy||onlineRoom.turn_user_id!==userId||!onlineGuess||Number(onlineGuess)<1||Number(onlineGuess)>100} onClick={()=>sendOnlineMove({guess:Number(onlineGuess)})}>Угадать</button></div><small>{onlineRoom.turn_user_id===userId?'Твой ход':'Сейчас ход соперника'}</small></>}
        {onlineRoom.status==='finished'&&<strong className="game-status">{onlineRoom.winner_id===userId?'Ты победил!':onlineRoom.winner_id?'Победил соперник':'Ничья!'}</strong>}
        <div className="game-controls"><button className="outline-button" onClick={leaveOnlineRoom} disabled={onlineBusy}>Выйти из комнаты</button></div>
      </div>}
      {onlineMessage&&<small>{onlineMessage}</small>}
    </section>}
    <section className="game-card card">
      {game==='bottle' && <><div className="game-card-head"><Dices/><div><h3>Бутылочка</h3><p>Добавь участников — VIBE выберет случайного игрока.</p></div></div><div className="game-player-editor"><label>Список игроков</label><div className="game-add-player"><input value={newName} onChange={e=>setNewName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addPlayer()}}} placeholder="Имя нового игрока" maxLength={32}/><button className="outline-button" onClick={addPlayer} disabled={!newName.trim()}>Добавить</button></div><div className="game-player-chips">{names.map(name=><button key={name} onClick={()=>removePlayer(name)} title="Убрать игрока">{name} ×</button>)}</div><small>{names.length}/20 игроков · нажми на имя, чтобы убрать</small></div><div className="bottle-stage"><div className="bottle-icon">🍾</div>{bottleResult ? <strong>Выбран: {bottleResult}</strong> : <span>Кто следующий?</span>}</div><button className="publish-button" onClick={spinBottle} disabled={names.length<2}><Dices size={16}/> Крутить бутылочку</button>{bottleHistory.length>0&&<div className="game-history"><strong>Последние результаты</strong>{bottleHistory.map((name,i)=><span key={i}>{name}</span>)}</div>}</>}
      {game==='tic' && <><div className="game-card-head"><Gamepad2/><div><h3>Крестики-нолики</h3><p>Локальная игра на одном устройстве. Для игры с другом создай онлайн-комнату выше.</p></div></div><div className="tic-scoreboard"><span>❌ X: {score.X}</span><span>⭕ O: {score.O}</span><span>Ничьи: {score.draw}</span></div><div className="tic-board">{cells.map((cell,i)=><button key={i} aria-label={'Клетка '+(i+1)+(cell?', '+cell:' пустая')} disabled={Boolean(cell)||Boolean(winner)} onClick={()=>playCell(i)}>{cell}</button>)}</div><strong className="game-status">{winner ? winner==='draw'?'Ничья!':'Победил '+winner : 'Ход игрока '+turn}</strong><div className="game-controls"><button className="outline-button" onClick={resetTic}><RotateCcw size={15}/> Следующий раунд</button><button className="outline-button" onClick={()=>{resetTic();setScore({X:0,O:0,draw:0})}}>Сбросить счёт</button></div></>}
      {game==='mafia' && <><div className="game-card-head"><Crown/><div><h3>Мафия</h3><p>Роли открываются по одному игроку — не показывай экран всем сразу.</p></div></div><div className="game-player-editor"><label>Игроки — через запятую</label><textarea value={namesText} onChange={e=>{setNamesText(e.target.value);setMafiaStarted(false);setRevealedRole(null)}} rows={3} maxLength={700}/><small>{names.length} уникальных игроков · максимум 20</small></div><button className="publish-button" onClick={startMafia}>Перемешать и раздать роли</button>{mafiaStarted&&<div className="mafia-list">{names.map((name,i)=><div key={name+i}><strong>{name}</strong>{revealedPlayers.includes(i)?<span>Роль уже просмотрена</span>:revealedRole===i?<span>{roles[i]}</span>:<button className="outline-button" disabled={revealedRole!==null} onClick={()=>setRevealedRole(i)}><Eye size={13}/> Посмотреть роль</button>}</div>)}</div>}{revealedRole!==null&&<div className="mafia-reveal"><strong>{names[revealedRole]}</strong><span>{roles[revealedRole]}</span><button className="outline-button" onClick={()=>{setRevealedPlayers(v=>[...v,revealedRole]);setRevealedRole(null)}}><EyeOff size={14}/> Скрыть роль и передать телефон</button></div>}</>}
      {game==='coin'&&<><div className="game-card-head"><Coins/><div><h3>Монетка</h3><p>Быстрый честный выбор между двумя вариантами.</p></div></div><div className="quick-game-result">{coinResult||'🪙'}</div><button className="publish-button" onClick={()=>setCoinResult(Math.random()<.5?'Орёл 🦅':'Решка 🌙')}><Coins size={16}/> Подбросить монетку</button></>}
      {game==='dice'&&<><div className="game-card-head"><Dices/><div><h3>Кости</h3><p>Брось два кубика и посмотри сумму.</p></div></div><div className="dice-result">{diceResult.length?diceResult.map((n,i)=><span key={i}>{['⚀','⚁','⚂','⚃','⚄','⚅'][n-1]}</span>):'🎲 🎲'}</div>{diceResult.length>0&&<strong className="game-status">Сумма: {diceResult.reduce((a,b)=>a+b,0)}</strong>}<button className="publish-button" onClick={()=>setDiceResult([1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)])}><Dices size={16}/> Бросить кости</button></>}
      {game==='rps'&&<><div className="game-card-head"><Gamepad2/><div><h3>Камень, ножницы, бумага</h3><p>Выбери ход и сыграй против VIBE.</p></div></div><div className="rps-choices">{[['Камень','✊'],['Ножницы','✌️'],['Бумага','✋']].map(([label,emoji])=><button className="outline-button" key={label} onClick={()=>{const choices=['Камень','Ножницы','Бумага'];const bot=choices[Math.floor(Math.random()*3)];const win=label===bot?'Ничья':(label==='Камень'&&bot==='Ножницы')||(label==='Ножницы'&&bot==='Бумага')||(label==='Бумага'&&bot==='Камень')?'Ты победил!':'Победил VIBE';setRpsResult(`${emoji} ${label} · 🤖 ${bot} — ${win}`)}}><span>{emoji}</span>{label}</button>)}</div>{rpsResult&&<div className="quick-game-result">{rpsResult}</div>}</>}
      {game==='number'&&<><div className="game-card-head"><Coins/><div><h3>Угадай число</h3><p>Локальная тренировка против случайного числа. Для дуэли с другом создай онлайн-комнату выше.</p></div></div><div className="quick-game-result">{numberHint}</div><div className="game-add-player"><input type="number" min="1" max="100" value={numberGuess} onChange={e=>setNumberGuess(e.target.value)} placeholder="Твоё число"/><button className="publish-button" onClick={guessNumber}>Проверить</button><button className="outline-button" onClick={resetNumber}>Заново</button></div></>}

      {game==='2048'&&<><div className="game-card-head"><Gamepad2/><div><h3>2048</h3><p>Соединяй одинаковые плитки, чтобы получить 2048. Очки: {score2048}</p></div></div><div className="board2048">{board2048.map((v,i)=><div key={i} className={v?'tile tile-'+Math.min(v,2048):'tile'}>{v||''}</div>)}</div><div className="game-direction-pad"><button onClick={()=>play2048('up')}>↑</button><div><button onClick={()=>play2048('left')}>←</button><button onClick={()=>play2048('down')}>↓</button><button onClick={()=>play2048('right')}>→</button></div></div><button className="outline-button" onClick={()=>{setBoard2048(new2048Board());setScore2048(0)}}><RotateCcw size={15}/> Новая партия</button></>}
      {game==='connect4'&&<><div className="game-card-head"><Gamepad2/><div><h3>Четыре в ряд</h3><p>Два игрока по очереди бросают фишки в столбцы. Собери четыре подряд.</p></div></div><div className="connect-board">{Array.from({length:7},(_,col)=><button key={col} className="connect-drop" onClick={()=>dropConnect(col)}>↓</button>)}{connectBoard.map((v,i)=><span key={i} className={'connect-cell '+(v==='R'?'red':v==='Y'?'yellow':'')}></span>)}</div><strong className="game-status">{connectWinner(connectBoard)==='draw'?'Ничья!':connectWinner(connectBoard)?'Победил игрок '+(connectWinner(connectBoard)==='R'?'🔴':'🟡'):'Ход игрока '+(connectTurn==='R'?'🔴':'🟡')}</strong><button className="outline-button" onClick={()=>{setConnectBoard(Array(42).fill(''));setConnectTurn('R')}}><RotateCcw size={15}/> Начать заново</button></>}
      {game==='reaction'&&<><div className="game-card-head"><Gamepad2/><div><h3>Проверь реакцию</h3><p>Нажми кнопку, как только она станет зелёной. Не торопись!</p></div></div><button className={'reaction-arena '+reactionPhase} onClick={reactionPhase==='idle'||reactionPhase==='early'?startReaction:hitReaction}>{reactionPhase==='idle'?'Начать тест':reactionPhase==='waiting'?'ЖДИ ЗЕЛЁНОГО СИГНАЛА':reactionPhase==='ready'?'ЖМИ!':'Слишком рано! Нажми, чтобы повторить'}</button>{reactionResult!==null&&<div className="quick-game-result">Твоя реакция: <strong>{reactionResult} мс</strong> {reactionResult<220?'⚡ Молниеносно!':reactionResult<320?'Отлично!':'Попробуй ещё раз!'}</div>}</>}
      {game==='quiz'&&<><div className="game-card-head"><Gamepad2/><div><h3>VIBE Викторина</h3><p>Вопрос {quizIndex+1} из {quizQuestions.length} · правильных ответов: {quizScore}</p></div></div><div className="quiz-question">{quizQuestions[quizIndex].q}</div><div className="quiz-options">{quizQuestions[quizIndex].a.map((a,i)=><button key={a} className={quizAnswered===i?(i===quizQuestions[quizIndex].correct?'correct':'wrong'):''} disabled={quizAnswered!==null} onClick={()=>answerQuiz(i)}>{a}</button>)}</div>{quizAnswered!==null&&<><strong className="game-status">{quizAnswered===quizQuestions[quizIndex].correct?'Правильно! 🎉':'Не совсем. Правильный ответ: '+quizQuestions[quizIndex].a[quizQuestions[quizIndex].correct]}</strong><button className="publish-button" onClick={()=>{setQuizIndex(i=>(i+1)%quizQuestions.length);setQuizAnswered(null)}}>Следующий вопрос →</button></>}</>}
      {game==='words'&&<><div className="game-card-head"><Gamepad2/><div><h3>Собери слово</h3><p>Подсказка: {wordPuzzles[wordIndex].hint}</p></div></div><div className="word-scramble">{wordPuzzles[wordIndex].word.split('').sort((a,b)=>a.localeCompare(b,'ru')||Math.random()-.5).join(' · ')}</div><div className="game-add-player"><input value={wordGuess} onChange={e=>setWordGuess(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')setWordFeedback(wordGuess.trim().toLocaleUpperCase('ru-RU')===wordPuzzles[wordIndex].word?'Верно! ✨':'Попробуй ещё!')}} placeholder="Введи слово"/><button className="publish-button" onClick={()=>setWordFeedback(wordGuess.trim().toLocaleUpperCase('ru-RU')===wordPuzzles[wordIndex].word?'Верно! ✨':'Попробуй ещё!')}>Проверить</button></div>{wordFeedback&&<div className="quick-game-result">{wordFeedback}</div>}<button className="outline-button" onClick={()=>{setWordIndex(i=>(i+1)%wordPuzzles.length);setWordGuess('');setWordFeedback('')}}>Следующее слово →</button></>}
      {game==='chess'&&<ChessGame/>}
      {game==='memory'&&<><div className="game-card-head"><Gamepad2/><div><h3>Тренировка памяти</h3><p>Открой карточки и найди 4 пары.</p></div></div><div className="memory-board">{memoryCards.map((emoji,index)=><button key={index} className="memory-card" onClick={()=>flipMemory(index)}>{memoryOpen.includes(index)||memoryDone.includes(index)?emoji:'?'}</button>)}</div><strong className="game-status">Найдено пар: {memoryDone.length/2} / 4</strong><button className="outline-button" onClick={()=>{setMemoryCards(['🍓','🐼','🌙','🎮','🍓','🐼','🌙','🎮'].sort(()=>Math.random()-.5));setMemoryOpen([]);setMemoryDone([])}}><RotateCcw size={15}/> Новая игра</button></>}
      {!['bottle','tic','mafia','coin','dice','rps','number','memory','chess','2048','connect4','reaction','quiz','words'].includes(game) && <div className="game-community-landing"><div className="game-community-art">{gameCovers[game] ? <img src={gameCovers[game]} alt={gameCatalog.find(item=>item.id===game)?.title || "Обложка игры"} loading="lazy"/> : gameCatalog.find(item=>item.id===game)?.icon || "🎮"}</div><h3>{gameCatalog.find(item=>item.id===game)?.title || 'Игровое сообщество'}</h3><p>{gameCatalog.find(item=>item.id===game)?.description || 'Найди игроков и собери команду.'}</p><button className="publish-button" onClick={()=>onOpenGroups(game)}><Users size={16}/> Найти команду и сообщества</button></div>}
    </section>
    <p className="store-footnote">Мини-игры работают прямо в VIBE. Игровые сообщества помогают найти команду; полноценные сетевые матчи и голосовые комнаты — отдельный следующий этап.</p>
  </section>
}
