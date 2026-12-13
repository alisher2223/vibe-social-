import { useState } from 'react'
import { Download, Link2, Youtube, Music2, ExternalLink, AlertCircle } from 'lucide-react'

export default function VibeRadio({ onNotice, compact = false }: { onNotice: (message: string) => void; compact?: boolean; onOpen: () => void }) {
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  if (compact) return null

  const isYouTube = (value: string) => {
    try { const host = new URL(value).hostname.toLowerCase(); return host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be' || host.endsWith('.youtu.be') }
    catch { return false }
  }
  const download = () => {
    const value = url.trim()
    if (!value) { onNotice('Вставь ссылку на аудиофайл.'); return }
    if (isYouTube(value)) {
      window.open(value, '_blank', 'noopener,noreferrer')
      onNotice('YouTube открылся. VIBE не скачивает аудио из YouTube — используй официальную функцию загрузки YouTube Premium, если она доступна.')
      return
    }
    let parsed: URL
    try { parsed = new URL(value) } catch { onNotice('Введи корректную ссылку, начинающуюся с https://'); return }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') { onNotice('Поддерживаются только http- и https-ссылки.'); return }
    if (!/\.(mp3|m4a|aac|wav|ogg|opus|flac)(\?|#|$)/i.test(parsed.pathname + parsed.search + parsed.hash)) {
      onNotice('Нужна прямая ссылка на аудиофайл: MP3, M4A, AAC, WAV, OGG, OPUS или FLAC.')
      return
    }
    const anchor = document.createElement('a')
    anchor.href = parsed.href
    anchor.download = decodeURIComponent(parsed.pathname.split('/').pop() || 'music')
    anchor.rel = 'noopener'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    onNotice('Запрос на скачивание отправлен. Если файл не сохранился, сайт-источник может запрещать прямое скачивание.')
  }

  return <section className="tab-panel" style={{maxWidth:760,margin:'0 auto',padding:'24px 16px'}}>
    <div className="card" style={{padding:24,borderRadius:24,background:'linear-gradient(145deg,rgba(139,114,255,.16),rgba(53,201,216,.07))',border:'1px solid rgba(164,143,255,.22)'}}>
      <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:12}}><span style={{width:48,height:48,borderRadius:16,display:'grid',placeItems:'center',background:'rgba(139,114,255,.2)',color:'#b9aaff'}}><Download size={24}/></span><div><span className="eyebrow">VIBE TOOLS</span><h1 style={{margin:'3px 0'}}>Скачать музыку</h1></div></div>
      <p style={{color:'var(--text-secondary,#a8a6bd)',lineHeight:1.6}}>Скачивай аудиофайлы по прямой ссылке с сайтов, которые разрешают загрузку. Можно использовать MP3, M4A, AAC, WAV, OGG, OPUS и FLAC.</p>
      <label style={{display:'block',fontWeight:600,margin:'22px 0 8px'}}>Ссылка на аудиофайл</label>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        <input value={url} onChange={e=>setUrl(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')download()}} placeholder="https://site.com/music/song.mp3" aria-label="Ссылка на аудиофайл" style={{flex:'1 1 260px',minWidth:0,padding:'14px 15px',borderRadius:14,border:'1px solid rgba(164,143,255,.25)',background:'rgba(8,10,25,.55)',color:'inherit'}}/>
        <button type="button" className="publish-button" onClick={download} disabled={busy} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',gap:8}}><Download size={17}/> Скачать</button>
      </div>
      <div style={{display:'flex',alignItems:'flex-start',gap:10,marginTop:18,padding:13,borderRadius:14,background:'rgba(255,255,255,.045)',color:'var(--text-secondary,#a8a6bd)',fontSize:13,lineHeight:1.5}}><Link2 size={17} style={{flexShrink:0,marginTop:1}}/><span>Нужна именно прямая ссылка на файл, а не страница с плеером. Некоторые сайты блокируют скачивание из браузера.</span></div>
    </div>
    <div className="card" style={{marginTop:16,padding:20,borderRadius:22}}>
      <div style={{display:'flex',alignItems:'center',gap:10}}><Youtube size={24} color="#ff5555"/><h2 style={{margin:0,fontSize:18}}>Музыка с YouTube</h2></div>
      <p style={{color:'var(--text-secondary,#a8a6bd)',lineHeight:1.6}}>Ссылки YouTube можно открыть здесь, но VIBE не извлекает и не скачивает аудио из роликов. Для офлайн-прослушивания используй официальную загрузку в YouTube Premium, если она доступна для твоего аккаунта и региона.</p>
      <button type="button" className="outline-button" onClick={()=>window.open('https://www.youtube.com/','_blank','noopener,noreferrer')} style={{display:'inline-flex',alignItems:'center',gap:8}}><ExternalLink size={16}/> Открыть YouTube</button>
    </div>
    <div className="card" style={{marginTop:16,padding:18,borderRadius:20,display:'flex',gap:12,alignItems:'flex-start'}}>
      <AlertCircle size={19} color="#a995ff" style={{flexShrink:0,marginTop:2}}/><p style={{margin:0,color:'var(--text-secondary,#a8a6bd)',fontSize:13,lineHeight:1.55}}>Скачивай только музыку, которую автор или сайт разрешает сохранять, либо файлы, на которые у тебя есть права.</p>
    </div>
  </section>
}
