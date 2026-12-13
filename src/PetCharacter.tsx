import {useEffect,useRef} from 'react'

type Props={speciesId:string;className?:string}
type V3=[number,number,number]
const colors:Record<string,{body:string;light:string;dark:string;belly:string;ear:string}> = {
 cat:{body:'#e9a7a0',light:'#ffd0b9',dark:'#9f586c',belly:'#fff0de',ear:'#f28e9a'},
 panda:{body:'#f3eee5',light:'#fff',dark:'#303747',belly:'#fff',ear:'#303747'},
 koala:{body:'#aebbc8',light:'#e2e9ef',dark:'#71869a',belly:'#f8f2ed',ear:'#d6a9b7'},
 capybara:{body:'#b9855d',light:'#e2b58c',dark:'#81563f',belly:'#f5d9b5',ear:'#8e5a43'},
 snow_leopard:{body:'#d9d7d2',light:'#fff',dark:'#858b9b',belly:'#f9f4e9',ear:'#777d8a'},
 dog:{body:'#dca66c',light:'#f4d09c',dark:'#95633f',belly:'#fff0d8',ear:'#9b654b'},
 fox:{body:'#e9854d',light:'#ffbd79',dark:'#a64e37',belly:'#fff1d9',ear:'#633d3c'},
 rabbit:{body:'#e9c9d8',light:'#fff0f4',dark:'#b47c9d',belly:'#fff',ear:'#d88ead'},
 red_panda:{body:'#d97848',light:'#f5b56e',dark:'#7e4a46',belly:'#fff0d6',ear:'#6d4141'},
 penguin:{body:'#475a78',light:'#8199b9',dark:'#26364e',belly:'#f7f5ef',ear:'#26364e'},
 otter:{body:'#a87959',light:'#d6ae8a',dark:'#684a42',belly:'#f6e6d0',ear:'#80533f'},
 hamster:{body:'#e7b77e',light:'#ffe0a8',dark:'#ad7954',belly:'#fff4dc',ear:'#d78d91'},
 hedgehog:{body:'#9b765c',light:'#d0a47b',dark:'#58483f',belly:'#f5dec0',ear:'#c88f82'},
 deer:{body:'#c78d61',light:'#f2c89c',dark:'#8b5a45',belly:'#fff0d7',ear:'#a86e59'},
 owl:{body:'#9877b6',light:'#c7a8dc',dark:'#604c7b',belly:'#f7e8d0',ear:'#75598e'},
 dragon:{body:'#65bdaa',light:'#a4e4d1',dark:'#347d82',belly:'#d9f4d9',ear:'#398b84'},
 unicorn:{body:'#b49ae8',light:'#e8d7ff',dark:'#7865ba',belly:'#fff1fa',ear:'#d98cbf'},
 wolf:{body:'#8293b3',light:'#c5d0e2',dark:'#4e5d7c',belly:'#f2f3f7',ear:'#45536d'},
 tiger:{body:'#e99a43',light:'#ffd18a',dark:'#9a5734',belly:'#fff0d6',ear:'#9d553b'},
 lion:{body:'#d99a45',light:'#ffd18a',dark:'#92552e',belly:'#fff0d6',ear:'#9b633a'},
 bear:{body:'#9b694e',light:'#d5a27b',dark:'#654333',belly:'#f2d8b8',ear:'#754b38'},
 raccoon:{body:'#8993a4',light:'#d9dce4',dark:'#424b5e',belly:'#f5f0e8',ear:'#555f70'},
 horse:{body:'#a96e4b',light:'#e4b58a',dark:'#583c38',belly:'#f3dfc9',ear:'#714638'},
 frog:{body:'#75c78b',light:'#b1e8a6',dark:'#39885e',belly:'#e5f6b9',ear:'#4a9f65'},
 turtle:{body:'#69b99a',light:'#a8dcc0',dark:'#397b6b',belly:'#dcebc2',ear:'#4c927a'}
}
const hex=(h:string):V3=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]
const sphere=()=>{
 const p:number[]=[],n:number[]=[],idx:number[]=[],lat=18,lon=24
 for(let y=0;y<=lat;y++){const a=y*Math.PI/lat;for(let x=0;x<=lon;x++){const b=x*2*Math.PI/lon;const nx=-Math.cos(b)*Math.sin(a),ny=Math.cos(a),nz=Math.sin(b)*Math.sin(a);p.push(nx,ny,nz);n.push(nx,ny,nz)}}
 for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const i=y*(lon+1)+x;idx.push(i,i+lon+1,i+1,i+1,i+lon+1,i+lon+2)}
 return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(idx)}
}
const vs=`attribute vec3 position;attribute vec3 normal;uniform mat4 mvp;uniform mat4 model;varying vec3 vNormal;varying vec3 vPos;void main(){vec4 w=model*vec4(position,1.0);vPos=w.xyz;vNormal=mat3(model)*normal;gl_Position=mvp*vec4(position,1.0);}`
const fs=`precision mediump float;uniform vec3 tint;varying vec3 vNormal;varying vec3 vPos;void main(){vec3 n=normalize(vNormal);vec3 l=normalize(vec3(-.5,.9,1.2));float diff=max(dot(n,l),0.0);float rim=pow(1.0-max(dot(n,normalize(vec3(0.0,0.0,1.0))),0.0),2.0);vec3 c=tint*(.48+diff*.68)+vec3(.48,.58,.85)*rim*.18;gl_FragColor=vec4(c,1.0);}`
const mul=(a:number[],b:number[])=>{const o=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}
const ident=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
const trans=(x:number,y:number,z:number)=>{const m=ident();m[12]=x;m[13]=y;m[14]=z;return m}
const scale=(x:number,y:number,z:number)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]
const rotY=(a:number)=>[Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,0,0,0,1]
const rotX=(a:number)=>[1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1]
const perspective=(f:number,aspect:number,n:number,far:number)=>{const t=1/Math.tan(f/2),o=new Array(16).fill(0);o[0]=t/aspect;o[5]=t;o[10]=(far+n)/(n-far);o[11]=-1;o[14]=2*far*n/(n-far);return o}
export default function PetCharacter({speciesId,className=''}:Props){
 const canvas=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const c=canvas.current;if(!c)return
  const gl=c.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});if(!gl)return
  const compile=(type:number,src:string)=>{const s=gl.createShader(type)!;gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(s));return null}return s}
  const prog=gl.createProgram()!,v=compile(gl.VERTEX_SHADER,vs),f=compile(gl.FRAGMENT_SHADER,fs);if(!v||!f)return
  gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return
  gl.useProgram(prog)
  const geo=sphere(),pb=gl.createBuffer()!,nb=gl.createBuffer()!,ib=gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,geo.p,gl.STATIC_DRAW)
  const pa=gl.getAttribLocation(prog,'position');gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,3,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,geo.n,gl.STATIC_DRAW)
  const na=gl.getAttribLocation(prog,'normal');gl.enableVertexAttribArray(na);gl.vertexAttribPointer(na,3,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geo.i,gl.STATIC_DRAW)
  const mvpLoc=gl.getUniformLocation(prog,'mvp'),modelLoc=gl.getUniformLocation(prog,'model'),tintLoc=gl.getUniformLocation(prog,'tint')
  const p=colors[speciesId]||colors.cat
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let raf=0,start=performance.now(),visible=true
  const draw=(now:number)=>{
   const w=Math.max(1,c.clientWidth),h=Math.max(1,c.clientHeight),dpr=Math.min(devicePixelRatio||1,2)
   if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
   gl.viewport(0,0,c.width,c.height);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   const t=reduced?0:(now-start)/1000,proj=perspective(.72,w/h,.1,30),view=trans(0,0,-4.25),base=mul(proj,view)
   const part=(x:number,y:number,z:number,sx:number,sy:number,sz:number,color:string,rot=0)=>{
    const model=mul(trans(x,y,z),mul(rotY(rot),scale(sx,sy,sz)));gl.uniformMatrix4fv(modelLoc,false,new Float32Array(model));gl.uniformMatrix4fv(mvpLoc,false,new Float32Array(mul(base,model)));gl.uniform3fv(tintLoc,new Float32Array(hex(color)));gl.drawElements(gl.TRIANGLES,geo.i.length,gl.UNSIGNED_SHORT,0)
   }
   const bob=Math.sin(t*2.2)*.055,turn=Math.sin(t*.8)*.10,tail=Math.sin(t*4)*.35
   // back tail and feet
   part(.73,-.48,-.12,.15,.13,.16,p.dark,tail)
   part(.77,-.38,-.12,.13,.13,.13,p.light)
   part(-.34,-.67,-.05,.23,.17,.27,p.dark);part(.34,-.67,-.05,.23,.17,.27,p.dark)
   // torso and belly
   part(0,-.27,0,.68,.67,.53,p.body,turn*.35);part(0,-.39,-.48,.43,.42,.13,p.belly)
   // head, cheek and ears
   const head=mul(trans(0,.48+bob,.05),rotY(turn))
   const headPart=(x:number,y:number,z:number,sx:number,sy:number,sz:number,color:string,rx=0)=>{const model=mul(head,mul(trans(x,y,z),mul(rotX(rx),scale(sx,sy,sz))));gl.uniformMatrix4fv(modelLoc,false,new Float32Array(model));gl.uniformMatrix4fv(mvpLoc,false,new Float32Array(mul(base,model)));gl.uniform3fv(tintLoc,new Float32Array(hex(color)));gl.drawElements(gl.TRIANGLES,geo.i.length,gl.UNSIGNED_SHORT,0)}
   const isRabbit=speciesId==='rabbit',isFox=speciesId==='fox'||speciesId==='red_panda',isBird=speciesId==='penguin'||speciesId==='owl',isBear=speciesId==='bear',isHorse=speciesId==='horse',isRaccoon=speciesId==='raccoon',isLion=speciesId==='lion'
   if(isLion)headPart(0,-.02,-.12,.83,.78,.48,'#a96c35')
   if(isHorse)headPart(-.1,.48,.02,.17,.55,.15,p.dark,-.25)
   headPart(0,0,0,.69,.65,.58,p.body)
   headPart(-.49,.42,-.01,.19,isRabbit?.56:isBear?.34:.27,.17,p.ear,isRabbit?-.18:-.35);headPart(.49,.42,-.01,.19,isRabbit?.56:isBear?.34:.27,.17,p.ear,isRabbit?.18:.35)
   if(isFox||isHorse){headPart(0,-.22,-.45,.37,.25,.2,p.light);headPart(0,-.31,-.60,.10,.08,.08,p.dark)}
   else if(isBird){headPart(0,-.22,-.49,.17,.19,.18,'#F3A94F')}
   else {headPart(0,-.2,-.48,.33,.22,.17,p.belly);headPart(0,-.23,-.63,.07,.055,.05,p.dark)}
   // eyes and tiny highlights
   if(isRaccoon){headPart(-.23,.02,-.535,.16,.13,.035,p.dark);headPart(.23,.02,-.535,.16,.13,.035,p.dark)}
   headPart(-.23,.02,-.55,.065,.09,.045,'#20283C');headPart(.23,.02,-.55,.065,.09,.045,'#20283C')
   headPart(-.25,.055,-.55,.022,.027,.016,'#FFFFFF');headPart(.21,.055,-.55,.022,.027,.016,'#FFFFFF')
   // paws, horns and species details
   part(-.63,-.39,-.25,.18,.28,.19,p.body,Math.sin(t*2)*.08);part(.63,-.39,-.25,.18,.28,.19,p.body,-Math.sin(t*2)*.08)
   if(isLion){headPart(-.52,.5,-.02,.13,.22,.12,'#f0bd68',-.7);headPart(.52,.5,-.02,.13,.22,.12,'#f0bd68',.7)}
   if(isHorse){headPart(-.28,.62,-.02,.10,.31,.08,p.dark,-.35);headPart(.28,.62,-.02,.10,.31,.08,p.dark,.35)}
   if(speciesId==='unicorn'){headPart(0,.68,-.03,.09,.34,.09,'#F8D27A',-.12)}
   if(speciesId==='dragon'){headPart(-.45,.65,-.03,.14,.29,.12,p.dark,-.7);headPart(.45,.65,-.03,.14,.29,.12,p.dark,.7)}
   if(speciesId==='tiger'){headPart(-.49,-.04,-.43,.07,.22,.045,p.dark,-.5);headPart(.49,-.04,-.43,.07,.22,.045,p.dark,.5)}
   if(speciesId==='turtle'){part(0,-.17,-.48,.59,.52,.16,'#A8A66C')}
   if(speciesId==='hedgehog'){for(let k=0;k<7;k++){const a=(k-3)*.19;headPart(a,.45,-.27,.055,.28,.055,p.dark,a)}}
   if(!reduced&&visible&&!document.hidden)raf=requestAnimationFrame(draw)
  }
  const requestDraw=()=>{if(raf===0&&!reduced&&visible&&!document.hidden)raf=requestAnimationFrame(draw)}
  const onVisibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else requestDraw()}
  document.addEventListener('visibilitychange',onVisibility)
  const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);if(visible)requestDraw();else{cancelAnimationFrame(raf);raf=0}}):null
  observer?.observe(c)
  if(reduced)raf=requestAnimationFrame(draw);else requestDraw()
  return ()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',onVisibility);observer?.disconnect();gl.deleteBuffer(pb);gl.deleteBuffer(nb);gl.deleteBuffer(ib);gl.deleteProgram(prog);gl.deleteShader(v);gl.deleteShader(f)}
 },[speciesId])
 return <canvas ref={canvas} className={'pet-character pet-character-3d '+className} aria-label={speciesId+' 3D питомец'}/>
}
