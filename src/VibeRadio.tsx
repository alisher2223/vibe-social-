import { useState } from 'react'
import { Radio, Headphones, Waves, Music2 } from 'lucide-react'

const stations = [
  {id:'groovesalad',name:'Chill & Lo-fi',genre:'DOWNTEMPO · CHILL',desc:'Спокойный фон для общения, игр и ночных разговоров.',url:'https://ice.somafm.com/groovesalad',tone:'lilac',icon:'🌙'},
  {id:'lush',name:'Dream Pop',genre:'DREAM · INDIE',desc:'Мягкие мелодии и атмосферное звучание.',url:'https://ice.somafm.com/lush',tone:'pink',icon:'🌸'},
  {id:'beatblender',name:'VIBE Flow',genre:'DEEP · ELECTRONIC',desc:'Ритм для долгих игровых сессий.',url:'https://ice.somafm.com/beatblender',tone:'blue',icon:'💿'},
  {id:'dronezone',name:'Space Ambient',genre:'AMBIENT · SPACE',desc:'Космическая атмосфера, чтобы перезагрузиться.',url:'https://ice.somafm.com/dronezone',tone:'cyan',icon:'🪐'},
  {id:'secretagent',name:'Night Drive',genre:'CINEMATIC · JAZZ',desc:'Музыка для ночного города и дороги.',url:'https://ice.somafm.com/secretagent',tone:'amber',icon:'🌃'},
  {id:'defcon',name:'Cyber Pulse',genre:'SYNTH · ELECTRO',desc:'Электронная энергия и цифровой вайб.',url:'https://ice.somafm.com/defcon',tone:'violet',icon:'⚡'}
] as const

export default function VibeRadio({onNotice}:{onNotice:(message:string)=>void}) {
 const [active,setActive]=useState<(typeof stations)[number]['id']>('groovesalad')
 const station=stations.find(item=>item.id===active) || stations[0]
 return <section className="vibe-radio">
  <div className="vibe-radio-head"><div><span className="eyebrow">VIBE RADIO · LIVE STREAMS</span><h3>Твоя волна. Твой вайб.</h3><p>Включай музыку фоном, оставайся в чатах и играй вместе.</p></div><div className="vibe-radio-mark"><Radio size={23}/><span>ON AIR</span></div></div>
  <div className={'vibe-radio-now radio-'+station.tone}>
   <div className="vibe-radio-art"><span>{station.icon}</span><div className="vibe-radio-eq"><i/><i/><i/><i/><i/><i/><i/></div></div>
   <div className="vibe-radio-info"><small>СЕЙЧАС В ЭФИРЕ · {station.genre}</small><strong>{station.name}</strong><p>{station.desc}</p><audio key={station.id} controls preload="none" src={station.url} onError={()=>onNotice('Поток временно недоступен. Попробуй другую волну.')}/><span className="vibe-radio-credit">Поток предоставлен SomaFM · интернет-радио</span></div>
  </div>
  <div className="vibe-radio-stations">{stations.map(item=><button type="button" key={item.id} className={'vibe-radio-station radio-'+item.tone+(active===item.id?' active':'')} onClick={()=>setActive(item.id)}><span>{item.icon}</span><div><strong>{item.name}</strong><small>{item.genre}</small></div><b>{active===item.id?'●':'›'}</b></button>)}</div>
  <div className="vibe-radio-foot"><Headphones size={14}/> Выбери станцию и нажми Play. Радио играет из внешнего интернет-потока.</div>
 </section>
}
