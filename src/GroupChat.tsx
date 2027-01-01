import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { supabase } from './lib/supabase'

type GroupMessage = {
  id: string
  group_id: string
  sender_id: string
  content: string
  created_at: string
  profiles?: { display_name?: string; username?: string; avatar_url?: string | null } | null
}

type Props = { groupId: string; userId: string | null }

export default function GroupChat({ groupId, userId }: Props) {
  const [messages, setMessages] = useState<GroupMessage[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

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

  const send = async (event: FormEvent) => {
    event.preventDefault()
    const content = draft.trim()
    if (!content || !supabase || !userId || busy) return
    const client = supabase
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
    }
    setBusy(false)
  }

  return <section className="v27-group-chat card" aria-label="Чат сообщества">
    <header className="v27-group-chat-head">
      <div className="v27-group-chat-icon"><MessageCircle size={18}/></div>
      <div><strong>Общий чат</strong><small>Сообщения участников в реальном времени</small></div>
      <span className="v27-live-dot">LIVE</span>
    </header>
    <div className="v27-group-chat-messages">
      {messages.map(message => <article className={message.sender_id === userId ? 'v27-group-message mine' : 'v27-group-message'} key={message.id}>
        <div className="v27-group-message-meta">
          <strong>{message.sender_id === userId ? 'Ты' : message.profiles?.display_name || 'Участник'}</strong>
          <time>{new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
        </div>
        <p>{message.content}</p>
      </article>)}
      {messages.length === 0 && <div className="v27-group-chat-empty">Пока сообщений нет. Начни разговор с участниками сообщества.</div>}
      <div ref={bottomRef}/>
    </div>
    {error && <p className="v27-group-chat-error" role="status">{error}</p>}
    <form className="v27-group-chat-compose" onSubmit={send}>
      <input value={draft} onChange={event => setDraft(event.target.value)} placeholder="Напиши сообщение участникам…" maxLength={3000} aria-label="Сообщение в чат сообщества"/>
      <button type="submit" disabled={!draft.trim() || busy} aria-label="Отправить сообщение"><Send size={17}/></button>
    </form>
  </section>
}
