import { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, Gamepad2, Plus, Lock, Globe2, LogOut, X, RefreshCw, MessageCircle } from 'lucide-react'
import { supabase } from './lib/supabase'

type Lobby = { id:string; host_id:string; game_id:string; title:string; description:string; platform:'pc'|'mobile'|'both'; region:'asia'|'europe'|'america'|'any'; skill_level:'beginner'|'casual'|'ranked'|'pro'|'any'; max_players:number; is_public:boolean; invite_code:string; status:'waiting'|'playing'|'closed'; voice_enabled:boolean; cover_url:string|null; created_at:string }
type Member = { room_id:string; user_id:string; role:string; joined_at:string; display_name?:string; username?:string }
type ChatMessage = { id:string; user_id:string; display_name:string; text:string; created_at:string }
const gameOptions = [
 ['cs2','Counter-Strike 2','🎯','PC'],['dota2','Dota 2','🛡️','PC'],['pubg','PUBG: Battlegrounds','🪖','PC'],['pubgm','PUBG Mobile','📱','Mobile'],['valorant','VALORANT','⚡','PC'],['minecraft','Minecraft','⛏️','PC / Mobile'],['fortnite','Fortnite','🌌','PC / Mobile'],['roblox','Roblox','🧱','PC / Mobile'],['gta5','GTA V / Online','🚘','PC'],['apex','Apex Legends','🚀','PC'],['lol','League of Legends','⚔️','PC'],['r6','Rainbow Six Siege','🕶️','PC'],['rust','Rust','🏕️','PC'],['mlbb','Mobile Legends','📲','Mobile'],['amongus','Among Us','🚀','Все'],['codm','Call of Duty Mobile','🎖️','Mobile'],['standoff2','Standoff 2','🎯','Mobile'],['fc26','EA SPORTS FC 26','⚽','Все'],['genshin','Genshin Impact','🌠','Все'],['brawl','Brawl Stars','⭐','Mobile'],['delta','Delta Force','🪖','Все'],['hsr','Honkai: Star Rail','🚄','PC / Mobile'],['zenless','Zenless Zone Zero','🐺','PC / Mobile'],['wuthering','Wuthering Waves','🌊','PC / Mobile'],['arena','Arena Breakout','🎒','Mobile'],['freefire','Garena Free Fire','🔥','Mobile'],['clash','Clash of Clans','🏰','Mobile'],['efootball','eFootball','⚽','Все'],['marvelrivals','Marvel Rivals','🦸','PC'],['warframe','Warframe','🤖','PC'],['terraria','Terraria','🌳','Все'],['stardew','Stardew Valley','🌻','Все'],['rocket','Rocket League','🚗','PC'],['overwatch','Overwatch 2','🦾','PC'],['warthunder','War Thunder','✈️','PC'],['worldoftanks','World of Tanks','🚜','PC'],['eldenring','Elden Ring','🌑','PC'],['tekken8','Tekken 8','🥊','PC'],['fallguys','Fall Guys','🫘','PC'],['thefinals','THE FINALS','🏆','PC'],['other','Другая игра','🎮','Все']
] as const
const gameName = (id:string) => gameOptions.find(g=>g[0]===id)?.[1] || id

export default function GameRoomsHub({userId,onNotice}:{userId?:string;onNotice:(message:string)=>void}) {
 const [rooms,setRooms]=useState<Lobby[]>([])
 const [members,setMembers]=useState<Record<string,Member[]>>({})
 const [selected,setSelected]=useState<Lobby|null>(null)
 const [busy,setBusy]=useState(false)
 const [search,setSearch]=useState('')
 const [filter,setFilter]=useState<'all'|'pc'|'mobile'>('all')
 const [joinCode,setJoinCode]=useState('')
 const [showCreate,setShowCreate]=useState(false)
 const [gameId,setGameId]=useState('cs2')
 const [title,setTitle]=useState('')
 const [description,setDescription]=useState('')
 const [platform,setPlatform]=useState<'pc'|'mobile'|'both'>('pc')
 const [region,setRegion]=useState<'asia'|'europe'|'america'|'any'>('asia')
 const [skill,setSkill]=useState<'beginner'|'casual'|'ranked'|'pro'|'any'>('any')
 const [maxPlayers,setMaxPlayers]=useState(5)
 const [isPublic,setIsPublic]=useState(true)
 const [coverFile,setCoverFile]=useState<File|null>(null)
 const [messages,setMessages]=useState<ChatMessage[]>([])
 const [chatText,setChatText]=useState('')
 const [copied,setCopied]=useState(false)

 const loadRooms=useCallback(async()=>{
  if(!supabase||!userId)return
  const {data,error}=await supabase.from('vibe_game_lobbies').select('*').eq('status','waiting').order('created_at',{ascending:false}).limit(60)
  if(error){onNotice('Не удалось загрузить игровые комнаты: '+error.message);return}
  const rows=(data||[]) as Lobby[]
  setRooms(rows)
  if(rows.length){const ids=rows.map(r=>r.id);const {data:ms}=await supabase.from('vibe_game_lobby_members').select('room_id,user_id,role,joined_at').in('room_id',ids);const list=(ms||[]) as Member[];const userIds=[...new Set(list.map(m=>m.user_id))];let profiles:Record<string,{display_name:string;username:string}>={};if(userIds.length){const {data:ps}=await supabase.from('profiles').select('id,display_name,username').in('id',userIds);(ps||[]).forEach((p:any)=>profiles[p.id]={display_name:p.display_name,username:p.username})};const mapped=list.map(m=>({...m,...profiles[m.user_id]}));const grouped:Record<string,Member[]>={};mapped.forEach(m=>(grouped[m.room_id]??=[]).push(m));setMembers(grouped)}
 },[userId,onNotice])

 useEffect(()=>{void loadRooms();if(!supabase||!userId)return;const channel=supabase.channel('vibe-game-lobbies-live').on('postgres_changes',{event:'*',schema:'public',table:'vibe_game_lobbies'},()=>void loadRooms()).on('postgres_changes',{event:'*',schema:'public',table:'vibe_game_lobby_members'},()=>void loadRooms()).subscribe();return()=>{void supabase?.removeChannel(channel)}},[loadRooms,userId])

 useEffect(()=>{if(!selected||!supabase||!userId){setMessages([]);return}let active=true;const load=async()=>{const {data}=await supabase!.from('vibe_game_lobby_messages').select('id,user_id,content,created_at').eq('room_id',selected.id).order('created_at',{ascending:true}).limit(80);if(!active||!data)return;const ids=[...new Set(data.map(m=>m.user_id))];const {data:ps}=ids.length?await supabase!.from('profiles').select('id,display_name,username').in('id',ids):{data:[] as any[]};const lookup:Record<string,string>={};(ps||[]).forEach((p:any)=>lookup[p.id]=p.display_name||p.username||'Игрок');setMessages(data.map(m=>({id:m.id,user_id:m.user_id,display_name:lookup[m.user_id]||'Игрок',text:m.content,created_at:m.created_at}))) };void load();const channel=supabase.channel('vibe-lobby-chat-'+selected.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'vibe_game_lobby_messages',filter:'room_id=eq.'+selected.id},async({new:row})=>{const {data:person}=await supabase!.from('profiles').select('display_name,username').eq('id',row.user_id).maybeSingle();const message:ChatMessage={id:row.id,user_id:row.user_id,display_name:person?.display_name||person?.username||'Игрок',text:row.content,created_at:row.created_at};setMessages(prev=>prev.some(m=>m.id===message.id)?prev:[...prev,message].slice(-80))}).subscribe();return()=>{active=false;void supabase?.removeChannel(channel)}},[selected?.id,userId])
 const visible=useMemo(()=>rooms.filter(r=>(r.is_public||r.host_id===userId||members[r.id]?.some(m=>m.user_id===userId))&&(filter==='all'||r.platform===filter||r.platform==='both')&&(!search.trim()||r.title.toLowerCase().includes(search.toLowerCase())||gameName(r.game_id).toLowerCase().includes(search.toLowerCase()))),[rooms,filter,search,userId,members])

 const createRoom=async()=>{
  if(!supabase||!userId){onNotice('Войди в аккаунт, чтобы создавать комнаты.');return}
  const roomTitle=title.trim()||'Ищем команду · '+gameName(gameId)
  if(coverFile&&(!coverFile.type.startsWith('image/')||coverFile.size>10*1024*1024)){onNotice('Обложка комнаты должна быть изображением до 10 МБ.');return}
  setBusy(true)
  let coverPath:string|null=null
  let coverUrl:string|null=null
  if(coverFile){const ext=coverFile.name.split('.').pop()?.toLowerCase()||'jpg';coverPath=userId+'/game-rooms/'+crypto.randomUUID()+'.'+ext;const upload=await supabase.storage.from('vibe-media').upload(coverPath,coverFile,{upsert:false,contentType:coverFile.type});if(upload.error){onNotice('Не удалось загрузить обложку: '+upload.error.message);setBusy(false);return}coverUrl=supabase.storage.from('vibe-media').getPublicUrl(coverPath).data.publicUrl}
  const {data,error}=await supabase.from('vibe_game_lobbies').insert({host_id:userId,game_id:gameId,title:roomTitle,description:description.trim(),platform,region,skill_level:skill,max_players:maxPlayers,is_public:isPublic,voice_enabled:false,cover_url:coverUrl}).select('*').single()
  if(error){if(coverPath)await supabase.storage.from('vibe-media').remove([coverPath]);onNotice('Не удалось создать комнату: '+error.message);setBusy(false);return}
  const room=data as Lobby
  const {error:memberError}=await supabase.from('vibe_game_lobby_members').insert({room_id:room.id,user_id:userId,role:'host'})
  if(memberError){await supabase.from('vibe_game_lobbies').delete().eq('id',room.id);if(coverPath)await supabase.storage.from('vibe-media').remove([coverPath]);onNotice('Не удалось открыть комнату: '+memberError.message);setBusy(false);return}
  setSelected(room);setShowCreate(false);setTitle('');setDescription('');setCoverFile(null);onNotice('Комната создана. Отправь друзьям код приглашения.');await loadRooms();setBusy(false)
 }
 const joinRoom=async(room:Lobby)=>{
  if(!supabase||!userId){onNotice('Войди в аккаунт, чтобы присоединиться.');return}
  setBusy(true)
  const {error}=await supabase.rpc('vibe_join_lobby_by_code',{p_code:room.invite_code})
  if(error){onNotice(error.message);setBusy(false);return}
  setSelected(room);onNotice('Ты в комнате '+room.title);await loadRooms();setBusy(false)
 }
 const joinByCode=async()=>{
  if(!supabase||!userId){onNotice('Войди в аккаунт, чтобы использовать код.');return}
  if(joinCode.trim().length!==8){onNotice('Код приглашения состоит из 8 символов.');return}
  setBusy(true);const {data,error}=await supabase.rpc('vibe_join_lobby_by_code',{p_code:joinCode.trim().toUpperCase()})
  if(error){onNotice(error.message);setBusy(false);return}
  const {data:room,error:roomError}=await supabase.from('vibe_game_lobbies').select('*').eq('id',data).single()
  if(roomError||!room){onNotice('Не удалось открыть комнату по коду.');setBusy(false);return}
  setSelected(room as Lobby);setJoinCode('');await loadRooms();setBusy(false)
 }
 const leaveRoom=async()=>{
  if(!selected||!supabase||!userId)return
  setBusy(true)
  if(selected.host_id===userId){const {error}=await supabase.from('vibe_game_lobbies').update({status:'closed',updated_at:new Date().toISOString()}).eq('id',selected.id);if(error)onNotice(error.message);else onNotice('Комната закрыта.')}
  else{const {error}=await supabase.from('vibe_game_lobby_members').delete().eq('room_id',selected.id).eq('user_id',userId);if(error)onNotice(error.message);else onNotice('Ты вышел из комнаты.')}
  setSelected(null);await loadRooms();setBusy(false)
 }
 const sendMessage=async()=>{
  const text=chatText.trim();if(!text||!selected||!userId||!supabase)return
  const id=crypto.randomUUID()
  const {data,error}=await supabase.from('vibe_game_lobby_messages').insert({id,room_id:selected.id,user_id:userId,content:text}).select('id,user_id,content,created_at').single()
  if(error){onNotice('Не удалось отправить сообщение: '+error.message);return}
  const {data:person}=await supabase.from('profiles').select('display_name,username').eq('id',userId).maybeSingle()
  const message:ChatMessage={id:data.id,user_id:data.user_id,display_name:person?.display_name||person?.username||'Игрок',text:data.content,created_at:data.created_at}
  setMessages(prev=>prev.some(m=>m.id===message.id)?prev:[...prev,message].slice(-80));setChatText('')
 }
 const copyCode=async()=>{if(!selected)return;try{await navigator.clipboard.writeText(selected.invite_code);setCopied(true);window.setTimeout(()=>setCopied(false),1600)}catch{onNotice('Не удалось скопировать код.')}}
 if(!userId)return <section className="game-rooms-hub card"><div className="game-rooms-hero"><span>VIBE SQUAD</span><h3>Свои комнаты и команды</h3><p>Войди в аккаунт, чтобы создавать игровые комнаты и находить тиммейтов.</p></div></section>
 return <section className="game-rooms-hub">
  <div className="game-rooms-hero"><div><span className="eyebrow">VIBE SQUAD · LIVE LOBBIES</span><h3>Собери свою команду</h3><p>Создавай открытые или закрытые комнаты, настраивай платформу, регион, уровень игроков и приглашай друзей по коду.</p></div><div className="game-rooms-hero-mark">V<span>+</span></div></div>
  {selected?<div className="game-room-detail card"><button className="game-room-back" onClick={()=>setSelected(null)}>← Все комнаты</button>{selected.cover_url&&<img className="game-room-cover-hero" src={selected.cover_url} alt="Обложка игровой комнаты"/>}<div className="game-room-detail-head"><div><span className="eyebrow">{selected.is_public?'ОТКРЫТАЯ КОМНАТА':'ПО ПРИГЛАШЕНИЮ'}</span><h3>{selected.title}</h3><p>{gameName(selected.game_id)} · {selected.platform.toUpperCase()} · {selected.region.toUpperCase()}</p></div><span className="game-room-status">● {selected.status==='waiting'?'Набор игроков':selected.status}</span></div><p className="game-room-description">{selected.description||'Комната создана. Общайтесь и собирайте команду перед матчем.'}</p><div className="game-room-invite"><div><small>КОД ПРИГЛАШЕНИЯ</small><strong>{selected.invite_code}</strong></div><button onClick={()=>void copyCode()}><Copy size={15}/>{copied?'Скопировано':'Копировать код'}</button></div><div className="game-room-specs"><span>🎮 {selected.platform==='both'?'PC + Mobile':selected.platform}</span><span>🌍 {selected.region==='any'?'Любой регион':selected.region}</span><span>🏆 {selected.skill_level==='any'?'Любой уровень':selected.skill_level}</span><span>👥 До {selected.max_players} игроков</span></div><div className="game-room-roster"><h4>Участники <span>{(members[selected.id]||[]).length}/{selected.max_players}</span></h4>{(members[selected.id]||[]).map(m=><div key={m.user_id}><span className="avatar tiny">{(m.display_name||m.username||'V').slice(0,1).toUpperCase()}</span><strong>{m.display_name||m.username||'Игрок'}</strong><small>{m.role==='host'?'Создатель':'Участник'}</small></div>)}</div><div className="game-room-chat"><div className="game-room-chat-head"><MessageCircle size={16}/> ЧАТ КОМАНДЫ <small>Сообщения в реальном времени</small></div><div className="game-room-chatlog">{messages.length?messages.map(m=><div key={m.id}><b>{m.user_id===userId?'Ты':m.display_name}</b><span>{m.text}</span></div>):<p>Поздоровайся с командой 👋</p>}</div><div className="game-room-chat-compose"><input value={chatText} onChange={e=>setChatText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&void sendMessage()} placeholder="Сообщение команде…"/><button disabled={!chatText.trim()} onClick={()=>void sendMessage()}>Отправить</button></div></div><button className="game-room-leave" disabled={busy} onClick={()=>void leaveRoom()}>{selected.host_id===userId?<X size={15}/>:<LogOut size={15}/>} {selected.host_id===userId?'Закрыть комнату':'Выйти из комнаты'}</button></div>
  :<>
   <div className="game-rooms-toolbar"><div className="game-rooms-search"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Поиск игры или комнаты…"/><div className="game-rooms-filter">{(['all','pc','mobile'] as const).map(f=><button key={f} className={filter===f?'active':''} onClick={()=>setFilter(f)}>{f==='all'?'Все':f==='pc'?'ПК':'Телефон'}</button>)}</div></div><button className="publish-button" onClick={()=>setShowCreate(v=>!v)}><Plus size={16}/> Создать комнату</button></div>
   {showCreate&&<div className="game-room-create card"><div className="game-room-create-head"><div><span className="eyebrow">NEW LOBBY</span><h4>Настрой свою комнату</h4></div><button onClick={()=>setShowCreate(false)} aria-label="Закрыть"><X size={17}/></button></div><label>Игра<select value={gameId} onChange={e=>{setGameId(e.target.value);setPlatform(['pubgm','mlbb','codm','standoff2','brawl','arena','freefire','clash'].includes(e.target.value)?'mobile':['minecraft','fortnite','roblox','amongus','fc26','genshin','hsr','zenless','wuthering','efootball','terraria','stardew','warframe','warthunder'].includes(e.target.value)?'both':'pc')}}>{gameOptions.map(g=><option key={g[0]} value={g[0]}>{g[2]} {g[1]}</option>)}</select></label><label>Название комнаты<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={70} placeholder="Например: CS2 · ищем пятого"/></label><label>Описание / требования<textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={280} rows={2} placeholder="Ранг, режим, микрофон, стиль игры…"/></label><label className="game-room-cover-upload">🖼️ Обложка комнаты<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>setCoverFile(e.target.files?.[0]||null)}/><small>{coverFile?coverFile.name:'Добавь изображение с телефона или компьютера · до 10 МБ'}</small></label><div className="game-room-create-grid"><label>Платформа<select value={platform} onChange={e=>setPlatform(e.target.value as any)}><option value="pc">ПК</option><option value="mobile">Телефон</option><option value="both">Любая</option></select></label><label>Регион<select value={region} onChange={e=>setRegion(e.target.value as any)}><option value="asia">Азия</option><option value="europe">Европа</option><option value="america">Америка</option><option value="any">Любой</option></select></label><label>Уровень<select value={skill} onChange={e=>setSkill(e.target.value as any)}><option value="any">Любой</option><option value="beginner">Новичок</option><option value="casual">Для удовольствия</option><option value="ranked">Рейтинговый</option><option value="pro">Продвинутый</option></select></label><label>Игроков<select value={String(maxPlayers)} onChange={e=>setMaxPlayers(Number(e.target.value))}>{[2,3,4,5,6,8,10,12,16,20].map(n=><option key={n} value={n}>{n}</option>)}</select></label></div><div className="game-room-visibility"><button className={isPublic?'active':''} onClick={()=>setIsPublic(true)}><Globe2 size={16}/> Открытая</button><button className={!isPublic?'active':''} onClick={()=>setIsPublic(false)}><Lock size={16}/> По коду</button></div><button className="publish-button" disabled={busy} onClick={()=>void createRoom()}>{busy?'Создаём…':'Создать комнату'}</button></div>}
   <div className="game-room-join-code"><input value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase().slice(0,8))} maxLength={8} placeholder="Ввести код комнаты"/><button className="outline-button" disabled={busy||joinCode.length!==8} onClick={()=>void joinByCode()}>Войти по коду</button></div>
   <div className="game-room-list-head"><div><span className="eyebrow">FIND YOUR SQUAD</span><h4>Открытые комнаты</h4></div><button onClick={()=>void loadRooms()}><RefreshCw size={15}/> Обновить</button></div>
   <div className="game-room-list">{visible.map(room=><article className="game-room-card card" key={room.id}><div className="game-room-game-icon">{room.cover_url?<img src={room.cover_url} alt=""/>:gameOptions.find(g=>g[0]===room.game_id)?.[2]||'🎮'}</div><div className="game-room-card-copy"><div><strong>{room.title}</strong>{!room.is_public&&<span className="private-room-tag"><Lock size={11}/> По коду</span>}</div><p>{gameName(room.game_id)} · {room.platform.toUpperCase()} · {room.region.toUpperCase()}</p><small>{room.description||'Без описания'} · {(members[room.id]||[]).length}/{room.max_players} игроков · {room.skill_level==='any'?'любой уровень':room.skill_level}</small></div><button className="game-room-join" disabled={busy||room.host_id===userId||(members[room.id]||[]).some(m=>m.user_id===userId)} onClick={()=>void joinRoom(room)}>{room.host_id===userId?'Твоя комната':(members[room.id]||[]).some(m=>m.user_id===userId)?'Открыть': 'Войти'}</button>{(members[room.id]||[]).some(m=>m.user_id===userId)&&<button className="game-room-open" onClick={()=>setSelected(room)}>Открыть</button>}</article>)}</div>
   {visible.length===0&&<div className="game-rooms-empty card"><Gamepad2 size={26}/><strong>Пока нет подходящих комнат</strong><p>Создай свою — игроки смогут найти её в списке или войти по коду.</p></div>}
  </>}
 </section>
}
