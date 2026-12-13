import { useId } from 'react'

type Props = { speciesId: string; className?: string }
type Palette = { body: string; light: string; dark: string; belly: string; inner: string }
const palettes: Record<string, Palette> = {
 cat:{body:'#D99491',light:'#F5B7A9',dark:'#80536A',belly:'#FFF0E7',inner:'#E98D9B'},
 panda:{body:'#F4EEE5',light:'#FFFFFF',dark:'#343B50',belly:'#FFFFFF',inner:'#D7B3B2'},
 koala:{body:'#AABAC8',light:'#DCE7EF',dark:'#62778E',belly:'#F8F3EE',inner:'#D99FAE'},
 capybara:{body:'#B9825E',light:'#D9A77F',dark:'#754C3D',belly:'#F3D9BC',inner:'#9B6652'},
 snow_leopard:{body:'#D7D9E0',light:'#F5F6FA',dark:'#737F99',belly:'#FFFFFF',inner:'#A9A8B7'},
 dog:{body:'#D7A16D',light:'#F0C58D',dark:'#80563F',belly:'#FFF0D9',inner:'#A86F5B'},
 fox:{body:'#E47C48',light:'#FFB66F',dark:'#874A43',belly:'#FFF0D8',inner:'#D98B83'},
 rabbit:{body:'#E4BED1',light:'#F8E5EE',dark:'#9B6B8D',belly:'#FFFFFF',inner:'#D987AC'},
 red_panda:{body:'#D8794D',light:'#F3B36F',dark:'#754A4A',belly:'#FFF0D9',inner:'#B66D67'},
 penguin:{body:'#536985',light:'#91A8C4',dark:'#26384F',belly:'#F8F5ED',inner:'#E8A0A1'},
 otter:{body:'#A77A5B',light:'#D5AC88',dark:'#68483F',belly:'#F6E7D5',inner:'#B87F75'},
 hamster:{body:'#E1B477',light:'#F8D49B',dark:'#966746',belly:'#FFF2D9',inner:'#D58B91'},
 hedgehog:{body:'#98745F',light:'#C69B79',dark:'#58463E',belly:'#F5DFC6',inner:'#C58D83'},
 deer:{body:'#C68C61',light:'#E8B98A',dark:'#835743',belly:'#FFF0D9',inner:'#B77C69'},
 owl:{body:'#9073AE',light:'#C2A6D8',dark:'#59476F',belly:'#F7E8D6',inner:'#B48CC5'},
 dragon:{body:'#62B9A7',light:'#A1E0C9',dark:'#347A78',belly:'#DDF3D8',inner:'#5E9E9A'},
 unicorn:{body:'#B39AE3',light:'#E5D7FF',dark:'#7661AD',belly:'#FFF0FA',inner:'#E59CC8'},
 wolf:{body:'#8293B1',light:'#C1CDE0',dark:'#4C5C79',belly:'#F3F4F8',inner:'#8994B1'},
 tiger:{body:'#E99A43',light:'#FFD08A',dark:'#784832',belly:'#FFF0D6',inner:'#D88758'},
 lion:{body:'#D99A45',light:'#F6C477',dark:'#92552E',belly:'#FFF0D6',inner:'#C78B4D'},
 bear:{body:'#98694F',light:'#C99470',dark:'#654333',belly:'#F2D8BA',inner:'#A96F65'},
 raccoon:{body:'#8993A4',light:'#D4D9E2',dark:'#424B5E',belly:'#F5F0E8',inner:'#9A8290'},
 horse:{body:'#A96E4B',light:'#D9A17B',dark:'#583C38',belly:'#F3DFC9',inner:'#B87979'},
 frog:{body:'#75C78B',light:'#B1E8A6',dark:'#39885E',belly:'#E5F6B9',inner:'#75C78B'},
 turtle:{body:'#69B99A',light:'#A8DCC0',dark:'#397B6B',belly:'#DCEBC2',inner:'#79B99A'}
}
const catLike = new Set(['cat','tiger','lion','fox','wolf','snow_leopard','red_panda'])
const floppy = new Set(['dog','bear','otter','capybara'])
const longEars = new Set(['rabbit','deer','horse'])
const birds = new Set(['owl','penguin'])
export default function PetCharacter({ speciesId, className = '' }: Props) {
 const uid = useId().replace(/:/g,'')
 const p = palettes[speciesId] || palettes.cat
 const rabbit = speciesId === 'rabbit'
 const deer = speciesId === 'deer'
 const fox = speciesId === 'fox'
 const panda = speciesId === 'panda'
 const owl = speciesId === 'owl'
 const penguin = speciesId === 'penguin'
 const dragon = speciesId === 'dragon'
 const unicorn = speciesId === 'unicorn'
 const frog = speciesId === 'frog'
 const turtle = speciesId === 'turtle'
 const hedgehog = speciesId === 'hedgehog'
 const lion = speciesId === 'lion'
 const tiger = speciesId === 'tiger'
 return <svg className={'pet-character pet-character-3d '+className} viewBox="0 0 200 210" role="img" aria-label={speciesId+' — милый питомец'} xmlns="http://www.w3.org/2000/svg">
  <defs>
   <linearGradient id={uid+'body'} x1="0" y1="0" x2="1" y2="1"><stop stopColor={p.light}/><stop offset=".55" stopColor={p.body}/><stop offset="1" stopColor={p.dark}/></linearGradient>
   <linearGradient id={uid+'belly'} x1="0" y1="0" x2="0" y2="1"><stop stopColor={p.belly}/><stop offset="1" stopColor={p.light}/></linearGradient>
   <radialGradient id={uid+'shine'} cx=".3" cy=".2" r=".8"><stop stopColor="#fff" stopOpacity=".65"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></radialGradient>
   <filter id={uid+'shadow'} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>
  </defs>
  <ellipse cx="100" cy="195" rx="55" ry="8" fill="#080D18" opacity=".22" filter={'url(#'+uid+'shadow)'}/>
  {lion && <g fill={p.dark} stroke="#68442F" strokeWidth="2"><circle cx="100" cy="91" r="65"/>{Array.from({length:12},(_,i)=><ellipse key={i} cx="100" cy="28" rx="9" ry="19" transform={'rotate('+(i*30)+' 100 91)'}/>)}</g>}
  {longEars.has(speciesId) && <g><ellipse cx="66" cy="43" rx={rabbit?15:12} ry={rabbit?43:29} transform="rotate(-17 66 43)" fill={'url(#'+uid+'body)'} stroke={p.dark} strokeOpacity=".28" strokeWidth="2"/><ellipse cx="134" cy="43" rx={rabbit?15:12} ry={rabbit?43:29} transform="rotate(17 134 43)" fill={'url(#'+uid+'body)'} stroke={p.dark} strokeOpacity=".28" strokeWidth="2"/><ellipse cx="66" cy="43" rx="6" ry="28" transform="rotate(-17 66 43)" fill={p.inner}/><ellipse cx="134" cy="43" rx="6" ry="28" transform="rotate(17 134 43)" fill={p.inner}/></g>}
  {catLike.has(speciesId) && <g><path d={fox?'M52 74 54 12 91 51Z':'M49 68 55 18 91 48Z'} fill={'url(#'+uid+'body)'} stroke={p.dark} strokeOpacity=".3" strokeWidth="2"/><path d={fox?'M62 53 60 27 80 49Z':'M60 54 63 31 80 50Z'} fill={p.inner}/><path d={fox?'M148 74 146 12 109 51Z':'M151 68 145 18 109 48Z'} fill={'url(#'+uid+'body)'} stroke={p.dark} strokeOpacity=".3" strokeWidth="2"/><path d="M140 54 137 31 120 50Z" fill={p.inner}/></g>}
  {floppy.has(speciesId) && <g><ellipse cx="48" cy="88" rx="18" ry="31" transform="rotate(-28 48 88)" fill={'url(#'+uid+'body)'} stroke={p.dark} strokeOpacity=".25" strokeWidth="2"/><ellipse cx="152" cy="88" rx="18" ry="31" transform="rotate(28 152 88)" fill={'url(#'+uid+'body)'} stroke={p.dark} strokeOpacity=".25" strokeWidth="2"/></g>}
  {(panda || speciesId==='koala' || speciesId==='hamster' || speciesId==='bear' || penguin || owl || frog || turtle) && <g><circle cx="61" cy="52" r={panda?16:13} fill={p.dark}/><circle cx="139" cy="52" r={panda?16:13} fill={p.dark}/><circle cx="61" cy="52" r="6" fill={p.inner}/><circle cx="139" cy="52" r="6" fill={p.inner}/></g>}
  {hedgehog && <path d="M45 88 Q30 47 58 40 Q60 12 80 34 Q96 4 108 33 Q135 11 139 42 Q169 47 154 89Z" fill={p.dark} opacity=".95"/>}
  {dragon && <g fill={p.dark}><path d="M57 56 42 22 77 42Z"/><path d="M143 56 158 22 123 42Z"/><path d="M100 15 91 39 109 39Z"/></g>}
  {unicorn && <path d="M100 8 87 52 108 49Z" fill="#F6D27C" stroke="#B68A53" strokeWidth="2"/>}
  <g stroke={p.dark} strokeOpacity=".25" strokeWidth="2">
   <ellipse cx="100" cy="151" rx="51" ry="39" fill={'url(#'+uid+'body)'}/>
   <ellipse cx="71" cy="176" rx="17" ry="15" fill={p.light}/><ellipse cx="129" cy="176" rx="17" ry="15" fill={p.light}/>
   <ellipse cx="49" cy="137" rx="15" ry="24" transform="rotate(28 49 137)" fill={'url(#'+uid+'body)'}/>
   <ellipse cx="151" cy="137" rx="15" ry="24" transform="rotate(-28 151 137)" fill={'url(#'+uid+'body)'}/>
  </g>
  <ellipse cx="100" cy="153" rx="29" ry="27" fill={'url(#'+uid+'belly)'} opacity=".92"/>
  {turtle && <g fill="none" stroke="#397B6B" strokeWidth="4"><path d="M62 137 Q100 100 138 137 M68 158 Q100 181 132 158 M100 115V181"/></g>}
  <circle cx="100" cy="88" r="53" fill={'url(#'+uid+'body)'} stroke={p.dark} strokeOpacity=".25" strokeWidth="2"/>
  <ellipse cx="82" cy="54" rx="27" ry="18" fill={'url(#'+uid+'shine)'}/>
  {penguin && <ellipse cx="100" cy="106" rx="35" ry="37" fill="#F8F5ED"/>}
  {owl && <g fill={p.belly}><ellipse cx="78" cy="90" rx="23" ry="29"/><ellipse cx="122" cy="90" rx="23" ry="29"/></g>}
  {(panda || speciesId==='snow_leopard' || speciesId==='raccoon') && <g fill={p.dark} opacity=".9"><ellipse cx="76" cy="83" rx="16" ry="21" transform="rotate(24 76 83)"/><ellipse cx="124" cy="83" rx="16" ry="21" transform="rotate(-24 124 83)"/></g>}
  {(tiger || speciesId==='cat' || fox || speciesId==='red_panda') && <g stroke={p.dark} strokeWidth="5" strokeLinecap="round" fill="none"><path d="M57 75 70 83 M143 75 130 83"/>{tiger&&<><path d="M100 43 100 61 M79 47 85 61 M121 47 115 61"/></>}</g>}
  <ellipse cx="77" cy="95" rx="8" ry="10" fill="#25283A"/><ellipse cx="123" cy="95" rx="8" ry="10" fill="#25283A"/>
  <circle cx="74" cy="91" r="2.7" fill="#fff"/><circle cx="120" cy="91" r="2.7" fill="#fff"/>
  <ellipse cx="61" cy="111" rx="10" ry="6" fill="#F28EA2" opacity=".45"/><ellipse cx="139" cy="111" rx="10" ry="6" fill="#F28EA2" opacity=".45"/>
  <g fill={p.belly}><ellipse cx="89" cy="116" rx="15" ry="11"/><ellipse cx="111" cy="116" rx="15" ry="11"/></g>
  {frog && <g><circle cx="64" cy="45" r="17" fill={p.body}/><circle cx="136" cy="45" r="17" fill={p.body}/><circle cx="64" cy="43" r="7" fill="#fff"/><circle cx="136" cy="43" r="7" fill="#fff"/></g>}
  {deer && <g fill="#F6D9A7"><circle cx="65" cy="71" r="4"/><circle cx="135" cy="71" r="4"/></g>}
  {(speciesId==='dog'||speciesId==='bear'||speciesId==='capybara'||speciesId==='otter'||speciesId==='hamster'||speciesId==='koala'||speciesId==='deer') && <ellipse cx="100" cy="112" rx="22" ry="15" fill={p.belly}/>}
  <path d="M94 108 Q100 101 106 108 Q105 115 100 116 Q95 115 94 108Z" fill={p.dark}/>
  <path d="M100 116 Q94 126 87 120 M100 116 Q106 126 113 120" stroke={p.dark} strokeWidth="2.5" fill="none" strokeLinecap="round"/>
  {catLike.has(speciesId) && <g stroke={p.light} strokeWidth="1.8" strokeLinecap="round" opacity=".85"><path d="M55 111 25 106 M56 118 27 122 M145 111 175 106 M144 118 173 122"/></g>}
  {unicorn && <path d="M68 39 Q83 26 98 39 Q112 22 130 40" fill="none" stroke="#F2B4D5" strokeWidth="6" strokeLinecap="round"/>}
  {lion && <path d="M72 69 Q100 49 128 69" stroke="#F7C978" strokeWidth="5" fill="none" strokeLinecap="round"/>}
  {deer && <g fill="none" stroke={p.dark} strokeWidth="4" strokeLinecap="round"><path d="M72 36 62 18 49 16 M62 18 67 7 M128 36 138 18 151 16 M138 18 133 7"/></g>}
  <path d="M100 24 Q103 31 100 37" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round"/>
 </svg>
}
