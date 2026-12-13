import type { CSSProperties } from 'react'

type Props = { speciesId: string; className?: string }
const animalEmoji: Record<string,string> = {
 cat:'🐱',panda:'🐼',koala:'🐨',capybara:'🦫',snow_leopard:'🐆',dog:'🐶',
 fox:'🦊',rabbit:'🐰',red_panda:'🐾',penguin:'🐧',otter:'🦦',hamster:'🐹',
 hedgehog:'🦔',deer:'🦌',owl:'🦉',dragon:'🐉',unicorn:'🦄',wolf:'🐺',
 tiger:'🐯',lion:'🦁',bear:'🐻',raccoon:'🦝',horse:'🐴',frog:'🐸',turtle:'🐢'
}
const animalColors: Record<string,string> = {
 cat:'#F6C9C2',panda:'#E8E8F2',koala:'#DCE8F1',capybara:'#EAD0B6',snow_leopard:'#E2E6F0',
 dog:'#F4D5AD',fox:'#FFD2A8',rabbit:'#F8DDEB',red_panda:'#F7D1B7',penguin:'#DCEAF6',
 otter:'#EAD6C3',hamster:'#F7E1B9',hedgehog:'#EADCCB',deer:'#F1D9BC',owl:'#E7DDF5',
 dragon:'#D0F0E6',unicorn:'#F2DFF5',wolf:'#DCE4F2',tiger:'#F8D8A7',lion:'#F6DCA8',
 bear:'#EAD0BC',raccoon:'#E1E5EE',horse:'#EBD0BD',frog:'#D7F0D9',turtle:'#D4EDE3'
}
export default function PetCharacter({ speciesId, className = '' }: Props) {
 const emoji = animalEmoji[speciesId] || '🐾'
 const style = { '--pet-glow': animalColors[speciesId] || '#E6DDFF' } as CSSProperties
 return <div className={'pet-character-3d pet-character-emoji '+className} style={style} role="img" aria-label={speciesId+' — питомец'}>
  <span aria-hidden="true">{emoji}</span>
 </div>
}
