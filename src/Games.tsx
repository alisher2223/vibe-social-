import { useMemo, useState } from 'react'
import { Users, Gamepad2, UsersRound } from 'lucide-react'
import MathArcade from './MathArcade'
import VibeLounge from './VibeLounge'
import OnlineMiniGames from './OnlineMiniGames'
import GameRoomsHub from './GameRoomsHub'

type GameId = 'truth'|'imposter'|'borderland'|'alias'|'most'|'never'|'choice'|'spy'|'quiz'|'emoji'|'math'
const games = [
  {id:'truth',title:'Правда или действие',tag:'ВЕЧЕРИНКА',icon:'🎭',desc:'Смелые вопросы и весёлые задания для компании.'},
  {id:'imposter',title:'Импостер',tag:'ХИТ',icon:'🕵️',desc:'Все знают секретное слово, кроме одного. Найдите его!'},
  {id:'borderland',title:'Пограничье: испытания',tag:'ИСПЫТАНИЕ',icon:'♠️',desc:'Логика, блеф, командные загадки и реакция. Без опасных заданий.'},
  {id:'alias',title:'Алиас',tag:'КОМАНДА',icon:'💬',desc:'Объясняй слова без однокоренных подсказок.'},
  {id:'most',title:'Кто скорее всего?',tag:'КОМПАНИЯ',icon:'👀',desc:'Голосуйте, кто из друзей больше подходит под ситуацию.'},
  {id:'never',title:'Я никогда не…',tag:'ICE BREAKER',icon:'🙈',desc:'Узнайте неожиданные истории друг друга.'},
  {id:'choice',title:'Выбери одно',tag:'ДИЛЕММА',icon:'⚡',desc:'Два варианта — один сложный выбор.'},
  {id:'spy',title:'Шпион',tag:'ДЕТЕКТИВ',icon:'🌍',desc:'Все знают локацию, кроме шпиона. Вычислите его.'},
  {id:'quiz',title:'Битва знаний',tag:'ДУЭЛЬ',icon:'🧠',desc:'Короткие вопросы, очки и реванш.'},
  {id:'emoji',title:'Угадай по эмодзи',tag:'ЧЕЛЛЕНДЖ',icon:'🍿',desc:'Угадывай фильмы, игры и популярные фразы.'},
  {id:'math',title:'Математическая арена',tag:'ДУЭЛИ · ЧИСЛА',icon:'🔢',desc:'Счёт на скорость, числовые загадки и конкурс красоты чисел.'},
] as const
type OnlineGame = {id:string;name:string;short:string;icon:string;tone:string;platform:'pc'|'mobile'|'both';region:'asia'|'europe'|'america';origin:string;cover?:string}
const onlineGames: OnlineGame[] = [
['cs2','Counter-Strike 2','CS2','🎯','violet','pc','europe','США','https://cdn.cloudflare.steamstatic.com/steam/apps/730/header.jpg'],
['dota2','Dota 2','MOBA','🛡️','rose','pc','america','США','https://cdn.cloudflare.steamstatic.com/steam/apps/570/header.jpg'],
['pubg','PUBG: Battlegrounds','BATTLE ROYALE','🪖','gold','pc','asia','Южная Корея','https://cdn.cloudflare.steamstatic.com/steam/apps/578080/header.jpg'],
['pubgm','PUBG Mobile','MOBILE','📱','cyan','mobile','asia','Южная Корея','https://photo2.tinhte.vn/data/attachment-files/2024/10/8471344_pubgmobile-asian-games-02-ARKR.jpg'],
['valorant','VALORANT','TACTICAL','⚡','rose','pc','america','США','https://www.washingtonpost.com/resizer/L-FezVuIJTTa89o_Wqt5HbWWnUs%3D/arc-anglerfish-washpost-prod-washpost/public/5RSLEPTG25GRZKEN6ITNF6R4MM.jpg'],
['minecraft','Minecraft','SANDBOX','⛏️','green','both','europe','Швеция','https://cdn.mos.cms.futurecdn.net/rpPGiw7RjFaeJCCDBC4Bna.jpg'],
['fortnite','Fortnite','BATTLE ROYALE','🌌','cyan','both','america','США','https://m.media-amazon.com/images/M/MV5BMTZlMmIxM2EtN2Y4Zi00M2ZhLTk3NzgtNjJmZTU0MTQ3YjcwXkEyXkFqcGc%40._V1_FMjpg_UX1000_.jpg'],
['roblox','Roblox','GAMES','🧱','violet','both','america','США'],
['gta5','GTA V / Online','ROLEPLAY','🚘','gold','pc','america','США','https://cdn.cloudflare.steamstatic.com/steam/apps/271590/header.jpg'],
['apex','Apex Legends','BATTLE ROYALE','🚀','rose','pc','america','США','https://cdn.cloudflare.steamstatic.com/steam/apps/1172470/header.jpg'],
['lol','League of Legends','MOBA','⚔️','gold','pc','america','США','https://static.posters.cz/image/1300/affiches-et-posters/league-of-legends-keyart-i272858.jpg'],
['r6','Rainbow Six Siege','TACTICAL','🕶️','green','pc','europe','Канада','https://cdn.cloudflare.steamstatic.com/steam/apps/359550/header.jpg'],
['rust','Rust','SURVIVAL','🏕️','gold','pc','europe','Великобритания','https://cdn.cloudflare.steamstatic.com/steam/apps/252490/header.jpg'],
['mlbb','Mobile Legends','MOBA MOBILE','📲','cyan','mobile','asia','Китай','https://images.1v9.gg/Mobile%20Legends%20Bang%20Bang%20and%20wild%20rift-333456ffa8e8.webp'],
['amongus','Among Us','PARTY GAME','🚀','rose','both','america','США','https://cdn.cloudflare.steamstatic.com/steam/apps/945360/header.jpg'],
['codm','Call of Duty Mobile','FPS MOBILE','🎖️','green','mobile','america','США','https://cdn.mos.cms.futurecdn.net/KXrtjQ42ajPxyVbgQH5mja.jpg'],
['standoff2','Standoff 2','FPS MOBILE','🔫','violet','mobile','europe','Россия','https://cdn.cloudflare.steamstatic.com/steam/apps/1942280/header.jpg'],
['fc26','EA SPORTS FC 26','FOOTBALL','⚽','green','both','europe','Канада','https://store-images.s-microsoft.com/image/apps.10782.14143997528953872.6dedfcb1-25c9-4700-a587-b5e8d2190c68.12c48214-554d-4f98-a995-c19b9101d1aa'],
['genshin','Genshin Impact','OPEN WORLD','🌠','violet','both','asia','Китай','https://i0.wp.com/gazetebilkent.com/wp-content/uploads/2020/10/genshin-impact-key-art-characters-uhdpaper.com-4K-3.2647-scaled.jpg?fit=2560%2C1440&ssl=1'],
['hsr','Honkai: Star Rail','RPG','🚄','rose','both','asia','Китай','https://image.api.playstation.com/vulcan/ap/rnd/202308/1103/5424dfe00633dd27a6f3900bf1ebdd4801fa524475cd496a.jpg'],
['zenless','Zenless Zone Zero','ACTION RPG','🐺','gold','both','asia','Китай','https://gaming-cdn.com/images/products/14859/orig/zenless-zone-zero-pc-epic-games-cover.jpg?v=1781691565'],
['wuthering','Wuthering Waves','ACTION RPG','🌊','cyan','both','asia','Китай','https://static.actugaming.net/media/2022/06/wuthering-waves-key-art.jpg'],
['arena','Arena Breakout','EXTRACTION','🎒','green','mobile','asia','Китай','https://cdn.cloudflare.steamstatic.com/steam/apps/2073620/header.jpg'],
['freefire','Garena Free Fire','BATTLE ROYALE','🔥','rose','mobile','asia','Сингапур','https://pic.bittopup.com/apiUpload/548aca032af981f14a011d4d1570c762.png'],
['brawl','Brawl Stars','ARENA','⭐','gold','mobile','europe','Финляндия','https://img.redbull.com/images/c_limit%2Cw_1500%2Ch_1000/f_auto%2Cq_auto/redbullcom/2018/12/28/0619a5fd-283c-403f-8b6a-793e79839b5f/brawl-stars'],
['clash','Clash of Clans','STRATEGY','🏰','green','mobile','europe','Финляндия','https://d.ibtimes.co.uk/en/full/1430403/clash-clans.jpg'],
['efootball','eFootball','FOOTBALL','⚽','cyan','both','asia','Япония','https://cdn.cloudflare.steamstatic.com/steam/apps/1665460/header.jpg'],
['delta','Delta Force','TACTICAL FPS','🪖','green','both','asia','Китай','https://cdn.cloudflare.steamstatic.com/steam/apps/2507950/header.jpg'],
['marvelrivals','Marvel Rivals','HERO SHOOTER','🦸','rose','pc','asia','Китай','https://cdn.cloudflare.steamstatic.com/steam/apps/2767030/header.jpg'],
['warframe','Warframe','CO-OP ACTION','🤖','violet','both','america','Канада','https://cdn.cloudflare.steamstatic.com/steam/apps/230410/header.jpg'],
['terraria','Terraria','SANDBOX','🌳','green','both','america','США','https://cdn.cloudflare.steamstatic.com/steam/apps/105600/header.jpg'],
['stardew','Stardew Valley','COZY','🌻','gold','both','america','США','https://cdn.cloudflare.steamstatic.com/steam/apps/413150/header.jpg'],
['rocket','Rocket League','CAR FOOTBALL','🚗','cyan','pc','america','США','https://cdn.cloudflare.steamstatic.com/steam/apps/252950/header.jpg'],
['overwatch','Overwatch 2','HERO SHOOTER','🦾','rose','pc','america','США','https://cdn.cloudflare.steamstatic.com/steam/apps/2357570/header.jpg'],
['warthunder','War Thunder','MILITARY','✈️','gold','both','europe','Венгрия','https://cdn.cloudflare.steamstatic.com/steam/apps/236390/header.jpg'],
['worldoftanks','World of Tanks','TANKS','🚜','green','pc','europe','Кипр','https://cdn.cloudflare.steamstatic.com/steam/apps/1407200/header.jpg'],
['eldenring','Elden Ring','SOULS RPG','🌑','gold','pc','asia','Япония','https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/header.jpg'],
['tekken8','Tekken 8','FIGHTING','🥊','rose','pc','asia','Япония','https://cdn.cloudflare.steamstatic.com/steam/apps/1778820/header.jpg'],
['fallguys','Fall Guys','PARTY','🫘','violet','pc','europe','Великобритания','https://cdn.cloudflare.steamstatic.com/steam/apps/1097150/header.jpg'],
['thefinals','THE FINALS','TEAM FPS','🏆','gold','pc','europe','Швеция','https://cdn.cloudflare.steamstatic.com/steam/apps/2073850/header.jpg']
].map(([id,name,short,icon,tone,platform,region,origin,cover])=>({id,name,short,icon,tone,platform,region,origin,cover})) as OnlineGame[]
const truth = [
  'Какой самый неловкий момент был у тебя на свидании?','Кому из этой компании ты доверяешь самый большой секрет?','Какую привычку ты скрываешь от других?','Какой поступок ты хотел бы повторить?','Кто здесь первым станет знаменитым?','Какое сообщение ты отправил и сразу пожалел?','Какой самый странный сон тебе запомнился?','Что ты никогда не признавал вслух?','Кто из компании лучше всех хранит секреты?','Какой у тебя самый неожиданный талант?'
]
const dares = [
  'Изобрази любого участника, пока остальные не угадают.','Спой припев любой песни без музыки.','Говори следующие два раунда голосом ведущего новостей.','Придумай каждому участнику смешное прозвище.','Покажи свою самую необычную танцевальную фишку.','Расскажи историю, используя пять случайных слов от компании.','Сделай комплимент каждому игроку.','Изобрази эмоцию, а остальные пусть угадают.','Придумай рекламный слоган для предмета рядом с тобой.','Расскажи анекдот с максимально серьёзным лицом.'
]
const wordPairs = [['КОФЕ','ЧАЙ'],['КОСМОС','ОКЕАН'],['ПИЦЦА','БУРГЕР'],['КИНО','СЕРИАЛ'],['КОШКА','СОБАКА'],['ЛЕТО','ЗИМА'],['ТАКСИ','АВТОБУС'],['РОБОТ','ЧЕЛОВЕК'],['ПЛЯЖ','БАССЕЙН'],['МУЗЫКА','ТАНЕЦ'],['ГИТАРА','ПИАНИНО'],['САМОЛЁТ','ПОЕЗД']]
const likely = ['Кто скорее всего станет блогером?','Кто первым потратит все деньги на отпуск?','Кто может случайно попасть в приключение?','Кто дольше всех собирается?','Кто первым заснёт на вечеринке?','Кто лучше всех умеет убеждать?','Кто станет миллионером?','Кто чаще всех опаздывает?','Кто смог бы выжить на необитаемом острове?']
const never = ['Я никогда не отправлял сообщение не тому человеку.','Я никогда не притворялся, что понял шутку.','Я никогда не засыпал во время фильма в кино.','Я никогда не гуглил собственное имя.','Я никогда не отменял планы в последнюю минуту.','Я никогда не пел в душе так, будто на концерте.','Я никогда не забывал имя человека сразу после знакомства.','Я никогда не делал вид, что занят, чтобы не отвечать.']
const dilemmas = [['Всегда говорить правду','Всегда слышать правду'],['Путешествовать бесплатно','Есть бесплатно всю жизнь'],['Уметь читать мысли','Уметь становиться невидимым'],['Жить у моря','Жить в большом городе'],['Отказаться от музыки','Отказаться от фильмов'],['Получить много денег сейчас','Получать стабильный доход всю жизнь']]
const places = ['КИНОТЕАТР','АЭРОПОРТ','АКВАПАРК','УНИВЕРСИТЕТ','РЕСТОРАН','БОЛЬНИЦА','СТАДИОН','ОТЕЛЬ','ПЛЯЖ','МУЗЕЙ']
const borderPuzzles = [
 {suit:'♦️ БУБНЫ',q:'У отца Марины пять дочерей: Лала, Леле, Лили, Лоло. Как зовут пятую?',a:'марина',hint:'Внимательно прочитай первое предложение.'},
 {suit:'♦️ БУБНЫ',q:'Что становится мокрым, пока сушит?',a:'полотенце',hint:'Это вещь в ванной.'},
 {suit:'♣️ ТРЕФЫ',q:'Команда должна назвать 5 предметов, которые помещаются в карман, за 20 секунд.',a:'готово',hint:'Договоритесь и нажмите «Ответ готов».',team:true},
 {suit:'♥️ ЧЕРВИ',q:'У каждого игрока есть 10 секунд: назови один факт о себе, который звучит неправдоподобно. Остальные голосуют — верят или нет.',a:'готово',hint:'Это раунд на доверие и блеф.',team:true},
 {suit:'♠️ ПИКИ',q:'Продолжи последовательность: 2, 4, 8, 16, ?',a:'32',hint:'Каждое число умножается на два.'},
 {suit:'♠️ ПИКИ',q:'Что можно увидеть с закрытыми глазами?',a:'сон',hint:'Это приходит ночью.'},
]
const quiz = [
 {q:'Какой город называют городом любви?',a:['Рим','Париж','Прага'],c:1},
 {q:'Сколько игроков одной команды на поле в футболе?',a:['9','10','11'],c:2},
 {q:'Какой язык программирования часто используют для веба?',a:['JavaScript','Photoshop','Excel'],c:0},
 {q:'Как называется боязнь высоты?',a:['Акрофобия','Арахнофобия','Клаустрофобия'],c:0},
 {q:'Какая планета ближе всего к Солнцу?',a:['Марс','Меркурий','Венера'],c:1},
]
const emojiRiddles = [
 {q:'🧊🚢💔',a:'титаник'},{q:'🦁👑',a:'король лев'},{q:'🕷️👨',a:'человек паук'},{q:'🧙‍♂️💍🌋',a:'властелин колец'},{q:'🚗💨🏁',a:'форсаж'},{q:'🧽⭐🌊',a:'губка боб'}
]
const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random()*items.length)]

export default function GamesSection({ onNotice, onOpenGroups, userId }: { onNotice: (message:string)=>void; onOpenGroups?: (gameId?:string)=>void; userId?:string; displayName?:string }) {
 const [game,setGame]=useState<GameId>('truth')
 const [onlineSearch,setOnlineSearch]=useState('')
 const [onlineCategory,setOnlineCategory]=useState<'all'|'pc'|'mobile'>('all')
 const [onlineRegion,setOnlineRegion]=useState<'all'|'asia'|'europe'|'america'>('all')
 const [playersText,setPlayersText]=useState('Игрок 1, Игрок 2, Игрок 3, Игрок 4')
 const [truthMode,setTruthMode]=useState<'truth'|'dare'>('truth')
 const [prompt,setPrompt]=useState('')
 const [turn,setTurn]=useState(0)
 const [word,setWord]=useState('')
 const [imposter,setImposter]=useState(-1)
 const [reveal,setReveal]=useState(0)
 const [roles,setRoles]=useState<string[]>([])
 const [phase,setPhase]=useState<'setup'|'reveal'|'vote'|'result'>('setup')
 const [vote,setVote]=useState<number|null>(null)
 const [borderIndex,setBorderIndex]=useState(0)
 const [answer,setAnswer]=useState('')
 const [feedback,setFeedback]=useState('')
 const [aliasWord,setAliasWord]=useState('Космос')
 const [aliasCount,setAliasCount]=useState(0)
 const [votes,setVotes]=useState<Record<string,number>>({})
 const [quizIndex,setQuizIndex]=useState(0)
 const [quizScore,setQuizScore]=useState(0)
 const [quizAnswer,setQuizAnswer]=useState<number|null>(null)
 const [emojiIndex,setEmojiIndex]=useState(0)
 const [emojiAnswer,setEmojiAnswer]=useState('')
 const players=useMemo(()=>playersText.split(',').map(x=>x.trim()).filter((x,i,a)=>x&&a.findIndex(y=>y.toLowerCase()===x.toLowerCase())===i).slice(0,20),[playersText])
 const currentBorder=borderPuzzles[borderIndex]
 const startImposter=()=>{
   if(players.length<3){onNotice('Для «Импостера» нужно минимум 3 игрока.');return}
   const secret=pick(wordPairs);const spy=Math.floor(Math.random()*players.length)
   setWord(secret[0]);setImposter(spy);setRoles(players.map((_,i)=>i===spy?'Ты — ИМПОСТЕР. Попробуй вычислить секретное слово.':'Секретное слово: '+secret[0]))
   setReveal(0);setVote(null);setPhase('reveal')
 }
 const nextReveal=()=>{if(reveal+1<players.length)setReveal(v=>v+1);else setPhase('vote')}
 const nextTruth=()=>{if(!players.length){onNotice('Добавь участников игры.');return};setTurn(v=>(v+1)%players.length);setTruthMode(Math.random()<.5?'truth':'dare');setPrompt('')}
 const drawTruth=()=>setPrompt(pick(truthMode==='truth'?truth:dares))
 const startBorder=()=>{setBorderIndex(Math.floor(Math.random()*borderPuzzles.length));setAnswer('');setFeedback('')}
 const checkBorder=()=>{const ok=currentBorder.team?answer.trim().toLowerCase()==='готово':answer.trim().toLowerCase().replace(/ё/g,'е')===currentBorder.a.replace(/ё/g,'е');setFeedback(ok?'Пройдено! Команда справилась ✨':'Пока неверно. Попробуйте ещё раз или откройте подсказку.')}
 const startSpy=()=>{if(players.length<3){onNotice('Для игры нужно минимум 3 игрока.');return};const spy=Math.floor(Math.random()*players.length);const place=pick(places);setImposter(spy);setRoles(players.map((_,i)=>i===spy?'Ты — ШПИОН. Узнай локацию по вопросам.':'Локация: '+place));setReveal(0);setVote(null);setPhase('reveal')}
 const startMost=()=>{setPrompt(pick(likely));setVotes({})}
 const startNever=()=>{setPrompt(pick(never));setVotes({})}
 const startChoice=()=>{const d=pick(dilemmas);setPrompt(d[0]+'  VS  '+d[1]);setVotes({})}
 const castVote=(name:string)=>setVotes(v=>({...v,[name]:(v[name]||0)+1}))
 const resetRound=()=>{setPrompt('');setFeedback('');setAnswer('');setVotes({});setPhase('setup');setQuizAnswer(null)}
 return <section className="tab-panel games-panel vibe-party-games">
  <div className="games-hero"><div><span className="eyebrow">VIBE PLAY · PARTY MODE</span><h2>Собирай друзей. Начинай игру.</h2><p>Правда, блеф, секретные роли и испытания для компании — выбирайте режим и передавайте телефон по кругу.</p></div><div className="games-hero-art"><span>PLAY</span><i>V</i><b>TOGETHER</b></div></div>
  <VibeLounge onNotice={onNotice}/><GameRoomsHub userId={userId} onNotice={onNotice}/><OnlineMiniGames userId={userId} onNotice={onNotice}/>
  <section className="vibe-online-games"><div className="vibe-online-heading"><div><span className="eyebrow">VIBE SQUAD · ONLINE</span><h3>Найди команду для своей игры</h3><p>Создавай игровые комнаты, ищи игроков и собирай постоянную команду.</p></div><Gamepad2 size={25}/></div><div className="vibe-game-tools"><input className="vibe-game-search" value={onlineSearch} onChange={e=>setOnlineSearch(e.target.value)} placeholder="Найти игру…" aria-label="Поиск игры"/><div className="vibe-game-filters"><button type="button" className={onlineCategory==='all'?'active':''} onClick={()=>setOnlineCategory('all')}>Все игры</button><button type="button" className={onlineCategory==='pc'?'active':''} onClick={()=>setOnlineCategory('pc')}>ПК</button><button type="button" className={onlineCategory==='mobile'?'active':''} onClick={()=>setOnlineCategory('mobile')}>Мобильные</button></div><div className="vibe-game-filters vibe-game-regions"><button type="button" className={onlineRegion==='all'?'active':''} onClick={()=>setOnlineRegion('all')}>Весь мир</button><button type="button" className={onlineRegion==='asia'?'active':''} onClick={()=>setOnlineRegion('asia')}>Азия</button><button type="button" className={onlineRegion==='europe'?'active':''} onClick={()=>setOnlineRegion('europe')}>Европа</button><button type="button" className={onlineRegion==='america'?'active':''} onClick={()=>setOnlineRegion('america')}>Америка</button></div></div><div className="vibe-online-grid">{onlineGames.filter(item=>(!onlineSearch.trim() || item.name.toLowerCase().includes(onlineSearch.trim().toLowerCase()) || item.short.toLowerCase().includes(onlineSearch.trim().toLowerCase()) || item.origin.toLowerCase().includes(onlineSearch.trim().toLowerCase())) && (onlineCategory==='all' || item.platform===onlineCategory || item.platform==='both') && (onlineRegion==='all' || item.region===onlineRegion)).map(item=><button type="button" key={item.id} style={{'--game-cover': item.cover ? 'url('+item.cover+')' : 'none'} as React.CSSProperties} className={'vibe-online-game '+item.tone+(item.cover?' has-game-cover':'')} onClick={()=>onOpenGroups?.(item.id)}><span className="vibe-online-game-art" aria-hidden="true"><i>{item.short}</i><b>{item.icon}</b></span><span className="vibe-online-game-copy"><strong>{item.name}</strong><small>{item.short} · {item.origin}</small></span><b>Найти игроков ↗</b></button>)}</div><div className="vibe-online-foot"><UsersRound size={15}/> Группы VIBE — для поиска тиммейтов, общения и организации совместных игр.</div></section>
  <div className="party-player-setup"><label><Users size={16}/> Участники игры</label><textarea value={playersText} onChange={e=>setPlayersText(e.target.value)} rows={2} maxLength={600} placeholder="Имена через запятую"/><small>{players.length} игроков · минимум 2, для секретных ролей — 3</small></div>
  <div className="party-game-grid">{games.map(item=><button type="button" key={item.id} className={game===item.id?'party-game-tile active':'party-game-tile'} onClick={()=>{setGame(item.id);resetRound()}}><span className="party-game-icon">{item.icon}</span><span className="party-game-info"><small>{item.tag}</small><strong>{item.title}</strong><em>{item.desc}</em></span><span className="party-game-arrow">›</span></button>)}</div>
  <section className={'party-play-area game-stage game-stage-'+game}><div className="game-scene" aria-hidden="true"><span className="game-scene-orbit orbit-one"/><span className="game-scene-orbit orbit-two"/><i>{games.find(item=>item.id===game)?.icon}</i><div><small>VIBE ORIGINAL MODE</small><strong>{games.find(item=>item.id===game)?.title}</strong></div><b>PLAY</b></div>
   {game==='truth'&&<><div className="party-title"><span>🎭</span><div><h3>Правда или действие</h3><p>Ход игрока: <b>{players[turn]||'Добавь участников'}</b></p></div></div><div className="party-choice-row"><button className={truthMode==='truth'?'chosen':''} onClick={()=>{setTruthMode('truth');setPrompt('')}}>Правда</button><button className={truthMode==='dare'?'chosen':''} onClick={()=>{setTruthMode('dare');setPrompt('')}}>Действие</button></div><div className="party-prompt">{prompt||'Выбери «Правда» или «Действие» и получи задание.'}</div><div className="party-actions"><button className="publish-button" onClick={drawTruth}>🎲 Получить вопрос</button><button className="outline-button" onClick={nextTruth}>Следующий игрок →</button></div></>}
   {game==='imposter'&&<><div className="party-title"><span>🕵️</span><div><h3>Импостер</h3><p>Один игрок не знает секретное слово. Не подглядывайте!</p></div></div>{phase==='setup'&&<button className="publish-button" onClick={startImposter}>Раздать секретные роли</button>}{phase==='reveal'&&<div className="secret-role-card"><small>ПЕРЕДАЙТЕ ТЕЛЕФОН ИГРОКУ</small><strong>{players[reveal]}</strong><p>{roles[reveal]}</p><button className="publish-button" onClick={nextReveal}>{reveal+1===players.length?'Все посмотрели — начать обсуждение':'Скрыть и передать дальше'}</button></div>}{phase==='vote'&&<><div className="party-prompt">Обсудите подсказки и выберите, кто был импостером.</div><div className="party-vote-grid">{players.map((p,i)=><button key={p} className={vote===i?'chosen':''} onClick={()=>setVote(i)}>{p}</button>)}</div><button className="publish-button" disabled={vote===null} onClick={()=>setPhase('result')}>Проверить подозрение</button></>}{phase==='result'&&<div className="party-result"><h3>{vote===imposter?'Вы нашли импостера! 🎉':'Импостер победил! 🕶️'}</h3><p>Импостер: <b>{players[imposter]}</b></p><p>Секретное слово: <b>{word}</b></p><button className="publish-button" onClick={startImposter}>Реванш</button></div>}</>}
   {game==='borderland'&&<><div className="party-title"><span>♠️</span><div><h3>Пограничье: испытания</h3><p>Вдохновлено атмосферой сериала «Алиса в Пограничье». Только безопасные логические и командные испытания.</p></div></div><div className="borderland-suit">{currentBorder.suit}</div><div className="party-prompt">{currentBorder.q}</div><div className="party-answer"><input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder={currentBorder.team?'Напиши «готово»':'Твой ответ'} onKeyDown={e=>e.key==='Enter'&&checkBorder()}/><button className="publish-button" onClick={checkBorder}>Ответить</button></div>{feedback&&<div className="party-feedback">{feedback}</div>}<button className="outline-button" onClick={()=>setFeedback('Подсказка: '+currentBorder.hint)}>Показать подсказку</button><button className="outline-button" onClick={startBorder}>Следующее испытание</button></>}
   {game==='alias'&&<><div className="party-title"><span>💬</span><div><h3>Алиас</h3><p>Объясни слово команде, не называя его и однокоренные слова.</p></div></div><div className="party-prompt alias-word">{aliasWord}</div><div className="party-actions"><button className="publish-button" onClick={()=>{setAliasWord(pick(['Космос','Смартфон','Путешествие','Дружба','Сюрприз','Наушники','Фестиваль','Мороженое','Самокат','Приключение','Звезда','Клавиатура']));setAliasCount(v=>v+1)}}>Угадали! Следующее слово</button><span>Очки: {aliasCount}</span></div></>}
   {game==='most'&&<><div className="party-title"><span>👀</span><div><h3>Кто скорее всего?</h3><p>Все одновременно выбирают человека. Ведущий считает голоса.</p></div></div><div className="party-prompt">{prompt||'Нажми кнопку, чтобы получить ситуацию.'}</div><div className="party-vote-grid">{players.map(p=><button key={p} onClick={()=>castVote(p)}>{p}<b>{votes[p]||0}</b></button>)}</div><button className="publish-button" onClick={startMost}>Новая ситуация</button></>}
   {game==='never'&&<><div className="party-title"><span>🙈</span><div><h3>Я никогда не…</h3><p>Прочитай фразу. Каждый честно рассказывает, было ли такое.</p></div></div><div className="party-prompt">{prompt||'Нажми, чтобы вытянуть фразу.'}</div><div className="party-actions"><button className="publish-button" onClick={startNever}>Следующая фраза</button></div></>}
   {game==='choice'&&<><div className="party-title"><span>⚡</span><div><h3>Выбери одно</h3><p>Обсудите выбор и узнайте, кто с кем совпадает.</p></div></div><div className="party-prompt">{prompt||'Готов к сложному выбору?'}</div><button className="publish-button" onClick={startChoice}>Новая дилемма</button></>}
   {game==='spy'&&<><div className="party-title"><span>🌍</span><div><h3>Шпион</h3><p>Передавайте телефон по кругу. Все узнают локацию, кроме шпиона.</p></div></div>{phase==='setup'&&<button className="publish-button" onClick={startSpy}>Раздать роли и локацию</button>}{phase==='reveal'&&<div className="secret-role-card"><small>НЕ ПОКАЗЫВАЙ РОЛЬ ДРУГИМ</small><strong>{players[reveal]}</strong><p>{roles[reveal]}</p><button className="publish-button" onClick={nextReveal}>{reveal+1===players.length?'Все готовы — начинайте задавать вопросы':'Скрыть и передать телефон'}</button></div>}{phase==='vote'&&<><div className="party-prompt">Задавайте вопросы друг другу и выберите шпиона.</div><div className="party-vote-grid">{players.map((p,i)=><button key={p} className={vote===i?'chosen':''} onClick={()=>setVote(i)}>{p}</button>)}</div><button className="publish-button" disabled={vote===null} onClick={()=>setPhase('result')}>Раскрыть шпиона</button></>}{phase==='result'&&<div className="party-result"><h3>{vote===imposter?'Шпион раскрыт! 🎉':'Шпион остался незамеченным!'}</h3><p>Шпион: <b>{players[imposter]}</b></p><p>Локация: <b>{roles.find(x=>x.startsWith('Локация:'))?.replace('Локация: ','')}</b></p><button className="publish-button" onClick={startSpy}>Новый раунд</button></div>}</>}
   {game==='quiz'&&<><div className="party-title"><span>🧠</span><div><h3>Битва знаний</h3><p>Вопрос {quizIndex+1} из {quiz.length} · очки: {quizScore}</p></div></div><div className="party-prompt">{quiz[quizIndex].q}</div><div className="party-vote-grid">{quiz[quizIndex].a.map((a,i)=><button key={a} className={quizAnswer===i?(i===quiz[quizIndex].c?'chosen':'wrong'):''} disabled={quizAnswer!==null} onClick={()=>{setQuizAnswer(i);if(i===quiz[quizIndex].c)setQuizScore(s=>s+1)}}>{a}</button>)}</div>{quizAnswer!==null&&<button className="publish-button" onClick={()=>{setQuizIndex(i=>(i+1)%quiz.length);setQuizAnswer(null)}}>Следующий вопрос →</button>}</>}
   {game==='math'&&<MathArcade onNotice={onNotice}/>}
   {game==='emoji'&&<><div className="party-title"><span>🍿</span><div><h3>Угадай по эмодзи</h3><p>Угадай фильм или героя по трём символам.</p></div></div><div className="party-prompt emoji-riddle">{emojiRiddles[emojiIndex].q}</div><div className="party-answer"><input value={emojiAnswer} onChange={e=>setEmojiAnswer(e.target.value)} placeholder="Твой ответ"/><button className="publish-button" onClick={()=>setFeedback(emojiAnswer.trim().toLowerCase()===emojiRiddles[emojiIndex].a?'Правильно! 🎉':'Не угадал — попробуй ещё.')}>Проверить</button></div>{feedback&&<p className="party-feedback">{feedback}</p>}<button className="outline-button" onClick={()=>{setEmojiIndex(i=>(i+1)%emojiRiddles.length);setEmojiAnswer('');setFeedback('')}}>Следующая загадка</button></>}
  </section>
  <p className="store-footnote">Это режимы для компании на одном устройстве: передавайте телефон игрокам по очереди. Онлайн-комнаты и сетевой матчмейкинг для этих игр — отдельная разработка.</p>
 </section>
}
