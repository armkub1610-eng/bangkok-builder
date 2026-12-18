import * as T from 'three'
import {streetNames} from '../i18n/th'
import {visual} from '../config/balance'
import type {Cell} from '../sim/city'
type Box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>void
export function streets(scene:T.Scene){
 const windows=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xffd386,transparent:true}),visual.windows)
 const signs=streetNames.map((label,i)=>{
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64
 const g=canvas.getContext('2d')!
 const paint=()=>{g.fillStyle=['#bd283c','#027f74','#772b84'][i];g.fillRect(0,0,256,64);g.strokeStyle='#ffda80';g.lineWidth=4;g.strokeRect(3,3,250,58);g.fillStyle='white';g.font='bold 39px "Noto Sans Thai"';g.textAlign='center';g.fillText(label,128,46,232)}
 paint();const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 document.fonts.ready.then(()=>{paint();map.needsUpdate=true})
 return new T.InstancedMesh(new T.PlaneGeometry(.8,.2),new T.MeshBasicMaterial({map,side:T.DoubleSide}),visual.signs)
 })
 const all=[windows,...signs];scene.add(...all)
 const m=new T.Matrix4()
 function clear(){for(const o of all)o.count=0}
 clear()
 function flush(){for(const o of all){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()}}
 function light(x:number,y:number,z:number,w:number,h:number){
 if(windows.count<visual.windows)windows.setMatrixAt(windows.count++,m.makeScale(w,h,.018).setPosition(x,y,z))
 }
 function draw(c:Cell,cube:Box,horizontal:boolean){
 const x=c.x+.5,z=c.z+.5,k=c.kind,n=Math.abs(c.x*17+c.z*13)
 if(['main','avenue','boulevard','road'].includes(k)){
 for(const d of [-1,1])cube(x+(horizontal?0:d*.476),.12,z+(horizontal?d*.476:0),horizontal?1:.05,.06,horizontal?.05:1,n%2?'#f9f5df':'#db3829')
 if(n%5===0){
 cube(x-.39,.72,z-.39,.03,1.4,.03,'#566068')
 for(const [i,col] of ['#c93535','#fff','#25336e','#25336e','#fff','#c93535'].entries())cube(x-.21,1.39-i*.036,z-.39,.35,.037,.018,col)
 }
 return false
 }
 if(k==='shop'&&c.tier||k==='home'&&c.tier===3){
 const board=signs[n%signs.length]
 if(board.count<visual.signs)board.setMatrixAt(board.count++,m.makeTranslation(x,k==='shop'?.7:.72,z+.51))
 light(x,.3,z+.423,.62,.18)
 if(n%2===0){
 cube(x+.26,.23,z+.7,.35,.21,.18,'#b7d3cc');cube(x+.26,.48,z+.7,.02,.48,.02,'#323539')
 for(let j=0;j<4;j++)cube(x+.08+j*.12,.67,z+.7,.12,.045,.42,j%2?'#fcc941':'#15915e')
 }
 }
 if(k==='home'&&c.tier===1)for(const side of [-1,1])light(x+side*.2,.42,z+.324,.12,.12)
 if(k==='home'&&c.tier===2)light(x-.2,.86,z+.364,.18,.17)
 if(k==='flat'&&c.tier)for(let i=0;i<5;i++)light(x+.5,.4+i*.6,z+1.37,1.3,.17)
 if(k==='temple'||k==='justicehub'||k==='school'||k==='clinic'){
 cube(x-.45,.35,z+.45,.055,.67,.055,'#dfbb5d');cube(x-.45,.7,z+.45,.18,.15,.18,'#ffe5a5');cube(x-.45,.8,z+.45,.25,.06,.25,'#dc4529')
 }
 if(['tower','luxury','hotel','techoffice','socialflat','hostel','conference'].includes(k)){
 const floors=k==='tower'?14:k==='hostel'?3:7
 cube(x,.36,z,.97,.7,.92,'#d2d3cb')
 for(let i=0;i<floors;i++){
 const y=.83+i*.32,w=i>floors*.75?.62:.8
 cube(x,y,z,w,.31,.72,'#386079');cube(x,y+.14,z,w+.05,.04,.78,'#d7dbcd')
 for(let j=0;j<3;j++)if((n+j+i)%3)light(x+(j-1)*.195,y,z+.37,.15,.17)
 }
 cube(x,1+floors*.32,z,.4,.38,.42,'#8b9aa5');return true
 }
 if(['court','crimecourt','prison','probation','youth','jobcenter','justicehub'].includes(k)){
 cube(x,.6,z,.86,1,.68,'#8694a7')
 for(let j=-2;j<=2;j++)cube(x+j*.18,.62,z+.38,.08,1,.1,'#ffebcc')
 for(let j=0;j<3;j++)cube(x,1.13+j*.09,z,.99-j*.21,.1,.88-j*.1,'#435971')
 return true
 }
 if(['factory','mill','carplant','textile','warehouse','gas','burn','cargo','railyard','deepport','riverport'].includes(k)){
 cube(x,.4,z,.9,.74,.85,'#ad9e87')
 for(let j=-1;j<=1;j++)cube(x+j*.29,.82,z,.25,.15,.88,'#5f7987')
 for(const i of [0,1,2,3])cube(x+.3,1+i*.22,z-.28,.15,.22,.15,i%2?'#e4714a':'#eee4cf')
 return true
 }
 if(['farm','orchid','shrimp','beach','seawall','mangrove'].includes(k)){
 cube(x,.14,z,1,.18,1,k==='beach'?'#ebd598':k==='seawall'?'#899399':'#699347')
 for(let j=-2;j<=2;j++)cube(x+j*.185,.24,z,.13,.05,.86,k==='shrimp'?'#59b4bc':k==='beach'?'#ffdf97':'#bad477')
 return true
 }
 if(['skystation','monorail','subway','track','busstation','airport','bridge','ferry','marina'].includes(k)){
 const y=k==='subway'?.25:1.4
 cube(x,y/2,z,.22,y,.24,'#c2bfad');cube(x,y,z,horizontal?1:.58,.15,horizontal?.58:1,'#8f999d')
 for(const j of [-.16,.16])cube(x+(horizontal?0:j),y+.1,z+(horizontal?j:0),horizontal?1:.045,.05,horizontal?.045:1,'#344053')
 if(!['track','bridge'].includes(k)){
 for(const d of [-.4,.4])cube(x+d,y+.34,z,.06,.69,.07,'#cfdfdf')
 for(let i=-4;i<=4;i++)cube(x,y+.81-i*i*.013,z+i*.115,1,.055,.122,'#479ab0')
 }
 return true
 }
 if(['bungalow','resort','poolvilla','beachshop','floating','temple','streetfood','backpack','weekend','market','themepark'].includes(k)){
 cube(x,.39,z,.72,.59,.74,'#ddaf75')
 for(let j=0;j<5;j++)cube(x,.74+j*.089,z,.99-j*.14,.11,.96-j*.14,k==='temple'?'#df642f':'#8a563b')
 if(k==='temple')cube(x,1.32,z,.09,.45,.09,'#ffcb48')
 if(k==='poolvilla')cube(x,.22,z+.43,.75,.08,.18,'#50d4df')
 return true
 }
 return false
 }
 return {draw,clear,flush,frame(day:number,near:boolean){windows.visible=day<.97;windows.material.opacity=1-day;for(const sign of signs){sign.visible=near;sign.material.color.setScalar(1.7-day*.85)}}}
}
