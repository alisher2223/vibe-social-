import React, { useCallback, useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import './admin.css'

type Section = 'dashboard' | 'users' | 'posts' | 'stories' | 'reports' | 'groups' | 'store' | 'pets' | 'settings'
type Row = Record<string, any>
const sections: { id: Section; label: string }[] = [
  { id: 'dashboard', label: 'Обзор' }, { id: 'users', label: 'Пользователи' },
  { id: 'posts', label: 'Публикации' }, { id: 'stories', label: 'Истории' },
  { id: 'reports', label: 'Жалобы' }, { id: 'groups', label: 'Сообщества' },
  { id: 'store', label: 'Магазин' }, { id: 'pets', label: 'Питомцы' }, { id: 'settings', label: 'Настройки' },
]
const actions: Record<Exclude<Section, 'dashboard' | 'settings'>, string> = {
  users: 'list_profiles', posts: 'list_posts', stories: 'list_stories',
  reports: 'list_reports', groups: 'list_groups', store: 'list_store', pets: 'list_pet_species',
}

function AdminApp() {
  const [session, setSession] = useState<any>(null)
  const [sessionChecked, setSessionChecked] = useState(false)
  const [email, setEmail] = useState('')
  const [emailSent, setEmailSent] = useState(false)
  const [section, setSection] = useState<Section>('dashboard')
  const [stats, setStats] = useState<Record<string, number>>({})
  const [role, setRole] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [accessDenied, setAccessDenied] = useState(false)
  const [petCatalog, setPetCatalog] = useState<'species'|'skins'|'homes'>('species')

  const request = useCallback(async (action: string, extra: Record<string, unknown> = {}) => {
    if (!supabase) throw new Error('Supabase не настроен.')
    const { data, error } = await supabase.functions.invoke('vibe-admin-api', { body: { action, ...extra } })
    if (error) throw new Error(data?.error || error.message || 'Ошибка запроса панели.')
    if (data?.error) throw new Error(data.error)
    return data
  }, [])

  const loadDashboard = useCallback(async () => {
    const data = await request('dashboard')
    setStats({ ...(data.stats || {}), pending_reports: data.pending_reports || 0 })
    setRole(data.role || '')
    setAccessDenied(false)
  }, [request])

  const loadSection = useCallback(async (next: Section, query = search) => {
    setBusy(true); setMessage('')
    try {
      setSection(next)
      if (next === 'dashboard') { await loadDashboard(); setRows([]) }
      else if (next === 'settings') { setRows([]); setRole(role || 'Администратор') }
      else {
        const extra = next === 'users' ? { search: query } : {}
        const action = next === 'pets' ? ({species:'list_pet_species',skins:'list_pet_skins',homes:'list_pet_homes'} as const)[petCatalog] : actions[next]
        const data = await request(action, extra)
        setRows(data.rows || [])
      }
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Не удалось загрузить данные.'
      setMessage(text)
      if (text.includes('нет доступа') || text.includes('Нет доступа')) setAccessDenied(true)
    } finally { setBusy(false) }
  }, [loadDashboard, request, search])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setMessage(error.message)
      setSession(data.session)
      setSessionChecked(true)
      if (data.session) void loadDashboard().catch(e => setMessage(e.message))
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setSessionChecked(true)
      if (next) void loadDashboard().catch(e => setMessage(e.message))
    })
    return () => data.subscription.unsubscribe()
  }, [loadDashboard])

  const sendAdminLink = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!supabase || busy) return
    const cleanEmail = email.trim().toLowerCase()
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(cleanEmail)) { setMessage('Введи корректный email.'); return }
    setBusy(true); setMessage('')
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: { shouldCreateUser: false, emailRedirectTo: window.location.origin + window.location.pathname },
      })
      if (error) throw error
      setEmailSent(true)
      setMessage('Письмо для входа отправлено. Открой его на этом устройстве и нажми ссылку VIBE Admin.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось отправить ссылку.')
    } finally { setBusy(false) }
  }

  const signOut = async () => { await supabase?.auth.signOut(); setSession(null); setRows([]); setStats({}); setAccessDenied(false) }

  const runAction = async (action: string, extra: Record<string, unknown>, success: string) => {
    if (!window.confirm('Подтвердить действие?')) return
    setBusy(true); setMessage('')
    try { await request(action, extra); setMessage(success); await loadSection(section) }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Ошибка операции.') }
    finally { setBusy(false) }
  }

  const managePet = async (row?: Row) => {
    const id = row?.id || window.prompt('ID латиницей, например tiger или red_panda')?.trim()
    if (!id) return
    const name = window.prompt('Название животного', row?.name || '')?.trim()
    if (!name) return
    const emoji = window.prompt('Эмодзи животного', row?.emoji || '🐾')?.trim() || '🐾'
    const description = window.prompt('Описание', row?.description || '') || ''
    const growth = Number(window.prompt('Дней до взросления (1–90)', String(row?.growth_days || 14)) || 14)
    if (!Number.isInteger(growth) || growth < 1 || growth > 90) { setMessage('Укажи срок роста от 1 до 90 дней.'); return }
    setBusy(true); setMessage('')
    try {
      await request('save_pet_species', { item: { id, name, emoji, description, growth_days: growth, active: row?.active !== false, sort_order: row?.sort_order ?? rows.length + 1 } })
      setMessage('Животное сохранено в каталоге VIBE Pets.')
      await loadSection('pets')
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Не удалось сохранить животное.') }
    finally { setBusy(false) }
  }

  const togglePet = async (row: Row) => {
    setBusy(true)
    try {
      await request('save_pet_species', { item: { ...row, active: !row.active } })
      setMessage(row.active ? 'Животное скрыто из выбора новых питомцев.' : 'Животное снова доступно.')
      await loadSection('pets')
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Не удалось изменить статус.') }
    finally { setBusy(false) }
  }

  const createGroup = async () => {
    const name = window.prompt('Название новой группы')
    if (!name?.trim()) return
    const description = window.prompt('Описание группы (необязательно)') || ''
    setBusy(true)
    try { await request('create_group', { name, description }); setMessage('Группа создана.'); await loadSection('groups') }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Не удалось создать группу.') }
    finally { setBusy(false) }
  }

  if (!isSupabaseConfigured || !supabase) return <main className="admin-login"><section className="admin-login-card"><h1>VIBE Admin</h1><p>Не настроено подключение к базе данных.</p></section></main>

  if (!sessionChecked) return <main className="admin-login"><section className="admin-login-card"><div className="admin-mark">V</div><p className="admin-eyebrow">VIBE ADMIN</p><h1>Проверяем доступ…</h1><p>Проверяем сохранённую сессию VIBE.</p></section></main>

  if (!session) return <main className="admin-login"><section className="admin-login-card">
    <div className="admin-mark">V</div><p className="admin-eyebrow">ЗАЩИЩЁННЫЙ ВХОД</p><h1>VIBE Admin</h1>
    <p>Введи email владельца. Мы отправим одноразовую ссылку для входа — пароль не нужен.</p>
    <form onSubmit={sendAdminLink}>
      <label className="admin-email-label">Email<input type="email" autoComplete="email" required value={email} onChange={e => { setEmail(e.target.value); setEmailSent(false) }} placeholder="name@example.com" /></label>
      <button className="admin-primary admin-email-submit" disabled={busy}>{busy ? 'Отправляем…' : emailSent ? 'Отправить ещё раз' : 'Получить ссылку для входа'}</button>
    </form>
    {emailSent && <p className="admin-email-hint">Проверь входящие и папку «Спам». Ссылка одноразовая.</p>}
    {message && <div className="admin-alert">{message}</div>}
    <a className="admin-back-link" href="./">Вернуться в VIBE</a>
  </section></main>

  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <div className="admin-brand"><span>V</span><div><b>VIBE</b><small>ADMIN PANEL</small></div></div>
      <nav>{sections.map(item => <button key={item.id} className={section === item.id ? 'active' : ''} onClick={() => void loadSection(item.id)}>{item.label}</button>)}</nav>
      <div className="admin-side-bottom"><small>Роль: {role || 'проверяется'}</small><button onClick={signOut}>Выйти</button></div>
    </aside>
    <main className="admin-main">
      <header className="admin-top"><div><span>ПАНЕЛЬ УПРАВЛЕНИЯ</span><h1>{sections.find(x => x.id === section)?.label}</h1></div><button onClick={() => void loadSection(section)}>Обновить</button></header>
      {message && <div className="admin-alert">{message}</div>}
      {accessDenied ? <section className="admin-empty"><h2>Доступ не назначен</h2><p>Аккаунт вошёл успешно, но его нет в списке администраторов VIBE. Назначение владельца нужно выполнить отдельно и безопасно.</p></section> :
      section === 'settings' ? <section className="admin-settings-grid"><article><span>Бренд</span><h2>VIBE · Midnight Lavender</h2><p>Основная тема: глубокий navy, графитовые панели, лавандовый акцент, бирюзовые и розовые детали.</p><div className="admin-palette"><i/><i/><i/><i/></div></article><article><span>Магазин и экономика</span><h2>VIBE COINS</h2><p>Каталог товаров и подарков доступен в разделе «Магазин». Баланс и списание монет выполняются серверными функциями.</p><button className="admin-primary" onClick={() => void loadSection('store')}>Открыть магазин</button></article><article><span>Аккаунты</span><h2>Авторизация</h2><p>Пользовательская сессия хранится через Supabase Auth. Не хранить пароли в таблицах или исходном коде.</p></article><article><span>Питомцы</span><h2>Животные и коллекции</h2><p>Виды питомцев, скины и уход управляются каталогом VIBE Pets. Не добавлять товары напрямую в клиентский код.</p></article></section> : section === 'dashboard' ? <><section className="admin-stats">{[
        ['Пользователи', stats.profiles], ['Публикации', stats.posts], ['Истории', stats.stories],
        ['Сообщества', stats.groups], ['Жалобы', stats.reports], ['Открытые жалобы', stats.pending_reports],
      ].map(([label, value]) => <article key={String(label)}><span>{label}</span><strong>{Number(value || 0).toLocaleString('ru-RU')}</strong></article>)}</section><section className="admin-note"><b>Состояние системы</b><p>Данные загружаются напрямую через защищённую Edge Function. Секретный ключ базы данных не хранится в браузере.</p></section></> :
      <section className="admin-content">
        <div className="admin-toolbar">{section === 'users' && <form onSubmit={e => { e.preventDefault(); void loadSection('users', search) }}><input placeholder="Поиск по имени или логину" value={search} onChange={e => setSearch(e.target.value)} /><button>Найти</button></form>}{section === 'groups' && <button className="admin-primary" onClick={() => void createGroup()}>+ Создать группу</button>}{section === 'pets' && <><div className="admin-pet-tabs"><button className={petCatalog==='species'?'active':''} onClick={()=>{setPetCatalog('species');void request('list_pet_species').then(d=>setRows(d.rows||[])).catch(e=>setMessage(e.message))}}>Животные</button><button className={petCatalog==='skins'?'active':''} onClick={()=>{setPetCatalog('skins');void request('list_pet_skins').then(d=>setRows(d.rows||[])).catch(e=>setMessage(e.message))}}>Скины</button><button className={petCatalog==='homes'?'active':''} onClick={()=>{setPetCatalog('homes');void request('list_pet_homes').then(d=>setRows(d.rows||[])).catch(e=>setMessage(e.message))}}>Домики</button></div><button className="admin-primary" onClick={()=>void managePet()}>+ Добавить животное</button></>}</div>
        {busy ? <div className="admin-empty">Загрузка…</div> : rows.length === 0 ? <div className="admin-empty">Пока нет данных.</div> : <div className="admin-table-wrap"><table><thead><tr>{section === 'users' ? <><th>Пользователь</th><th>Город</th><th>Регистрация</th><th>Действия</th></> : section === 'posts' ? <><th>Автор</th><th>Публикация</th><th>Дата</th><th></th></> : section === 'stories' ? <><th>Автор</th><th>История</th><th>Истекает</th><th></th></> : section === 'reports' ? <><th>Причина</th><th>Описание</th><th>Статус</th><th>Действия</th></> : section === 'groups' ? <><th>Название</th><th>Описание</th><th>Дата</th><th></th></> : section === 'pets' ? <><th>Вид</th><th>Описание</th><th>Рост</th><th>Статус / действия</th></> : <><th>Предмет</th><th>Категория</th><th>Цена</th><th>Статус</th></>}</tr></thead><tbody>{rows.map((row, i) => <tr key={row.id || row.username || i}>
          {section === 'users' ? <><td><b>{row.display_name || 'Без имени'}</b><small>@{row.username}</small></td><td>{row.city || '—'}</td><td>{row.created_at ? new Date(row.created_at).toLocaleDateString('ru-RU') : '—'}</td><td><button className="admin-danger" onClick={() => void runAction('ban_user', { id: row.id, banned: true }, 'Пользователь заблокирован.')}>Заблокировать</button></td></> :
          section === 'posts' ? <><td>{row.profiles?.display_name || row.profiles?.username || row.user_id}</td><td className="admin-long">{row.content || (row.image_url ? 'Публикация с изображением' : '—')}</td><td>{new Date(row.created_at).toLocaleString('ru-RU')}</td><td><button className="admin-danger" onClick={() => void runAction('delete_post', { id: row.id }, 'Публикация удалена.')}>Удалить</button></td></> :
          section === 'stories' ? <><td>{row.profiles?.display_name || row.profiles?.username || row.user_id}</td><td>{row.caption || row.media_type || 'История'}</td><td>{new Date(row.expires_at).toLocaleString('ru-RU')}</td><td><button className="admin-danger" onClick={() => void runAction('delete_story', { id: row.id }, 'История удалена.')}>Удалить</button></td></> :
          section === 'reports' ? <><td>{row.reason}</td><td className="admin-long">{row.details || '—'}</td><td><span className="admin-status">{row.status}</span></td><td><div className="admin-actions"><button onClick={() => void runAction('update_report', { id: row.id, status: 'reviewing' }, 'Жалоба взята в работу.')}>В работу</button><button onClick={() => void runAction('update_report', { id: row.id, status: 'resolved' }, 'Жалоба закрыта.')}>Закрыть</button></div></td></> :
          section === 'groups' ? <><td><b>{row.name}</b></td><td className="admin-long">{row.description || '—'}</td><td>{new Date(row.created_at).toLocaleDateString('ru-RU')}</td><td><button className="admin-danger" onClick={() => void runAction('delete_group', { id: row.id }, 'Группа удалена.')}>Удалить</button></td></> : section === 'pets' ? <><td><b className="admin-pet-name">{row.emoji} {row.name}</b><small>{row.id}</small></td><td className="admin-long">{row.description || '—'}</td><td>{row.growth_days} дней</td><td><div className="admin-actions"><button onClick={()=>void managePet(row)}>Изменить</button><button onClick={()=>void togglePet(row)}>{row.active?'Скрыть':'Включить'}</button></div></td></> :
          <><td><b>{row.icon_emoji} {row.name}</b><small>{row.id}</small></td><td>{row.category}</td><td>{row.price_coins} V-Coins</td><td>{row.active ? 'Активен' : 'Скрыт'}</td></>}
        </tr>)}</tbody></table></div>}
      </section>}
    </main>
  </div>
}

ReactDOM.createRoot(document.getElementById('admin-root')!).render(<React.StrictMode><AdminApp /></React.StrictMode>)
