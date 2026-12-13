import { useEffect, useState } from 'react'
import { Coins, Heart, Droplets, Utensils, Moon, Gamepad2 } from 'lucide-react'
import { supabase } from './lib/supabase'
import PetCharacter from './PetCharacter'
import PetHomeArt from './PetHomeArt'

type Species = { id:string; name:string; emoji:string; description:string; growth_days:number; price_coins:number }
type PetRow = { id:string; species_id:string; name:string; personality:string; level:number; xp:number; hunger:number; thirst:number; energy:number; happiness:number; born_at:string; equipped_skin_id:string|null; equipped_home_id?:string|null }
type Skin = { id:string; species_id:string|null; name:string; description:string; emoji:string; price_coins:number; rarity:string }
type PetHome = {id:string;name:string;description:string;emoji:string;price_coins:number;rarity:string;species_id:string|null}
type PetFood = {id:string;name:string;description:string;emoji:string;price_coins:number;hunger_restore:number;rarity:string;species_id:string|null}
const rarityLabel:Record<string,string>={common:'Обычный',rare:'Редкий',epic:'Эпический',legendary:'Легендарный'}

export default function PetSection({userId,onNotice,onWalletRefresh}:{userId:string|null;onNotice:(message:string)=>void;onWalletRefresh:()=>void}) {
 const [species,setSpecies]=useState<Species[]>([])
 const [pet,setPet]=useState<PetRow|null>(null)
 const [skins,setSkins]=useState<Skin[]>([])
 const [owned,setOwned]=useState<string[]>([])
 const [homes,setHomes]=useState<PetHome[]>([])
 const [ownedHomes,setOwnedHomes]=useState<string[]>([])
 const [foods,setFoods]=useState<PetFood[]>([])
 const [foodStock,setFoodStock]=useState<Record<string,number>>({})
 const [showHomes,setShowHomes]=useState(false)
 const [name,setName]=useState('')
 const [selected,setSelected]=useState('cat')
 const [busy,setBusy]=useState(false)
 const [showSkins,setShowSkins]=useState(false)
 const load=async()=>{
  if(!supabase)return
  const [s,p,k,i,h,hi,f,fi]=await Promise.all([
   supabase.from('vibe_pet_species').select('id,name,emoji,description,growth_days,price_coins').eq('active',true).order('sort_order'),
   userId?supabase.from('vibe_pets').select('*').eq('user_id',userId).maybeSingle():Promise.resolve({data:null,error:null}),
   supabase.from('vibe_pet_skins').select('*').eq('active',true).order('sort_order'),
   userId?supabase.from('vibe_pet_skin_inventory').select('skin_id').eq('user_id',userId):Promise.resolve({data:[],error:null}),
   supabase.from('vibe_pet_homes').select('id,name,description,emoji,price_coins,rarity,species_id').eq('active',true).order('sort_order'),
   userId?supabase.from('vibe_pet_home_inventory').select('home_id').eq('user_id',userId):Promise.resolve({data:[],error:null}),
   supabase.from('vibe_pet_foods').select('id,name,description,emoji,price_coins,hunger_restore,rarity,species_id').eq('active',true).order('sort_order'),
   userId?supabase.from('vibe_pet_food_inventory').select('food_id,quantity').eq('user_id',userId):Promise.resolve({data:[],error:null})
  ])
  if(s.error)onNotice('Не удалось загрузить питомцев: '+s.error.message);else setSpecies(s.data||[])
  if(p.error)onNotice(p.error.message);else setPet(p.data as PetRow|null)
  if(k.error)onNotice(k.error.message);else setSkins(k.data||[])
  if(i.error)onNotice(i.error.message);else setOwned((i.data||[]).map((x:any)=>x.skin_id))
  if(h.error)onNotice('Домики не загрузились: '+h.error.message);else setHomes(h.data||[])
  if(hi.error)onNotice('Коллекция домиков не загрузилась: '+hi.error.message);else setOwnedHomes((hi.data||[]).map((x:any)=>x.home_id))
  if(f.error)onNotice('Корм не загрузился: '+f.error.message);else setFoods(f.data||[])
  if(fi.error)onNotice('Запас корма не загрузился: '+fi.error.message);else setFoodStock(Object.fromEntries((fi.data||[]).map((x:any)=>[x.food_id,x.quantity])))
 }
 useEffect(()=>{void load()},[userId])
 const act=async(action:string)=>{
  if(!userId){onNotice('Войди в аккаунт, чтобы завести питомца.');return}
  if(!pet||!supabase)return
  setBusy(true)
  const {data,error}=await supabase.rpc('care_vibe_pet',{p_pet_id:pet.id,p_action:action})
  if(error)onNotice(error.message);else{setPet(data as PetRow);onNotice(({feed:'Питомец вкусно поел 🥣',water:'Питомец попил свежей воды 💧',sleep:'Питомец отдыхает 😴',play:'Вы отлично поиграли! 🎾'} as Record<string,string>)[action])}
  setBusy(false)
 }
 const adopt=async()=>{
  if(!userId){onNotice('Войди в аккаунт, чтобы завести питомца.');return}
  if(!supabase||name.trim().length<2){onNotice('Напиши имя питомца (минимум 2 символа).');return}
  setBusy(true)
  const {data,error}=await supabase.rpc('adopt_vibe_pet',{p_species_id:selected,p_name:name.trim()})
  if(error)onNotice(error.message);else{setPet(data as PetRow);onNotice('Поздравляем! У тебя появился новый друг 💜');onWalletRefresh()}
  setBusy(false)
 }
 const buy=async(skin:Skin)=>{
  if(!userId){onNotice('Войди в аккаунт, чтобы покупать скины.');return}
  if(!supabase)return
  setBusy(true)
  const {error}=await supabase.rpc('buy_vibe_pet_skin',{p_skin_id:skin.id})
  if(error)onNotice(error.message);else{setOwned(v=>[...v,skin.id]);onNotice('Скин добавлен в твою коллекцию!');onWalletRefresh()}
  setBusy(false)
 }
 const equip=async(skin:Skin)=>{
  if(!supabase||!pet)return
  setBusy(true)
  const {data,error}=await supabase.rpc('equip_vibe_pet_skin',{p_pet_id:pet.id,p_skin_id:skin.id})
  if(error)onNotice(error.message);else{setPet(data as PetRow);onNotice('Новый образ питомца применён!')}
  setBusy(false)
 }
 const buyHome=async(home:PetHome)=>{if(!userId||!supabase)return;setBusy(true);const {error}=await supabase.rpc('buy_vibe_pet_home',{p_home_id:home.id});if(error)onNotice(error.message);else{setOwnedHomes(v=>[...v,home.id]);onNotice('Домик куплен! 🏡');onWalletRefresh()}setBusy(false)}
 const equipHome=async(home:PetHome)=>{if(!supabase||!pet)return;setBusy(true);const {data,error}=await supabase.rpc('equip_vibe_pet_home',{p_pet_id:pet.id,p_home_id:home.id});if(error)onNotice(error.message);else{setPet(data as PetRow);onNotice('Новый домик установлен! 🏡')}setBusy(false)}
 const feedWithFood=async(food:PetFood)=>{if(!userId||!supabase||!pet)return;setBusy(true);const {data,error}=await supabase.rpc('feed_vibe_pet_food',{p_pet_id:pet.id,p_food_id:food.id});if(error)onNotice(error.message);else{setPet(data as PetRow);setFoodStock(v=>({...v,[food.id]:Math.max(0,(v[food.id]||0)-1)}));onNotice(food.emoji+' '+pet.name+' с удовольствием съел(а) '+food.name+'!')}setBusy(false)}
 const currentSpecies=species.find(s=>s.id===pet?.species_id)
 const petSkin=skins.find(s=>s.id===pet?.equipped_skin_id)
 const petHome=homes.find(h=>h.id===pet?.equipped_home_id)
 const compatibleHomes=homes.filter(h=>!h.species_id||h.species_id===pet?.species_id)
 const meter=(label:string,value:number,icon:string)=> <div className="pet-meter"><div><span>{icon} {label}</span><strong>{value}%</strong></div><div className="pet-meter-track"><i style={{width:value+'%'}}/></div></div>
 return <section className="tab-panel pet-panel">
  <div className="feed-heading"><div><span className="eyebrow">VIBE PETS</span><h2>Мой питомец</h2><p className="store-intro">Выращивай друга, заботься о нём и подбирай уникальные образы.</p></div><span className="pet-badge">🐾 VIBE PETS</span></div>
  {!userId?<div className="empty-state card">Войди в VIBE, чтобы завести своего питомца.</div>:!pet?<div className="pet-adopt card"><div className="pet-adopt-art pet-adopt-art-live"><span>🐾</span><i>✦</i><b>♥</b><small>ТВОЙ НОВЫЙ ДРУГ</small></div><h3>Выбери своего первого друга</h3><p>Выбирай большого и харизматичного зверька. У каждого свой характер, 3D-образ и тематический домик. Корми, пои и играй — питомец будет расти вместе с тобой.</p><div className="pet-species-grid" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:12}}>{species.map(s=><button type="button" key={s.id} className={selected===s.id?'pet-species selected':'pet-species'} onClick={()=>setSelected(s.id)}><span className={'pet-species-visual pet-species-live pet-species-'+s.id}><PetCharacter speciesId={s.id}/><i>✦</i><b>✧</b></span><span className="pet-species-copy"><strong>{s.name}</strong><small>{s.description}</small><b className="pet-species-price">🪙 {s.price_coins.toLocaleString('ru-RU')} Coins</b></span></button>)}</div><input value={name} onChange={e=>setName(e.target.value)} placeholder="Как назовём питомца?" maxLength={24}/><button className="publish-button" disabled={busy||name.trim().length<2} onClick={()=>void adopt()}>Завести питомца · 🪙 {species.find(s=>s.id===selected)?.price_coins?.toLocaleString('ru-RU')||'—'}</button></div>
  :<><div className="pet-hero card"><div className="pet-hero-glow"/><div className={'pet-hero-avatar pet-avatar-live pet-avatar-'+pet.species_id}><PetCharacter speciesId={pet.species_id}/><i>✦</i><b>♥</b>{petSkin&&<em>{petSkin.emoji}</em>}</div><div className="pet-hero-info"><span className="eyebrow">{currentSpecies?.name||'ТВОЙ ДРУГ'} · УРОВЕНЬ {pet.level}</span><h3>{pet.name}</h3><p>{pet.personality} · {pet.level<3?'Малыш':pet.level<7?'Подросток':'Взрослый питомец'}</p><div className="pet-xp"><span>Опыт роста</span><strong>{pet.xp}/{pet.level*100} XP</strong></div><div className="pet-meter-track"><i style={{width:Math.min(100,pet.xp/(pet.level*100)*100)+'%'}}/></div></div></div>
  <div className={"pet-home-scene pet-home-"+(petHome?.id||"starter_nest")}><div className="pet-home-sky"><span>✦</span><span>✧</span><span>·</span></div><div className="pet-home-building"><PetHomeArt homeId={petHome?.id||"starter_nest"}/><small>{petHome?.name||"Уютное гнёздышко"}</small></div><div className={'pet-scene-friend pet-scene-'+pet.species_id}><PetCharacter speciesId={pet.species_id}/>{petSkin&&<i>{petSkin.emoji}</i>}</div><div className="pet-scene-ground"/></div><div className="pet-care card"><div className="pet-section-title"><div><span className="eyebrow">ЕЖЕДНЕВНАЯ ЗАБОТА</span><h3>Как себя чувствует {pet.name}?</h3></div><Heart size={20}/></div>{meter('Сытость',pet.hunger,'🥣')}{meter('Жажда',pet.thirst,'💧')}{meter('Энергия',pet.energy,'⚡')}{meter('Настроение',pet.happiness,'💜')}<div className="pet-actions"><button disabled={busy} onClick={()=>void act('feed')}><Utensils/>Покормить</button><button disabled={busy} onClick={()=>void act('water')}><Droplets/>Напоить</button><button disabled={busy} onClick={()=>void act('sleep')}><Moon/>Уложить спать</button><button disabled={busy} onClick={()=>void act('play')}><Gamepad2/>Поиграть</button></div><p className="pet-note">Показатели постепенно меняются со временем. Не забывай навещать друга.</p></div>
  <div className="pet-food-bag card"><div className="pet-section-title"><div><span className="eyebrow">ЛАВКА ВКУСНЯШЕК</span><h3>Еда для {pet.name} 🥣</h3><p>Покупай любимые угощения в магазине и корми питомца прямо здесь.</p></div><button className="outline-button" onClick={()=>onNotice('Открой Магазин VIBE → Еда, чтобы пополнить запас.')}>В магазин</button></div><div className="pet-food-grid">{foods.filter(food=>!food.species_id||food.species_id===pet.species_id).map(food=><article className="pet-food-card" key={food.id}><span className="pet-food-emoji">{food.emoji}</span><div><strong>{food.name}</strong><small>+{food.hunger_restore}% сытости · В запасе: {foodStock[food.id]||0}</small></div><button className="outline-button" disabled={busy||!(foodStock[food.id]>0)} onClick={()=>void feedWithFood(food)}>{foodStock[food.id]>0?'Покормить':'Нет в запасе'}</button></article>)}</div></div><div className="pet-skins card"><div className="pet-section-title"><div><span className="eyebrow">СТИЛЬ И КОЛЛЕКЦИЯ</span><h3>Скины для питомца</h3></div><button className="outline-button" onClick={()=>setShowSkins(v=>!v)}>{showSkins?'Свернуть':'Открыть скины'}</button></div>{showSkins&&<div className="pet-skin-grid">{skins.filter(s=>!s.species_id||s.species_id===pet.species_id).map(s=><article className="pet-skin" key={s.id}><div className="pet-skin-art"><PetCharacter speciesId={pet.species_id}/><b>{s.emoji}</b></div><strong>{s.name}</strong><small>{rarityLabel[s.rarity]||s.rarity}</small>{owned.includes(s.id)?<button className="outline-button" disabled={busy||pet.equipped_skin_id===s.id} onClick={()=>void equip(s)}>{pet.equipped_skin_id===s.id?'Надет':'Надеть'}</button>:<button className="outline-button" disabled={busy} onClick={()=>void buy(s)}><Coins size={13}/>{s.price_coins}</button>}</article>)}</div>}</div><div className="pet-homes card"><div className="pet-section-title"><div><span className="eyebrow">PET HOME COLLECTION</span><h3>Домик питомца 🏡</h3><p>У каждого вида есть свой тематический домик, а универсальные дома подходят всем.</p></div><button className="outline-button" onClick={()=>setShowHomes(v=>!v)}>{showHomes?'Свернуть':'Каталог'}</button></div>{showHomes&&<div className="pet-home-grid">{compatibleHomes.map(home=><article className={"pet-home-card rarity-"+home.rarity} key={home.id}><div className="pet-home-card-art"><PetHomeArt homeId={home.id}/></div><strong>{home.name}</strong><small>{home.description}</small>{ownedHomes.includes(home.id)?<button className="outline-button" disabled={busy||pet.equipped_home_id===home.id} onClick={()=>void equipHome(home)}>{pet.equipped_home_id===home.id?'Установлен':'Установить'}</button>:<button className="outline-button" disabled={busy} onClick={()=>void buyHome(home)}><Coins size={13}/>{home.price_coins===0?'Бесплатно':home.price_coins+' Coins'}</button>}</article>)}</div>}</div></>}
 </section>
}