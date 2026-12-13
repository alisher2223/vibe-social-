import { useEffect, useRef, useState } from 'react'
import { Copy, Gamepad2, LogOut, Plus, RefreshCw, Users, MessageCircle, Mic, MicOff, Music, Send } from 'lucide-react'
import { supabase } from './lib/supabase'

type Room = {
  id: string
  game_id: string
  status: 'waiting'|'playing'|'finished'|'cancelled'
  host_id: string
  guest_id: string|null
  invite_code: string
  state: { board?: string[]; turn?: string; moves?: number }
  turn_user_id: string|null
  winner_id: string|null
}

export default function OnlineMiniGames({userId,onNotice}:{userId?:string;onNotice:(message:string)=>void}) {
 const [room,setRoom]=useState<Room|null>(null)
 const [code,setCode]=useState('')
 const [busy,setBusy]=useState(false)
 const [copied,setCopied]=useState(false)
 const [messages,setMessages]=useState<{id:string;name:string;text:string;mine:boolean}[]>([])
 const [chatText,setChatText]=useState('')
 const [voiceOn,setVoiceOn]=useState(false)
 const [musicMode,setMusicMode]=useState<'lofi'|'dream'|'night'>('lofi')
 const [roomMembers,setRoomMembers]=useState(1)
 const channelRef=useRef<any>(null)
 const streamRef=useRef<MediaStream|null>(null)
 const peerRef=useRef<RTCPeerConnection|null>(null)
 const remoteAudioRef=useRef<HTMLAudioElement|null>(null)
 const roomMusicAudioRef=useRef<HTMLAudioElement|null>(null)
 const voiceOnRef=useRef(false)
 const remoteVoiceReadyRef=useRef(false)
 const offerSentRef=useRef(false)
 const offerInFlightRef=useRef(false)
 const pendingIceRef=useRef<RTCIceCandidateInit[]>([])
 const flushPendingIce=async(peer:RTCPeerConnection)=>{
  const pending=pendingIceRef.current.splice(0)
  for(const candidate of pending)await peer.addIceCandidate(candidate)
 }
 const sendVoiceOffer=async(channel:any)=>{
  const peer=peerRef.current
  if(!peer||offerSentRef.current||offerInFlightRef.current||peer.signalingState!=='stable')return
  offerInFlightRef.current=true
  try{
   const offer=await peer.createOffer()
   await peer.setLocalDescription(offer)
   await channel.send({type:'broadcast',event:'signal',payload:{type:'offer',description:peer.localDescription}})
   offerSentRef.current=true
  }catch{onNotice('Не удалось начать голосовое соединение. Попробуй выключить и включить микрофон ещё раз.')}
  finally{offerInFlightRef.current=false}
 }
 const board=room?.state?.board||Array(9).fill('')
 const symbol=room?.host_id===userId?'X':'O'
 const myTurn=Boolean(room&&room.status==='playing'&&room.turn_user_id===userId)
 useEffect(()=>{
  if(!room||!supabase)return
  remoteVoiceReadyRef.current=false
  offerSentRef.current=false
  offerInFlightRef.current=false
  voiceOnRef.current=false
  const channel=supabase.channel('vibe-game-room-'+room.id,{config:{broadcast:{self:false},presence:{key:userId||'guest'}}})
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'game_rooms',filter:'id=eq.'+room.id},payload=>setRoom(payload.new as Room))
   .on('broadcast',{event:'chat'},({payload})=>setMessages(prev=>[...prev,{...payload,mine:false}].slice(-80)))
   .on('broadcast',{event:'music'},({payload})=>{if(['lofi','dream','night'].includes(payload.mode)){playRoomMusic(payload.mode,false);onNotice('Ведущий сменил музыку комнаты.')}})
   .on('broadcast',{event:'music-stop'},()=>stopRoomMusic(false))
   .on('broadcast',{event:'signal'},async({payload})=>{
     if(!peerRef.current)return
     try{
       if(payload.type==='offer'){await peerRef.current.setRemoteDescription(payload.description);await flushPendingIce(peerRef.current);const answer=await peerRef.current.createAnswer();await peerRef.current.setLocalDescription(answer);await channel.send({type:'broadcast',event:'signal',payload:{type:'answer',description:peerRef.current.localDescription}})}
       else if(payload.type==='answer'){await peerRef.current.setRemoteDescription(payload.description);await flushPendingIce(peerRef.current)}
       else if(payload.type==='candidate'&&payload.candidate){if(peerRef.current.remoteDescription)await peerRef.current.addIceCandidate(payload.candidate);else pendingIceRef.current.push(payload.candidate)}
     }catch{onNotice('Не удалось установить голосовое соединение. Попробуй подключиться ещё раз.')}
   })
   .on('broadcast',{event:'voice-ready'},async()=>{
     remoteVoiceReadyRef.current=true
     if(room.host_id===userId&&voiceOnRef.current)await sendVoiceOffer(channel)
   })
   .on('presence',{event:'sync'},()=>{
     const presence=channel.presenceState() as Record<string,Array<{userId?:string;voiceOn?:boolean}>>
     const peers=Object.values(presence).flat().filter(member=>member.userId&&member.userId!==userId)
     setRoomMembers(Object.keys(presence).length)
     remoteVoiceReadyRef.current=peers.some(member=>member.voiceOn===true)
     if(room.host_id===userId&&voiceOnRef.current&&remoteVoiceReadyRef.current)void sendVoiceOffer(channel)
   })
   .subscribe(async status=>{if(status==='SUBSCRIBED')await channel.track({userId,joinedAt:Date.now(),voiceOn:voiceOnRef.current})})
  channelRef.current=channel
  return ()=>{channelRef.current=null;if(supabase)void supabase.removeChannel(channel);stopVoice();stopRoomMusic()}
 },[room?.id])
 useEffect(()=>()=>{stopVoice();stopRoomMusic()},[])
 const sendChat=async()=>{const text=chatText.trim();if(!text||!channelRef.current)return;const msg={id:crypto.randomUUID(),name:'Игрок',text,mine:true};setMessages(v=>[...v,msg].slice(-80));setChatText('');await channelRef.current.send({type:'broadcast',event:'chat',payload:msg})}
 const stopVoice=()=>{streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null;peerRef.current?.close();peerRef.current=null;voiceOnRef.current=false;offerSentRef.current=false;offerInFlightRef.current=false;pendingIceRef.current=[];if(channelRef.current)void channelRef.current.track({userId,joinedAt:Date.now(),voiceOn:false});setVoiceOn(false)}
 const joinVoice=async()=>{
  if(!room||!channelRef.current)return
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});streamRef.current=stream
   const peer=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]});peerRef.current=peer
   stream.getTracks().forEach(track=>peer.addTrack(track,stream))
   peer.ontrack=e=>{if(remoteAudioRef.current){remoteAudioRef.current.srcObject=e.streams[0];void remoteAudioRef.current.play().catch(()=>onNotice('Голос подключён. Нажми на воспроизведение звука, если браузер заблокировал автоматический запуск.'))}}
   peer.onicecandidate=e=>{if(e.candidate)void channelRef.current?.send({type:'broadcast',event:'signal',payload:{type:'candidate',candidate:e.candidate}})}
   pendingIceRef.current=[]
   voiceOnRef.current=true
   setVoiceOn(true)
   await channelRef.current.track({userId,joinedAt:Date.now(),voiceOn:true})
   if(room.host_id===userId){
    if(remoteVoiceReadyRef.current)await sendVoiceOffer(channelRef.current)
    else onNotice('Микрофон включён. Ожидаем подключения второго игрока к голосовому чату.')
   }else{
    await channelRef.current.send({type:'broadcast',event:'voice-ready',payload:{userId}})
    onNotice('Микрофон включён. Подключаем голосовой чат…')
   }
  }catch{stopVoice();onNotice('Нет доступа к микрофону. Разреши доступ в настройках браузера.')}
 }
 const toggleVoice=()=>voiceOn?stopVoice():void joinVoice()
 const stopRoomMusic=(broadcast=false)=>{
  const audio=roomMusicAudioRef.current
  if(audio){audio.pause();audio.removeAttribute('src');audio.load()}
  if(broadcast)void channelRef.current?.send({type:'broadcast',event:'music-stop',payload:{}})
 }
 const playRoomMusic=(mode:'lofi'|'dream'|'night',broadcast=true)=>{
  const audio=roomMusicAudioRef.current
  if(!audio){onNotice('Музыкальный плеер комнаты ещё не готов.');return}
  if(musicMode===mode&&!audio.paused){stopRoomMusic(broadcast);return}
  const streams={lofi:'https://ice.somafm.com/groovesalad',dream:'https://ice.somafm.com/lush',night:'https://ice.somafm.com/secretagent'}
  setMusicMode(mode)
  if(broadcast)void channelRef.current?.send({type:'broadcast',event:'music',payload:{mode}})
  audio.pause();audio.src=streams[mode];audio.load()
  void audio.play().catch(()=>onNotice('Браузер заблокировал музыку комнаты. Нажми на выбранную волну ещё раз, чтобы включить её.'))
 }
 const create=async()=>{
  if(!userId||!supabase){onNotice('Войди в аккаунт, чтобы играть онлайн.');return}
  setBusy(true)
  const {data,error}=await supabase.rpc('vibe_create_game_room',{p_game_id:'tic'})
  if(error)onNotice(error.message);else setRoom(data as Room)
  setBusy(false)
 }
 const join=async()=>{
  if(!userId||!supabase){onNotice('Войди в аккаунт, чтобы играть онлайн.');return}
  if(!/^[a-z0-9]{8}$/i.test(code.trim())){onNotice('Введи код комнаты из 8 символов.');return}
  setBusy(true)
  const {data,error}=await supabase.rpc('vibe_join_game_room',{p_invite_code:code.trim().toUpperCase()})
  if(error)onNotice(error.message);else setRoom(data as Room)
  setBusy(false)
 }
 const move=async(index:number)=>{
  if(!room||!supabase||!myTurn||board[index])return
  setBusy(true)
  const {data,error}=await supabase.rpc('vibe_make_game_move',{p_room_id:room.id,p_move:{index}})
  if(error)onNotice(error.message);else setRoom(data as Room)
  setBusy(false)
 }
 const leave=async()=>{
  if(!room||!supabase)return
  if(room.status==='finished'){setRoom(null);return}
  setBusy(true)
  const {error}=await supabase.rpc('vibe_leave_game_room',{p_room_id:room.id})
  if(error)onNotice(error.message);else{setRoom(null);onNotice('Ты вышел из игровой комнаты.')}
  setBusy(false)
 }
 const copy=async()=>{
  if(!room)return
  try{await navigator.clipboard.writeText(room.invite_code);setCopied(true);window.setTimeout(()=>setCopied(false),1800)}
  catch{onNotice('Не удалось скопировать код.')}
 }
 const newGame=()=>setRoom(null)
 return <section className="online-mini-game card">
  <div className="online-mini-head"><div><span className="eyebrow">VIBE ONLINE ARCADE</span><h3><Gamepad2 size={19}/> Крестики-нолики онлайн</h3><p>Создай комнату, отправь код другу и играйте с разных устройств.</p></div><span className="online-mini-icon">🎮</span></div>
  {!room?<div className="online-mini-lobby"><button className="publish-button" disabled={busy} onClick={()=>void create()}><Plus size={16}/>Создать комнату</button><div className="online-mini-join"><input value={code} onChange={e=>setCode(e.target.value.toUpperCase().slice(0,8))} placeholder="КОД КОМНАТЫ" maxLength={8}/><button className="outline-button" disabled={busy||code.trim().length!==8} onClick={()=>void join()}>Войти</button></div><small>Нужен второй игрок с аккаунтом VIBE. Комнаты закрываются после завершения партии.</small></div>
  :<div className="online-mini-match"><div className="online-mini-roomline"><div><span className="eyebrow">КОД ПРИГЛАШЕНИЯ</span><strong>{room.invite_code}</strong></div><button className="outline-button" onClick={()=>void copy()}><Copy size={14}/>{copied?'Скопировано':'Копировать'}</button></div><div className="online-mini-status">{room.status==='waiting'?'Ждём второго игрока…':room.status==='finished'?(room.winner_id?'Победитель: '+(room.winner_id===userId?'ты!':'соперник'):'Ничья!'):room.status==='cancelled'?'Комната закрыта':myTurn?'Твой ход — '+symbol:'Ход соперника'}</div><div className="online-tic-board">{board.map((cell,index)=><button key={index} disabled={!myTurn||Boolean(cell)||busy} onClick={()=>void move(index)} className={'online-tic-cell '+(cell==='X'?'tic-x':cell==='O'?'tic-o':'')}>{cell||<span>·</span>}</button>)}</div><div className="online-mini-players"><span><b className="tic-x">X</b> Ты: {symbol==='X'?'играешь за X':'играешь за O'}</span><span><Users size={14}/> {roomMembers} в комнате</span></div>
   <div className="vibe-room-social">
    <div className="vibe-room-toolbar"><span><MessageCircle size={15}/> ОБЩЕНИЕ КОМАНДЫ</span><button className={voiceOn?'voice-active':''} onClick={toggleVoice}>{voiceOn?<Mic size={15}/>:<MicOff size={15}/>} {voiceOn?'Выйти из голоса':'Голосовой чат'}</button></div>
    <audio ref={remoteAudioRef} autoPlay playsInline/><audio ref={roomMusicAudioRef} preload="none" onError={()=>onNotice('Музыкальный поток комнаты временно недоступен.')}/>
    <div className="vibe-room-music"><div><Music size={16}/><span><b>Музыка комнаты</b><small>Выбор ведущего синхронизируется у участников</small></span></div><div className="vibe-room-moods">{(['lofi','dream','night'] as const).map(m=><button key={m} className={musicMode===m?'active':''} onClick={()=>playRoomMusic(m)}>{m==='lofi'?'☁️ Lo-fi':m==='dream'?'🌊 Dream':'🌃 Night'}</button>)}</div></div>
    <div className="vibe-room-chat"><div className="vibe-room-chatlog">{messages.length?messages.map(m=><div key={m.id} className={m.mine?'mine':''}><b>{m.mine?'Ты':m.name}</b><span>{m.text}</span></div>):<p>Пока тихо. Напиши что-нибудь команде 👋</p>}</div><div className="vibe-room-compose"><input value={chatText} onChange={e=>setChatText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&void sendChat()} placeholder="Сообщение команде…"/><button disabled={!chatText.trim()} onClick={()=>void sendChat()}><Send size={16}/></button></div></div>
   </div>
   <div className="online-mini-actions"><button className="outline-button" disabled={busy} onClick={()=>void leave()}><LogOut size={14}/>Выйти</button>{room.status==='finished'&&<button className="publish-button" onClick={newGame}><RefreshCw size={14}/>Новая комната</button>}</div></div>}
 </section>
}
