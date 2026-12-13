import type { CSSProperties } from 'react'

type Props = { speciesId: string; className?: string }
const palettes: Record<string,{fur:string;light:string;dark:string;bg:string}> = {
 cat:{fur:'#d99b70',light:'#ffe0bd',dark:'#633d32',bg:'#302747'},
 dog:{fur:'#d8a36f',light:'#fff0d8',dark:'#744a32',bg:'#28364b'},
 corgi:{fur:'#d58a4e',light:'#fff0d8',dark:'#75432d',bg:'#3b2d48'},
 shiba_inu:{fur:'#d98745',light:'#fff0d8',dark:'#673c2c',bg:'#3b2d48'},
 red_panda:{fur:'#c96b3e',light:'#ffe0bd',dark:'#63352c',bg:'#3b2948'},
 panda:{fur:'#f4f0e8',light:'#ffffff',dark:'#20232c',bg:'#263b3b'},
 koala:{fur:'#aeb9c4',light:'#f5f3ed',dark:'#4b5664',bg:'#2c3b52'},
 snow_leopard:{fur:'#cbd2df',light:'#f8f7f3',dark:'#596477',bg:'#27384e'},
 fox:{fur:'#df8544',light:'#ffe6c9',dark:'#713d2b',bg:'#3d2b43'},
 rabbit:{fur:'#ead6c8',light:'#fff4ec',dark:'#806a66',bg:'#403049'},
 capybara:{fur:'#b98259',light:'#f2d5b6',dark:'#634633',bg:'#3a3443'},
 otter:{fur:'#9b6848',light:'#f1d6b8',dark:'#503b34',bg:'#263e4a'},
}
export default function PetCharacter({ speciesId, className = '' }: Props) {
 const p = palettes[speciesId] || palettes.cat
 const style = { '--pet-fur':p.fur,'--pet-light':p.light,'--pet-dark':p.dark,'--pet-glow':p.bg } as CSSProperties
 const isPanda = speciesId === 'panda'
 const isRedPanda = speciesId === 'red_panda'
 const isKoala = speciesId === 'koala'
 const isCat = speciesId === 'cat'
 const isDog = ['dog','corgi','shiba_inu'].includes(speciesId)
 const isFox = ['fox','red_panda'].includes(speciesId)
 const isRabbit = speciesId === 'rabbit'
 const isLeopard = speciesId === 'snow_leopard'
 const isOtter = speciesId === 'otter'
 return <div className={'pet-character-3d pet-character-vector pet-character-'+speciesId+' '+className} style={style} role="img" aria-label={speciesId.replace('_',' ')+' — питомец'}>
  <svg viewBox="0 0 180 180" aria-hidden="true">
   <defs>
    <linearGradient id={'fur-'+speciesId} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={p.light}/><stop offset=".48" stopColor={p.fur}/><stop offset="1" stopColor={p.dark}/></linearGradient>
    <linearGradient id={'shine-'+speciesId} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".7"/><stop offset="1" stopColor="#ffffff" stopOpacity="0"/></linearGradient>
   </defs>
   <ellipse cx="90" cy="157" rx="53" ry="9" fill="#080b16" opacity=".28"/>
   {isRedPanda&&<g><path d="M128 124 C166 130 167 93 147 91 C137 89 133 101 145 105 C157 110 145 123 130 116" fill="none" stroke={p.fur} strokeWidth="17" strokeLinecap="round"/><path d="M148 95l7 4m-11 10 9 3m-16 9 8 3" stroke={p.light} strokeWidth="7" strokeLinecap="round"/></g>}
   {isDog&&<path d="M122 126 Q160 112 151 91 Q145 78 137 91 Q142 109 119 111" fill="none" stroke={p.fur} strokeWidth="17" strokeLinecap="round"/>}
   {isFox&&<path d="M124 125 Q162 135 158 103 Q155 84 141 91 Q135 97 148 106 Q148 120 124 113" fill="none" stroke={p.fur} strokeWidth="18" strokeLinecap="round"/ >}
   <ellipse cx="90" cy="133" rx="48" ry="31" fill={'url(#fur-'+speciesId+')'}/>
   <ellipse cx="66" cy="151" rx="16" ry="9" fill={p.light}/><ellipse cx="114" cy="151" rx="16" ry="9" fill={p.light}/>
   {isKoala&&<g><circle cx="40" cy="61" r="25" fill={p.fur}/><circle cx="40" cy="61" r="15" fill={p.light}/><circle cx="140" cy="61" r="25" fill={p.fur}/><circle cx="140" cy="61" r="15" fill={p.light}/></g>}
   {isCat&&<g><path d="M43 70 L48 24 Q51 16 59 27 L78 48Z" fill={'url(#fur-'+speciesId+')'}/><path d="M102 48 L122 25 Q130 18 133 29 L137 72Z" fill={'url(#fur-'+speciesId+')'}/><path d="M52 48L56 34 68 48M112 48L126 34 128 52" fill="#eaa6a0"/></g>}
   {isRabbit&&<g><path d="M58 61 Q35 5 55 5 Q78 4 77 59Z" fill={p.fur}/><path d="M103 59 Q100 3 124 8 Q144 13 121 66Z" fill={p.fur}/><path d="M60 48Q52 19 59 18Q70 21 70 51M111 51Q111 18 123 20Q131 26 118 53" fill="#e9a9b2"/></g>}
   {isDog&&<g><path d="M48 53 Q22 37 27 72 Q29 97 55 91 L68 68Z" fill={p.dark}/><path d="M116 62 Q142 31 151 61 Q154 89 126 93 L111 73Z" fill={p.dark}/></g>}
   {isFox&&<g><path d="M43 70 L48 24 Q50 16 59 28 L79 51Z" fill={p.fur}/><path d="M101 51 L121 26 Q129 17 133 29 L137 71Z" fill={p.fur}/><path d="M51 48L56 34 68 50M112 50L126 34 129 52" fill={p.light}/></g>}
   {isPanda&&<g><path d="M49 54 Q31 25 49 20 Q68 18 73 46Z" fill={p.dark}/><path d="M107 46 Q112 18 131 21 Q148 28 129 56Z" fill={p.dark}/></g>}
   {isLeopard&&<g><circle cx="52" cy="49" r="12" fill={p.dark}/><circle cx="128" cy="49" r="12" fill={p.dark}/><circle cx="52" cy="49" r="6" fill={p.light}/><circle cx="128" cy="49" r="6" fill={p.light}/></g>}
   <circle cx="90" cy="82" r="49" fill={'url(#fur-'+speciesId+')'}/>
   {(isPanda||isRedPanda)&&<g><ellipse cx="69" cy="79" rx="15" ry="21" transform="rotate(25 69 79)" fill={p.dark}/><ellipse cx="111" cy="79" rx="15" ry="21" transform="rotate(-25 111 79)" fill={p.dark}/><ellipse cx="69" cy="79" rx="6" ry="10" fill="#fff"/><ellipse cx="111" cy="79" rx="6" ry="10" fill="#fff"/></g>}
   {isLeopard&&<g fill={p.dark} opacity=".75"><circle cx="49" cy="94" r="3"/><circle cx="58" cy="111" r="4"/><circle cx="130" cy="96" r="3"/><circle cx="119" cy="112" r="4"/><circle cx="75" cy="39" r="3"/><circle cx="105" cy="39" r="3"/></g>}
   {!(isPanda||isRedPanda)&&<g><ellipse cx="69" cy="81" rx="5" ry="7" fill={p.dark}/><ellipse cx="111" cy="81" rx="5" ry="7" fill={p.dark}/><circle cx="71" cy="78" r="2" fill="#fff"/><circle cx="113" cy="78" r="2" fill="#fff"/></g>}
   {(isPanda||isRedPanda)&&<g><ellipse cx="69" cy="79" rx="4" ry="6" fill={p.dark}/><ellipse cx="111" cy="79" rx="4" ry="6" fill={p.dark}/></g>}
   <ellipse cx="90" cy="105" rx="25" ry="18" fill={p.light}/>
   {isOtter&&<g><ellipse cx="90" cy="101" rx="32" ry="23" fill={p.light}/><path d="M61 106l-13 3m14 3-13 6m70-12 13 3m-14 3 13 6" stroke={p.dark} strokeWidth="2" strokeLinecap="round"/></g>}
   {speciesId==='capybara'&&<ellipse cx="90" cy="102" rx="29" ry="20" fill={p.light}/>}
   <ellipse cx="90" cy="99" rx="5" ry="4" fill={p.dark}/>
   <path d="M90 103q-1 8-8 8m8-8q1 8 8 8" fill="none" stroke={p.dark} strokeWidth="2.5" strokeLinecap="round"/>
   <ellipse cx="58" cy="104" rx="8" ry="4" fill="#f28e9e" opacity=".45"/><ellipse cx="122" cy="104" rx="8" ry="4" fill="#f28e9e" opacity=".45"/>
   <path d="M49 54Q67 25 92 31Q121 29 132 58" fill="none" stroke="url(#shine-'+speciesId+')" strokeWidth="8" strokeLinecap="round" opacity=".8"/>
  </svg>
 </div>
}
