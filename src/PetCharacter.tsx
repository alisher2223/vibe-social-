import React from 'react'

type Props={speciesId:string;className?:string}
const palette:Record<string,{main:string;light:string;shade:string;ear:string;belly:string}> = {
 cat:{main:'#E9A7A0',light:'#FFD0B9',shade:'#A95F70',ear:'#F28E9A',belly:'#FFF0DE'},
 panda:{main:'#F4F0E9',light:'#FFFFFF',shade:'#9CA6B8',ear:'#303747',belly:'#FFFFFF'},
 koala:{main:'#AEBBC8',light:'#E2E9EF',shade:'#71869A',ear:'#D6A9B7',belly:'#F8F2ED'},
 capybara:{main:'#B9855D',light:'#E2B58C',shade:'#81563F',ear:'#8E5A43',belly:'#F5D9B5'},
 snow_leopard:{main:'#D9D7D2',light:'#FFFFFF',shade:'#8C91A0',ear:'#777D8A',belly:'#F9F4E9'},
 dog:{main:'#DCA66C',light:'#F4D09C',shade:'#95633F',ear:'#9B654B',belly:'#FFF0D8'},
 fox:{main:'#E9854D',light:'#FFBD79',shade:'#A64E37',ear:'#633D3C',belly:'#FFF1D9'},
 rabbit:{main:'#E9C9D8',light:'#FFF0F4',shade:'#B47C9D',ear:'#D88EAD',belly:'#FFFFFF'},
 red_panda:{main:'#D97848',light:'#F5B56E',shade:'#7E4A46',ear:'#6D4141',belly:'#FFF0D6'},
 penguin:{main:'#475A78',light:'#8199B9',shade:'#26364E',ear:'#26364E',belly:'#F7F5EF'},
 otter:{main:'#A87959',light:'#D6AE8A',shade:'#684A42',ear:'#80533F',belly:'#F6E6D0'},
 hamster:{main:'#E7B77E',light:'#FFE0A8',shade:'#AD7954',ear:'#D78D91',belly:'#FFF4DC'},
 hedgehog:{main:'#9B765C',light:'#D0A47B',shade:'#58483F',ear:'#C88F82',belly:'#F5DEC0'},
 deer:{main:'#C78D61',light:'#F2C89C',shade:'#8B5A45',ear:'#A86E59',belly:'#FFF0D7'},
 owl:{main:'#9877B6',light:'#C7A8DC',shade:'#604C7B',ear:'#75598E',belly:'#F7E8D0'},
 dragon:{main:'#65BDAA',light:'#A4E4D1',shade:'#347D82',ear:'#398B84',belly:'#D9F4D9'},
 unicorn:{main:'#B49AE8',light:'#E8D7FF',shade:'#7865BA',ear:'#D98CBF',belly:'#FFF1FA'},
 wolf:{main:'#8293B3',light:'#C5D0E2',shade:'#4E5D7C',ear:'#45536D',belly:'#F2F3F7'},
 tiger:{main:'#E99A43',light:'#FFD18A',shade:'#9A5734',ear:'#9D553B',belly:'#FFF0D6'},
 frog:{main:'#75C78B',light:'#B1E8A6',shade:'#39885E',ear:'#4A9F65',belly:'#E5F6B9'},
 turtle:{main:'#69B99A',light:'#A8DCC0',shade:'#397B6B',ear:'#4C927A',belly:'#DCEBC2'}
}
const ears:Record<string,string>={rabbit:'M35 48 Q22 1 37 5 Q51 10 49 49 M65 48 Q60 7 76 7 Q89 9 77 51',cat:'M31 54 L34 17 Q36 8 43 20 L53 48 M59 48 L70 18 Q75 8 81 18 L77 55',fox:'M29 55 L32 9 Q35 2 44 19 L53 49 M59 49 L70 16 Q78 2 82 12 L78 56',deer:'M32 47 Q10 16 18 11 Q32 10 43 43 M68 43 Q83 10 96 13 Q99 25 75 49',owl:'M30 50 L32 18 L48 43 M70 43 L84 18 L80 51'}
export default function PetCharacter({speciesId,className=''}:Props){
 const p=palette[speciesId]||palette.cat
 const isRabbit=speciesId==='rabbit',isBird=speciesId==='owl'||speciesId==='penguin'
 const isPanda=speciesId==='panda'||speciesId==='snow_leopard'||speciesId==='koala'
 const isReptile=speciesId==='dragon'||speciesId==='frog'||speciesId==='turtle'
 return <svg className={'pet-character '+className} viewBox="0 0 120 128" role="img" aria-label={speciesId} xmlns="http://www.w3.org/2000/svg">
  <defs>
   <linearGradient id={'fur-'+speciesId} x1="0" y1="0" x2="1" y2="1"><stop stopColor={p.light}/><stop offset=".52" stopColor={p.main}/><stop offset="1" stopColor={p.shade}/></linearGradient>
   <radialGradient id={'shine-'+speciesId} cx=".3" cy=".18" r=".8"><stop stopColor="#fff" stopOpacity=".7"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></radialGradient>
   <filter id={'shadow-'+speciesId} x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="3"/></filter>
  </defs>
  <ellipse cx="60" cy="119" rx="34" ry="5" fill="#050816" opacity=".28" filter={'url(#shadow-'+speciesId+')'}/>
  <g className="pet-character-tail" fill="none" stroke={p.shade} strokeWidth="13" strokeLinecap="round">
   <path d={speciesId==='fox'||speciesId==='red_panda'?'M88 91 Q112 91 106 69 Q104 60 96 64':speciesId==='cat'||speciesId==='tiger'?'M88 94 Q111 83 105 62':speciesId==='dragon'?'M88 96 Q112 106 109 82 L116 74':'M88 94 Q105 98 107 84'}/>
  </g>
  <g className="pet-character-legs"><ellipse cx="43" cy="108" rx="12" ry="10" fill={p.shade}/><ellipse cx="77" cy="108" rx="12" ry="10" fill={p.shade}/><ellipse cx="43" cy="105" rx="8" ry="5" fill={p.light}/><ellipse cx="77" cy="105" rx="8" ry="5" fill={p.light}/></g>
  <path d="M23 82 Q19 56 35 48 Q60 36 85 49 Q102 61 96 87 Q91 111 60 113 Q28 111 23 82Z" fill={'url(#fur-'+speciesId+')'}/>
  <path d="M35 86 Q60 67 85 86 Q84 107 60 108 Q37 107 35 86Z" fill={p.belly} opacity=".9"/>
  <g className="pet-character-head">
   {ears[speciesId]&&<path d={ears[speciesId]} fill={p.main} stroke={p.shade} strokeWidth="3" strokeLinejoin="round"/>}
   {!ears[speciesId]&&<><ellipse cx="37" cy="42" rx="12" ry="13" fill={p.ear}/><ellipse cx="83" cy="42" rx="12" ry="13" fill={p.ear}/></>}
   {isPanda&&<><ellipse cx="39" cy="61" rx="12" ry="15" fill={p.ear}/><ellipse cx="81" cy="61" rx="12" ry="15" fill={p.ear}/></>}
   <path d="M22 61 Q22 26 60 25 Q98 26 98 62 Q97 91 60 94 Q23 91 22 61Z" fill={'url(#fur-'+speciesId+')'} stroke={p.shade} strokeOpacity=".45" strokeWidth="2"/>
   <ellipse cx="39" cy="37" rx="20" ry="12" fill={'url(#shine-'+speciesId+')'}/>
   {isBird?<><ellipse cx="43" cy="59" rx="12" ry="15" fill="#fff"/><ellipse cx="77" cy="59" rx="12" ry="15" fill="#fff"/></>:null}
   {isPanda&&<><ellipse cx="40" cy="62" rx="10" ry="13" fill={p.ear}/><ellipse cx="80" cy="62" rx="10" ry="13" fill={p.ear}/></>}
   <g className="pet-character-eyes"><ellipse cx="44" cy="62" rx="4.6" ry="6" fill="#20283C"/><ellipse cx="76" cy="62" rx="4.6" ry="6" fill="#20283C"/><circle cx="45.5" cy="60" r="1.6" fill="#fff"/><circle cx="77.5" cy="60" r="1.6" fill="#fff"/></g>
   <ellipse cx="60" cy="76" rx="17" ry="12" fill={p.belly}/>
   {isBird?<path d="M54 70 L66 70 L60 81Z" fill="#F3A94F"/>:<ellipse cx="60" cy="73" rx="4.2" ry="3.2" fill={speciesId==='fox'||speciesId==='dog'?'#543C42':'#5E4552'}/>}
   <path d="M55 81 Q60 86 65 81" fill="none" stroke="#684A58" strokeWidth="2" strokeLinecap="round"/>
   <ellipse cx="31" cy="76" rx="7" ry="4" fill="#F49AA7" opacity=".55"/><ellipse cx="89" cy="76" rx="7" ry="4" fill="#F49AA7" opacity=".55"/>
   {speciesId==='tiger'&&<g stroke="#553D3B" strokeWidth="4" strokeLinecap="round"><path d="M29 50l8 5 M84 52l8-5 M31 83l8-3 M81 81l8 4"/></g>}
   {speciesId==='dragon'&&<path d="M36 36 L27 20 L45 31 M84 36 L94 20 L76 31" fill={p.shade}/>}
   {speciesId==='unicorn'&&<path d="M60 29 L67 3 L74 31Z" fill="#F8D27A" stroke="#D99AC8" strokeWidth="2"/>}
   {speciesId==='hedgehog'&&<path d="M29 45 Q35 20 60 22 Q87 20 92 48 L82 45 L75 36 L67 44 L59 33 L51 44 L42 36Z" fill={p.shade}/>}
   {speciesId==='turtle'&&<path d="M34 91 Q60 72 86 91 L80 106 Q60 116 40 106Z" fill="#A8A66C" stroke="#557D66" strokeWidth="3"/>}
  </g>
  <g className="pet-character-paws"><ellipse cx="27" cy="91" rx="9" ry="13" fill={p.main}/><ellipse cx="93" cy="91" rx="9" ry="13" fill={p.main}/></g>
  <path d="M34 46 Q60 28 86 46" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="3" strokeLinecap="round"/>
 </svg>
}
