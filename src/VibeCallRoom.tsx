import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Camera, CameraOff, Headphones, Mic, MicOff, PhoneOff, Send, Users, Video, Volume2 } from 'lucide-react'
import { supabase } from './lib/supabase'

type Props = { roomId: string; userId: string; displayName: string; title: string }
type ChatLine = { id: string; userId: string; name: string; text: string; at: number }

export default function VibeCallRoom({ roomId, userId, displayName, title }: Props) {
  const [joined, setJoined] = useState(false)
  const [videoOn, setVideoOn] = useState(false)
  const [muted, setMuted] = useState(false)
  const [participants, setParticipants] = useState<string[]>([])
  const [chat, setChat] = useState<ChatLine[]>([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [incomingCall, setIncomingCall] = useState<{from:string;name:string;video:boolean}|null>(null)
  const inviteChannelRef = useRef<any>(null)
  const incomingCallRef = useRef<{from:string;name:string;video:boolean}|null>(null)
  const localVideo = useRef<HTMLVideoElement>(null)
  const channelRef = useRef<any>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map())
  const remoteStreams = useRef<Map<string, MediaStream>>(new Map())
  const pendingIce = useRef<Map<string, RTCIceCandidateInit[]>>(new Map())
  const [remoteVersion, setRemoteVersion] = useState(0)

  useEffect(() => {
    if (!supabase) return
    const inviteChannel = supabase.channel('vibe-call-invites-' + roomId)
    inviteChannelRef.current = inviteChannel
    inviteChannel.on('broadcast', { event: 'ring' }, ({ payload }) => {
      if (payload.from !== userId) { const next={from:String(payload.from),name:String(payload.name || 'Тебе'),video:Boolean(payload.video)}; incomingCallRef.current=next; setIncomingCall(next) }
    })
    inviteChannel.on('broadcast', { event: 'cancel' }, ({ payload }) => {
      if (payload.from === incomingCallRef.current?.from) { incomingCallRef.current = null; setIncomingCall(null) }
    })
    inviteChannel.on('broadcast', { event: 'declined' }, ({ payload }) => {
      if (payload.to === userId) setError('Собеседник отклонил звонок.')
    })
    void inviteChannel.subscribe()
    return () => { if (supabase && inviteChannelRef.current) void supabase.removeChannel(inviteChannelRef.current); inviteChannelRef.current = null }
  }, [roomId, userId])

  const sendSignal = useCallback((event: string, payload: Record<string, unknown>) => {
    void channelRef.current?.send({ type: 'broadcast', event, payload: { ...payload, from: userId } })
  }, [userId])

  const makePeer = useCallback((peerId: string) => {
    const existing = peersRef.current.get(peerId)
    if (existing) return existing
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] })
    streamRef.current?.getAudioTracks().forEach(track => pc.addTrack(track, streamRef.current!))
    const videoTransceiver = pc.addTransceiver('video', { direction: 'sendrecv' })
    const localVideoTrack = streamRef.current?.getVideoTracks()[0]
    if (localVideoTrack) void videoTransceiver.sender.replaceTrack(localVideoTrack)
    pc.onicecandidate = event => { if (event.candidate) sendSignal('ice', { to: peerId, candidate: event.candidate.toJSON() }) }
    pc.ontrack = event => {
      const stream = event.streams[0]
      if (stream) { remoteStreams.current.set(peerId, stream); setRemoteVersion(v => v + 1) }
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed' || pc.connectionState === 'disconnected') {
        remoteStreams.current.delete(peerId); setRemoteVersion(v => v + 1)
      }
    }
    peersRef.current.set(peerId, pc)
    return pc
  }, [sendSignal])

  const leave = useCallback(() => {
    sendSignal('leave', {})
    void inviteChannelRef.current?.send({type:'broadcast',event:'cancel',payload:{from:userId}})
    peersRef.current.forEach(pc => pc.close())
    peersRef.current.clear()
    remoteStreams.current.clear()
    pendingIce.current.clear()
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    if (localVideo.current) localVideo.current.srcObject = null
    if (channelRef.current && supabase) void supabase.removeChannel(channelRef.current)
    channelRef.current = null
    setParticipants([]); setJoined(false); setVideoOn(false); setMuted(false); setRemoteVersion(v => v + 1)
  }, [sendSignal])

  const join = async (withVideo: boolean, notifyPeer = true) => {
    if (!supabase || !navigator.mediaDevices?.getUserMedia) { setError('Звонки доступны в защищённом контексте HTTPS и требуют разрешения микрофона.'); return }
    setBusy(true); setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: withVideo })
      streamRef.current = stream
      if (localVideo.current) localVideo.current.srcObject = stream
      if (notifyPeer) void inviteChannelRef.current?.send({type:'broadcast',event:'ring',payload:{from:userId,name:displayName,video:withVideo}})
      const channel = supabase.channel('vibe-live-' + roomId, { config: { presence: { key: userId }, broadcast: { self: true } } })
      channelRef.current = channel
      channel.on('presence', { event: 'sync' }, () => {
        const ids = Object.keys(channel.presenceState()).filter(id => id !== userId)
        setParticipants([userId, ...ids])
        ids.forEach(peerId => {
          if (userId < peerId && !peersRef.current.has(peerId)) {
            const pc = makePeer(peerId)
            void pc.createOffer().then(offer => pc.setLocalDescription(offer).then(() => sendSignal('offer', { to: peerId, description: pc.localDescription })))
          }
        })
      })
      channel.on('broadcast', { event: 'offer' }, async ({ payload }) => {
        if (payload.to !== userId || !payload.from || !payload.description) return
        const pc = makePeer(String(payload.from))
        await pc.setRemoteDescription(payload.description)
        const queued = pendingIce.current.get(String(payload.from)) || []
        for (const candidate of queued) { try { await pc.addIceCandidate(candidate) } catch { /* ignore stale ICE */ } }
        pendingIce.current.delete(String(payload.from))
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        sendSignal('answer', { to: payload.from, description: pc.localDescription })
      })
      channel.on('broadcast', { event: 'answer' }, async ({ payload }) => {
        if (payload.to !== userId || !payload.from || !payload.description) return
        const pc = peersRef.current.get(String(payload.from))
        if (pc) {
          await pc.setRemoteDescription(payload.description)
          const queued = pendingIce.current.get(String(payload.from)) || []
          for (const candidate of queued) { try { await pc.addIceCandidate(candidate) } catch { /* ignore stale ICE */ } }
          pendingIce.current.delete(String(payload.from))
        }
      })
      channel.on('broadcast', { event: 'ice' }, async ({ payload }) => {
        if (payload.to !== userId || !payload.from || !payload.candidate) return
        const pc = peersRef.current.get(String(payload.from)) || makePeer(String(payload.from))
        if (!pc.remoteDescription) { const queue = pendingIce.current.get(String(payload.from)) || []; queue.push(payload.candidate); pendingIce.current.set(String(payload.from), queue) }
        else { try { await pc.addIceCandidate(payload.candidate) } catch { /* ignore stale ICE */ } }
      })
      channel.on('broadcast', { event: 'leave' }, ({ payload }) => {
        if (!payload.from) return
        peersRef.current.get(String(payload.from))?.close()
        peersRef.current.delete(String(payload.from))
        remoteStreams.current.delete(String(payload.from))
        setRemoteVersion(v => v + 1)
      })
      channel.on('broadcast', { event: 'chat' }, ({ payload }) => {
        if (payload.from === userId) return
        setChat(current => [...current.slice(-79), { id: String(payload.id), userId: String(payload.from), name: String(payload.name || 'Участник'), text: String(payload.text || ''), at: Date.now() }])
      })
      await channel.subscribe(async (status: string) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ name: displayName, joined_at: new Date().toISOString() })
          setJoined(true); setVideoOn(withVideo)
        }
      })
    } catch (e) {
      streamRef.current?.getTracks().forEach(track => track.stop())
      streamRef.current = null
      setError(e instanceof Error ? e.message : 'Не удалось подключить микрофон или камеру.')
    } finally { setBusy(false) }
  }

  useEffect(() => () => {
    peersRef.current.forEach(pc => pc.close())
    streamRef.current?.getTracks().forEach(track => track.stop())
    if (channelRef.current && supabase) void supabase.removeChannel(channelRef.current)
  }, [])

  useEffect(() => {
    if (localVideo.current && streamRef.current) localVideo.current.srcObject = streamRef.current
  }, [joined, videoOn])

  const sendChat = (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text || !joined) return
    const id = crypto.randomUUID()
    setChat(current => [...current.slice(-79), { id, userId, name: displayName, text, at: Date.now() }])
    sendSignal('chat', { id, name: displayName, text })
    setDraft('')
  }

  const toggleMic = () => {
    const next = !muted
    streamRef.current?.getAudioTracks().forEach(track => { track.enabled = !next })
    setMuted(next)
  }
  const toggleCamera = async () => {
    if (!streamRef.current) return
    const current = streamRef.current.getVideoTracks()[0]
    if (current) {
      current.enabled = !current.enabled
      setVideoOn(current.enabled)
      return
    }
    try {
      const camera = await navigator.mediaDevices.getUserMedia({ video: true })
      const track = camera.getVideoTracks()[0]
      streamRef.current.addTrack(track)
      await Promise.all([...peersRef.current.values()].map(async pc => {
        const videoSender = pc.getTransceivers().find(transceiver => transceiver.receiver.track.kind === 'video')?.sender
        if (videoSender) await videoSender.replaceTrack(track)
      }))
      if (localVideo.current) localVideo.current.srcObject = streamRef.current
      setVideoOn(true)
    } catch { setError('Не удалось включить камеру. Проверь разрешение браузера.') }
  }

  return <section className="vibe-call-room card" id="vibe-call-panel">
    <div className="vibe-call-heading"><div><span className="eyebrow">VIBE CALLS</span><h3>{title}</h3><p>{joined ? 'Ты на связи. Можно общаться голосом, с видео и в чате.' : 'Начни аудио- или видеозвонок прямо из переписки.'}</p></div><span className="vibe-call-count"><Users size={14}/>{joined ? participants.length : 'Готово'}</span></div>
    {incomingCall && !joined && <div className="vibe-incoming-call"><div><b>{incomingCall.name} звонит тебе</b><small>{incomingCall.video ? 'Видеозвонок' : 'Голосовой звонок'}</small></div><button onClick={()=>{const video=incomingCall.video;setIncomingCall(null);incomingCallRef.current=null;void join(video,false)}}>Принять</button><button className="decline" onClick={()=>{setIncomingCall(null);incomingCallRef.current=null;void inviteChannelRef.current?.send({type:'broadcast',event:'declined',payload:{from:userId,to:incomingCall.from}})}}>Отклонить</button></div>}
    {!joined ? <div className="vibe-call-start"><button disabled={busy || !supabase} onClick={() => void join(false)}><Headphones size={17}/>{busy ? 'Подключаем…' : 'Позвонить'}</button><button disabled={busy || !supabase} onClick={() => void join(true)}><Video size={17}/>Видеозвонок</button></div> : <>
      <div className="vibe-call-stage" data-version={remoteVersion}>
        <div className="vibe-call-self"><video ref={localVideo} autoPlay muted playsInline/><span>{displayName} · Вы</span></div>
        {[...remoteStreams.current.entries()].map(([id, stream]) => <RemoteTile key={id} id={id} stream={stream}/>)}
        {participants.length <= 1 && <div className="vibe-call-wait">Ты в комнате. Ждём остальных участников…</div>}
      </div>
      <div className="vibe-call-controls"><button className={muted ? 'is-muted' : ''} onClick={toggleMic}>{muted ? <MicOff/> : <Mic/>}{muted ? 'Включить микрофон' : 'Выключить микрофон'}</button><button onClick={() => void toggleCamera()}>{videoOn ? <CameraOff/> : <Camera/>}{videoOn ? 'Выключить камеру' : 'Включить камеру'}</button><button className="vibe-call-hangup" onClick={leave}><PhoneOff/>Завершить</button></div>
      <div className="vibe-live-chat"><div className="vibe-live-chat-title"><Volume2 size={15}/> Чат комнаты <small>{participants.length} участн.</small></div><div className="vibe-live-chat-lines">{chat.map(line => <p key={line.id}><b>{line.name}:</b> {line.text}</p>)}</div><form onSubmit={sendChat}><input value={draft} onChange={e => setDraft(e.target.value)} maxLength={500} placeholder="Сообщение в комнату…"/><button disabled={!draft.trim()}><Send size={15}/></button></form></div>
    </>}
    {error && <p className="vibe-call-error">{error}</p>}
    <small className="vibe-call-note">Чтобы получить входящий вызов, собеседник должен открыть этот диалог. Для некоторых сетей может потребоваться TURN-сервер.</small>
  </section>
}

function RemoteTile({ id, stream }: { id: string; stream: MediaStream }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (video.current) video.current.srcObject = stream }, [stream])
  return <div className="vibe-call-self"><video ref={video} autoPlay playsInline/><span>Участник · {id.slice(0, 6)}</span></div>
}
