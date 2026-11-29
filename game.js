(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,DPR=Math.min(devicePixelRatio||1,2),keys={},mouse=false,started=false,solo=true,room='BLACK',ws=null;
const menu=document.getElementById('menu'),hud=document.getElementById('hud'),craft=document.getElementById('craft');
const player={x:1.5,y:1.5,a:0,hp:100,hunger:100,wood:0,stone:0,fiber:0,ammo:12,clip:48,invincible:0};
const mapSize=28;let map=[],zombies=[],resources=[],buildings=[],players={};let night=0,last=0,shots=[],lastShot=0;
function resize(){W=innerWidth*DPR;H=innerHeight*DPR;canvas.width=W;canvas.height=H}addEventListener('resize',resize);resize();
function makeMap(){map=Array.from({length:mapSize},()=>Array(mapSize).fill(0));for(let y=0;y<mapSize;y++)for(let x=0;x<mapSize;x++){if(x===0||y===0||x===mapSize-1||y===mapSize-1|| (x===13&&y>19&&y<23)||((x*x+y*y)%97===0))map[y][x]=1}resources=[];for(let i=0;i<90;i++){let x=2+Math.random()*24|0,y=2+Math.random()*24|0;if(!map[y][x]&&Math.hypot(x-player.x,y-player.y)>3){let r=Math.random();resources.push({x:x+.5,y:y+.5,type:r<.45?'wood':r<.75?'stone':'fiber',got:false})}}zombies=[];for(let i=0;i<9;i++){let x,y;do{x=3+Math.random()*22;y=3+Math.random()*22}while(Math.hypot(x-player.x,y-player.y)<8||map[y|0][x|0]);zombies.push({x,y,hp:60,phase:Math.random()*6})}}
makeMap();
function wall(x,y){return map[Math.floor(y)]?.[Math.floor(x)]!==0}
function cast(px,py,angle){let dx=Math.cos(angle),dy=Math.sin(angle);for(let d=.02;d<22;d+=.025){let x=px+dx*d,y=py+dy*d;if(wall(x,y))return d}return 22}
function start(net=false){started=true;solo=!net;menu.classList.add('hidden');hud.classList.remove('hidden');if(matchMedia('(pointer:coarse)').matches||innerWidth<=900)document.getElementById('mobile').classList.remove('hidden');else canvas.requestPointerLock?.();if(net)connect()}
document.getElementById('solo').onclick=()=>start(false);document.getElementById('host').onclick=()=>start(true);document.getElementById('join').onclick=()=>start(true);
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyC')toggleCraft();if(e.code==='KeyE')gather();if(e.code==='KeyB')build()});addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('click',e=>{if(started&&e.pointerType!=='touch'&&document.pointerLockElement===null)canvas.requestPointerLock?.()});addEventListener('mousemove',e=>{if(document.pointerLockElement&&started)player.a+=e.movementX*.002});canvas.addEventListener('mousedown',e=>{if(e.button===0){mouse=true;shoot()}});addEventListener('mouseup',()=>mouse=false);
 let touchAimId=null,touchAimX=0;
 canvas.addEventListener('pointerdown',e=>{if(!started||e.pointerType!=='touch'||e.target!==canvas)return;touchAimId=e.pointerId;touchAimX=e.clientX;canvas.setPointerCapture?.(e.pointerId);e.preventDefault()});
 canvas.addEventListener('pointermove',e=>{if(e.pointerId!==touchAimId)return;player.a+=(e.clientX-touchAimX)*.006;touchAimX=e.clientX;e.preventDefault()});
 function endTouchAim(e){if(e.pointerId===touchAimId){touchAimId=null;e.preventDefault()}}
 canvas.addEventListener('pointerup',endTouchAim);canvas.addEventListener('pointercancel',endTouchAim);
function shoot(){if(performance.now()-lastShot<220)return;lastShot=performance.now();if(player.ammo<=0){toast('Sem munição');return}player.ammo--;ctxSave();let best=null,bestD=99;for(const z of zombies){let dx=z.x-player.x,dy=z.y-player.y,d=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)-player.a;if(Math.abs(Math.atan2(Math.sin(ang),Math.cos(ang)))<.055&&d<10&&d<bestD){best=z;bestD=d}}if(best){best.hp-=35;if(best.hp<=0){let i=zombies.indexOf(best);zombies.splice(i,1);toast('INIMIGO NEUTRALIZADO')}}shots.push({life:.12})}
function ctxSave(){ } // reserved
function gather(){let best=null,d0=.95;for(const r of resources)if(!r.got){let d=Math.hypot(r.x-player.x,r.y-player.y);if(d<d0){d0=d;best=r}}if(best){best.got=true;player[best.type]++;toast('Coletou '+({wood:'madeira',stone:'pedra',fiber:'fibra'}[best.type]))}}
function build(){if(player.wood>=20){player.wood-=20;buildings.push({x:player.x+Math.cos(player.a)*1.5,y:player.y+Math.sin(player.a)*1.5,type:'wall'});toast('Parede construída')}else toast('Precisa de 20 madeira')}
function toggleCraft(){craft.classList.toggle('hidden')}
document.getElementById('closeCraft').onclick=toggleCraft;
document.querySelectorAll('[data-craft]').forEach(b=>b.onclick=()=>craftItem(b.dataset.craft));
function craftItem(t){
  let ok=false;
  if(t==='wall'&&player.wood>=20){player.wood-=20;buildings.push({x:player.x+Math.cos(player.a)*1.5,y:player.y+Math.sin(player.a)*1.5,type:'wall',hp:100});toast('Parede construída');ok=true}
  else if(t==='camp'&&player.wood>=12&&player.stone>=8){player.wood-=12;player.stone-=8;buildings.push({x:player.x+Math.cos(player.a)*1.5,y:player.y+Math.sin(player.a)*1.5,type:'camp'});toast('Fogueira criada');ok=true}
  else if(t==='ammo'&&player.stone>=10&&player.fiber>=5){player.stone-=10;player.fiber-=5;player.clip+=30;toast('30 munições fabricadas');ok=true}
  else if(t==='med'&&player.fiber>=8){player.fiber-=8;player.hp=Math.min(100,player.hp+50);toast('Vida restaurada');ok=true}
  if(!ok)toast('Recursos insuficientes');
  craft.classList.add('hidden');
}
function toast(s){let t=document.getElementById('toast');t.textContent=s;clearTimeout(t._time);t._time=setTimeout(()=>t.textContent='',2200)}
function connect(){room=document.getElementById('room').value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8)||'BLACK';let proto=location.protocol==='https:'?'wss':'ws';ws=new WebSocket(proto+'://'+location.host);ws.onopen=()=>ws.send(JSON.stringify({type:'join',room}));ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.type==='welcome')toast('Sala '+m.room+' conectada');else if(m.type==='state')players[m.id]={x:m.x,y:m.y,a:m.a,net:true};else if(m.type==='leave')delete players[m.id]}}
setInterval(()=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify({type:'state',x:player.x,y:player.y,a:player.a}))},100);
function update(dt){if(!started)return;let speed=(keys.ShiftLeft||keys.ShiftRight?3.2:2.1)*dt;let f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);let dx=Math.cos(player.a)*f*speed+Math.cos(player.a+Math.PI/2)*s*speed,dy=Math.sin(player.a)*f*speed+Math.sin(player.a+Math.PI/2)*s*speed;if(!wall(player.x+dx,player.y))player.x+=dx;if(!wall(player.x,player.y+dy))player.y+=dy;player.hunger-=dt*.12;if(player.hunger<0)player.hp-=dt*2;if(player.hp<=0){player.hp=100;player.x=1.5;player.y=1.5;toast('Você morreu. Renascido no acampamento')}night=(night+dt*.018)%1;for(const z of zombies){z.phase+=dt;let d=Math.hypot(z.x-player.x,z.y-player.y);if(d<9){let a=Math.atan2(player.y-z.y,player.x-z.x),nx=z.x+Math.cos(a)*dt*.55,ny=z.y+Math.sin(a)*dt*.55;if(!wall(nx,z.y))z.x=nx;if(!wall(z.x,ny))z.y=ny;if(d<.65&&player.invincible<=0){player.hp-=8;player.invincible=1;document.getElementById('damage').style.opacity=1;setTimeout(()=>document.getElementById('damage').style.opacity=0,120)}}}player.invincible-=dt;for(const s of shots)s.life-=dt;shots=shots.filter(s=>s.life>0);if(player.ammo===0&&player.clip>0&&keys.KeyR){let n=Math.min(12-player.ammo,player.clip);player.ammo+=n;player.clip-=n}}
function tex(x,y,seed){let n=Math.sin(x*12.989+y*78.233+seed)*43758.5453;return n-Math.floor(n)}
function render(){
  let hh=H/2;
  let dusk=Math.abs(night-.5)*2;
  let grad=ctx.createLinearGradient(0,0,0,hh);
  grad.addColorStop(0, night<.2?'#19242e':night>.7?'#10171e':'#5f7d82');
  grad.addColorStop(.72, night<.2?'#9aa08a':night>.7?'#262b30':'#aeb09a');
  grad.addColorStop(1,'#c5b98d');ctx.fillStyle=grad;ctx.fillRect(0,0,W,hh);
  // sun and clouds
  let sunX=W*(.78-.18*Math.sin(player.a*.15));ctx.fillStyle='rgba(238,205,137,.65)';ctx.beginPath();ctx.arc(sunX,hh*.28,Math.max(18*DPR,22),0,7);ctx.fill();
  ctx.fillStyle='rgba(220,218,198,.18)';for(let i=0;i<7;i++){let cx=((i*260-player.a*35)% (W+400)+W+400)% (W+400)-200,cy=hh*(.12+(i%3)*.11);ctx.beginPath();ctx.ellipse(cx,cy,90*DPR,14*DPR,0,0,7);ctx.fill()}
  // distant tree line
  for(let i=0;i<34;i++){let p=((i*83-player.a*52)% (W+220)+W+220)% (W+220)-110,h=(50+tex(i,3,.2)*95)*DPR;ctx.fillStyle=i%3?'#1b261a':'#20291d';ctx.beginPath();ctx.moveTo(p,hh);ctx.lineTo(p+25*DPR,hh-h);ctx.lineTo(p+50*DPR,hh);ctx.fill()}
  let ground=ctx.createLinearGradient(0,hh,0,H);ground.addColorStop(0,'#5a5a43');ground.addColorStop(.5,'#34382b');ground.addColorStop(1,'#171912');ctx.fillStyle=ground;ctx.fillRect(0,hh,W,hh);
  // perspective ground texture
  for(let y=hh;y<H;y+=Math.max(2*DPR,(y-hh)*.018+2)){let fade=(y-hh)/(hh);let alpha=.04+fade*.09;ctx.fillStyle=`rgba(210,205,150,${alpha})`;ctx.fillRect(0,y,W,Math.max(1*DPR,.7*fade))}
  const FOV=Math.PI/3,cols=Math.ceil(W/2),zbuf=[];
  for(let i=0;i<cols;i++){
    let ang=player.a-FOV/2+FOV*i/cols;let d=cast(player.x,player.y,ang);let ca=Math.atan2(Math.sin(ang-player.a),Math.cos(ang-player.a));d*=Math.cos(ca);
    let h=H*.82/d,cx=i*2,shade=Math.max(.18,1-d/18),noise=tex(Math.floor(player.x+Math.cos(ang)*d),Math.floor(player.y+Math.sin(ang)*d),.2);
    let r=31*shade+noise*18,g=37*shade+noise*15,b=29*shade+noise*8;
    ctx.fillStyle=`rgb(${r|0},${g|0},${b|0})`;ctx.fillRect(cx,hh-h/2,3,h);
    if(i%5===0&&d<12){ctx.fillStyle=`rgba(220,210,170,${.12*(1-d/12)})`;ctx.fillRect(cx,hh-h/2,1,h)}
    zbuf[i]=d;
  }
  // fog veil
  let fog=ctx.createLinearGradient(0,0,0,H);fog.addColorStop(0,'rgba(190,195,170,.08)');fog.addColorStop(.65,'rgba(160,165,145,.03)');fog.addColorStop(1,'rgba(30,32,24,.18)');ctx.fillStyle=fog;ctx.fillRect(0,0,W,H);
  let sprites=[];
  for(const r of resources)if(!r.got)sprites.push({...r,type:r.type});
  for(const z of zombies)sprites.push({...z,type:'zombie',z:true});
  for(const b of buildings)sprites.push({...b,type:b.type,b:true});
  for(const id in players)sprites.push({...players[id],type:'player',z:true});
  sprites.sort((a,b)=>Math.hypot(b.x-player.x,b.y-player.y)-Math.hypot(a.x-player.x,a.y-player.y));
  for(const s of sprites){let dx=s.x-player.x,dy=s.y-player.y,dist=Math.hypot(dx,dy),rel=Math.atan2(dy,dx)-player.a;rel=Math.atan2(Math.sin(rel),Math.cos(rel));if(Math.abs(rel)<.65){let x=W/2+Math.tan(rel)/(Math.tan(FOV/2))*W/2,sz=H*.5/dist,idx=Math.floor((x/W)*cols);if(idx>=0&&idx<cols&&dist<zbuf[idx]+.2){if(s.type==='zombie'||s.type==='player')drawPerson(x,H/2+sz*.05,sz,s.type,s.phase||0);else if(s.type==='wood')drawWood(x,H/2+sz*.12,sz*.25);else if(s.type==='stone')drawStone(x,H/2+sz*.12,sz*.22);else if(s.type==='fiber')drawFiber(x,H/2+sz*.12,sz*.22);else if(s.type==='wall')drawWall(x,H/2+sz*.1,sz);else if(s.type==='camp')drawCamp(x,H/2+sz*.1,sz)}}}
  // weapon silhouette
  ctx.save();ctx.translate(W*.58,H*.83);ctx.fillStyle='#171a17';ctx.beginPath();ctx.moveTo(-44*DPR,45*DPR);ctx.lineTo(-20*DPR,-10*DPR);ctx.lineTo(55*DPR,-25*DPR);ctx.lineTo(95*DPR,28*DPR);ctx.lineTo(125*DPR,85*DPR);ctx.lineTo(-20*DPR,85*DPR);ctx.closePath();ctx.fill();ctx.fillStyle='#30352e';ctx.fillRect(-8*DPR,-18*DPR,82*DPR,18*DPR);ctx.restore();
  if(shots.length){ctx.fillStyle='#ffd89b';ctx.beginPath();ctx.arc(W/2,H/2,5*DPR,0,7);ctx.fill()}
  updatePrompt();updateHUD();
}
function drawPerson(x,y,size,type,phase){
 const s=Math.max(2,size),zombie=type==='zombie';
 ctx.save();ctx.translate(x,y+Math.sin(phase*3)*s*.015);
 ctx.fillStyle=zombie?'#171c19':'#26333a';ctx.beginPath();ctx.ellipse(0,s*.38,s*.18,s*.06,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=zombie?'#56604c':'#5b746f';ctx.fillRect(-s*.12,-s*.05,s*.24,s*.42);
 ctx.fillStyle=zombie?'#76806a':'#a08c70';ctx.beginPath();ctx.arc(0,-s*.16,s*.105,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle=zombie?'#343a31':'#1c2526';ctx.lineWidth=Math.max(2,s*.065);ctx.beginPath();ctx.moveTo(-s*.09,s*.35);ctx.lineTo(-s*.14,s*.58);ctx.moveTo(s*.09,s*.35);ctx.lineTo(s*.14,s*.58);ctx.stroke();
 if(zombie){ctx.fillStyle='#bd503e';ctx.fillRect(-s*.065,-s*.18,s*.035,s*.025);ctx.fillRect(s*.03,-s*.18,s*.035,s*.025)}
 ctx.restore();
}
function drawWood(x,y,size){ctx.save();ctx.translate(x,y);ctx.fillStyle='#463426';ctx.beginPath();ctx.ellipse(0,0,size*.55,size*.3,-.25,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#9a7046';ctx.lineWidth=Math.max(2,size*.12);ctx.beginPath();ctx.moveTo(-size*.35,size*.08);ctx.lineTo(size*.35,-size*.08);ctx.stroke();ctx.restore()}
function drawStone(x,y,size){ctx.save();ctx.translate(x,y);ctx.fillStyle='#77796d';ctx.beginPath();ctx.moveTo(-size*.48,size*.2);ctx.lineTo(-size*.28,-size*.28);ctx.lineTo(size*.05,-size*.4);ctx.lineTo(size*.42,-size*.08);ctx.lineTo(size*.32,size*.3);ctx.closePath();ctx.fill();ctx.strokeStyle='#b4b39c';ctx.lineWidth=Math.max(1,size*.035);ctx.stroke();ctx.restore()}
function drawFiber(x,y,size){ctx.save();ctx.translate(x,y);ctx.strokeStyle='#89905b';ctx.lineWidth=Math.max(2,size*.09);for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(i*size*.18,size*.28);ctx.quadraticCurveTo(i*size*.35,-size*.05,i*size*.12,-size*.38);ctx.stroke()}ctx.restore()}
function drawWall(x,y,size){ctx.save();ctx.fillStyle='#514334';ctx.fillRect(x-size*.32,y-size*.48,size*.64,size*.8);ctx.strokeStyle='#94764e';ctx.lineWidth=Math.max(2,size*.035);for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(x+i*size*.19,y-size*.48);ctx.lineTo(x+i*size*.19,y+size*.3);ctx.stroke()}ctx.restore()}
function drawCamp(x,y,size){ctx.save();ctx.fillStyle='#28251d';ctx.beginPath();ctx.ellipse(x,y+size*.12,size*.35,size*.12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e07a36';ctx.beginPath();ctx.moveTo(x,y-size*.42);ctx.quadraticCurveTo(x+size*.28,y-size*.06,x,y+size*.12);ctx.quadraticCurveTo(x-size*.3,y-size*.08,x,y-size*.42);ctx.fill();ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.moveTo(x,y-size*.22);ctx.quadraticCurveTo(x+size*.12,y-size*.02,x,y+size*.05);ctx.quadraticCurveTo(x-size*.12,y-size*.02,x,y-size*.22);ctx.fill();ctx.restore()}
function updatePrompt(){let near='';for(const r of resources)if(!r.got&&Math.hypot(r.x-player.x,r.y-player.y)<1){near='[E] PEGAR '+r.type.toUpperCase();break}document.getElementById('prompt').textContent=near}
function updateHUD(){document.getElementById('hpnum').textContent=Math.ceil(player.hp);document.getElementById('health').value=player.hp;document.getElementById('hunger').value=player.hunger;document.getElementById('wood').textContent=player.wood;document.getElementById('stone').textContent=player.stone;document.getElementById('fiber').textContent=player.fiber;document.getElementById('ammoNum').textContent=player.ammo+' / '+player.clip;let deg=(player.a*180/Math.PI+90)%360;if(deg<0)deg+=360;let dirs=['L','NO','N','NE','E','SE','S','SW','O'];document.getElementById('heading').textContent=dirs[Math.round(deg/45)%8]}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);
// Mobile touch controls: hold movement, drag the world to look, and tap actions.
document.querySelectorAll('#mobile [data-key]').forEach(button=>{
 const code=button.dataset.key;
 const press=e=>{e.preventDefault();keys[code]=true;button.setPointerCapture?.(e.pointerId)};
 const release=e=>{e.preventDefault();keys[code]=false};
 button.addEventListener('pointerdown',press);
 button.addEventListener('pointerup',release);
 button.addEventListener('pointercancel',release);
 button.addEventListener('lostpointercapture',release);
});
const bindAction=(id,action)=>{
 document.getElementById(id).addEventListener('pointerdown',e=>{e.preventDefault();action()});
};
bindAction('shoot',shoot);
bindAction('collectMobile',gather);
bindAction('craftMobile',toggleCraft);
})();