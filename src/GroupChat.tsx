import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ImagePlus, MessageCircle, Send, X } from 'lucide-react'
import { supabase } from './lib/supabase'

type GroupMedia = { type: 'image' | 'video'; url: string; caption?: string }
type GroupMessage = {
  id: string
  group_id: string
  sender_id: string
  content: string
  created_at: string
  profiles?: { display_name?: string; username?: string; avatar_url?: string | null } | null
}
type Props = { groupId: string; userId: string | null }
const MAX_MEDIA_BYTES = 25 * 1024 * 1024

function parseMedia(content: string): GroupMedia | null {
  const match = content.match(/^vibe-media\|(image|video)\|([^\n]+)(?:\n([\s\S]*))?$/)
  return match ? { type: match[1] as GroupMedia['type'], url: match[2], caption: match[3] || '' } : null
}

export default function GroupChat({ groupId, userId }: Props) {
  const [messages, setMessages] = useState<GroupMessage[]>([])
  const [draft, setDraft] = useState('')
  const [media, setMedia] = useState<GroupMedia | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!supabase || !userId) {
      setMessages([])
      return
    }
    const client = supabase
    let active = true
    const load = async () => {
      const { data, error: loadError } = await client
        .from('group_messages')
        .select('id,group_id,sender_id,content,created_at,profiles(display_name,username,avatar_url)')
        .eq('group_id', groupId)
        .order('created_at', { ascending: true })
        .limit(100)
      if (!active) return
      if (loadError) setError(loadError.message)
      else setMessages((data || []) as unknown as GroupMessage[])
    }
    void load()
    const channel = client.channel('vibe-group-chat-' + groupId)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'group_messages',
        filter: 'group_id=eq.' + groupId,
      }, async payload => {
        const incoming = payload.new as GroupMessage
        const { data } = await client
          .from('group_messages')
          .select('id,group_id,sender_id,content,created_at,profiles(display_name,username,avatar_url)')
          .eq('id', incoming.id)
          .maybeSingle()
        if (!active || !data) return
        setMessages(current => current.some(item => item.id === incoming.id)
          ? current
          : [...current, data as unknown as GroupMessage])
      })
      .subscribe()
    return () => {
      active = false
      void client.removeChannel(channel)
    }
  }, [groupId, userId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  const chooseMedia = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!supabase || !userId) { setError('Войди в аккаунт, чтобы отправлять файлы.'); return }
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      setError('Можно отправлять только фото и видео.')
      return
    }
    if (file.size > MAX_MEDIA_BYTES) {
      setError('Файл слишком большой. Максимальный размер — 25 МБ.')
      return
    }
    const client = supabase
    setBusy(true)
    setError('')
    try {
      const isVideo = file.type.startsWith('video/')
      const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || (isVideo ? 'mp4' : 'jpg')
      const path = userId + '/group-messages/' + crypto.randomUUID() + '.' + extension
      const { error: uploadError } = await client.storage.from('vibe-media').upload(path, file, {
        upsert: false,
        contentType: file.type,
      })
      if (uploadError) throw uploadError
      const url = client.storage.from('vibe-media').getPublicUrl(path).data.publicUrl
      setMedia({ type: isVideo ? 'video' : 'image', url })
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Не удалось загрузить файл.')
    } finally {
      setBusy(false)
    }
  }

  const send = async (event: FormEvent) => {
    event.preventDefault()
    const caption = draft.trim()
    if ((!caption && !media) || !supabase || !userId || busy) return
    const client = supabase
    const content = media
      ? 'vibe-media|' + media.type + '|' + media.url + (caption ? '\n' + caption : '')
      : caption
    setBusy(true)
    setError('')
    const { data, error: sendError } = await client
      .from('group_messages')
      .insert({ group_id: groupId, sender_id: userId, content })
      .select('id,group_id,sender_id,content,created_at,profiles(display_name,username,avatar_url)')
      .single()
    if (sendError) setError(sendError.message)
    else {
      setMessages(current => current.some(item => item.id === data.id)
        ? current
        : [...current, data as unknown as GroupMessage])
      setDraft('')
      setMedia(null)
    }
    setBusy(false)
  }

  return <section className="v27-group-chat card" aria-label="Чат сообщества">
    <header className="v27-group-chat-head">
      <div className="v27-group-chat-icon"><MessageCircle size={18}/></div>
      <div><strong>Общий чат</strong><small>Сообщения, фото и видео участников</small></div>
      <span className="v27-live-dot">LIVE</span>
    </header>
    <div className="v27-group-chat-messages">
      {messages.map(message => {
        const attachment = parseMedia(message.content)
        return <article className={message.sender_id === userId ? 'v27-group-message mine' : 'v27-group-message'} key={message.id}>
          <div className="v27-group-message-meta">
            <strong>{message.sender_id === userId ? 'Ты' : message.profiles?.display_name || 'Участник'}</strong>
            <time>{new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
          </div>
          {attachment && (attachment.type === 'image'
            ? <a className="v27-group-media-link" href={attachment.url} target="_blank" rel="noreferrer"><img className="v27-group-media" src={attachment.url} alt="Фото в чате" loading="lazy"/></a>
            : <video className="v27-group-media" src={attachment.url} controls playsInline preload="metadata"/>)}
          {(attachment?.caption || (!attachment && message.content)) && <p>{attachment?.caption || message.content}</p>}
        </article>
      })}
      {messages.length === 0 && <div className="v27-group-chat-empty">Пока сообщений нет. Начни разговор с участниками сообщества.</div>}
      <div ref={bottomRef}/>
    </div>
    {error && <p className="v27-group-chat-error" role="status">{error}</p>}
    {media && <div className="v27-group-media-pending">
      {media.type === 'image' ? <img src={media.url} alt="Фото для отправки"/> : <video src={media.url} controls playsInline/>}
      <span>{media.type === 'image' ? 'Фото готово к отправке' : 'Видео готово к отправке'}</span>
      <button type="button" onClick={() => setMedia(null)} aria-label="Убрать файл"><X size={16}/></button>
    </div>}
    <form className="v27-group-chat-compose" onSubmit={send}>
      <button type="button" className="v27-group-attach" disabled={!userId || busy} onClick={() => fileInputRef.current?.click()} aria-label="Добавить фото или видео" title="Добавить фото или видео"><ImagePlus size={18}/></button>
      <input ref={fileInputRef} className="v27-group-file-input" type="file" accept="image/*,video/mp4,video/webm,video/quicktime" onChange={event => void chooseMedia(event)}/>
      <input value={draft} onChange={event => setDraft(event.target.value)} placeholder="Напиши сообщение участникам…" maxLength={2400} aria-label="Сообщение в чат сообщества"/>
      <button type="submit" disabled={(!draft.trim() && !media) || busy} aria-label="Отправить сообщение">{busy ? '…' : <Send size={17}/>}</button>
    </form>
  </section>
}
