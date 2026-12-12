import { useEffect, useState } from 'react'
import { Copy, Gamepad2, LogOut, Plus, RefreshCw, Users } from 'lucide-react'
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
const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
function boardWinner(board:string[]){return wins.some(line=>line.every(i=>board[i]&&board[i]===board[line[0]]))}

export default function OnlineMiniGames({userId,onNotice}:{userId?:string;onNotice:(message:string)=>void}) {
 const [room,setRoom]=useState<Room|null>(null)
 const [code,setCode]=useState('')
 const [busy,setBusy]=useState(false)
 const [copied,setCopied]=useState(false)
 const board=room?.state?.board||Array(9).fill('')
 const symbol=room?.host_id===userId?'X':'O'
 const myTurn=Boolean(room&&room.status==='playing'&&room.turn_user_id===userId)
 useEffect(()=>{
  if(!room||!supabase)return
  const channel=supabase.channel('vibe-game-room-'+room.id)
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'game_rooms',filter:'id=eq.'+room.id},payload=>setRoom(payload.new as Room))
   .subscribe()
  return ()=>{if(supabase)void supabase.removeChannel(channel)}
 },[room?.id])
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
  :<div className="online-mini-match"><div className="online-mini-roomline"><div><span className="eyebrow">КОД ПРИГЛАШЕНИЯ</span><strong>{room.invite_code}</strong></div><button className="outline-button" onClick={()=>void copy()}><Copy size={14}/>{copied?'Скопировано':'Копировать'}</button></div><div className="online-mini-status">{room.status==='waiting'?'Ждём второго игрока…':room.status==='finished'?(room.winner_id?'Победитель: '+(room.winner_id===userId?'ты!':'соперник'):'Ничья!'):room.status==='cancelled'?'Комната закрыта':myTurn?'Твой ход — '+symbol:'Ход соперника'}</div><div className="online-tic-board">{board.map((cell,index)=><button key={index} disabled={!myTurn||Boolean(cell)||busy} onClick={()=>void move(index)} className={'online-tic-cell '+(cell==='X'?'tic-x':cell==='O'?'tic-o':'')}>{cell||<span>·</span>}</button>)}</div><div className="online-mini-players"><span><b className="tic-x">X</b> Ты: {symbol==='X'?'играешь за X':'играешь за O'}</span><span><Users size={14}/> {room.guest_id?'2 игрока':'1 из 2 игроков'}</span></div><div className="online-mini-actions"><button className="outline-button" disabled={busy} onClick={()=>void leave()}><LogOut size={14}/>Выйти</button>{room.status==='finished'&&<button className="publish-button" onClick={newGame}><RefreshCw size={14}/>Новая комната</button>}</div></div>}
 </section>
}
