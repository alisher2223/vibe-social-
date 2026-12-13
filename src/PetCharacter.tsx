import type { CSSProperties } from 'react'

type Props = { speciesId: string; className?: string }
const spritePositions: Record<string,string> = {
  red_panda: '0% 0%',
  panda: '50% 0%',
  koala: '100% 0%',
  cat: '0% 100%',
  dog: '50% 100%',
  snow_leopard: '100% 100%',
}
const palettes: Record<string,string> = {
  red_panda:'#a94f35', panda:'#34343d', koala:'#8795a7',
  cat:'#bc8c69', dog:'#c58b53', snow_leopard:'#aeb9c9',
  fox:'#c8753c', rabbit:'#e5d3c7', capybara:'#a87955',
  otter:'#956746', corgi:'#c9864b', shiba_inu:'#c8793c',
}
export default function PetCharacter({ speciesId, className = '' }: Props) {
  const position = spritePositions[speciesId]
  if (position) {
    const style = {
      backgroundPosition: position,
      '--pet-shadow': palettes[speciesId] || '#8b82bd',
    } as CSSProperties
    return <div
      className={'pet-3d-sprite pet-3d-'+speciesId+' '+className}
      style={style}
      role="img"
      aria-label={speciesId.replaceAll('_',' ')+' — 3D питомец'}
    />
  }
  const fallback = { '--pet-shadow': palettes[speciesId] || '#8b82bd' } as CSSProperties
  return <div className={'pet-character-fallback pet-3d-'+speciesId+' '+className} style={fallback} role="img" aria-label={speciesId.replaceAll('_',' ')+' — питомец'}>
    <span>{({fox:'🦊',rabbit:'🐰',capybara:'🦫',otter:'🦦',corgi:'🐕',shiba_inu:'🐕'} as Record<string,string>)[speciesId] || '🐾'}</span>
  </div>
}
