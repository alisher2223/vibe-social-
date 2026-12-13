import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, Bell, Bookmark, Heart, ImagePlus, MessageCircle, Plus, Search, Send, Users, UserRound, X, Pencil, Flag, Ban, ShoppingBag, Coins, Gamepad2, Music2, Settings, RotateCcw, Paperclip, Mic, MicOff } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import GamesSection from './Games'
import VibeRadio from './VibeRadio'
import VibeCallRoom from './VibeCallRoom'
import PetSection from './Pet'

const MAX_IMAGE_UPLOAD_BYTES = 25 * 1024 * 1024
async function prepareImageForUpload(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('Выбери файл изображения.')
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) throw new Error('Фото слишком большое. Максимальный исходный размер — 25 МБ.')
  if (file.type === 'image/gif' && file.size <= 8 * 1024 * 1024) return file
  if (file.size <= 8 * 1024 * 1024 && ['image/jpeg','image/png','image/webp'].includes(file.type)) return file
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) }
  catch { throw new Error('Не удалось прочитать это фото. Сохрани его как JPG, PNG или WEBP и попробуй снова.') }
  const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) { bitmap.close(); throw new Error('Браузер не смог обработать изображение.') }
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Не удалось сжать фото.')), 'image/jpeg', 0.86))
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg', lastModified: Date.now() })
}

type Profile = { id: string; display_name: string; username: string; city: string | null; bio: string | null; avatar_url: string | null; dating_media?: { url: string; type: 'image' | 'video' }[]; dating_enabled?: boolean; interests?: string[]; birth_year?: number | null; school?: string | null; hobbies?: string[]; personality?: string | null; favorite_movies?: string[]; playlist?: { title: string; artist: string }[]; profile_theme?: string; profile_cover_url?: string | null; profile_accent?: string; profile_status?: string | null; style_tags?: string[]; profile_pet?: string | null; profile_music_now?: string | null; profile_music_url?: string | null; profile_layout?: string }
type Post = { id: string; user_id?: string; content: string; image_url?: string | null; created_at: string; profiles?: Profile }
type CommentRow = { id: string; content: string; created_at: string; profiles?: Profile }
type GroupRow = { id: string; name: string; description: string | null; owner_id: string; created_at: string; game_id?: string | null; member_count?: number }
type GroupPostRow = { id: string; group_id: string; user_id: string; content: string; created_at: string; profiles?: Profile }
type ConversationRow = { conversation_id: string; user_id: string; profiles?: Profile; last_message?: string; last_at?: string }
type MessageRow = { id: string; conversation_id: string; sender_id: string; content: string; created_at: string }
type NotificationRow = { id: string; type: string; created_at: string; read_at: string | null; profiles?: Profile }
type StoreItem = { id: string; name: string; description: string; category: 'gift' | 'pet' | 'style' | 'food'; price_coins: number; icon_emoji: string; rarity: 'common' | 'rare' | 'epic' | 'legendary' }
type CoinTransaction = { id: string; amount_delta: number; transaction_type: string; description: string; created_at: string }
type ReceivedGift = { id: string; sender_id: string; gift_item_id: string; message: string; created_at: string; sender_name: string }
type StoryRow = { id: string; user_id: string; media_url: string; media_type: 'image'; caption: string; created_at: string; expires_at: string; profiles?: Profile }

const demoPosts: Post[] = [
  { id: 'demo-1', content: 'Добро пожаловать в VIBE ✨ Здесь можно делиться моментами, находить друзей и быть на своей волне.', created_at: new Date().toISOString(), profiles: { id: '1', display_name: 'Команда VIBE', username: 'vibe_team', city: 'Душанбе', bio: null, avatar_url: null } },
  { id: 'demo-2', content: 'Новые знакомства начинаются с простого «привет» 👋 Расскажи, как проходит твой день?', created_at: new Date(Date.now() - 3600000).toISOString(), profiles: { id: '2', display_name: 'Мадина', username: 'madina', city: 'Худжанд', bio: null, avatar_url: null } },
]

const communityChoices: { group: string; items: [string, string, string][] }[] = [
  { group: 'Игры', items: [
    ['cs2','Counter-Strike 2','🎯'],['dota2','Dota 2','🛡️'],['valorant','VALORANT','⚡'],['pubg','PUBG','🪖'],['minecraft','Minecraft','⛏️'],['fortnite','Fortnite','🌌'],['gta5','GTA V / GTA Online','🚘'],['roblox','Roblox','🧱'],['apex','Apex Legends','🎮'],['lol','League of Legends','⚔️'],['overwatch2','Overwatch 2','🦾'],['r6','Rainbow Six Siege','🎯'],['rust','Rust','🧰'],['warthunder','War Thunder','✈️'],['wot','World of Tanks','🚜'],['genshin','Genshin Impact','🌠'],['pubgm','PUBG Mobile','📱'],['mlbb','Mobile Legends','🗡️'],['freefire','Free Fire','🔥'],['brawlstars','Brawl Stars','⭐'],['codm','Call of Duty: Mobile','🎖️'],['standoff2','Standoff 2','🔫'],['clashroyale','Clash Royale','👑'],['amongus','Among Us','🚀'],['fc26','EA SPORTS FC 26','⚽'],['efootball','eFootball','⚽'],['warzone','Call of Duty: Warzone','💥'],['thefinals','THE FINALS','🏆'],['marvelrivals','Marvel Rivals','🦸'],['rocketleague','Rocket League','🚗'],['dbd','Dead by Daylight','👻'],['terraria','Terraria','🌳'],['stardew','Stardew Valley','🌻'],['clashofclans','Clash of Clans','🏰'],['hearthstone','Hearthstone','🃏'],['tft','Teamfight Tactics','♟️'],['mobile','Другие мобильные игры','📱'],['other','Разное','✦']
  ]},
  { group: 'Аниме и манга', items: [
    ['anime','Аниме · всё','⛩️'],['naruto','Naruto','🍥'],['onepiece','One Piece','☠️'],['jjk','Jujutsu Kaisen','👁️'],['demonslayer','Demon Slayer','⚔️'],['aot','Attack on Titan','🪽'],['bleach','Bleach','🌙'],['sololeveling','Solo Leveling','⚡'],['chainsawman','Chainsaw Man','🪚'],['mha','My Hero Academia','🦸'],['frieren','Frieren','✨'],['animeother','Другое аниме','🎌']
  ]},
  { group: 'Интересы и общение', items: [
    ['music','Музыка','🎧'],['movies','Фильмы','🎬'],['drama','Дорамы','🌸'],['talk','Просто общение','💬'],['friends','Дружба и знакомства','🤝'],['books','Книги','📚'],['art','Творчество','🎨'],['tech','Технологии','💻'],['sport','Спорт','🏆']
  ]}
]
const initials = (name = 'V') => name.trim().slice(0, 1).toUpperCase()
const chatMedia = (content: string) => { const match = content.match(/^vibe-media\|(image|video|audio)\|([^\n]+)/); return match ? { type: match[1] as 'image'|'video'|'audio', url: match[2] } : null }
const chatPreview = (content?: string) => { if (!content) return 'Начни общение'; const media = chatMedia(content); return media ? (media.type === 'image' ? '📷 Фото' : media.type === 'video' ? '🎬 Видео' : '🎤 Голосовое сообщение') : content }
const timeAgo = (date: string) => { const timestamp = new Date(date).getTime(); if (!Number.isFinite(timestamp)) return 'недавно'; const mins = Math.max(0, Math.floor((Date.now() - timestamp) / 60000)); return mins < 1 ? 'только что' : mins < 60 ? `${mins} мин. назад` : mins < 1440 ? `${Math.floor(mins / 60)} ч. назад` : `${Math.floor(mins / 1440)} дн. назад` }

export default function App() {
  useEffect(() => { document.documentElement.dataset.theme = 'night' }, [])
  const [session, setSession] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [posts, setPosts] = useState<Post[]>(demoPosts)
  const [likedPostIds, setLikedPostIds] = useState<string[]>([])
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({})
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({})
  const [commentPost, setCommentPost] = useState<string | null>(null)
  const [comments, setComments] = useState<CommentRow[]>([])
  const [commentDraft, setCommentDraft] = useState('')
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [name, setName] = useState('')
  const [notice, setNotice] = useState('')
  const [draft, setDraft] = useState('')
  const [postImage, setPostImage] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [editName, setEditName] = useState('')
  const [editUsername, setEditUsername] = useState('')
  const [editCity, setEditCity] = useState('')
  const [editBio, setEditBio] = useState('')
  const [editInterests, setEditInterests] = useState('')
  const [editBirthYear, setEditBirthYear] = useState('')
  const [editSchool, setEditSchool] = useState('')
  const [editHobbies, setEditHobbies] = useState('')
  const [editPersonality, setEditPersonality] = useState('')
  const [editMovies, setEditMovies] = useState('')
  const [editPlaylist, setEditPlaylist] = useState('')
  const [editProfileTheme, setEditProfileTheme] = useState('aurora')
  const [editProfileAccent, setEditProfileAccent] = useState('#8B72FF')
  const [editProfileStatus, setEditProfileStatus] = useState('')
  const [editStyleTags, setEditStyleTags] = useState('')
  const [editProfilePet, setEditProfilePet] = useState('')
  const [editProfileMusicNow, setEditProfileMusicNow] = useState('')
  const [editProfileLayout, setEditProfileLayout] = useState('classic')
  const [editPhone, setEditPhone] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [clearCover, setClearCover] = useState(false)
  const [musicFile, setMusicFile] = useState<File | null>(null)
  const [recordingMusic, setRecordingMusic] = useState(false)
  const musicRecorderRef = useRef<MediaRecorder | null>(null)
  const [activeTab, setActiveTab] = useState<'feed' | 'people' | 'groups' | 'messages' | 'profile' | 'store' | 'stories' | 'games' | 'music' | 'pets' | 'settings' | 'friends' | 'saved'>('feed')
  const [profileContentView, setProfileContentView] = useState<'grid' | 'posts'>('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [feedFilter, setFeedFilter] = useState<'all' | 'following' | 'mine'>('all')
  const [people, setPeople] = useState<Profile[]>([])
  const [friends, setFriends] = useState<Profile[]>([])
  const [savedPostIds, setSavedPostIds] = useState<string[]>([])
  const [savedPosts, setSavedPosts] = useState<Post[]>([])
  const [blockedPeople, setBlockedPeople] = useState<Profile[]>([])
  const [peopleMode, setPeopleMode] = useState<'people' | 'dating' | 'matches'>('dating')
  const [matchedPeople, setMatchedPeople] = useState<Profile[]>([])
  const [storeItems, setStoreItems] = useState<StoreItem[]>([])
  const [receivedGifts, setReceivedGifts] = useState<ReceivedGift[]>([])
  const [walletBalance, setWalletBalance] = useState<number | null>(null)
  const [coinTransactions, setCoinTransactions] = useState<CoinTransaction[]>([])
  const [storeCategory, setStoreCategory] = useState<'all' | 'gift' | 'pet' | 'food' | 'style' | 'coins'>('all')
  const [datingEnabled, setDatingEnabled] = useState(false)
  const [followingIds, setFollowingIds] = useState<string[]>([])
  const [groups, setGroups] = useState<GroupRow[]>([])
  const [groupName, setGroupName] = useState('')
  const [groupDescription, setGroupDescription] = useState('')
  const [groupGameId, setGroupGameId] = useState('other')
  const [groupCategoryPickerOpen, setGroupCategoryPickerOpen] = useState(false)
  const [groupCategorySearch, setGroupCategorySearch] = useState('')
  const [groupSearch, setGroupSearch] = useState('')
  const [groupGameFilter, setGroupGameFilter] = useState('all')
  const [activeGroup, setActiveGroup] = useState<GroupRow | null>(null)
  const [groupPosts, setGroupPosts] = useState<GroupPostRow[]>([])
  const [groupDraft, setGroupDraft] = useState('')
  const [conversations, setConversations] = useState<ConversationRow[]>([])
  const [activeConversation, setActiveConversation] = useState<string | null>(null)
  const [conversationSearch, setConversationSearch] = useState('')
  const [datingProfileOpen, setDatingProfileOpen] = useState(false)
  const [datingMediaDraft, setDatingMediaDraft] = useState<{ url: string; type: 'image' | 'video' }[]>([])
  const [datingMediaFiles, setDatingMediaFiles] = useState<File[]>([])
  const [messages, setMessages] = useState<MessageRow[]>([])
  const [messageDraft, setMessageDraft] = useState('')
  const [messageFile, setMessageFile] = useState<File | null>(null)
  const [recordingVoice, setRecordingVoice] = useState(false)
  const voiceRecorderRef = useRef<MediaRecorder | null>(null)
  const [stories, setStories] = useState<StoryRow[]>([])
  const [storyFile, setStoryFile] = useState<File | null>(null)
  const [storyCaption, setStoryCaption] = useState('')
  const [viewingStory, setViewingStory] = useState<StoryRow | null>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationRow[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const messagesRequest = useRef(0)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data, error }) => { if (error) setNotice('Не удалось проверить сессию: ' + error.message); setSession(data.session) }).catch(() => setNotice('Не удалось подключиться к аккаунту. Обнови страницу.'))
    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true)
        setAuthMode('login')
        setAuthOpen(true)
        setNotice('Придумай новый пароль для своего аккаунта.')
      }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user || !supabase) { setProfile(null); return }
    setPosts([])
    const load = async () => {
      const { data } = await supabase!.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
      if (data) {
        setProfile(data as Profile)
        const { data: privateData } = await supabase!.from('profile_private').select('phone').eq('user_id', session.user.id).maybeSingle()
        setEditPhone(privateData?.phone || '')
        setDatingEnabled(Boolean(data.dating_enabled))
        setEditName(data.display_name || '')
        setEditUsername(data.username || '')
        setEditCity(data.city || '')
        setEditBio(data.bio || '')
        setEditInterests(Array.isArray(data.interests) ? data.interests.join(', ') : '')
        setEditBirthYear(data.birth_year ? String(data.birth_year) : '')
        setEditSchool(data.school || '')
        setEditHobbies(Array.isArray(data.hobbies) ? data.hobbies.join(', ') : '')
        setEditPersonality(data.personality || '')
        setEditMovies(Array.isArray(data.favorite_movies) ? data.favorite_movies.join(', ') : '')
        setEditPlaylist(Array.isArray(data.playlist) ? data.playlist.map((track: {title?:string;artist?:string}) => [track.title,track.artist].filter(Boolean).join(' — ')).join('\n') : '')
        setEditProfileTheme(data.profile_theme || 'aurora')
        setEditProfileAccent(data.profile_accent || '#8B72FF')
        setEditProfileStatus(data.profile_status || '')
        setEditStyleTags(Array.isArray(data.style_tags) ? data.style_tags.join(', ') : '')
        setEditProfilePet(data.profile_pet || '')
        setEditProfileMusicNow(data.profile_music_now || '')
        setEditProfileLayout(data.profile_layout || 'classic')
      }
      const { data: feed } = await supabase!.from('posts').select('id,user_id,content,image_url,created_at,profiles(id,display_name,username,city,bio,avatar_url)').order('created_at', { ascending: false }).limit(30)
      if (feed) setPosts(feed as unknown as Post[])
      const [likesResult, commentsResult] = await Promise.all([
        supabase!.from('likes').select('post_id'),
        supabase!.from('comments').select('post_id'),
      ])
      if (likesResult.data) {
        const counts: Record<string, number> = {}
        likesResult.data.forEach(item => { counts[item.post_id] = (counts[item.post_id] || 0) + 1 })
        setLikeCounts(counts)
      }
      if (commentsResult.data) {
        const counts: Record<string, number> = {}
        commentsResult.data.forEach(item => { counts[item.post_id] = (counts[item.post_id] || 0) + 1 })
        setCommentCounts(counts)
      }
      const { data: saved } = await supabase!.from('saved_posts').select('post_id').eq('user_id', session.user.id)
      if (saved) setSavedPostIds(saved.map(item => item.post_id))
      const { data: likes } = await supabase!.from('likes').select('post_id').eq('user_id', session.user.id)
      if (likes) setLikedPostIds(likes.map(item => item.post_id))
      const { data: follows } = await supabase!.from('follows').select('following_id').eq('follower_id', session.user.id)
      if (follows) setFollowingIds(follows.map(item => item.following_id))
      const { count } = await supabase!.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null)
      setUnreadCount(count || 0)
    }
    void load()
  }, [session])

  const loadStories = async () => {
    if (!supabase || !session) { setStories([]); openAuth('login'); return }
    const { data, error } = await supabase.from('stories').select('id,user_id,media_url,media_type,caption,created_at,expires_at,profiles(id,display_name,username,city,bio,avatar_url)').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(80)
    if (error) setNotice('Не удалось загрузить истории: ' + error.message)
    else setStories((data || []) as unknown as StoryRow[])
  }

  const publishStory = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase || !session) { openAuth('login'); return }
    if (!storyFile) { setNotice('Выбери изображение для истории.'); return }
    if (!storyFile.type.startsWith('image/') || storyFile.size > MAX_IMAGE_UPLOAD_BYTES) { setNotice('Для истории выбери изображение до 25 МБ.'); return }
    setBusy(true)
    setNotice('')
    try {
      const preparedStory = await prepareImageForUpload(storyFile)
      const ext = preparedStory.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = session.user.id + '/stories/' + crypto.randomUUID() + '.' + ext
      const { error: uploadError } = await supabase.storage.from('vibe-media').upload(path, preparedStory, { upsert:false, contentType:preparedStory.type })
      if (uploadError) throw new Error('Не удалось загрузить фото: ' + uploadError.message)
      const mediaUrl = supabase.storage.from('vibe-media').getPublicUrl(path).data.publicUrl
      const { error } = await supabase.from('stories').insert({ user_id:session.user.id, media_url:mediaUrl, media_type:'image', caption:storyCaption.trim().slice(0,300), expires_at:new Date(Date.now()+24*60*60*1000).toISOString() })
      if (error) throw error
      setStoryFile(null)
      setStoryCaption('')
      setNotice('История опубликована на 24 часа.')
      await loadStories()
    } catch (error) {
      setNotice('Не удалось опубликовать историю: ' + (error instanceof Error ? error.message : 'проверь интернет и попробуй ещё раз'))
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => { if (session?.user) void loadStories(); else setStories([]) }, [session])
  // Live social activity: keep the feed, stories, likes, comments and notifications in sync across devices.
  useEffect(() => {
    if (!supabase || !session?.user?.id) return
    const userId = session.user.id
    const channel = supabase.channel('vibe-social-live-' + userId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, async payload => {
        const incoming = payload.new as Post
        const { data } = await supabase!.from('posts')
          .select('id,user_id,content,image_url,created_at,profiles(id,display_name,username,city,bio,avatar_url)')
          .eq('id', incoming.id).maybeSingle()
        if (!data) return
        setPosts(current => current.some(post => post.id === incoming.id) ? current : [data as unknown as Post, ...current].slice(0, 80))
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'posts' }, payload => {
        const updated = payload.new as Post
        setPosts(current => current.map(post => post.id === updated.id ? { ...post, ...updated } : post))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'posts' }, payload => {
        const removed = payload.old as { id?: string }
        if (!removed.id) return
        setPosts(current => current.filter(post => post.id !== removed.id))
        setSavedPosts(current => current.filter(post => post.id !== removed.id))
        setSavedPostIds(current => current.filter(id => id !== removed.id))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'stories' }, async payload => {
        const incoming = payload.new as StoryRow
        if (new Date(incoming.expires_at).getTime() <= Date.now()) return
        const { data } = await supabase!.from('stories')
          .select('id,user_id,media_url,media_type,caption,created_at,expires_at,profiles(id,display_name,username,city,bio,avatar_url)')
          .eq('id', incoming.id).maybeSingle()
        if (!data) return
        setStories(current => current.some(story => story.id === incoming.id) ? current : [data as unknown as StoryRow, ...current].slice(0, 100))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'stories' }, payload => {
        const removed = payload.old as { id?: string }
        if (removed.id) setStories(current => current.filter(story => story.id !== removed.id))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'likes' }, payload => {
        const like = payload.new as { post_id: string; user_id: string }
        void supabase!.from('likes').select('post_id', { count: 'exact', head: true }).eq('post_id', like.post_id).then(({ count }) => {
          setLikeCounts(current => ({ ...current, [like.post_id]: count || 0 }))
        })
        if (like.user_id === userId) setLikedPostIds(current => current.includes(like.post_id) ? current : [...current, like.post_id])
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'likes' }, payload => {
        const like = payload.old as { post_id?: string; user_id?: string }
        if (!like.post_id) return
        void supabase!.from('likes').select('post_id', { count: 'exact', head: true }).eq('post_id', like.post_id).then(({ count }) => {
          setLikeCounts(current => ({ ...current, [like.post_id!]: count || 0 }))
        })
        if (like.user_id === userId) setLikedPostIds(current => current.filter(id => id !== like.post_id))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comments' }, payload => {
        const comment = payload.new as { post_id: string }
        void supabase!.from('comments').select('post_id', { count: 'exact', head: true }).eq('post_id', comment.post_id).then(({ count }) => {
          setCommentCounts(current => ({ ...current, [comment.post_id]: count || 0 }))
        })
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'comments' }, payload => {
        const comment = payload.old as { post_id?: string }
        if (comment.post_id) void supabase!.from('comments').select('post_id', { count: 'exact', head: true }).eq('post_id', comment.post_id).then(({ count }) => {
          setCommentCounts(current => ({ ...current, [comment.post_id!]: count || 0 }))
        })
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + userId }, payload => {
        const notification = payload.new as NotificationRow
        if (!notification.read_at) setUnreadCount(current => current + 1)
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + userId }, payload => {
        const notification = payload.new as NotificationRow
        const previous = payload.old as NotificationRow
        if (!previous.read_at && notification.read_at) setUnreadCount(current => Math.max(0, current - 1))
      })
      .subscribe()
    return () => { void supabase!.removeChannel(channel) }
  }, [session?.user?.id])


  const openNotifications = async () => {
    if (!supabase || !session) { openAuth('login'); return }
    const { data, error } = await supabase.from('notifications').select('id,type,created_at,read_at,profiles!notifications_actor_id_fkey(id,display_name,username,city,bio,avatar_url)').order('created_at', { ascending: false }).limit(40)
    if (error) setNotice(error.message)
    else {
      setNotifications((data || []) as unknown as NotificationRow[])
      setUnreadCount((data || []).filter(row => !row.read_at).length)
      const ids = (data || []).filter(row => !row.read_at).map(row => row.id)
      if (ids.length) {
        await supabase.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids)
        setNotifications(current => current.map(row => ({ ...row, read_at: row.read_at || new Date().toISOString() })))
        setUnreadCount(0)
      }
      setNotificationsOpen(true)
    }
  }

  const loadWallet = async () => {
    if (!supabase || !session?.user) { setWalletBalance(null); setCoinTransactions([]); return }
    const [wallet, history] = await Promise.all([
      supabase.from('vibe_wallet_balances').select('balance').eq('user_id', session.user.id).maybeSingle(),
      supabase.from('vibe_coin_transactions').select('id,amount_delta,transaction_type,description,created_at').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(30),
    ])
    if (wallet.error) setNotice('Не удалось загрузить кошелёк: ' + wallet.error.message)
    else setWalletBalance(Number(wallet.data?.balance ?? 0))
    if (history.error) setNotice('Не удалось загрузить историю VIBE COINS: ' + history.error.message)
    else setCoinTransactions((history.data || []) as CoinTransaction[])
  }

  const loadStore = async () => {
    if (!supabase) { setNotice('Каталог магазина пока недоступен: подключение базы не настроено.'); return }
    const { data, error } = await supabase.from('vibe_store_items').select('id,name,description,category,price_coins,icon_emoji,rarity').order('sort_order', { ascending: true })
    if (error) setNotice('Не удалось загрузить магазин: ' + error.message)
    else setStoreItems((data || []) as StoreItem[])
    if (session?.user) {
      const { data: gifts, error: giftsError } = await supabase.from('vibe_gifts').select('id,sender_id,gift_item_id,message,created_at').eq('recipient_id', session.user.id).order('created_at', { ascending: false }).limit(20)
      if (giftsError) setNotice('Не удалось загрузить подарки: ' + giftsError.message)
      else if (gifts?.length) {
        const senderIds = [...new Set(gifts.map(gift => gift.sender_id))]
        const { data: senders } = await supabase.from('profiles').select('id,display_name').in('id', senderIds)
        const names = new Map((senders || []).map(person => [person.id, person.display_name || 'Пользователь']))
        setReceivedGifts(gifts.map(gift => ({ ...gift, sender_name: names.get(gift.sender_id) || 'Пользователь' })) as ReceivedGift[])
      } else setReceivedGifts([])
    } else setReceivedGifts([])
  }

  const sendGift = async (item: StoreItem) => {
    if (!supabase || !session?.user) { openAuth('login'); return }
    const username = window.prompt('Кому отправить подарок? Введи имя пользователя без @:')
    if (!username?.trim()) return
    const message = window.prompt('Добавить короткое сообщение? (необязательно)') || ''
    setBusy(true)
    const { error } = await supabase.rpc('send_vibe_gift', {
      p_recipient_username: username.trim().replace(/^@/, ''),
      p_gift_item_id: item.id,
      p_message: message.trim().slice(0, 240),
    })
    if (error) setNotice(error.message)
    else {
      setNotice(item.icon_emoji + ' Подарок «' + item.name + '» отправлен!')
      await loadWallet()
    }
    setBusy(false)
  }

  const buyPetFood = async (item: StoreItem) => {
    if (!supabase || !session?.user) { openAuth('login'); return }
    setBusy(true)
    const { error } = await supabase.rpc('buy_vibe_pet_food', { p_food_id: item.id })
    if (error) setNotice(error.message)
    else { setNotice(item.icon_emoji + ' ' + item.name + ' добавлен в запас питомца!'); await loadWallet() }
    setBusy(false)
  }

  const loadPeople = async () => {
    if (!supabase || !session) { setPeople([]); openAuth('login'); return }
    const { data: blocks, error: blocksError } = await supabase.from('user_blocks').select('blocker_id,blocked_id').or('blocker_id.eq.' + session.user.id + ',blocked_id.eq.' + session.user.id)
    if (blocksError) { setNotice(blocksError.message); return }
    const blockedIds = new Set((blocks || []).map(row => row.blocker_id === session.user.id ? row.blocked_id : row.blocker_id))
    const ownBlockedIds = (blocks || []).filter(row => row.blocker_id === session.user.id).map(row => row.blocked_id)
    const { data, error } = await supabase.from('profiles').select('*').neq('id', session.user.id).order('created_at', { ascending: false }).limit(100)
    if (error) setNotice(error.message)
    else setPeople(((data || []) as Profile[]).filter(person => !blockedIds.has(person.id)))
    if (ownBlockedIds.length) {
      const { data: blockedProfiles, error: blockedError } = await supabase.from('profiles').select('*').in('id', ownBlockedIds)
      if (blockedError) setNotice(blockedError.message)
      else setBlockedPeople((blockedProfiles || []) as Profile[])
    } else setBlockedPeople([])
  }

  const loadFriends = async () => {
    if (!supabase || !session?.user) { setFriends([]); openAuth('login'); return }
    const { data: following, error: followingError } = await supabase
      .from('follows').select('following_id').eq('follower_id', session.user.id)
    if (followingError) { setNotice('Не удалось загрузить друзей: ' + followingError.message); return }
    const followingIds = (following || []).map(row => row.following_id)
    if (!followingIds.length) { setFriends([]); return }
    const [mutualResult, blocksResult] = await Promise.all([
      supabase.from('follows').select('follower_id').eq('following_id', session.user.id).in('follower_id', followingIds),
      supabase.from('user_blocks').select('blocker_id,blocked_id').or('blocker_id.eq.' + session.user.id + ',blocked_id.eq.' + session.user.id)
    ])
    if (mutualResult.error) { setNotice('Не удалось загрузить друзей: ' + mutualResult.error.message); return }
    if (blocksResult.error) { setNotice('Не удалось проверить список блокировок: ' + blocksResult.error.message); return }
    const blockedIds = new Set((blocksResult.data || []).map(row => row.blocker_id === session.user.id ? row.blocked_id : row.blocker_id))
    const friendIds = (mutualResult.data || []).map(row => row.follower_id).filter(id => !blockedIds.has(id))
    if (!friendIds.length) { setFriends([]); return }
    const { data, error } = await supabase.from('profiles')
      .select('id,display_name,username,city,bio,avatar_url')
      .in('id', friendIds)
    if (error) { setNotice('Не удалось загрузить профили друзей: ' + error.message); return }
    const byId = new Map(((data || []) as Profile[]).map(person => [person.id, person]))
    setFriends(friendIds.map(id => byId.get(id)).filter((person): person is Profile => Boolean(person)))
  }

  const loadMatches = async () => {
    if (!supabase || !session) { openAuth('login'); return }
    const { data, error } = await supabase.from('profile_matches').select('user_low,user_high,created_at').or('user_low.eq.' + session.user.id + ',user_high.eq.' + session.user.id).order('created_at', { ascending: false }).limit(100)
    if (error) { setNotice(error.message); return }
    const ids = (data || []).map(row => row.user_low === session.user.id ? row.user_high : row.user_low)
    if (!ids.length) { setMatchedPeople([]); return }
    const { data: blocks, error: blocksError } = await supabase.from('user_blocks').select('blocker_id,blocked_id').or('blocker_id.eq.' + session.user.id + ',blocked_id.eq.' + session.user.id)
    if (blocksError) { setNotice(blocksError.message); return }
    const blockedIds = new Set((blocks || []).map(row => row.blocker_id === session.user.id ? row.blocked_id : row.blocker_id))
    const visibleIds = ids.filter(id => !blockedIds.has(id))
    if (!visibleIds.length) { setMatchedPeople([]); return }
    const { data: profiles, error: profilesError } = await supabase.from('profiles').select('*').in('id', visibleIds)
    if (profilesError) { setNotice(profilesError.message); return }
    const byId = new Map(((profiles || []) as Profile[]).map(person => [person.id, person]))
    setMatchedPeople(visibleIds.map(id => byId.get(id)).filter((person): person is Profile => Boolean(person)))
  }

  const toggleDating = async () => {
    if (!supabase || !session) { openAuth('login'); return }
    const next = !datingEnabled
    if (next && !profile?.city?.trim()) { setNotice('Сначала создай анкету и укажи свой город.'); openDatingProfile(); return }
    if (next && !window.confirm('Подтверждаю, что мне исполнилось 18 лет. Режим знакомств VIBE доступен только совершеннолетним.')) return
    const { error } = await supabase.from('profiles').update(next ? { dating_enabled: true, dating_adult_confirmed: true } : { dating_enabled: false }).eq('id', session.user.id)
    if (error) setNotice(error.message)
    else {
      setDatingEnabled(next)
      setProfile(current => current ? { ...current, dating_enabled: next } : current)
      setNotice(next ? 'Режим знакомств включён.' : 'Режим знакомств выключен.')
      if (next) { setPeopleMode('dating'); void loadPeople() }
    }
  }

  const swipeProfile = async (targetId: string, liked: boolean) => {
    if (!supabase || !session) { openAuth('login'); return }
    const { data, error } = await supabase.rpc('swipe_profile', { target_user_id: targetId, is_like: liked })
    if (error) { setNotice(error.message); return }
    setPeople(current => current.filter(person => person.id !== targetId))
    setNotice(data ? '💜 Взаимная симпатия! Теперь можно написать друг другу.' : liked ? 'Лайк отправлен.' : 'Профиль пропущен.')
  }

  const toggleFollow = async (targetId: string) => {
    if (!supabase || !session) { openAuth('login'); return }
    const exists = followingIds.includes(targetId)
    setFollowingIds(current => exists ? current.filter(id => id !== targetId) : [...current, targetId])
    const result = exists
      ? await supabase.from('follows').delete().eq('follower_id', session.user.id).eq('following_id', targetId)
      : await supabase.from('follows').insert({ follower_id: session.user.id, following_id: targetId })
    if (result.error) {
      setFollowingIds(current => exists ? [...current, targetId] : current.filter(id => id !== targetId))
      setNotice(result.error.message)
    }
  }

  const reportUser = async (targetUserId: string) => {
    if (!supabase || !session) { openAuth('login'); return }
    const reasonChoice = window.prompt('Выбери причину жалобы:\n1 — Спам\n2 — Оскорбления или преследование\n3 — Ненависть или угрозы\n4 — Выдаёт себя за другого\n5 — Неприемлемый контент\n6 — Мошенничество\n7 — Другое', '7')
    if (reasonChoice === null) return
    const reasonMap: Record<string, string> = { '1': 'spam', '2': 'harassment', '3': 'hate', '4': 'impersonation', '5': 'inappropriate', '6': 'scam', '7': 'other' }
    const reason = reasonMap[reasonChoice.trim()]
    if (!reason) { setNotice('Выбери номер причины от 1 до 7.'); return }
    const details = window.prompt('Добавь подробности (необязательно):') || ''
    const { error } = await supabase.from('reports').insert({
      reporter_id: session.user.id,
      reported_user_id: targetUserId,
      reason,
      details: details.trim().slice(0, 1000) || null,
    })
    setNotice(error ? error.message : 'Жалоба отправлена на проверку. Спасибо.')
  }

  const unblockUser = async (targetUserId: string) => {
    if (!supabase || !session) return
    const { error } = await supabase.from('user_blocks').delete().eq('blocker_id', session.user.id).eq('blocked_id', targetUserId)
    if (error) setNotice(error.message)
    else { setNotice('Пользователь разблокирован.'); void loadPeople() }
  }

  const blockUser = async (targetUserId: string) => {
    if (!supabase || !session) { openAuth('login'); return }
    if (!window.confirm('Заблокировать пользователя? Его профиль исчезнет из списка людей.')) return
    const { error } = await supabase.from('user_blocks').insert({
      blocker_id: session.user.id,
      blocked_id: targetUserId,
    })
    if (error) setNotice(error.message)
    else {
      setPeople(current => current.filter(person => person.id !== targetUserId))
      setMatchedPeople(current => current.filter(person => person.id !== targetUserId))
      setNotice('Пользователь заблокирован.')
      void loadPeople()
      void loadMatches()
    }
  }

  const startConversation = async (targetUserId: string) => {
    if (!supabase || !session) { openAuth('login'); return }
    const { data, error } = await supabase.rpc('create_direct_conversation', { target_user_id: targetUserId })
    if (error) { setNotice(error.message); return }
    setActiveConversation(data as string)
    setActiveTab('messages')
    await loadMessages(data as string)
    await loadConversations()
  }

  const loadConversations = async () => {
    if (!supabase || !session) return
    const { data: ownMemberships, error: ownError } = await supabase
      .from('conversation_members')
      .select('conversation_id')
      .eq('user_id', session.user.id)
    if (ownError) { setNotice(ownError.message); return }
    const conversationIds = (ownMemberships || []).map(row => row.conversation_id)
    if (!conversationIds.length) { setConversations([]); return }
    const { data, error } = await supabase
      .from('conversation_members')
      .select('conversation_id,user_id,profiles(id,display_name,username,city,bio,avatar_url)')
      .in('conversation_id', conversationIds)
      .neq('user_id', session.user.id)
    if (error) { setNotice(error.message); return }
    const rows = (data || []) as unknown as ConversationRow[]
    const { data: recentMessages, error: recentError } = await supabase.from('messages').select('conversation_id,content,created_at').in('conversation_id', conversationIds).order('created_at', { ascending: false }).limit(300)
    if (recentError) { setConversations(rows); return }
    const latest = new Map<string, {content:string;created_at:string}>()
    ;(recentMessages || []).forEach(message => { if (!latest.has(message.conversation_id)) latest.set(message.conversation_id, {content:message.content,created_at:message.created_at}) })
    setConversations(rows.map(row => ({ ...row, last_message: chatPreview(latest.get(row.conversation_id)?.content), last_at: latest.get(row.conversation_id)?.created_at })).sort((a,b) => (b.last_at || '').localeCompare(a.last_at || '')))
  }

  useEffect(() => {
    if (!supabase || !session || !activeConversation) return
    const channel = supabase.channel('vibe-messages-' + activeConversation)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'conversation_id=eq.' + activeConversation }, payload => {
        const incoming = payload.new as MessageRow
        setMessages(current => current.some(item => item.id === incoming.id) ? current : [...current, incoming])
        setConversations(current => current.map(row => row.conversation_id === incoming.conversation_id ? { ...row, last_message: chatPreview(incoming.content), last_at: incoming.created_at } : row).sort((a,b) => (b.last_at || '').localeCompare(a.last_at || '')))
      })
      .subscribe()
    return () => { void supabase!.removeChannel(channel) }
  }, [activeConversation, session])

  const loadMessages = async (conversationId: string) => {
    if (!supabase) return
    setActiveConversation(conversationId)
    setMessages([])
    const requestId = ++messagesRequest.current
    const { data, error } = await supabase.from('messages').select('*').eq('conversation_id', conversationId).order('created_at', { ascending: true }).limit(100)
    if (requestId !== messagesRequest.current) return
    if (error) setNotice(error.message)
    else setMessages((data || []) as MessageRow[])
  }

  const startVoiceRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setNotice('Запись голоса не поддерживается этим браузером.'); return }
    if (messageFile) { setNotice('Сначала убери выбранный файл.'); return }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const preferred = ['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(type => MediaRecorder.isTypeSupported?.(type))
      const recorder = preferred ? new MediaRecorder(stream, { mimeType: preferred }) : new MediaRecorder(stream)
      const chunks: BlobPart[] = []
      voiceRecorderRef.current = recorder
      recorder.ondataavailable = event => { if (event.data.size > 0) chunks.push(event.data) }
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm'
        const extension = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm'
        const blob = new Blob(chunks, { type: mime })
        if (blob.size > 0) {
          setMessageFile(new File([blob], 'vibe-voice-' + Date.now() + '.' + extension, { type: mime }))
          setNotice('Голосовое записано. Нажми отправить, чтобы поделиться.')
        } else setNotice('Запись пустая. Попробуй ещё раз.')
        stream.getTracks().forEach(track => track.stop())
        setRecordingVoice(false)
        voiceRecorderRef.current = null
      }
      recorder.start()
      setRecordingVoice(true)
      setNotice('Идёт запись голосового сообщения… Нажми микрофон ещё раз, чтобы закончить.')
    } catch (error) {
      setNotice(error instanceof Error ? 'Не удалось включить микрофон: ' + error.message : 'Не удалось включить микрофон.')
    }
  }

  const stopVoiceRecording = () => {
    const recorder = voiceRecorderRef.current
    if (recorder && recorder.state !== 'inactive') recorder.stop()
  }

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase || !session || !activeConversation || (!messageDraft.trim() && !messageFile) || busy) return
    setBusy(true)
    try {
      let content = messageDraft.trim()
      if (messageFile) {
        const file = messageFile
        const isImage = file.type.startsWith('image/')
        const isVideo = file.type.startsWith('video/')
        const isAudio = file.type.startsWith('audio/')
        const limit = isVideo ? 50 : isAudio ? 20 : 15
        if ((!isImage && !isVideo && !isAudio) || file.size > limit * 1024 * 1024) throw new Error('Лимиты: фото до 15 МБ, аудио до 20 МБ, видео до 50 МБ.')
        const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g,'') || (isVideo ? 'mp4' : isAudio ? 'webm' : 'jpg')
        const path = session.user.id + '/messages/' + crypto.randomUUID() + '.' + ext
        const upload = await supabase.storage.from('vibe-media').upload(path,file,{upsert:false,contentType:file.type})
        if (upload.error) throw upload.error
        const url = supabase.storage.from('vibe-media').getPublicUrl(path).data.publicUrl
        content = 'vibe-media|' + (isVideo ? 'video' : isAudio ? 'audio' : 'image') + '|' + url + (content ? String.fromCharCode(10) + content : '')
      }
      if (content.length > 5000) throw new Error('Сообщение слишком длинное. Максимум 5000 символов.')
      const { data, error } = await supabase.from('messages').insert({ conversation_id: activeConversation, sender_id: session.user.id, content }).select('*').single()
      if (error) throw error
      const sent = data as MessageRow
      setMessages(current => current.some(item => item.id === sent.id) ? current : [...current, sent])
      setConversations(current => current.map(row => row.conversation_id === sent.conversation_id ? { ...row, last_message: chatPreview(sent.content), last_at: sent.created_at } : row).sort((a,b) => (b.last_at || '').localeCompare(a.last_at || '')))
      setMessageDraft(''); setMessageFile(null)
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Не удалось отправить сообщение.') }
    finally { setBusy(false) }
  }

  useEffect(() => {
    if (!supabase || !session?.user || !activeGroup) return
    const channel = supabase.channel('vibe-group-posts-' + activeGroup.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'group_posts', filter: 'group_id=eq.' + activeGroup.id }, payload => {
        const incoming = payload.new as GroupPostRow
        if (incoming.user_id === session.user.id) return
        void supabase!.from('profiles').select('id,display_name,username,city,bio,avatar_url').eq('id', incoming.user_id).maybeSingle().then(({ data }) => {
          setGroupPosts(current => current.some(post => post.id === incoming.id) ? current : [{ ...incoming, profiles: data || undefined }, ...current])
        })
      })
      .subscribe()
    return () => { void supabase!.removeChannel(channel) }
  }, [activeGroup?.id, session?.user?.id])

  const leaveGroup = async () => {
    if (!supabase || !session?.user || !activeGroup) return
    if (activeGroup.owner_id === session.user.id) { setNotice('Владелец не может покинуть свою группу. Передачу владельца добавим отдельно.'); return }
    const { error } = await supabase.from('group_members').delete().eq('group_id', activeGroup.id).eq('user_id', session.user.id)
    if (error) { setNotice('Не удалось покинуть группу: ' + error.message); return }
    setActiveGroup(null); setGroupPosts([]); void loadGroups(); setNotice('Ты покинул группу.')
  }

  const deleteGroup = async () => {
    if (!supabase || !session?.user || !activeGroup || activeGroup.owner_id !== session.user.id) return
    if (!window.confirm('Удалить группу «' + activeGroup.name + '» вместе со всеми её записями? Это действие нельзя отменить.')) return
    const { error } = await supabase.from('groups').delete().eq('id', activeGroup.id).eq('owner_id', session.user.id)
    if (error) { setNotice('Не удалось удалить группу: ' + error.message); return }
    setGroups(current => current.filter(group => group.id !== activeGroup.id))
    setActiveGroup(null); setGroupPosts([]); setNotice('Группа удалена.')
  }

  const loadGroups = async () => {
    if (!supabase || !session) { openAuth('login'); return }
    const { data, error } = await supabase.from('groups').select('*').order('created_at', { ascending: false }).limit(100)
    if (error) { setNotice('Не удалось загрузить игровые группы: ' + error.message); return }
    const rows = (data || []) as GroupRow[]
    if (!rows.length) { setGroups([]); return }
    const { data: members, error: membersError } = await supabase.from('group_members').select('group_id').in('group_id', rows.map(row => row.id))
    if (membersError) { setNotice('Сообщества загружены, но число участников пока недоступно.'); setGroups(rows); return }
    const counts = new Map<string, number>()
    ;(members || []).forEach((member: {group_id:string}) => counts.set(member.group_id, (counts.get(member.group_id) || 0) + 1))
    setGroups(rows.map(row => ({ ...row, member_count: counts.get(row.id) || 0 })))
  }

  const createGroup = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase || !session || !groupName.trim()) return
    if (!supabase || !session || !groupName.trim() || busy) return
    setBusy(true)
    try {
      // The database trigger adds the owner to group_members automatically.
      const { data, error } = await supabase.from('groups').insert({ owner_id: session.user.id, name: groupName.trim(), description: groupDescription.trim() || null, game_id: groupGameId }).select('*').single()
      if (error) throw error
      const row = { ...(data as GroupRow), member_count: 1 }
      setGroups(current => [row, ...current.filter(item => item.id !== row.id)])
      setGroupName(''); setGroupDescription(''); setGroupGameId('other')
      setNotice('Игровая группа создана. Ты уже добавлен как владелец.')
    } catch (error) {
      setNotice('Не удалось создать группу: ' + (error instanceof Error ? error.message : 'неизвестная ошибка'))
    } finally { setBusy(false) }
  }

  const openGroup = async (group: GroupRow) => {
    if (!supabase || !session) { openAuth('login'); return }
    const { data: membership, error: membershipError } = await supabase
      .from('group_members')
      .select('group_id')
      .eq('group_id', group.id)
      .eq('user_id', session.user.id)
      .maybeSingle()
    if (membershipError) { setNotice(membershipError.message); return }
    let joinedNow = false
    if (!membership) {
      const role = group.owner_id === session.user.id ? 'owner' : 'member'
      const { error: joinError } = await supabase.from('group_members').insert({ group_id: group.id, user_id: session.user.id, role })
      if (joinError) { setNotice(joinError.message); return }
      joinedNow = true
    }
    const openedGroup = joinedNow ? { ...group, member_count: (group.member_count || 0) + 1 } : group
    if (joinedNow) setGroups(current => current.map(item => item.id === group.id ? openedGroup : item))
    setActiveGroup(openedGroup)
    const { data, error } = await supabase.from('group_posts').select('id,group_id,user_id,content,created_at,profiles(id,display_name,username,city,bio,avatar_url)').eq('group_id', group.id).order('created_at', { ascending: false }).limit(50)
    if (error) setNotice(error.message)
    else setGroupPosts((data || []) as unknown as GroupPostRow[])
  }

  const publishGroupPost = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase || !session || !activeGroup || !groupDraft.trim()) return
    const { data, error } = await supabase.from('group_posts').insert({ group_id: activeGroup.id, user_id: session.user.id, content: groupDraft.trim() }).select('id,group_id,user_id,content,created_at').single()
    if (error) setNotice(error.message)
    else {
      setGroupPosts(current => [{ ...data, profiles: profile ?? undefined }, ...current])
      setGroupDraft('')
    }
  }

  const handleAuth = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setNotice('')
    setBusy(true)
    try {
      if (!supabase) throw new Error('Сервис VIBE временно недоступен. Попробуй обновить страницу.')
      const username = email.trim().toLowerCase()
      if (!/^[a-z0-9_]{3,24}$/.test(username)) throw new Error('Логин: 3–24 символа, только латинские буквы, цифры и _.')
      if (password.length < 8 || password.length > 72) throw new Error('Пароль должен содержать от 8 до 72 символов.')
      if (authMode === 'signup' && name.trim().length < 2) throw new Error('Имя должно содержать не менее 2 символов.')
      const { data, error } = await supabase.functions.invoke('vibe-auth-api', {
        body: authMode === 'signup'
          ? { action: 'signup', username, password, display_name: name.trim() }
          : { action: 'login', username, password }
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      if (!data?.session?.access_token || !data?.session?.refresh_token) throw new Error('Сервер не вернул сессию. Попробуй ещё раз.')
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token
      })
      if (sessionError) throw sessionError
      setAuthOpen(false)
      setPassword('')
      setEmail(username)
      setNotice(authMode === 'signup' ? 'Аккаунт VIBE создан. Добро пожаловать!' : '')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось выполнить вход.'
      setNotice(message)
    } finally {
      setBusy(false)
    }
  }
  const saveNewPassword = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase || newPassword.length < 8) { setNotice('Новый пароль должен содержать не менее 8 символов.'); return }
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) setNotice(error.message)
    else {
      setRecoveryMode(false)
      setNewPassword('')
      setAuthOpen(false)
      setNotice('Пароль успешно изменён. Теперь можно войти с новым паролем.')
    }
    setBusy(false)
  }

  const publish = async (event: FormEvent) => {
    event.preventDefault()
    if ((!draft.trim() && !postImage) || busy) return
    if (!session || !supabase) { setNotice('Войдите, чтобы публиковать записи.'); setAuthOpen(true); return }
    if (postImage && (!postImage.type.startsWith('image/') || postImage.size > MAX_IMAGE_UPLOAD_BYTES)) {
      setNotice('Выбери изображение до 25 МБ.')
      return
    }
    setBusy(true)
    setNotice('')
    try {
      let imageUrl: string | null = null
      if (postImage) {
        const preparedImage = await prepareImageForUpload(postImage)
        const safeName = preparedImage.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const filePath = session.user.id + '/posts/' + crypto.randomUUID() + '-' + safeName
        const { error: uploadError } = await supabase.storage.from('vibe-media').upload(filePath, preparedImage, { upsert: false, contentType: preparedImage.type })
        if (uploadError) throw new Error('Не удалось загрузить фото: ' + uploadError.message)
        imageUrl = supabase.storage.from('vibe-media').getPublicUrl(filePath).data.publicUrl
      }
      const { data, error } = await supabase.from('posts').insert({ user_id: session.user.id, content: draft.trim(), image_url: imageUrl }).select('id,user_id,content,image_url,created_at').single()
      if (error) throw error
      setPosts(current => [{ ...data, profiles: profile ?? undefined }, ...current])
      setDraft('')
      setPostImage(null)
      setNotice('Публикация добавлена.')
    } catch (error) {
      setNotice('Не удалось опубликовать запись: ' + (error instanceof Error ? error.message : 'проверь интернет и попробуй ещё раз'))
    } finally {
      setBusy(false)
    }
  }

  const openComments = async (postId: string) => {
    if (postId.startsWith('demo-')) { setNotice('Это пример публикации. Комментарии доступны для настоящих публикаций.'); return }
    if (!session || !supabase) { openAuth('login'); return }
    setCommentPost(postId)
    const { data, error } = await supabase.from('comments').select('id,content,created_at,profiles(id,display_name,username,city,bio,avatar_url)').eq('post_id', postId).order('created_at', { ascending: true }).limit(100)
    if (error) setNotice(error.message)
    else setComments((data || []) as unknown as CommentRow[])
  }

  const sendComment = async (event: FormEvent) => {
    event.preventDefault()
    if (commentPost?.startsWith('demo-')) { setNotice('Нельзя комментировать демонстрационную публикацию.'); return }
    if (!session || !supabase || !commentPost || !commentDraft.trim()) return
    const cleanComment = commentDraft.trim()
    if (cleanComment.length > 2000) { setNotice('Комментарий слишком длинный. Максимум 2000 символов.'); return }
    const { data, error } = await supabase.from('comments').insert({ post_id: commentPost, user_id: session.user.id, content: cleanComment }).select('id,content,created_at').single()
    if (error) setNotice(error.message)
    else {
      setComments(current => [...current, { ...data, profiles: profile ?? undefined }])
      setCommentCounts(current => ({ ...current, [commentPost]: (current[commentPost] || 0) + 1 }))
      setCommentDraft('')
    }
  }

  const sharePost = async (postId: string) => {
    const url = window.location.origin + window.location.pathname + '#post-' + postId
    try {
      if (navigator.share) await navigator.share({ title: 'VIBE', text: 'Посмотри публикацию в VIBE', url })
      else { await navigator.clipboard.writeText(url); setNotice('Ссылка на публикацию скопирована.') }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') setNotice('Не удалось поделиться ссылкой.')
    }
  }

  const deletePost = async (postId: string) => {
    if (postId.startsWith('demo-')) { setNotice('Демонстрационную публикацию нельзя удалить.'); return }
    if (!supabase || !session || !window.confirm('Удалить эту публикацию?')) return
    const { error } = await supabase.from('posts').delete().eq('id', postId).eq('user_id', session.user.id)
    if (error) setNotice(error.message)
    else {
      setPosts(current => current.filter(post => post.id !== postId))
      setNotice('Публикация удалена.')
    }
  }

  const toggleSavedPost = async (postId: string) => {
    if (postId.startsWith('demo-')) { setNotice('Демонстрационную публикацию нельзя сохранить. Сохраняй публикации пользователей.'); return }
    if (!session || !supabase) { openAuth('login'); return }
    const alreadySaved = savedPostIds.includes(postId)
    setSavedPostIds(current => alreadySaved ? current.filter(id => id !== postId) : [...current, postId])
    const result = alreadySaved
      ? await supabase.from('saved_posts').delete().eq('user_id', session.user.id).eq('post_id', postId)
      : await supabase.from('saved_posts').insert({ user_id: session.user.id, post_id: postId })
    if (result.error) {
      setSavedPostIds(current => alreadySaved ? [...current, postId] : current.filter(id => id !== postId))
      setNotice('Не удалось сохранить публикацию: ' + result.error.message)
    } else setNotice(alreadySaved ? 'Публикация удалена из сохранённого.' : 'Публикация сохранена.')
  }

  const loadSavedPosts = async () => {
    if (!supabase || !session?.user) { openAuth('login'); return }
    const { data: saved, error } = await supabase.from('saved_posts').select('post_id').eq('user_id', session.user.id).order('created_at', { ascending: false })
    if (error) { setNotice('Не удалось загрузить сохранённое: ' + error.message); return }
    const ids = (saved || []).map(row => row.post_id)
    if (!ids.length) { setSavedPosts([]); setActiveTab('saved'); return }
    const { data, error: postsError } = await supabase.from('posts')
      .select('id,user_id,content,image_url,created_at,profiles(id,display_name,username,city,bio,avatar_url)')
      .in('id', ids)
    if (postsError) { setNotice('Не удалось загрузить публикации: ' + postsError.message); return }
    const byId = new Map(((data || []) as unknown as Post[]).map(post => [post.id, post]))
    setSavedPosts(ids.map(id => byId.get(id)).filter((post): post is Post => Boolean(post)))
    setActiveTab('saved')
  }

  const toggleLike = async (postId: string) => {
    if (postId.startsWith('demo-')) { setNotice('Это пример публикации. Ставить лайки можно настоящим публикациям.'); return }
    if (!session || !supabase) { openAuth('login'); return }
    const liked = likedPostIds.includes(postId)
    setLikedPostIds(current => liked ? current.filter(id => id !== postId) : [...current, postId])
    setLikeCounts(current => ({ ...current, [postId]: Math.max(0, (current[postId] || 0) + (liked ? -1 : 1)) }))
    const result = liked
      ? await supabase.from('likes').delete().eq('post_id', postId).eq('user_id', session.user.id)
      : await supabase.from('likes').insert({ post_id: postId, user_id: session.user.id })
    if (result.error) {
      setLikedPostIds(current => liked ? [...current, postId] : current.filter(id => id !== postId))
      setLikeCounts(current => ({ ...current, [postId]: Math.max(0, (current[postId] || 0) + (liked ? 1 : -1)) }))
      setNotice(result.error.message)
    }
  }

  const startProfileMusicRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setNotice('Запись аудио не поддерживается этим браузером. Выбери готовую запись из файлов.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : ''
      const recorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream)
      const chunks: BlobPart[] = []
      recorder.ondataavailable = event => { if (event.data.size > 0) chunks.push(event.data) }
      recorder.onstop = () => {
        const recordedType = recorder.mimeType?.split(';')[0] || 'audio/webm'
        const extension = recordedType === 'audio/mp4' ? 'm4a' : recordedType === 'audio/ogg' ? 'ogg' : 'webm'
        const blob = new Blob(chunks, { type: recordedType })
        const file = new File([blob], 'vibe-recording-' + Date.now() + '.' + extension, { type: recordedType })
        setMusicFile(file)
        stream.getTracks().forEach(track => track.stop())
        setRecordingMusic(false)
        setNotice('Запись готова. Нажми «Сохранить профиль», чтобы добавить её на страницу.')
      }
      musicRecorderRef.current = recorder
      recorder.start()
      setRecordingMusic(true)
      setNotice('Идёт запись. Нажми «Остановить», когда закончишь.')
    } catch {
      setNotice('Не удалось включить микрофон. Разреши доступ к микрофону в браузере.')
    }
  }

  const stopProfileMusicRecording = () => {
    if (musicRecorderRef.current && musicRecorderRef.current.state !== 'inactive') musicRecorderRef.current.stop()
  }

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase || !session || busy) return
    if (!editName.trim() || !editUsername.trim()) { setNotice('Укажи имя и имя пользователя.'); return }
    const birthYear = editBirthYear.trim() ? Number(editBirthYear) : null
    const currentYear = new Date().getFullYear()
    if (birthYear !== null && (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > currentYear)) { setNotice('Проверь год рождения.'); return }
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(editUsername.trim())) { setNotice('Имя пользователя: 3–24 символа, только латинские буквы, цифры и _.'); return }
    if (coverFile && (!coverFile.type.startsWith('image/') || coverFile.size > MAX_IMAGE_UPLOAD_BYTES)) { setNotice('Обложка: выбери фото до 25 МБ.'); return }
    if (avatarFile && (!avatarFile.type.startsWith('image/') || avatarFile.size > MAX_IMAGE_UPLOAD_BYTES)) { setNotice('Аватар: выбери фото до 25 МБ.'); return }
    const audioTypes = ['audio/mpeg','audio/mp4','audio/aac','audio/wav','audio/ogg','audio/webm','audio/x-m4a']
    if (musicFile && (!audioTypes.includes(musicFile.type) || musicFile.size > 20 * 1024 * 1024)) { setNotice('Музыка: MP3, M4A, AAC, WAV, OGG или WEBM до 20 МБ.'); return }
    setBusy(true)
    setNotice('')
    try {
      const uploadProfileMedia = async (file: File, folder: string) => {
        const prepared = await prepareImageForUpload(file)
        const extension = prepared.name.split('.').pop()?.toLowerCase() || 'jpg'
        const path = session.user.id + '/' + folder + '/' + crypto.randomUUID() + '.' + extension
        const upload = await supabase!.storage.from('vibe-media').upload(path, prepared, { upsert: false, contentType: prepared.type })
        if (upload.error) throw new Error(upload.error.message)
        return supabase!.storage.from('vibe-media').getPublicUrl(path).data.publicUrl
      }
      const uploadProfileAudio = async (file: File) => {
        const extension = file.name.split('.').pop()?.toLowerCase() || 'audio'
        const path = session.user.id + '/music/' + crypto.randomUUID() + '.' + extension
        const { error } = await supabase!.storage.from('vibe-media').upload(path, file, { upsert: false, contentType: file.type || 'application/octet-stream' })
        if (error) throw new Error(error.message)
        return supabase!.storage.from('vibe-media').getPublicUrl(path).data.publicUrl
      }
      let avatarUrl = profile?.avatar_url || null
      let coverUrl = clearCover ? null : profile?.profile_cover_url || null
      let musicUrl = profile?.profile_music_url || null
      if (coverFile) coverUrl = await uploadProfileMedia(coverFile, 'covers')
      if (avatarFile) avatarUrl = await uploadProfileMedia(avatarFile, 'avatars')
      if (musicFile) musicUrl = await uploadProfileAudio(musicFile)
      const { data, error } = await supabase.from('profiles').update({
        display_name: editName.trim(),
        username: editUsername.trim().toLowerCase(),
        city: editCity.trim() || null,
        bio: editBio.trim() || null,
        interests: editInterests.split(',').map(item => item.trim()).filter(Boolean).slice(0, 12),
        birth_year: birthYear,
        school: editSchool.trim() || null,
        hobbies: editHobbies.split(',').map(item => item.trim()).filter(Boolean).slice(0, 20),
        personality: editPersonality.trim().slice(0, 300) || null,
        favorite_movies: editMovies.split(',').map(item => item.trim()).filter(Boolean).slice(0, 20),
        playlist: editPlaylist.split('\n').map(line => line.trim()).filter(Boolean).slice(0, 30).map(line => { const parts = line.split('—'); return { title: parts[0].trim().slice(0,100), artist: (parts.slice(1).join('—').trim() || 'Исполнитель не указан').slice(0,100) } }),
        profile_theme: editProfileTheme,
        profile_cover_url: coverUrl,
        profile_accent: editProfileAccent,
        profile_status: editProfileStatus.trim().slice(0,80) || null,
        style_tags: editStyleTags.split(',').map(item => item.trim()).filter(Boolean).slice(0,10),
        profile_pet: editProfilePet.trim().slice(0,40) || null,
        profile_music_now: editProfileMusicNow.trim().slice(0,140) || null,
        profile_music_url: musicUrl,
        profile_layout: editProfileLayout,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString()
      }).eq('id', session.user.id).select('*').single()
      if (error) throw error
      setProfile(data as Profile)
      setAvatarFile(null)
      setCoverFile(null)
      setClearCover(false)
      setMusicFile(null)
      setProfileOpen(false)
      const { error: privateError } = await supabase.from('profile_private').upsert({ user_id: session.user.id, phone: editPhone.trim() || null, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
      setNotice(privateError ? 'Профиль сохранён. Не удалось обновить приватный номер: ' + privateError.message : 'Профиль сохранён.')
    } catch (error) {
      setNotice('Не удалось сохранить профиль: ' + (error instanceof Error ? error.message : 'неизвестная ошибка'))
    } finally {
      setBusy(false)
    }
  }

  const openDatingProfile = () => {
    if (!session?.user) { openAuth('login'); return }
    setEditName(profile?.display_name || '')
    setEditCity(profile?.city || '')
    setEditBio(profile?.bio || '')
    setDatingMediaDraft(profile?.dating_media || [])
    setDatingMediaFiles([])
    setDatingProfileOpen(true)
  }

  const saveDatingProfile = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase || !session || busy) return
    if (!editName.trim() || !editCity.trim()) { setNotice('Укажи имя и город, чтобы создать анкету.'); return }
    if (datingMediaDraft.length + datingMediaFiles.length > 6) { setNotice('Можно добавить не больше 6 фото и видео.'); return }
    const allowed = ['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime']
    for (const file of datingMediaFiles) {
      const isVideo = file.type.startsWith('video/')
      if (!allowed.includes(file.type) || file.size > (isVideo ? 50 : 12) * 1024 * 1024) { setNotice('Фото — до 12 МБ (JPG, PNG, WEBP, GIF), видео — до 50 МБ (MP4, WEBM, MOV).'); return }
    }
    setBusy(true); setNotice('')
    const media = [...datingMediaDraft]
    for (const file of datingMediaFiles) {
      const extension = file.name.split('.').pop()?.toLowerCase() || (file.type.startsWith('video/') ? 'mp4' : 'jpg')
      const path = session.user.id + '/dating/' + crypto.randomUUID() + '.' + extension
      const upload = await supabase.storage.from('vibe-media').upload(path, file, { upsert: false, contentType: file.type })
      if (upload.error) { setNotice('Не удалось загрузить ' + file.name + ': ' + upload.error.message); setBusy(false); return }
      media.push({ url: supabase.storage.from('vibe-media').getPublicUrl(path).data.publicUrl, type: file.type.startsWith('video/') ? 'video' : 'image' })
    }
    const { data, error } = await supabase.from('profiles').update({ display_name: editName.trim(), city: editCity.trim(), bio: editBio.trim().slice(0, 500) || null, dating_media: media, updated_at: new Date().toISOString() }).eq('id', session.user.id).select('*').single()
    if (error) setNotice('Не удалось сохранить анкету: ' + error.message)
    else { setProfile(data as Profile); setDatingMediaDraft(media); setDatingMediaFiles([]); setDatingProfileOpen(false); setNotice('Анкета сохранена. Теперь можешь включить её показ в знакомствах.'); void loadPeople() }
    setBusy(false)
  }

  const signOut = async () => { const { error } = await supabase?.auth.signOut() || { error: null }; if (error) { setNotice('Не удалось выйти: ' + error.message); return } setSession(null); setProfile(null); setPosts(demoPosts); setLikedPostIds([]); setSavedPostIds([]); setSavedPosts([]); setFollowingIds([]); setPeople([]); setMatchedPeople([]); setBlockedPeople([]); setConversations([]); setMessages([]); setActiveConversation(null); setNotifications([]); setUnreadCount(0); setWalletBalance(null); setCoinTransactions([]); setActiveGroup(null); setGroupPosts([]); setActiveTab('feed'); setNotice('Ты вышел из аккаунта.') }
  const openAuth = (mode: 'login' | 'signup' = 'signup') => { setAuthMode(mode); setAuthOpen(true); setNotice('') }
  const visibleFeedPosts = posts.filter(post => feedFilter === 'mine' ? post.user_id === session?.user?.id : feedFilter === 'following' ? Boolean(post.user_id && followingIds.includes(post.user_id)) : true)
  const visiblePeople = people.filter(person => (peopleMode !== 'dating' || person.dating_enabled) && (person.display_name + ' ' + person.username + ' ' + (person.city || '')).toLowerCase().includes(searchQuery.trim().toLowerCase()))

  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#"><span className="brand-mark">v</span><span>vibe<span className="brand-dot">.</span></span></a>
      <nav className="top-section-nav" aria-label="Основные разделы"><button className={activeTab === 'feed' ? 'active' : ''} onClick={() => setActiveTab('feed')}>Лента</button><button className={activeTab === 'messages' ? 'active' : ''} onClick={() => {setActiveTab('messages');void loadConversations()}}>Чаты</button><button className={activeTab === 'groups' ? 'active' : ''} onClick={() => {setActiveTab('groups');void loadGroups()}}>Сообщества</button><button className={activeTab === 'games' ? 'active' : ''} onClick={() => setActiveTab('games')}>Игры</button><button className={activeTab === 'music' ? 'active' : ''} onClick={() => setActiveTab('music')}>Музыка</button><button className={activeTab === 'people' ? 'active' : ''} onClick={() => {setPeopleMode('dating');setActiveTab('people');void loadPeople()}}>Знакомства</button></nav>
      <div className="search-box"><Search size={17}/><input value={searchQuery} aria-label="Поиск людей по имени, имени пользователя или городу" onChange={e => { setSearchQuery(e.target.value); if (activeTab !== 'people') { setActiveTab('people'); void loadPeople() } }} onFocus={() => { if (activeTab !== 'people') { setActiveTab('people'); void loadPeople() } }} placeholder="Поиск людей"/></div>
      <div className="top-actions"><button className="icon-button" aria-label="Настройки" title="Настройки" onClick={() => setActiveTab('settings')}><Settings size={19}/></button><button className="icon-button notification-button" aria-label="Уведомления" onClick={() => void openNotifications()}><Bell size={19}/>{unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? '9+' : unreadCount}</span>}</button>{session ? <button className="profile-chip" aria-label="Открыть мой профиль" onClick={() => setActiveTab('profile')}><span className="avatar tiny">{profile?.avatar_url ? <img src={profile.avatar_url} alt="Аватар"/> : initials(profile?.display_name || session.user.email)}</span><span>Мой профиль</span></button> : <><button className="login-button" onClick={() => openAuth('login')}>Войти</button><button className="register-button" onClick={() => openAuth('signup')}>Регистрация</button></>}</div>
    </header>
    <main className="layout">
      <aside className="sidebar left-sidebar"><div className="side-profile"><div className="avatar big">{profile?.avatar_url ? <img src={profile.avatar_url} alt="Аватар"/> : initials(profile?.display_name || 'V')}</div><div><strong>{profile?.display_name || (session ? session.user.email : 'Твоя страница')}</strong><span>{profile?.city || 'Создай свой профиль'}</span></div></div>
        <nav className="nav-list"><a className={activeTab === 'feed' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('feed')}><Activity size={19}/>Главная</a><a className={activeTab === 'groups' ? 'nav-item active' : 'nav-item'} onClick={() => {setActiveTab('groups');void loadGroups()}}><Users size={19}/>Сообщества</a><a className={activeTab === 'games' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('games')}><Gamepad2 size={19}/>Игры</a><a className={activeTab === 'music' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('music')}><Music2 size={19}/>Музыка</a><a className={activeTab === 'people' ? 'nav-item active' : 'nav-item'} onClick={() => { setPeopleMode('dating'); setActiveTab('people'); void loadPeople() }}><Heart size={19}/>Знакомства</a><a className={activeTab === 'messages' ? 'nav-item active' : 'nav-item'} onClick={() => { setActiveTab('messages'); void loadConversations() }}><MessageCircle size={19}/>Чаты</a><a className={activeTab === 'profile' ? 'nav-item active' : 'nav-item'} onClick={() => session ? setActiveTab('profile') : openAuth('signup')}><UserRound size={19}/>Профиль</a></nav>

      </aside>
      <section className="feed-column">{!isSupabaseConfigured && <div className="setup-notice"><span className="status-dot"/>Предварительный просмотр · подключение базы данных ещё не настроено</div>}
        {activeTab === 'friends' && <section className="tab-panel profile-friends-page">
          <button className="back-link" onClick={() => setActiveTab('profile')}>← Мой профиль</button>
          <div className="feed-heading"><div><span className="eyebrow">VIBE CIRCLE</span><h2>Друзья</h2><p>Люди, с которыми у вас взаимная подписка.</p></div><button className="outline-button" onClick={() => {setPeopleMode('people');setActiveTab('people');void loadPeople()}}>Найти людей</button></div>
          <div className="profile-friends-list">{friends.map(friend => <article className="profile-friend-card card" key={friend.id}>
            <span className="avatar">{friend.avatar_url ? <img src={friend.avatar_url} alt=""/> : initials(friend.display_name)}</span>
            <div><strong>{friend.display_name}</strong><small>@{friend.username}{friend.city ? ' · ' + friend.city : ''}</small></div>
            <button className="outline-button" onClick={() => void startConversation(friend.id)}>Написать</button>
          </article>)}</div>
          {friends.length === 0 && <div className="empty-state card"><h3>Пока нет друзей</h3><p>Друзья появятся здесь, когда вы подпишетесь друг на друга.</p><button className="publish-button" onClick={() => {setPeopleMode('people');setActiveTab('people');void loadPeople()}}>Найти людей</button></div>}
        </section>}
        {activeTab === 'saved' && <section className="tab-panel saved-posts-page">
          <button className="back-link" onClick={() => setActiveTab('settings')}>← Настройки</button>
          <div className="feed-heading"><div><span className="eyebrow">VIBE COLLECTION</span><h2>Сохранённое</h2><p>Публикации, которые ты отметил закладкой.</p></div></div>
          <div className="saved-posts-list">{savedPosts.map(post => <article className="post card saved-post-card" key={post.id}>
            <div className="post-head"><div className="avatar">{post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} alt=""/> : initials(post.profiles?.display_name)}</div><div className="post-author"><strong>{post.profiles?.display_name || 'Пользователь'}</strong><span>@{post.profiles?.username || 'user'} · {timeAgo(post.created_at)}</span></div><button className="ig-save-post active" onClick={async () => {await toggleSavedPost(post.id);await loadSavedPosts()}} aria-label="Убрать из сохранённого"><Bookmark size={18} fill="currentColor"/></button></div>
            <p className="post-content">{post.content}</p>{post.image_url && <img className="post-image" src={post.image_url} alt="Публикация" loading="lazy"/>}
          </article>)}</div>
          {savedPosts.length === 0 && <div className="empty-state card"><h3>Пока ничего нет</h3><p>Нажимай на значок закладки у публикаций, чтобы сохранить их здесь.</p><button className="publish-button" onClick={() => setActiveTab('feed')}>Открыть ленту</button></div>}
        </section>}
        {activeTab === 'settings' && <section className="tab-panel vibe-settings-page">
          <div className="settings-page-heading"><h1>Настройки</h1><p>Аккаунт и управление VIBE</p></div>
          <div className="settings-account-card">
            <div className="avatar">{profile?.avatar_url ? <img src={profile.avatar_url} alt="Аватар"/> : initials(profile?.display_name || 'V')}</div>
            <div><strong>{profile?.display_name || 'Гость'}</strong><span>@{profile?.username || 'не авторизован'}</span></div>
            <button className="settings-account-edit" onClick={() => {if(session)setProfileOpen(true);else openAuth('login')}}>Изменить</button>
          </div>
          <div className="settings-group">
            <div className="settings-section-label">АККАУНТ</div>
            <button className="settings-row" onClick={() => {if(session)setProfileOpen(true);else openAuth('login')}}><span className="settings-row-icon"><UserRound size={18}/></span><span><strong>Личные данные</strong><small>Имя, фото, описание и интересы</small></span><b>›</b></button>
            <button className="settings-row" onClick={() => setActiveTab('profile')}><span className="settings-row-icon"><Pencil size={18}/></span><span><strong>Моя страница</strong><small>Оформление и публикации</small></span><b>›</b></button>
          </div>
          <div className="settings-group">
            <div className="settings-section-label">ПРЕДПОЧТЕНИЯ</div>
            <button className="settings-row" onClick={() => void openNotifications()}><span className="settings-row-icon"><Bell size={18}/></span><span><strong>Уведомления</strong><small>Активность и сообщения</small></span><b>›</b></button>
            <button className="settings-row" onClick={() => {setPeopleMode('people');setActiveTab('people');void loadPeople()}}><span className="settings-row-icon"><Ban size={18}/></span><span><strong>Заблокированные</strong><small>Управление списком</small></span><b>›</b></button>
            <button className="settings-row" onClick={() => void loadSavedPosts()}><span className="settings-row-icon"><Bookmark size={18}/></span><span><strong>Сохранённое</strong><small>Твои закладки</small></span><b>›</b></button>
          </div>
          <div className="settings-group">
            <div className="settings-section-label">VIBE</div>
            <button className="settings-row" onClick={() => {setActiveTab('store');setStoreCategory('all');void loadStore();void loadWallet()}}><span className="settings-row-icon"><ShoppingBag size={18}/></span><span><strong>Магазин VIBE</strong><small>Питомцы, подарки и оформление</small></span><b>›</b></button>
          </div>
          {session && <button className="settings-signout" onClick={() => void signOut()}>Выйти из аккаунта</button>}
        </section>}{activeTab === 'profile' && <section className="tab-panel instagram-profile"><div className={'profile-page card profile-layout-' + (profile?.profile_layout || 'classic')}><div className={'profile-cover cover-theme-' + (profile?.profile_theme || 'aurora')} style={profile?.profile_cover_url ? {backgroundImage: 'linear-gradient(180deg,#10142600,#10142655),url(' + profile.profile_cover_url + ')'} : undefined}/><div className="profile-page-main" style={{'--profile-accent': profile?.profile_accent || '#8B72FF'} as React.CSSProperties}><div className="instagram-profile-top"><div className="avatar profile-avatar">{profile?.avatar_url ? <img src={profile.avatar_url} alt="Аватар"/> : initials(profile?.display_name || 'V')}</div><div className="profile-page-actions"><button className="outline-button" onClick={() => setActiveTab('feed')}><ImagePlus size={14}/> Опубликовать фото</button><button className="outline-button" onClick={() => setProfileOpen(true)}><Pencil size={14}/> Редактировать профиль</button></div></div><h2>{profile?.display_name || 'Твоя страница'}</h2><span className="profile-username">@{profile?.username || 'username'}{profile?.city ? ' · ' + profile.city : ''}</span><div className="profile-social-highlights"><button className="profile-highlight-friends" onClick={() => {setActiveTab('friends');void loadFriends()}}><span className="profile-highlight-icon"><Users size={18}/></span><span><strong>Друзья</strong><small>Найди людей на своей волне</small></span><span className="profile-highlight-arrow">›</span></button><div className="profile-highlight-hobbies"><span className="profile-highlight-icon">✦</span><span><strong>Увлечения</strong><small>{[...new Set([...(profile?.hobbies || []), ...(profile?.interests || [])])].length ? [...new Set([...(profile?.hobbies || []), ...(profile?.interests || [])])].slice(0,4).join(' · ') : 'Пока пусто'}</small></span></div></div>{(profile?.bio || profile?.birth_year) && <div className="instagram-profile-bio">{profile?.bio}{profile?.birth_year && <span>{new Date().getFullYear()-profile.birth_year} лет</span>}</div>}{(profile?.school || (profile?.hobbies || []).length > 0) && <div className="vibe-profile-education">{profile?.school && <span>🎓 {profile.school}</span>}{(profile?.hobbies || []).map(hobby=><span key={hobby}>✦ {hobby}</span>)}</div>}{profile?.profile_status && <div className="vibe-profile-status">{profile.profile_status}</div>}{(profile?.interests || []).length > 0 && <div className="profile-interest-list">{profile!.interests!.map(interest => <span className="profile-interest-chip" key={interest}>{interest}</span>)}</div>}{(profile?.profile_music_now || profile?.profile_pet || (profile?.style_tags || []).length > 0) && <div className="instagram-profile-extras">{profile?.profile_music_now && <div className="vibe-profile-now-playing"><span>♫</span><div><small>СЕЙЧАС СЛУШАЮ</small><strong>{profile.profile_music_now}</strong></div></div>}{profile?.profile_music_url && <audio className="profile-page-audio" controls preload="metadata" src={profile.profile_music_url}/>}{profile?.profile_pet && <div className="vibe-profile-pet"><span>🐾</span><div><small>МОЙ ПИТОМЕЦ</small><strong>{profile.profile_pet}</strong></div></div>}{(profile?.style_tags || []).length > 0 && <div className="vibe-style-tags">{profile!.style_tags!.map(tag => <span key={tag}>{tag}</span>)}</div>}</div>}</div><div className="instagram-profile-tabs"><button className={profileContentView === 'grid' ? 'active' : ''} onClick={() => setProfileContentView('grid')}>▦ ПУБЛИКАЦИИ</button><button className={profileContentView === 'posts' ? 'active' : ''} onClick={() => setProfileContentView('posts')}>☷ СПИСОК</button></div>{profileContentView === 'grid' ? <div className="profile-photo-grid">{posts.filter(post => post.user_id === session?.user?.id).map(post => <button className="profile-grid-tile" key={post.id} onClick={() => setProfileContentView('posts')} aria-label="Открыть публикацию">{post.image_url ? <img src={post.image_url} alt="Фото из публикации" loading="lazy" decoding="async"/> : <span>{post.content}</span>}<i>♡</i></button>)}</div> : <div className="instagram-profile-posts">{posts.filter(post => post.user_id === session?.user?.id).map(post => <article className="post card" id={'post-' + post.id} key={post.id}><p className="post-content">{post.content}</p>{post.image_url && <img className="post-image" src={post.image_url} alt="Изображение публикации" loading="lazy" decoding="async"/>}<span className="profile-post-date">{timeAgo(post.created_at)}</span></article>)}</div>}{posts.filter(post => post.user_id === session?.user?.id).length === 0 && <div className="empty-state card profile-empty-state">Здесь будут твои публикации. Поделись первым моментом в ленте.</div>}</div><section className="profile-control-center card"><div className="profile-control-heading"><div><span className="eyebrow">ТВОЁ ПРОСТРАНСТВО</span><h3>Настроить мой VIBE</h3><p>Оформление страницы, личные данные и все твои возможности — в одном месте.</p></div><button className="publish-button" onClick={() => setProfileOpen(true)}><Pencil size={15}/> Настроить профиль</button></div><div className="profile-control-grid"><button onClick={() => setProfileOpen(true)}><span className="profile-control-icon">✦</span><strong>Оформление страницы</strong><small>Обложка, фон, тема, цвета и расположение блоков</small></button><button onClick={() => {setProfileOpen(true);setNotice('В редакторе профиля можно изменить имя, фото, интересы, музыку и другие детали.') }}><span className="profile-control-icon">☺</span><strong>Личные данные</strong><small>Аватар, имя, город, описание и интересы</small></button><button onClick={() => {setActiveTab('stories');void loadStories()}}><span className="profile-control-icon">◎</span><strong>Мои истории</strong><small>Создавай и смотри истории на 24 часа</small></button><button onClick={() => {setActiveTab('pets');void loadWallet()}}><span className="profile-control-icon">🐾</span><strong>Мои питомцы</strong><small>Уход, внешний вид и домики</small></button><button onClick={() => {setActiveTab('store');setStoreCategory('pet');void loadStore();void loadWallet()}}><span className="profile-control-icon">🛍</span><strong>Магазин VIBE</strong><small>Питомцы, подарки и предметы</small></button><button onClick={() => {setPeopleMode('dating');setActiveTab('people');void loadPeople()}}><span className="profile-control-icon">♡</span><strong>Анкета знакомств</strong><small>Фото, видео, город и описание анкеты</small></button></div></section></section>}{activeTab === 'people' && <section className="tab-panel"><div className="feed-heading"><div><span className="eyebrow">ЗНАКОМЬСЯ</span><h2>{peopleMode === 'dating' ? 'Знакомства VIBE' : peopleMode === 'matches' ? 'Взаимная симпатия' : 'Люди VIBE'}</h2></div></div><div className="people-mode-switch"><button className={peopleMode === 'people' ? 'active' : ''} onClick={() => setPeopleMode('people')}>Люди</button><button className={peopleMode === 'dating' ? 'active' : ''} onClick={() => { setPeopleMode('dating'); if (!datingEnabled) setNotice('Включи режим знакомств, чтобы твой профиль появился в рекомендациях.') }}>Знакомства</button><button className={peopleMode === 'matches' ? 'active' : ''} onClick={() => { setPeopleMode('matches'); void loadMatches() }}>💜 Совпадения</button></div>{peopleMode === 'dating' && <div className="dating-profile-builder card"><div><span className="eyebrow">ТВОЯ АНКЕТА</span><strong>{profile?.dating_media?.length ? 'Твоя история уже здесь' : 'Расскажи о себе — найди своих людей'}</strong><small>Добавь имя, город, пару слов о себе и фото или видео. Город будет частью анкеты, а не фильтром поиска.</small></div><button className="dating-search-button" onClick={openDatingProfile}><Pencil size={15}/> {profile?.city ? 'Редактировать анкету' : 'Создать анкету'}</button><button className="outline-button" onClick={() => { void loadPeople(); setNotice('Список анкет обновлён.') }}><RotateCcw size={14}/> Обновить</button></div>}{peopleMode === 'dating' && <div className="dating-optin card"><div><strong>Показывать мой профиль в знакомствах</strong><span>Только для пользователей 18+. Перед включением нужно подтвердить совершеннолетие; режим можно выключить в любой момент.</span></div><button className="outline-button" onClick={() => void toggleDating()}>{datingEnabled ? 'Выключить' : 'Включить'}</button></div>}{peopleMode !== 'matches' && <div className="people-list">{visiblePeople.map(person => <article onTouchStart={e=>{(e.currentTarget as HTMLElement).dataset.swipeX=String(e.touches[0]?.clientX||0)}} onTouchEnd={e=>{const start=Number((e.currentTarget as HTMLElement).dataset.swipeX||0);const delta=(e.changedTouches[0]?.clientX||start)-start;if(peopleMode==='dating'&&Math.abs(delta)>85)void swipeProfile(person.id,delta>0)}} className={peopleMode === 'dating' ? 'person-card dating-profile-card card swipe-enabled' : 'person-card card'} key={person.id}>{peopleMode === 'dating' && person.dating_media && person.dating_media.length > 0 && <div className="dating-card-gallery">{person.dating_media.slice(0,3).map((media,index) => media.type === 'video' ? <video key={media.url} src={media.url} controls playsInline preload="metadata" aria-label={'Видео анкеты ' + (index + 1)}/> : <img key={media.url} src={media.url} alt={'Фото анкеты ' + (index + 1)} loading="lazy" decoding="async"/>)}</div>}<div className="avatar">{person.avatar_url ? <img src={person.avatar_url} alt={"Аватар " + person.display_name} loading="lazy" decoding="async"/> : initials(person.display_name)}</div><div className="person-info"><strong>{person.display_name}{peopleMode === 'dating' && person.birth_year ? ' · ' + (new Date().getFullYear()-person.birth_year) : ''}</strong><span>@{person.username}{person.city ? ' · ' + person.city : ''}</span>{person.bio && <p>{person.bio}</p>}{peopleMode === 'dating' && (person.interests || person.hobbies || []).length > 0 && <div className="dating-interest-tags">{[...(person.interests || []),...(person.hobbies || [])].slice(0,5).map((interest,index)=><span key={index}>{interest}</span>)}</div>}</div><div className="person-buttons">{peopleMode === 'dating' ? <><button className="outline-button dating-like" onClick={() => void swipeProfile(person.id, true)}><Heart size={13}/> Нравится</button><button className="message-user-button" onClick={() => void swipeProfile(person.id, false)}>Пропустить</button></> : <><button className="outline-button" onClick={() => void toggleFollow(person.id)}>{followingIds.includes(person.id) ? 'Вы подписаны' : 'Подписаться'}</button><button className="message-user-button" onClick={() => void startConversation(person.id)}><MessageCircle size={14}/> Написать</button></>}<button className="safety-action" onClick={() => void reportUser(person.id)}><Flag size={13}/> Пожаловаться</button><button className="safety-action" onClick={() => void blockUser(person.id)}><Ban size={13}/> Заблокировать</button></div></article>)}</div>}{peopleMode === 'people' && blockedPeople.length > 0 && <section className="blocked-users card"><h3>Заблокированные</h3>{blockedPeople.map(person => <div className="blocked-user-row" key={person.id}><span>{person.display_name} <small>@{person.username}</small></span><button className="outline-button" onClick={() => void unblockUser(person.id)}>Разблокировать</button></div>)}</section>}{peopleMode === 'matches' && <div className="people-list">{matchedPeople.map(person => <article className="person-card card" key={person.id}><div className="avatar">{person.avatar_url ? <img src={person.avatar_url} alt="Аватар"/> : initials(person.display_name)}</div><div className="person-info"><strong>{person.display_name}</strong><span>@{person.username}{person.city ? ' · ' + person.city : ''}</span>{person.bio && <p>{person.bio}</p>}</div><div className="person-buttons"><button className="outline-button dating-like" onClick={() => void startConversation(person.id)}><MessageCircle size={14}/> Написать</button></div></article>)}</div>}{peopleMode === 'matches' && matchedPeople.length === 0 && <div className="empty-state card">Пока нет совпадений. Когда вы оба поставите лайк, человек появится здесь.</div>}{peopleMode !== 'matches' && visiblePeople.length === 0 && <div className="empty-state card">{searchQuery.trim() ? 'По твоему запросу никого не найдено. Попробуй изменить поиск.' : peopleMode === 'dating' ? 'Пока нет доступных анкет. Пригласи друзей включить знакомства.' : 'Пока здесь никого нет. Пригласи друзей в VIBE.'}</div>}</section>}
        {activeTab === 'pets' && <PetSection userId={session?.user?.id || null} onNotice={setNotice} onWalletRefresh={() => { void loadWallet() }}/>}
        {activeTab === 'store' && <section className="tab-panel store-panel">
          <div className="store-showcase-hero"><div className="store-showcase-copy"><span className="eyebrow">VIBE STORE · ТВОЙ СТИЛЬ</span><h1>Открой свою<br/><em>VIBE-вселенную</em></h1><p>Подарки друзьям, питомцы и детали, которые делают профиль твоим.</p><div className="store-hero-tags"><span>🎁 Подарки</span><span>🐾 Питомцы</span><span>✨ Стиль</span></div></div><div className="store-hero-art"><span className="store-orbit store-orbit-one"></span><span className="store-orbit store-orbit-two"></span><span className="store-hero-gift">🎁</span><span className="store-hero-spark store-spark-one">✦</span><span className="store-hero-spark store-spark-two">✧</span></div><div className="store-wallet"><Coins size={18}/><span>ТВОЙ БАЛАНС</span><strong>{session ? (walletBalance === null ? '…' : walletBalance.toLocaleString('ru-RU')) : 'Войди'}</strong><small>VIBE COINS</small></div></div>
          <div className="store-grand-hero"><div className="store-grand-copy"><span className="eyebrow">✦ VIBE UNIVERSE · STORE</span><h2>Твоя маленькая<br/><em>вселенная чудес</em></h2><p>Заводи милых друзей, обустраивай их мир и собирай редкие вещи.</p><div className="store-grand-actions"><button className="publish-button" onClick={()=>{setStoreCategory('pet');setActiveTab('store')}}>Выбрать питомца <span>↗</span></button><span className="store-grand-count">{storeItems.length} предметов в каталоге</span></div></div><div className="store-grand-art"><span className="store-orbit orbit-a">✦</span><span className="store-orbit orbit-b">✧</span><span className="store-hero-pet">🐱</span><span className="store-hero-pet pet-float">🐰</span><span className="store-hero-pet pet-float-two">🦊</span><i>✧</i></div><div className="store-wallet-pill"><span>🪙</span><div><small>ТВОЙ БАЛАНС</small><strong>{walletBalance === null ? '—' : walletBalance.toLocaleString('ru-RU')} COINS</strong></div></div></div><div className="store-section-heading"><div><span className="eyebrow">КАТАЛОГ</span><h2>Открой свою коллекцию</h2><p>Каждая покупка добавляет немного магии в твой VIBE.</p></div><span className="store-catalog-count">{storeItems.length} товаров</span></div>
          <div className="store-departments">
          <button className={storeCategory==='all'?'active':''} onClick={()=>setStoreCategory('all')}><span>▦</span><strong>Всё</strong><small>Весь каталог</small></button><button className={storeCategory==='pet'?'active':''} onClick={()=>setStoreCategory('pet')}><span>🐾</span><strong>Питомцы</strong><small>Животные и аксессуары</small></button><button className={storeCategory==='food'?'active':''} onClick={()=>setStoreCategory('food')}><span>🥣</span><strong>Еда</strong><small>Вкусняшки для друзей</small></button><button className={storeCategory==='gift'?'active':''} onClick={()=>setStoreCategory('gift')}><span>🎁</span><strong>Подарки</strong><small>Отправляй друзьям</small></button><button className={storeCategory==='style'?'active':''} onClick={()=>setStoreCategory('style')}><span>✨</span><strong>Оформление</strong><small>Стиль твоего аккаунта</small></button><button className={storeCategory==='coins'?'active':''} onClick={()=>setStoreCategory('coins')}><span>🪙</span><strong>VIBE Coins</strong><small>Пополнение баланса</small></button></div>{storeCategory === 'coins' && <section className="coin-topup-panel card"><span className="eyebrow">VIBE WALLET</span><h3>Пополнение VIBE Coins</h3><p>Монеты понадобятся для подарков, питомцев и оформления профиля.</p><div className="coin-package-grid">{[{amount:100,label:'Старт'},{amount:500,label:'Популярный'},{amount:1200,label:'Выгодный'},{amount:3000,label:'Большой'}].map(pack=><article className="coin-package" key={pack.amount}><span>🪙</span><strong>{pack.amount.toLocaleString('ru-RU')}</strong><small>VIBE COINS</small><b>{pack.label}</b><button disabled>Скоро</button><em>Оплата ещё не подключена</em></article>)}</div><p className="store-footnote">Реальное пополнение появится после подключения платёжного провайдера и серверной проверки платежей. Сейчас кнопки покупки отключены.</p></section>}<div className="store-grid">{storeItems.filter(item => storeCategory === 'all' || (storeCategory === 'coins' ? false : item.category === storeCategory)).map(item => <article className={"store-item card store-product-card store-product-"+item.category+" store-rarity-"+item.rarity} key={item.id}><div className={"store-item-art " + (item.id === "gift_ars_cola" ? "store-item-art-rc" : "")}><span className="store-product-glow"></span>{item.id === "gift_ars_cola" ? <img className="store-gift-image" src="./gifts/rc-cola-glass.svg" alt="Стеклянная бутылка RC Cola"/> : <span className="store-product-emoji">{item.icon_emoji}</span>}<small>{item.rarity === 'legendary' ? '✦ ЛЕГЕНДАРНЫЙ' : item.rarity === 'epic' ? '✦ ЭПИЧЕСКИЙ' : item.rarity === 'rare' ? '✧ РЕДКИЙ' : 'ОБЫЧНЫЙ'}</small><span className="store-product-category">{item.category==='gift'?'ПОДАРОК':item.category==='pet'?'ПИТОМЕЦ':item.category==='food'?'КОРМ':'ОФОРМЛЕНИЕ'}</span></div><div className="store-item-info"><strong>{item.name}</strong><p>{item.description}</p><div className="store-item-bottom"><span className="store-product-price"><Coins size={15}/>{item.price_coins}<small>COINS</small></span>{item.category === 'gift' ? <button className="outline-button" disabled={busy || !session || walletBalance === null || walletBalance < item.price_coins} onClick={() => void sendGift(item)} title={!session ? 'Войди, чтобы отправить подарок' : walletBalance !== null && walletBalance < item.price_coins ? 'Недостаточно VIBE COINS' : 'Отправить подарок'}><Send size={14}/> Подарить</button> : item.category === 'food' ? <button className="outline-button store-buy-button" disabled={busy || !session || walletBalance === null || walletBalance < item.price_coins} onClick={() => void buyPetFood(item)}><ShoppingBag size={14}/> Купить корм</button> : item.category === 'pet' ? <button className="outline-button" onClick={() => setActiveTab('pets')}>Выбрать питомца</button> : <button className="outline-button" disabled title="Этот раздел появится после подключения функций покупки">Скоро</button>}</div></div></article>)}</div>{storeItems.length === 0 && storeCategory !== 'coins' && <div className="empty-state card">Каталог загружается или пока пуст. Обнови раздел чуть позже.</div>}{storeCategory !== 'pet' && receivedGifts.length > 0 && <section className="wallet-history card"><div className="wallet-history-heading"><div><span className="eyebrow">ТЕБЕ ПРИСЛАЛИ</span><h3>Мои подарки 🎁</h3></div></div><div className="wallet-transaction-list">{receivedGifts.map(gift => { const item = storeItems.find(row => row.id === gift.gift_item_id); return <div className="wallet-transaction" key={gift.id}><div><strong>{item?.icon_emoji || '🎁'} {item?.name || 'Подарок'} — от {gift.sender_name}</strong><span>{gift.message || 'Без сообщения'} · {timeAgo(gift.created_at)}</span></div></div> })}</div></section>}<section className="wallet-history card"><div className="wallet-history-heading"><div><span className="eyebrow">ТВОЙ СЧЁТ</span><h3>История VIBE COINS</h3></div><strong><Coins size={16}/>{walletBalance === null ? '—' : walletBalance.toLocaleString('ru-RU')}</strong></div>{!session ? <p className="store-footnote">Войди в аккаунт, чтобы увидеть свой баланс и операции.</p> : coinTransactions.length === 0 ? <p className="store-footnote">Пока операций нет. Баланс начинается с 0 монет.</p> : <div className="wallet-transaction-list">{coinTransactions.map(tx => <div className="wallet-transaction" key={tx.id}><div><strong>{tx.description}</strong><span>{new Date(tx.created_at).toLocaleString('ru-RU')}</span></div><b className={tx.amount_delta > 0 ? 'positive' : 'negative'}>{tx.amount_delta > 0 ? '+' : ''}{tx.amount_delta.toLocaleString('ru-RU')}</b></div>)}</div>}</section><p className="store-footnote">Отправка подарков списывает монеты на сервере и записывает операцию в историю. Другие покупки подключим отдельно.</p></section>}
        {activeTab === 'groups' && <section className="tab-panel tg-groups-page">{activeGroup ? <><button className="back-link" onClick={() => setActiveGroup(null)}>← Все сообщества</button><div className="group-detail card tg-group-header"><div className="group-icon large"><Users/></div><div className="tg-group-title"><h2>{activeGroup.name}</h2><span>{activeGroup.member_count ?? 0} участников · сообщество VIBE</span></div><div className="group-detail-actions">{activeGroup.owner_id === session?.user?.id ? <button className="safety-action" onClick={() => void deleteGroup()}>Удалить группу</button> : <button className="safety-action" onClick={() => void leaveGroup()}>Покинуть группу</button>}</div><span className="group-game-tag">{({anime:'Аниме',naruto:'Naruto',onepiece:'One Piece',jjk:'Jujutsu Kaisen',demonslayer:'Demon Slayer',aot:'Attack on Titan',bleach:'Bleach',sololeveling:'Solo Leveling',chainsawman:'Chainsaw Man',mha:'My Hero Academia',frieren:'Frieren',animeother:'Другое аниме',music:'Музыка',movies:'Фильмы и сериалы',books:'Книги',art:'Творчество',tech:'Технологии',sport:'Спорт',talk:'Общение',cs2:'CS2',dota2:'Dota 2',valorant:'VALORANT',pubg:'PUBG',minecraft:'Minecraft',fortnite:'Fortnite',gta5:'GTA V',roblox:'Roblox',apex:'Apex Legends',lol:'LoL',overwatch2:'Overwatch 2',r6:'Rainbow Six',rust:'Rust',warthunder:'War Thunder',wot:'World of Tanks',genshin:'Genshin',pubgm:'PUBG Mobile',mlbb:'Mobile Legends',freefire:'Free Fire',brawlstars:'Brawl Stars',codm:'COD Mobile',standoff2:'Standoff 2',clashroyale:'Clash Royale',amongus:'Among Us',fc26:'EA FC 26',efootball:'eFootball',warzone:'Warzone',thefinals:'THE FINALS',marvelrivals:'Marvel Rivals',rocketleague:'Rocket League',dbd:'Dead by Daylight',terraria:'Terraria',stardew:'Stardew Valley',clashofclans:'Clash of Clans',hearthstone:'Hearthstone',tft:'Teamfight Tactics',mobile:'Мобильные игры',other:'Разное'} as Record<string,string>)[activeGroup.game_id || 'other'] || 'Разное'}</span><p>{activeGroup.description || 'Сообщество VIBE'}</p></div><VibeCallRoom roomId={'group-' + activeGroup.id} userId={session?.user?.id || ''} displayName={profile?.display_name || 'Участник'} title={'Голосовая комната · ' + activeGroup.name}/><form className="group-create card tg-group-compose" onSubmit={publishGroupPost}><h3>Сообщение группе</h3><textarea value={groupDraft} onChange={e => setGroupDraft(e.target.value)} placeholder="Поделись мыслью с участниками…" rows={3} maxLength={3000}/><button className="publish-button" disabled={!groupDraft.trim()}>Опубликовать</button></form><div className="groups-list">{groupPosts.map(post => <article className="post card" id={'post-' + post.id} key={post.id}><div className="post-head"><div className="avatar">{post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} alt="Аватар"/> : initials(post.profiles?.display_name)}</div><div className="post-author"><strong>{post.profiles?.display_name || 'Пользователь'}</strong><span>@{post.profiles?.username || 'user'} · {timeAgo(post.created_at)}</span></div></div><p className="post-content">{post.content}</p></article>)}</div>{groupPosts.length === 0 && <div className="empty-state card">Пока нет записей. Начни обсуждение!</div>}</> : <><div className="feed-heading tg-groups-heading"><div><span className="eyebrow">VIBE COMMUNITIES</span><h2>Сообщества</h2><p>Найди людей по интересам и создай своё пространство.</p></div></div><div className="community-hero-banner"><div className="community-hero-copy"><span className="eyebrow">✦ VIBE UNIVERSE</span><h2>Твоя вселенная<br/><em>по интересам</em></h2><p>Находи своих людей. Играй, обсуждай любимые истории, делись музыкой и создавай комьюнити.</p><button type="button" onClick={()=>setGroupGameFilter('all')}>Исследовать сообщества <span>↗</span></button></div><div className="community-hero-art community-hero-photo" aria-hidden="true"><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498.jpg" alt="" loading="lazy"/><span>ANIME · GAMES · FRIENDS</span><i>✦</i></div></div><div className="community-discovery-heading"><span className="eyebrow">DISCOVER VIBE</span><strong>Выбери свой мир</strong><small>Каждая тема — отдельная вселенная людей, событий и общения</small></div><div className="community-world-grid"><button type="button" className="community-world-card world-anime" onClick={()=>setGroupGameFilter('anime')}><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498.jpg" alt="" loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/><span className="world-shade"/><span className="world-copy"><small>АНИМЕ · MANGA</small><strong>Anime World</strong><i>Открой свою историю ↗</i></span><b className="world-glass-icon">⛩</b></button><button type="button" className="community-world-card world-gaming" onClick={()=>setGroupGameFilter('cs2')}><img src="https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1000&q=85" alt="" loading="lazy"/><span className="world-shade"/><span className="world-copy"><small>GAMES · ESPORTS</small><strong>Gaming Zone</strong><i>Собери свою команду ↗</i></span><b className="world-glass-icon">⌁</b></button><button type="button" className="community-world-card world-music" onClick={()=>setGroupGameFilter('music')}><img src="https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=1000&q=85" alt="" loading="lazy"/><span className="world-shade"/><span className="world-copy"><small>MUSIC · VIBES</small><strong>Music Room</strong><i>Поймай свой вайб ↗</i></span><b className="world-glass-icon">♫</b></button><button type="button" className="community-world-card world-cinema" onClick={()=>setGroupGameFilter('movies')}><img src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=85" alt="" loading="lazy"/><span className="world-shade"/><span className="world-copy"><small>MOVIES · SERIES</small><strong>Cinema Club</strong><i>Обсуждай любимое ↗</i></span><b className="world-glass-icon">▶</b></button><button type="button" className="community-world-card world-drama" onClick={()=>setGroupGameFilter('drama')}><img src="https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1000&q=85" alt="" loading="lazy"/><span className="world-shade"/><span className="world-copy"><small>K-DRAMA · SERIES</small><strong>Дорамы</strong><i>Обсуждай любимые сюжеты ↗</i></span><b className="world-glass-icon">🌸</b></button><button type="button" className="community-world-card world-friends" onClick={()=>setGroupGameFilter('friends')}><img src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1000&q=85" alt="" loading="lazy"/><span className="world-shade"/><span className="world-copy"><small>FRIENDS · COMMUNITY</small><strong>Дружба</strong><i>Найди свою компанию ↗</i></span><b className="world-glass-icon">🤝</b></button><button type="button" className="community-world-card world-creative" onClick={()=>setGroupGameFilter('talk')}><img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=85" alt="" loading="lazy"/><span className="world-shade"/><span className="world-copy"><small>CHAT · JUST TALK</small><strong>Просто общение</strong><i>Знакомься и болтай ↗</i></span><b className="world-glass-icon">💬</b></button></div><div className="community-anime-shelf"><div className="community-shelf-heading"><div><span className="eyebrow">ANIME UNIVERSE</span><strong>Популярное аниме</strong><small>Выбери любимую вселенную и найди единомышленников</small></div><button type="button" onClick={()=>setGroupGameFilter('anime')}>Все аниме <span>↗</span></button></div><div className="community-anime-rail"><button type="button" onClick={()=>setGroupGameFilter('naruto')}><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx20.jpg" alt="Naruto" loading="lazy"/><span><strong>Naruto</strong><small>Ниндзя · приключения</small></span></button><button type="button" onClick={()=>setGroupGameFilter('onepiece')}><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx21.jpg" alt="One Piece" loading="lazy"/><span><strong>One Piece</strong><small>Пираты · приключения</small></span></button><button type="button" onClick={()=>setGroupGameFilter('jjk')}><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx113415.jpg" alt="Jujutsu Kaisen" loading="lazy"/><span><strong>Jujutsu Kaisen</strong><small>Тёмное фэнтези</small></span></button><button type="button" onClick={()=>setGroupGameFilter('demonslayer')}><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx101922.jpg" alt="Demon Slayer" loading="lazy"/><span><strong>Demon Slayer</strong><small>Охотники на демонов</small></span></button><button type="button" onClick={()=>setGroupGameFilter('aot')}><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498.jpg" alt="Attack on Titan" loading="lazy"/><span><strong>Attack on Titan</strong><small>Эпическая сага</small></span></button><button type="button" onClick={()=>setGroupGameFilter('sololeveling')}><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx151807.jpg" alt="Solo Leveling" loading="lazy"/><span><strong>Solo Leveling</strong><small>Экшен · фэнтези</small></span></button><button type="button" onClick={()=>setGroupGameFilter('bleach')}><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx269.jpg" alt="Bleach" loading="lazy"/><span><strong>Bleach</strong><small>Сверхъестественное</small></span></button><button type="button" onClick={()=>setGroupGameFilter('frieren')}><img src="https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587.jpg" alt="Frieren" loading="lazy"/><span><strong>Frieren</strong><small>Фэнтези · путешествие</small></span></button></div></div><form className="group-create card tg-create-group" onSubmit={createGroup}><h3><span>＋</span> Создать группу</h3><input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Название сообщества" maxLength={80} required/><input value={groupDescription} onChange={e => setGroupDescription(e.target.value)} placeholder="Короткое описание" maxLength={300}/><div className="group-game-label"><span>Категория сообщества</span><button type="button" className="community-category-trigger" onClick={() => {setGroupCategoryPickerOpen(true);setGroupCategorySearch('')}}><span className="community-category-trigger-icon">{communityChoices.flatMap(section=>section.items).find(item=>item[0]===groupGameId)?.[2] || '✦'}</span><span><small>Выбрано</small><strong>{communityChoices.flatMap(section=>section.items).find(item=>item[0]===groupGameId)?.[1] || 'Разное'}</strong></span><b>Изменить　⌄</b></button></div>{groupCategoryPickerOpen && <div className="community-picker-backdrop" onClick={() => setGroupCategoryPickerOpen(false)}><section className="community-picker-sheet" role="dialog" aria-modal="true" aria-label="Выбор категории" onClick={e=>e.stopPropagation()}><div className="community-picker-grabber"/><header><div><span className="eyebrow">VIBE COMMUNITIES</span><h3>Выбери свою тему</h3><p>Найди людей с похожими интересами</p></div><button type="button" className="community-picker-close" onClick={()=>setGroupCategoryPickerOpen(false)} aria-label="Закрыть">×</button></header><label className="community-picker-search"><Search size={17}/><input type="search" value={groupCategorySearch} onChange={e=>setGroupCategorySearch(e.target.value)} placeholder="Поиск игры, аниме или интереса…"/></label><div className="community-picker-content">{communityChoices.map(section=>{const items=section.items.filter(item=>(item[1]+' '+item[0]).toLowerCase().includes(groupCategorySearch.trim().toLowerCase()));return items.length>0?<div className="community-picker-section" key={section.group}><h4>{section.group}<span>{items.length}</span></h4><div className="community-picker-grid">{items.map(item=><button type="button" key={item[0]} className={groupGameId===item[0]?'selected':''} onClick={()=>{setGroupGameId(item[0]);setGroupCategoryPickerOpen(false)}}><span>{item[2]}</span><strong>{item[1]}</strong>{groupGameId===item[0]&&<i>✓</i>}</button>)}</div></div>:null})}{!communityChoices.some(section=>section.items.some(item=>(item[1]+' '+item[0]).toLowerCase().includes(groupCategorySearch.trim().toLowerCase())))&&<p className="community-picker-no-results">Ничего не найдено. Попробуй другое название.</p>}</div></section></div>}<button className="publish-button" disabled={!session || !groupName.trim()}>Создать</button></form><div className="tg-community-shortcuts"><button type="button" className={groupGameFilter==='all'?'active':''} onClick={()=>setGroupGameFilter('all')}><span>✦</span> Все</button><button type="button" className={groupGameFilter==='anime'?'active':''} onClick={()=>setGroupGameFilter('anime')}><span>⛩️</span> Аниме</button><button type="button" className={groupGameFilter==='cs2'?'active':''} onClick={()=>setGroupGameFilter('cs2')}><span>🎮</span> Игры</button><button type="button" className={groupGameFilter==='drama'?'active':''} onClick={()=>setGroupGameFilter('drama')}><span>🌸</span> Дорамы</button><button type="button" className={groupGameFilter==='movies'?'active':''} onClick={()=>setGroupGameFilter('movies')}><span>🎬</span> Фильмы</button><button type="button" className={groupGameFilter==='music'?'active':''} onClick={()=>setGroupGameFilter('music')}><span>🎧</span> Музыка</button><button type="button" className={groupGameFilter==='talk'?'active':''} onClick={()=>setGroupGameFilter('talk')}><span>💬</span> Общение</button><button type="button" className={groupGameFilter==='friends'?'active':''} onClick={()=>setGroupGameFilter('friends')}><span>🤝</span> Дружба</button></div><div className="group-discovery-tools"><input aria-label="Поиск игровых групп" value={groupSearch} onChange={e => setGroupSearch(e.target.value)} placeholder="Найти группу по названию…"/><select aria-label="Фильтр по игре" value={groupGameFilter} onChange={e => setGroupGameFilter(e.target.value)}><option value="all">Все игры</option><option value="cs2">Counter-Strike 2</option><option value="dota2">Dota 2</option><option value="valorant">VALORANT</option><option value="pubg">PUBG</option><option value="minecraft">Minecraft</option><option value="fortnite">Fortnite</option><option value="gta5">GTA V / GTA Online</option><option value="roblox">Roblox</option><option value="apex">Apex Legends</option><option value="lol">League of Legends</option><option value="overwatch2">Overwatch 2</option><option value="r6">Rainbow Six Siege</option><option value="rust">Rust</option><option value="warthunder">War Thunder</option><option value="wot">World of Tanks</option><option value="genshin">Genshin Impact</option><option value="pubgm">PUBG Mobile</option><option value="mlbb">Mobile Legends</option><option value="freefire">Free Fire</option><option value="brawlstars">Brawl Stars</option><option value="codm">Call of Duty: Mobile</option><option value="standoff2">Standoff 2</option><option value="clashroyale">Clash Royale</option><option value="amongus">Among Us</option><option value="fc26">EA SPORTS FC 26</option><option value="efootball">eFootball</option><option value="warzone">Call of Duty: Warzone</option><option value="thefinals">THE FINALS</option><option value="marvelrivals">Marvel Rivals</option><option value="rocketleague">Rocket League</option><option value="dbd">Dead by Daylight</option><option value="terraria">Terraria</option><option value="stardew">Stardew Valley</option><option value="clashofclans">Clash of Clans</option><option value="hearthstone">Hearthstone</option><option value="tft">Teamfight Tactics</option><option value="mobile">Другие мобильные игры</option><option value="other">Разное</option><optgroup label="Аниме и манга"><option value="anime">Аниме · всё</option><option value="naruto">Naruto</option><option value="onepiece">One Piece</option><option value="jjk">Jujutsu Kaisen</option><option value="demonslayer">Demon Slayer</option><option value="aot">Attack on Titan</option><option value="bleach">Bleach</option><option value="sololeveling">Solo Leveling</option><option value="chainsawman">Chainsaw Man</option><option value="mha">My Hero Academia</option><option value="frieren">Frieren</option><option value="animeother">Другое аниме</option></optgroup><optgroup label="Другие сообщества"><option value="music">Музыка</option><option value="movies">Фильмы</option><option value="drama">Дорамы</option><option value="friends">Дружба и знакомства</option><option value="books">Книги</option><option value="art">Творчество</option><option value="tech">Технологии</option><option value="sport">Спорт</option><option value="talk">Общение</option></optgroup></select></div><div className="groups-list">{groups.filter(group => (groupGameFilter === 'all' || (groupGameFilter === 'anime' ? ['anime','naruto','onepiece','jjk','demonslayer','aot','bleach','sololeveling','chainsawman','mha','frieren','animeother'].includes(group.game_id || 'other') : groupGameFilter === 'cs2' ? communityChoices[0].items.some(item=>item[0]===(group.game_id||'other')) : (group.game_id || 'other') === groupGameFilter)) && (group.name + ' ' + (group.description || '')).toLowerCase().includes(groupSearch.trim().toLowerCase())).map(group => <article className="group-card card" key={group.id}><div className={"group-icon community-icon community-"+(group.game_id||"other")}><span>{({anime:"⛩️",naruto:"🍥",onepiece:"☠️",jjk:"👁️",demonslayer:"⚔️",aot:"🪽",bleach:"🌙",sololeveling:"⚡",chainsawman:"🪚",mha:"🦸",frieren:"✨",animeother:"🎌",music:"🎧",movies:"🎬",drama:"🌸",friends:"🤝",books:"📚",art:"🎨",tech:"💻",sport:"🏆",talk:"💬",cs2:"🎯",dota2:"🛡️",valorant:"⚡",pubg:"🪖",minecraft:"⛏️",fortnite:"🌌",gta5:"🚘",roblox:"🧱",genshin:"🌠"} as Record<string,string>)[group.game_id||"other"]||"✦"}</span></div><div className="person-info"><strong>{group.name}</strong><span>{({anime:'Аниме',naruto:'Naruto',onepiece:'One Piece',jjk:'Jujutsu Kaisen',demonslayer:'Demon Slayer',aot:'Attack on Titan',bleach:'Bleach',sololeveling:'Solo Leveling',chainsawman:'Chainsaw Man',mha:'My Hero Academia',frieren:'Frieren',animeother:'Другое аниме',music:'Музыка',movies:'Фильмы и сериалы',books:'Книги',art:'Творчество',tech:'Технологии',sport:'Спорт',talk:'Общение',cs2:'CS2',dota2:'Dota 2',valorant:'VALORANT',pubg:'PUBG',minecraft:'Minecraft',fortnite:'Fortnite',gta5:'GTA V',roblox:'Roblox',apex:'Apex Legends',lol:'League of Legends',overwatch2:'Overwatch 2',r6:'Rainbow Six Siege',rust:'Rust',warthunder:'War Thunder',wot:'World of Tanks',genshin:'Genshin Impact',pubgm:'PUBG Mobile',mlbb:'Mobile Legends',freefire:'Free Fire',brawlstars:'Brawl Stars',codm:'Call of Duty Mobile',standoff2:'Standoff 2',clashroyale:'Clash Royale',amongus:'Among Us',fc26:'EA FC 26',efootball:'eFootball',warzone:'Warzone',thefinals:'THE FINALS',marvelrivals:'Marvel Rivals',rocketleague:'Rocket League',dbd:'Dead by Daylight',terraria:'Terraria',stardew:'Stardew Valley',clashofclans:'Clash of Clans',hearthstone:'Hearthstone',tft:'Teamfight Tactics',mobile:'Другие мобильные игры',other:'Разное'} as Record<string,string>)[group.game_id || 'other'] || 'Разное'} · {group.description || 'Сообщество VIBE'} · {group.member_count ?? 0} уч.</span></div><button className="outline-button" onClick={() => void openGroup(group)}>Открыть</button></article>)}</div>{groups.filter(group => (groupGameFilter === 'all' || (groupGameFilter === 'anime' ? ['anime','naruto','onepiece','jjk','demonslayer','aot','bleach','sololeveling','chainsawman','mha','frieren','animeother'].includes(group.game_id || 'other') : (group.game_id || 'other') === groupGameFilter)) && (group.name + ' ' + (group.description || '')).toLowerCase().includes(groupSearch.trim().toLowerCase())).length === 0 && <div className="empty-state card">По этому запросу групп нет. Попробуй изменить фильтр или создай новую.</div>}</>}</section>}
        {activeTab === 'messages' && <section className="tab-panel chat-page"><div className="chat-app-heading"><div><span className="eyebrow">VIBE MESSAGES</span><h2>Твои диалоги</h2><p>Общайся, делись моментами и оставайся на связи.</p></div><button className="outline-button" onClick={() => {setPeopleMode('people');setActiveTab('people');void loadPeople()}}><Plus size={15}/> Новый чат</button></div><div className={"messenger card messenger-premium " + (activeConversation ? "chat-open" : "chat-list-open")}><aside className="conversation-list"><div className="conversation-title-row tg-conversation-heading"><div><span className="eyebrow">VIBE MESSENGER</span><strong>Сообщения</strong></div><span className="conversation-total">{conversations.length}</span></div><div className="tg-chat-folders"><button type="button" className="active" onClick={()=>{setActiveTab('messages');void loadConversations()}}>Личные чаты</button><button type="button" onClick={()=>{setActiveTab('groups');void loadGroups()}}>Сообщества</button></div><label className="conversation-search"><Search size={16}/><input value={conversationSearch} onChange={e=>setConversationSearch(e.target.value)} placeholder="Поиск" aria-label="Поиск чатов"/></label><div className="conversation-list-scroll">{conversations.filter((row,index,arr)=>arr.findIndex(item=>item.conversation_id===row.conversation_id)===index).filter(row=>(row.profiles?.display_name+' '+row.profiles?.username+' '+(row.last_message||'')).toLowerCase().includes(conversationSearch.toLowerCase())).map(row=><button className={activeConversation===row.conversation_id?'conversation-item selected':'conversation-item'} key={row.conversation_id} onClick={()=>void loadMessages(row.conversation_id)}><span className="avatar tiny">{row.profiles?.avatar_url?<img src={row.profiles.avatar_url} alt=""/>:initials(row.profiles?.display_name)}</span><span className="conversation-copy"><strong>{row.profiles?.display_name||'Диалог'}</strong><small>{row.last_message||'Начни общение'}</small></span>{row.last_at&&<time>{timeAgo(row.last_at)}</time>}</button>)}{conversations.length===0&&<p className="empty-comments">Здесь появятся твои переписки. Найди человека и начни разговор.</p>}</div></aside><div className="chat-window">{activeConversation?<><div className="chat-room-head"><button className="chat-back-button" onClick={() => setActiveConversation(null)}>‹</button><span className="avatar">{(()=>{const person=conversations.find(row=>row.conversation_id===activeConversation)?.profiles;return person?.avatar_url?<img src={person.avatar_url} alt=""/>:initials(person?.display_name)})()}</span><div><strong>{conversations.find(row=>row.conversation_id===activeConversation)?.profiles?.display_name||'Личный чат'}</strong><small>VIBE · личный чат</small></div><VibeCallRoom roomId={'dm-' + activeConversation} userId={session?.user?.id || ''} displayName={profile?.display_name || 'Участник'} title="Звонок"/><button className="icon-button" aria-label="Обновить диалоги" onClick={()=>void loadConversations()}><RotateCcw size={16}/></button></div><div className="chat-messages">{messages.map(message=><div className={message.sender_id===session?.user?.id?'message-bubble mine':'message-bubble'} key={message.id}>{(()=>{const media=chatMedia(message.content);if(!media)return message.content;const caption=message.content.split(String.fromCharCode(10)).slice(1).join(String.fromCharCode(10));return <>{media.type==='image'?<a href={media.url} target="_blank" rel="noreferrer"><img className="chat-media-image" src={media.url} alt="Фото"/></a>:media.type==='video'?<video className="chat-media-video" src={media.url} controls playsInline preload="metadata"/>:<audio className="chat-media-audio" src={media.url} controls preload="metadata"/>}{caption&&<p>{caption}</p>}</>})()}<time>{timeAgo(message.created_at)}</time></div>)}</div><div className="chat-compose-wrap">{messageFile&&<div className="chat-file-pending"><span>{messageFile.type.startsWith('video/')?'🎬':messageFile.type.startsWith('audio/')?'🎤':'📷'} {messageFile.name}</span><button type="button" onClick={()=>setMessageFile(null)}>Убрать</button></div>}<form className="chat-compose" onSubmit={sendMessage}><label className="chat-attach-button" title="Прикрепить фото или видео"><Paperclip size={19}/><input type="file" accept="image/*,audio/*,video/mp4,video/webm,video/quicktime" onChange={e=>setMessageFile(e.target.files?.[0]||null)}/></label><input value={messageDraft} onChange={e=>setMessageDraft(e.target.value)} placeholder="Сообщение…" aria-label="Текст сообщения" maxLength={4000}/><button type="button" className="chat-voice-button" disabled={busy} onClick={()=>recordingVoice?stopVoiceRecording():void startVoiceRecording()} aria-label={recordingVoice?'Остановить запись':'Записать голосовое сообщение'} title={recordingVoice?'Остановить запись':'Записать голосовое сообщение'}>{recordingVoice?<MicOff size={18}/>:<Mic size={18}/>}</button><button className="publish-button" disabled={busy||recordingVoice||(!messageDraft.trim()&&!messageFile)} aria-label="Отправить сообщение">{busy?'…':<Send size={17}/>}</button></form></div></>:<div className="chat-empty-state chat-empty-premium"><div className="chat-empty-illustration"><MessageCircle size={34}/><span>✦</span></div><strong>Твои сообщения</strong><span>Выбери диалог или найди человека, чтобы начать переписку.</span><button className="publish-button" onClick={() => {setPeopleMode("people");setActiveTab("people");void loadPeople()}}><Plus size={15}/> Новый чат</button></div>}</div></div></section>}
        {activeTab === 'stories' && <section className="tab-panel"><div className="feed-heading"><div><span className="eyebrow">24 ЧАСА</span><h2>Истории</h2></div></div><form className="group-create card story-create" onSubmit={publishStory}><h3>Добавить историю</h3><label className="subtle-action upload-label"><ImagePlus size={17}/>{storyFile ? storyFile.name : 'Выбрать фото'}<input type="file" accept="image/*" onChange={e => setStoryFile(e.target.files?.[0] || null)}/></label><input value={storyCaption} onChange={e => setStoryCaption(e.target.value)} placeholder="Подпись к истории (необязательно)" maxLength={300}/><button className="publish-button" disabled={busy || !storyFile}>{busy ? 'Публикую…' : 'Опубликовать на 24 часа'}</button></form><div className="story-grid">{stories.map(story => <button className="story-tile card" key={story.id} onClick={() => setViewingStory(story)}><img src={story.media_url} alt="История" loading="lazy" decoding="async"/><strong>{story.profiles?.display_name || 'Пользователь'}</strong><span>{timeAgo(story.created_at)}</span></button>)}</div>{stories.length === 0 && <div className="empty-state card">Пока нет активных историй. Поделись первой.</div>}</section>}
        
        {activeTab === 'games' && <GamesSection userId={session?.user?.id} displayName={profile?.display_name || session?.user?.user_metadata?.display_name || "Игрок"} onNotice={setNotice} onOpenGroups={(gameId) => { if (gameId) setGroupGameFilter(gameId); setActiveTab('groups'); void loadGroups() }} onOpenMusic={() => setActiveTab('music')}/>}
        {activeTab === 'feed' && <>
        <section className="ig-home">
          <header className="ig-mobile-top">
            <a className="ig-wordmark" href="#" onClick={e=>e.preventDefault()}>vibe<span>.</span></a>
            <div className="ig-top-actions">
              <button aria-label="Уведомления" onClick={()=>void openNotifications()}><Bell size={22}/>{unreadCount>0&&<i/>}</button>
              <button aria-label="Сообщения" onClick={()=>{setActiveTab('messages');void loadConversations()}}><Send size={21}/></button>
            </div>
          </header>
          <div className="ig-desktop-heading"><div><span className="eyebrow">ТВОЯ ЛЕНТА</span><h1>Главная</h1><p>Моменты друзей и людей на твоей волне.</p></div><button className="ig-create-top" onClick={()=>session?document.querySelector<HTMLTextAreaElement>('.ig-composer textarea')?.focus():openAuth('signup')}><Plus size={17}/> Создать</button></div>
          
          <section className="ig-stories" aria-label="Истории">
            <div className="ig-stories-head"><strong>Истории</strong><button onClick={()=>{setActiveTab('stories');void loadStories()}}>Смотреть все <span>›</span></button></div>
            <div className="ig-stories-track">
              <button className="ig-story-item ig-own-story" onClick={()=>{setActiveTab('stories');void loadStories()}}>
                <span className="ig-story-ring"><span className="ig-story-avatar">{profile?.avatar_url?<img src={profile.avatar_url} alt=""/>:initials(profile?.display_name||'V')}</span><i><Plus size={14}/></i></span>
                <small>Ваша история</small>
              </button>
              {[...new Map(stories.map(story=>[story.user_id,story])).values()].filter(story=>story.user_id!==session?.user?.id).slice(0,20).map(story=><button className="ig-story-item" key={story.user_id} onClick={()=>setViewingStory(story)}>
                <span className="ig-story-ring"><span className="ig-story-avatar">{story.profiles?.avatar_url?<img src={story.profiles.avatar_url} alt=""/>:<img src={story.media_url} alt=""/>}</span></span>
                <small>{story.profiles?.display_name||'Пользователь'}</small>
              </button>)}
              {stories.length===0&&<button className="ig-story-empty" onClick={()=>{setActiveTab('stories');void loadStories()}}>Пока нет историй от друзей. Добавь первую ✨</button>}
            </div>
          </section>
          <form className="ig-composer" onSubmit={publish}>
            <div className="ig-composer-main"><span className="ig-avatar">{profile?.avatar_url?<img src={profile.avatar_url} alt=""/>:initials(profile?.display_name||'V')}</span><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Поделись моментом…" rows={2} maxLength={3000}/></div>
            {postImage&&<div className="ig-selected-file"><ImagePlus size={14}/>{postImage.name}<button type="button" onClick={()=>setPostImage(null)}>×</button></div>}
            <div className="ig-composer-footer"><label><ImagePlus size={18}/><span>Фото</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>setPostImage(e.target.files?.[0]||null)}/></label><span className="ig-composer-hint">Публикация будет видна в общей ленте</span><button type="submit" disabled={busy||(!draft.trim()&&!postImage)}>{busy?'Публикую…':'Опубликовать'}</button></div>
          </form>
          <div className="ig-feed-toolbar"><div><span className="eyebrow">VIBE COMMUNITY</span><h2>Публикации</h2></div><div className="ig-feed-filters"><button className={feedFilter==='all'?'active':''} onClick={()=>setFeedFilter('all')}>Для тебя</button><button className={feedFilter==='following'?'active':''} onClick={()=>setFeedFilter('following')}>Подписки</button><button className={feedFilter==='mine'?'active':''} onClick={()=>setFeedFilter('mine')}>Мои</button></div></div>
          <div className="ig-post-list">
            {visibleFeedPosts.map(post=><article className="ig-post" id={'post-'+post.id} key={post.id}>
              <header className="ig-post-head"><span className="ig-avatar">{post.profiles?.avatar_url?<img src={post.profiles.avatar_url} alt=""/>:initials(post.profiles?.display_name)}</span><div className="ig-post-user"><strong>{post.profiles?.display_name||'Пользователь VIBE'}</strong><small>@{post.profiles?.username||'user'}{post.profiles?.city?' · '+post.profiles.city:''}</small><time>{timeAgo(post.created_at)}</time></div>{session?.user?.id===post.user_id&&<button className="ig-post-more" onClick={()=>void deletePost(post.id)} aria-label="Удалить публикацию">•••</button>}</header>
              {post.content&&<p className="ig-post-caption">{post.content}</p>}
              {post.image_url&&<div className="ig-post-media"><img src={post.image_url} alt="Публикация" loading="lazy" decoding="async"/></div>}
              <div className="ig-post-actions"><div><button className={likedPostIds.includes(post.id)?'liked':''} onClick={()=>void toggleLike(post.id)} aria-label="Нравится"><Heart size={23} fill={likedPostIds.includes(post.id)?'currentColor':'none'}/></button><button onClick={()=>void openComments(post.id)} aria-label="Комментарии"><MessageCircle size={22}/></button><button onClick={()=>void sharePost(post.id)} aria-label="Поделиться"><Send size={21}/></button></div><button className={savedPostIds.includes(post.id)?'ig-save-post active':'ig-save-post'} onClick={()=>void toggleSavedPost(post.id)} aria-label={savedPostIds.includes(post.id)?'Убрать из сохранённого':'Сохранить публикацию'} title={savedPostIds.includes(post.id)?'Убрать из сохранённого':'Сохранить'}><Bookmark size={20} fill={savedPostIds.includes(post.id)?'currentColor':'none'}/></button></div>
              <button className="ig-like-count" onClick={()=>void openComments(post.id)}>{likeCounts[post.id]||0} отметок «Нравится»</button>
              {post.content&&<p className="ig-caption-preview"><strong>{post.profiles?.username||'user'}</strong> {post.content}</p>}
              {(commentCounts[post.id]||0)>0&&<button className="ig-comments-link" onClick={()=>void openComments(post.id)}>Посмотреть все комментарии ({commentCounts[post.id]})</button>}
              <form className="ig-quick-comment" onSubmit={async e=>{e.preventDefault();const value=String(new FormData(e.currentTarget).get('comment')||'');await openComments(post.id);setCommentDraft(value)}}><input name="comment" placeholder="Добавить комментарий…" aria-label="Добавить комментарий"/><button type="submit">Открыть</button></form>
            </article>)}
            {visibleFeedPosts.length===0&&<div className="ig-empty"><span>✦</span><h3>Лента пока тихая</h3><p>{feedFilter==='following'?'Подпишись на людей, чтобы видеть их публикации.':'Поделись первым моментом или загляни позже.'}</p><button onClick={()=>feedFilter==='following'?setFeedFilter('all'):document.querySelector('.ig-composer textarea')?.scrollIntoView({behavior:'smooth'})}>{feedFilter==='following'?'Посмотреть все публикации':'Создать публикацию'}</button></div>}
          </div>
        </section>
      </> }
        <section className={activeTab === 'music' ? 'tab-panel music-page' : 'music-player-shell'}>
          {activeTab === 'music' && <div className="music-page-heading"><span className="eyebrow">VIBE MUSIC</span><h1>Скачать музыку</h1><p>Скачивай аудиофайлы по прямым ссылкам с разрешающих сайтов.</p></div>}
          <VibeRadio onNotice={setNotice} compact={activeTab !== 'music'} onOpen={() => setActiveTab('music')}/>
        </section>
      </section>

    </main>
    <nav className="mobile-nav"><button aria-label="Главная" title="Главная" className={activeTab === 'feed' ? 'mobile-nav-active' : ''} onClick={() => setActiveTab('feed')}><Activity size={21}/><span>Главная</span></button><button aria-label="Сообщества" title="Сообщества" className={activeTab === 'groups' ? 'mobile-nav-active' : ''} onClick={() => {setActiveTab('groups');void loadGroups()}}><Users size={21}/><span>Сообщества</span></button><button aria-label="Игры" title="Игры" className={activeTab === 'games' ? 'mobile-nav-active' : ''} onClick={() => setActiveTab('games')}><Gamepad2 size={21}/><span>Игры</span></button><button aria-label="Музыка" title="Музыка" className={activeTab === 'music' ? 'mobile-nav-active' : ''} onClick={() => setActiveTab('music')}><Music2 size={21}/><span>Музыка</span></button><button aria-label="Знакомства" title="Знакомства" className={activeTab === 'people' ? 'mobile-nav-active' : ''} onClick={() => { setPeopleMode('dating'); setActiveTab('people'); void loadPeople() }}><Heart size={21}/><span>Знакомства</span></button><button aria-label="Чаты" title="Чаты" className={activeTab === 'messages' ? 'mobile-nav-active' : ''} onClick={() => { setActiveTab('messages'); void loadConversations() }}><MessageCircle size={21}/><span>Чаты</span></button><button aria-label="Профиль" title="Профиль" className={activeTab === 'profile' ? 'mobile-nav-active' : ''} onClick={() => session ? setActiveTab('profile') : openAuth('signup')}><UserRound size={21}/><span>Профиль</span></button></nav>
    {viewingStory && <div className="modal-backdrop story-viewer" onMouseDown={e => { if (e.target === e.currentTarget) setViewingStory(null) }}><section className="story-view-card"><button className="modal-close" onClick={() => setViewingStory(null)} aria-label="Закрыть"><X/></button><img src={viewingStory.media_url} alt="История"/><div><strong>{viewingStory.profiles?.display_name || 'Пользователь'}</strong><p>{viewingStory.caption}</p><time>История исчезнет через 24 часа после публикации</time></div></section></div>}
    {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Закрыть"><X size={15}/></button></div>}
    {notificationsOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setNotificationsOpen(false) }}><section className="auth-modal notifications-modal"><button className="modal-close" onClick={() => setNotificationsOpen(false)} aria-label="Закрыть"><X/></button><span className="eyebrow">VIBE АКТИВНОСТЬ</span><h2>Уведомления</h2><div className="notification-list">{notifications.length ? notifications.map(item => <div className="notification-row" key={item.id}><span className="notification-avatar">{item.type === 'follow' ? <Users size={15}/> : item.type === 'like' ? <Heart size={15}/> : item.type === 'message' ? <MessageCircle size={15}/> : item.type === 'gift' ? <span>🎁</span> : <MessageCircle size={15}/>}</span><div><strong>{item.profiles?.display_name || 'Пользователь'}</strong><p>{item.type === 'follow' ? 'подписался на тебя' : item.type === 'like' ? 'оценил твою публикацию' : item.type === 'comment' ? 'оставил комментарий' : item.type === 'gift' ? 'отправил тебе подарок 🎁' : 'отправил тебе сообщение'}</p><time>{timeAgo(item.created_at)}</time></div></div>) : <p className="empty-comments">Пока нет уведомлений.</p>}</div></section></div>}
    {datingProfileOpen && <div className="modal-backdrop dating-profile-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setDatingProfileOpen(false) }}><section className="auth-modal dating-profile-modal"><button className="modal-close" onClick={() => setDatingProfileOpen(false)} aria-label="Закрыть"><X/></button><div className="auth-logo">v.</div><span className="eyebrow">ЗНАКОМСТВА VIBE</span><h2>Твоя анкета</h2><p>Покажи себя настоящего. Город укажи здесь — выбирать его в поиске больше не нужно.</p><form onSubmit={saveDatingProfile}><label>Имя<input required maxLength={60} value={editName} onChange={e => setEditName(e.target.value)} placeholder="Как тебя зовут?"/></label><label>Город<input required maxLength={80} value={editCity} onChange={e => setEditCity(e.target.value)} placeholder="Город"/></label><label>О себе<textarea maxLength={500} rows={4} value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="Расскажи, что любишь, чем увлекаешься и кого хочешь встретить..."/></label><div className="profile-form-divider">ФОТО И ВИДЕО · ДО 6 ФАЙЛОВ</div><label className="dating-media-picker"><ImagePlus size={18}/> Добавить фото или видео<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple onChange={e => setDatingMediaFiles(current => [...current, ...Array.from(e.target.files || [])].slice(0, Math.max(0, 6 - datingMediaDraft.length)))}/><small>Фото до 12 МБ, видео до 50 МБ. Можно добавить несколько файлов.</small></label>{datingMediaDraft.length > 0 && <div className="dating-media-existing">{datingMediaDraft.map((media,index) => <div key={media.url}>{media.type === 'video' ? <video src={media.url} muted playsInline/> : <img src={media.url} alt={'Фото ' + (index + 1)}/>}<button type="button" onClick={() => setDatingMediaDraft(current => current.filter((_,i) => i !== index))}>×</button></div>)}</div>}{datingMediaFiles.length > 0 && <div className="dating-file-list">{datingMediaFiles.map((file,index) => <div key={file.name + index}><span>{file.type.startsWith('video/') ? '🎬' : '🖼️'} {file.name}</span><button type="button" onClick={() => setDatingMediaFiles(current => current.filter((_,i) => i !== index))}>Убрать</button></div>)}</div>}<button className="publish-button" type="submit" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить анкету'}</button></form></section></div>}
    {profileOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setProfileOpen(false) }}><section className="auth-modal"><button className="modal-close" onClick={() => setProfileOpen(false)} aria-label="Закрыть"><X/></button><div className="auth-logo">v.</div><span className="eyebrow">ТВОЯ СТРАНИЦА</span><h2>Редактировать профиль</h2><p>Расскажи немного о себе.</p><form onSubmit={saveProfile}><label className="avatar-upload-label"><span className="profile-upload-preview">{avatarFile ? <img src={URL.createObjectURL(avatarFile)} alt="Предпросмотр аватара"/> : profile?.avatar_url ? <img src={profile.avatar_url} alt="Текущий аватар"/> : <UserRound size={22}/>}</span><span>Фото профиля</span><input type="file" accept="image/*" onChange={e => setAvatarFile(e.target.files?.[0] || null)}/><small>{avatarFile ? avatarFile.name : 'Выбрать фото'}</small></label><label>Имя<input required maxLength={60} value={editName} onChange={e => setEditName(e.target.value)} /></label><label>Имя пользователя<input required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" value={editUsername} onChange={e => setEditUsername(e.target.value)} /></label><label>Город<input maxLength={80} value={editCity} onChange={e => setEditCity(e.target.value)} placeholder="Город" /></label><div className="profile-form-divider">КОНТАКТЫ (ВИДНО ТОЛЬКО ТЕБЕ)</div><label>Номер телефона<input type="tel" maxLength={32} autoComplete="tel" value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="+992 XX XXX XX XX" /></label><p className="profile-form-hint">Номер хранится отдельно и не показывается другим пользователям. Подтверждение номера добавим позже.</p><label>О себе<textarea maxLength={1000} rows={4} value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="О себе" /></label><label>Интересы<input maxLength={240} value={editInterests} onChange={e => setEditInterests(e.target.value)} placeholder="Интересы" /></label><div className="profile-form-divider">НЕМНОГО ЛИЧНОГО</div><label>Год рождения<input type="number" min="1900" max={new Date().getFullYear()} value={editBirthYear} onChange={e => setEditBirthYear(e.target.value)} placeholder="Год рождения" /></label><label>Школа или университет<input maxLength={120} value={editSchool} onChange={e => setEditSchool(e.target.value)} placeholder="Учебное заведение" /></label><p className="profile-form-hint">Можно указать школу, колледж или университет. Это поле необязательное.</p><label>Увлечения<input maxLength={300} value={editHobbies} onChange={e => setEditHobbies(e.target.value)} placeholder="Увлечения" /></label><label>Мой характер<textarea maxLength={300} rows={2} value={editPersonality} onChange={e => setEditPersonality(e.target.value)} placeholder="Какой ты человек?"/></label><label>Любимые фильмы<input maxLength={300} value={editMovies} onChange={e => setEditMovies(e.target.value)} placeholder="Любимые фильмы"/></label><label>Мой плейлист<textarea maxLength={2000} rows={4} value={editPlaylist} onChange={e => setEditPlaylist(e.target.value)} placeholder={'Каждая строка — одна песня\nНазвание — исполнитель'} /></label><p className="profile-form-hint">Список любимых песен.</p><div className="profile-music-import"><label className="profile-audio-upload">♫ Выбрать аудио с телефона<input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.webm" onChange={e => setMusicFile(e.target.files?.[0] || null)}/><small>{musicFile ? musicFile.name : 'Выбери аудиофайл или запись на устройстве · до 20 МБ'}</small></label><button type="button" className={'profile-record-button'+(recordingMusic?' is-recording':'')} onClick={recordingMusic ? stopProfileMusicRecording : startProfileMusicRecording}>{recordingMusic ? '■ Остановить запись' : '● Записать с микрофона'}</button></div>{(musicFile || profile?.profile_music_url) && <audio className="profile-audio-preview" controls preload="metadata" src={musicFile ? URL.createObjectURL(musicFile) : profile?.profile_music_url || undefined}/>}<div className="profile-form-divider">ТВОЯ ИНДИВИДУАЛЬНОСТЬ</div><label>Статус / настроение<input maxLength={80} value={editProfileStatus} onChange={e => setEditProfileStatus(e.target.value)} placeholder="Статус"/></label><label>Твой стиль<input maxLength={240} value={editStyleTags} onChange={e => setEditStyleTags(e.target.value)} placeholder="Стиль"/></label><label>Любимый питомец на странице<input maxLength={40} value={editProfilePet} onChange={e => setEditProfilePet(e.target.value)} placeholder="Любимый питомец"/></label><label>Что играет сейчас<input maxLength={140} value={editProfileMusicNow} onChange={e => setEditProfileMusicNow(e.target.value)} placeholder="Название трека"/></label><div className="profile-form-divider">VIBE STUDIO · ТВОЯ ВИЗИТКА</div><div className={'cover-editor-preview cover-theme-'+editProfileTheme} style={coverFile ? {backgroundImage:'url('+URL.createObjectURL(coverFile)+')'} : !clearCover && profile?.profile_cover_url ? {backgroundImage:'url('+profile.profile_cover_url+')'} : undefined}><div className="studio-preview-shade"><span className="studio-preview-avatar">{initials(editName||'V')}</span><div><b>{editName||'Твоё имя'}</b><small>@{editUsername||'username'} · VIBE</small><em>{editProfileStatus||'Твоя страница — твои правила ✨'}</em></div></div><span className="studio-preview-label">LIVE PREVIEW</span></div><label className="cover-upload-control">＋ Загрузить свой фон<input type="file" accept="image/*" onChange={e=>{setClearCover(false);setCoverFile(e.target.files?.[0]||null)}}/></label><p className="profile-form-hint">Загрузи собственное фото или выбери готовую атмосферу. Имя, логин и статус сразу отображаются в предпросмотре.</p><div className="studio-control-title">ФОН ПРОФИЛЯ</div><div className="studio-theme-grid">{[{id:'aurora',name:'Aurora',sub:'Сияние'},{id:'midnight',name:'Midnight',sub:'Ночь'},{id:'sunset',name:'Sunset',sub:'Закат'},{id:'forest',name:'Forest',sub:'Природа'},{id:'mono',name:'Mono',sub:'Минимализм'},{id:'ocean',name:'Ocean',sub:'Океан'}].map(theme=><button type="button" key={theme.id} className={'studio-theme-option cover-theme-'+theme.id+(editProfileTheme===theme.id?' active':'')} onClick={()=>{setEditProfileTheme(theme.id);setCoverFile(null);setClearCover(true)}}><span/><b>{theme.name}</b><small>{theme.sub}</small></button>)}</div><div className="studio-control-title">ЦВЕТ ТВОЕГО VIBE</div><div className="studio-color-row">{[{v:'#8B72FF',n:'Лаванда'},{v:'#35C9D8',n:'Бирюза'},{v:'#E477C7',n:'Розовый'},{v:'#F0A35E',n:'Персик'},{v:'#7DBB8A',n:'Зелёный'},{v:'#E8E8F0',n:'Серебро'},].map(color=><button type="button" key={color.v} title={color.n} aria-label={color.n} className={editProfileAccent===color.v?'active':''} style={{'--swatch':color.v} as React.CSSProperties} onClick={()=>setEditProfileAccent(color.v)}/>)}</div><div className="studio-control-title">РАСПОЛОЖЕНИЕ ПРОФИЛЯ</div><div className="studio-layout-options">{[{id:'classic',name:'Классика',icon:'▤'},{id:'visual',name:'Визуальный',icon:'▦'},{id:'minimal',name:'Минимализм',icon:'☰'}].map(layout=><button type="button" key={layout.id} className={editProfileLayout===layout.id?'active':''} onClick={()=>setEditProfileLayout(layout.id)}><strong>{layout.icon}</strong><span>{layout.name}</span></button>)}</div><p className="profile-form-hint">Оформление сохраняется в профиле и будет видно посетителям твоей страницы.</p><button className="publish-button auth-submit" disabled={busy}>{busy ? 'Сохраняю…' : 'Сохранить профиль'}</button></form></section></div>}
    {commentPost && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setCommentPost(null) }}><section className="auth-modal comments-modal"><button className="modal-close" onClick={() => setCommentPost(null)} aria-label="Закрыть"><X/></button><span className="eyebrow">ОБСУЖДЕНИЕ</span><h2>Комментарии</h2><div className="comments-list">{comments.length ? comments.map(comment => <div className="comment-row" key={comment.id}><div className="avatar tiny">{initials(comment.profiles?.display_name || profile?.display_name)}</div><div><strong>{comment.profiles?.display_name || 'Пользователь'}</strong><p>{comment.content}</p></div></div>) : <p className="empty-comments">Пока нет комментариев. Начни обсуждение.</p>}</div><form onSubmit={sendComment} className="comment-form"><input value={commentDraft} onChange={e => setCommentDraft(e.target.value)} placeholder="Напиши комментарий…" maxLength={2000}/><button className="publish-button" disabled={!commentDraft.trim()}><Send size={15}/></button></form></section></div>}
    {authOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setAuthOpen(false) }}><section className="auth-modal"><button className="modal-close" onClick={() => { setAuthOpen(false); setRecoveryMode(false) }} aria-label="Закрыть"><X/></button><div className="auth-logo">v.</div><span className="eyebrow">ДОБРО ПОЖАЛОВАТЬ В VIBE</span>{recoveryMode ? <><h2>Новый пароль</h2><p>Задай новый пароль для своего аккаунта.</p><form onSubmit={saveNewPassword}><label>Новый пароль<input required minLength={8} type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} /></label><button className="publish-button auth-submit" disabled={busy}>{busy ? 'Сохраняю…' : 'Сохранить новый пароль'}</button></form></> : <><h2>{authMode === 'signup' ? 'Создай аккаунт' : 'С возвращением'}</h2><p>{authMode === 'signup' ? 'Только имя, логин и пароль. Без телефона и почты.' : 'Введи логин и пароль.'}</p><form onSubmit={handleAuth}>{authMode === 'signup' && <label>Имя<input required minLength={2} maxLength={50} autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Как тебя называть"/></label>}<label>Логин<input required minLength={3} maxLength={24} autoComplete="username" value={email} onChange={e => setEmail(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} placeholder="Например, focus21"/></label><label>Пароль<input required minLength={8} maxLength={72} type="password" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Минимум 8 символов"/></label><button className="publish-button auth-submit" disabled={busy}>{busy ? 'Подождите…' : authMode === 'signup' ? 'Создать аккаунт' : 'Войти'}</button></form><div className="auth-switch">{authMode === 'signup' ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'} <button onClick={() => { setAuthMode(authMode === 'signup' ? 'login' : 'signup'); setNotice('') }}>{authMode === 'signup' ? 'Войти' : 'Создать аккаунт'}</button></div></>}{notice && <div className="auth-notice">{notice}</div>}</section></div>}
  </div>
}