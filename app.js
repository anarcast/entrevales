/* Aplicação: laço de tempo, câmera, desenho do vale, painéis e controles. */
(() => {
'use strict';
const STEP=50, FPM=120;
const scene=$('scene'), ctx=scene.getContext('2d');
const mini=$('mini'), mctx=mini.getContext('2d');
let sim=null, previous=null, world=null, ground=null, miniGround=null;
let cam={x:800,y:525,z:1.6}, paused=false, rate=1, acc=0, last=performance.now();
let hover=null, pinned=null, following=false, floaters=[], falling=[], uiClock=0, feedKey='';
let sound=false, audio=null, lastSound=0, statics=[];
const markCache=new Map();
function markCanvas(type){
  if(!markCache.has(type)){const c=document.createElement('canvas');c.width=c.height=32;pixelMark(c.getContext('2d'),type);markCache.set(type,c)}
  return markCache.get(type);
}
const TOOLKEYS=['kw','ks','pw','ps','hw','hs','lw','ls','ar','dd','tc'];
const toolSum=b=>TOOLKEYS.reduce((v,k)=>v+(b[k]||0),0);
const foodSum=b=>(b.f||0)+(b.g||0)+(b.m||0);
const goodsLabel=b=>{
  const parts=[['f','frutas'],['g','grãos'],['m','carne'],['w','madeira'],['s','pedra'],['c','conchas'],['v','folhas']].filter(([k])=>(b[k]||0)>.05).map(([k,l])=>fmt(b[k])+' '+l);
  const tools=TOOLKEYS.filter(k=>(b[k]||0)>.05).map(k=>fmt(b[k])+' '+Economy.GOODS[k].name);
  return parts.concat(tools).join(' · ')||'nada';
};
const qty=b=>Economy.KEYS.reduce((v,k)=>v+(b[k]||0),0);
let overlay=false;
const groupColor=g=>g<0?null:['#ffcf67','#7fd6ff','#ff8fb1','#a4f07a','#c6a2ff','#ffa45c','#5ce0c6','#f0f07a'][g%8];
const clock=frame=>{const sec=Math.floor(frame/2);return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')};

// ---------- Configuração ----------
window.defaults=function(){
  const c=Economy.defaults();
 return c;
};
window.newSeed=function(){
  const a=['vale','rio','bosque','pedra','brisa','fogo','raiz','serra','orvalho','trilha','musgo','sol'];
  const b=['claro','alto','manso','fundo','velho','novo','verde','dourado','sereno','largo'];
  return a[Math.floor(Math.random()*a.length)]+'-'+b[Math.floor(Math.random()*b.length)]+'-'+Math.floor(Math.random()*900+100);
};
window.openModal=function(title,html,width=700){
  const modal=$('modal');
  $('caption').textContent=title;
  $('content').innerHTML=html;
  modal.style.width=Math.min(width,innerWidth-22)+'px';
  if(!modal.open)modal.showModal();
  $('content').scrollTop=0;
  return $('content');
};
function notice(text,ms=2600){
  const n=$('notice');n.textContent=text;n.hidden=false;
  clearTimeout(notice.t);notice.t=setTimeout(()=>n.hidden=true,ms);
}
window.launch=function(cfg){
  cfg=JSON.parse(JSON.stringify(cfg));
  if($('modal').open)$('modal').close();
  notice('Gerando o vale…',8000);
  setTimeout(()=>{
    try{start(cfg)}catch(e){console.error(e);notice('Erro ao iniciar: '+e.message,8000)}
  },30);
};
function start(cfg){
  const w=World.make(cfg);
  if(w.starts.length<cfg.population){
    cfg.population=w.starts.length;
    setTimeout(()=>notice('O mapa comportou só '+cfg.population+' cavernas. A população foi ajustada.',4500),2700);
  }
 const rng=World.random(cfg.seed+'sim');
  const s=Economy.create(cfg,w,rng);
  if(sim)previous=sim;
  sim=s;world=w;s.visualOn=Efeitos.g.teto()>0;
  ground=World.paint(w);
  miniGround=document.createElement('canvas');miniGround.width=mini.width;miniGround.height=mini.height;
  const g=miniGround.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(ground,0,0,mini.width,mini.height);
  statics=[];
  for(const d of w.decor)statics.push({kind:'decor',o:d,y:d.y});
  for(const t of w.trees)statics.push({kind:'tree',o:t,y:t.y});
  for(const r of w.rocks)statics.push({kind:'rock',o:r,y:r.y});
  for(const c of w.caves)statics.push({kind:'cave',o:c,y:c.y});
  for(const h of w.shores)statics.push({kind:'shore',o:h,y:h.y-30});
  hover=pinned=null;following=false;floaters=[];falling=[];feedKey='';acc=0;
  $('pin').hidden=true;
  const core=w.funds[0]||w.anchors?.[0]||w.caves[0]||{x:w.w/2,y:w.h/2};cam.x=core.x;cam.y=core.y;cam.z=Math.max(1.3,Math.min(2.2,innerWidth/1000));
  clampCam();
  notice('Simulação iniciada · semente '+cfg.seed+(w.aviso?.length?' · mundo difícil: '+w.aviso.join(', '):''),w.aviso?.length?7000:undefined);
  updateUI(true);
}

// ---------- Tempo ----------
function loop(now){
  const dt=Math.min(120,now-last);last=now;
  if(sim&&!paused){
    acc+=dt*rate;
    let n=0;
    while(acc>=STEP&&n<48){
      for(const a of sim.agents){a.px=a.x;a.py=a.y}
      Economy.advance(sim);
      collect(now);
      acc-=STEP;n++;
    }
    if(n>=48)acc=0;
  }
  if(sim){
    if(following&&pinned?.type==='agent'){
      const a=pinned;cam.x+=(a.x-cam.x)*.12;cam.y+=(a.y-12-cam.y)*.12;clampCam();
    }
    render(now,paused?1:Math.min(1,acc/STEP));
    uiClock+=dt;
    if(uiClock>220){uiClock=0;updateUI()}
  }
  requestAnimationFrame(loop);
}
function collect(now){
  const audible=(x,y)=>{if(!Number.isFinite(x)||!Number.isFinite(y))return false;const p=toScreen(x,y);return p.x>=0&&p.x<=innerWidth&&p.y>=0&&p.y<=innerHeight};
  if(sound)MarcasMapa.cue(sim,now,audible,beep);
  ExercitoVisual.collect(sim);CombateVisual.collect(sim,now);Efeitos.g.coletar(sim,now);
  for(const e of sim.effects){
    if(e.x==null)continue;
    if(e.type==='cut'){
      const t=world.trees.find(t=>t.x===e.x&&t.y===e.y);
      if(t)falling.push({t,start:now,dir:Math.random()<.5?-1:1});
    }
    if(e.type==='eat'&&Math.random()<.6)continue;
    if(['fruit','wood','tool','take','store','give'].includes(e.type)&&!(e.amount>.04))continue;
    floaters.push({type:e.type,x:e.x,y:e.y,start:now,amount:e.amount});
    if(sound&&['pact','raid','cut','betray'].includes(e.type)&&(!MarcasMapa.on(sim)||audible(e.x,e.y)))beep(e.type,now);
  }
  if(floaters.length>160)floaters.splice(0,floaters.length-160);
  for(const e of sim.events.slice(-3))if(sound&&e.type==='rule'&&e.frame===sim.frame&&(!MarcasMapa.on(sim)||audible(sim.all[e.agent]?.x,sim.all[e.agent]?.y)))beep('rule',now);
}
function beep(type,now){
  if(now-lastSound<90)return;lastSound=now;
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    const o=audio.createOscillator(),g=audio.createGain();
    const profile={stone:[440,175,.09,'square'],axe:[160,75,.10,'triangle'],hammer:[245,95,.12,'triangle'],arrow:[1200,480,.09,'triangle'],clash:[790,290,.10,'square'],drum:[95,48,.16,'sine']}[type];
    const f=profile?.[0]||{pact:660,raid:180,cut:120,betray:240,rule:880}[type]||440;
    o.type=profile?.[3]||(type==='raid'||type==='cut'?'square':'triangle');
    o.frequency.setValueAtTime(f,audio.currentTime);
    o.frequency.exponentialRampToValueAtTime(profile?.[1]||f*(type==='pact'||type==='rule'?1.5:.6),audio.currentTime+(profile?.[2]||.16));
    g.gain.setValueAtTime(profile?.[3]==='square'?.025:.05,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+(profile?.[2]||.16)+.04);
    o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+(profile?.[2]||.16)+.06);
  }catch{}
}

// ---------- Câmera e desenho ----------
function resize(){
  const d=devicePixelRatio||1;
  scene.width=Math.round(innerWidth*d);scene.height=Math.round(innerHeight*d);
}
function clampCam(){
  if(!world)return;
  const vw=innerWidth/cam.z/2,vh=innerHeight/cam.z/2;
  cam.x=vw*2>=world.w?world.w/2:Math.max(vw,Math.min(world.w-vw,cam.x));
  cam.y=vh*2>=world.h?world.h/2:Math.max(vh-60,Math.min(world.h-vh+60,cam.y));
}
const toWorld=(sx,sy)=>({x:cam.x+(sx-innerWidth/2)/cam.z,y:cam.y+(sy-innerHeight/2)/cam.z});
const toScreen=(x,y)=>({x:(x-cam.x)*cam.z+innerWidth/2,y:(y-cam.y)*cam.z+innerHeight/2});
function zoom(f,sx=innerWidth/2,sy=innerHeight/2){
  const before=toWorld(sx,sy);
  cam.z=Math.max(.55,Math.min(4.5,cam.z*f));
  const after=toWorld(sx,sy);
  cam.x+=before.x-after.x;cam.y+=before.y-after.y;clampCam();
}
function pos(a,alpha){return {x:a.px==null?a.x:a.px+(a.x-a.px)*alpha,y:a.py==null?a.y:a.py+(a.y-a.py)*alpha}}
function render(now,alpha){
  ExercitoVisual.prepare(sim);MarcasMapa.prepare(sim);
  const heatSites=OficiosVisual.heatSites(sim);
  const d=devicePixelRatio||1;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle='#5f9a4f';ctx.fillRect(0,0,scene.width,scene.height);
  const z=cam.z*d;
  ctx.setTransform(z,0,0,z,scene.width/2-cam.x*z,scene.height/2-cam.y*z);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(ground,0,0);
  const view=toWorld(0,0),end=toWorld(innerWidth,innerHeight);
  const inView=(x,y,m=60)=>x>view.x-m&&x<end.x+m&&y>view.y-m&&y<end.y+m*1.6;
  // Trilhas abertas pelo uso e caminhos construídos.
  if(world.road){
    const GS=world.GS,c0=Math.max(0,Math.floor(view.x/GS)-1),c1=Math.min(world.gc-1,Math.ceil(end.x/GS)+1),r0=Math.max(0,Math.floor(view.y/GS)-1),r1=Math.min(world.gr-1,Math.ceil(end.y/GS)+1);
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      const k=world.road[r*world.gc+c];if(!k)continue;
      const x=c*GS+GS/2,y=r*GS+GS/2;
      ctx.fillStyle=k>=3?'#c9c2b4':k>=2?'#b9a27a':'#a48c5e88';
      const R=k>=2?9:5;
      ctx.fillRect(x-R,y-R*.6,R*2,R*1.2);
      for(const [dc,dr] of [[1,0],[0,1],[1,1],[1,-1]]){
        const c2=c+dc,r2=r+dr;if(c2>=world.gc||r2<0||r2>=world.gr)continue;
        const k2=world.road[r2*world.gc+c2];if(!k2)continue;
        const w=Math.min(k,k2)>=2?6:3;ctx.strokeStyle=Math.min(k,k2)>=2?'#b9a27a':'#a48c5e88';ctx.lineWidth=w;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dc*GS,y+dr*GS);ctx.stroke();
      }
      if(k>=2){ctx.fillStyle='#8a7656';ctx.fillRect(x-3,y,2,1);ctx.fillRect(x+3,y-2,2,1)}
    }
  }
  // Brilho da água.
  ctx.fillStyle='#d9fff4';
  for(const w of world.water){
    if(!inView(w.x,w.y,10))continue;
    const s=Math.sin(now/520+w.t);
    if(s>.55)ctx.fillRect(Math.round(w.x+3*Math.sin(now/900+w.t)),w.y,s>.85?3:2,1);
  }
  if(world.repinta?.length&&typeof MundoPinta!=='undefined'){const g=ground.getContext('2d');for(const r of world.repinta.splice(0))MundoPinta.pedaco(g,world,...r)}
  if(typeof TerraMexida!=='undefined')TerraMexida.desenha(ctx,sim,(x,y)=>inView(x,y,40));
  if(typeof LugaresRaros!=='undefined')LugaresRaros.desenha(ctx,sim,(x,y)=>inView(x,y,80));
  if(typeof Desastres!=='undefined')Desastres.desenha(ctx,sim,(x,y)=>inView(x,y,460));
  if(typeof ObrasLugar!=='undefined')ObrasLugar.desenha(ctx,sim,(x,y)=>inView(x,y,60));
  if(typeof FogoMata!=='undefined')FogoMata.desenha(ctx,sim,(x,y)=>inView(x,y,40));
  if(typeof Fauna!=='undefined')Fauna.desenha(ctx,sim,(x,y)=>inView(x,y,40));
  if(typeof Encosta!=='undefined')Encosta.desenha(ctx,sim,(x,y)=>inView(x,y,70));
  if(typeof Estacoes!=='undefined')Estacoes.pinta(ctx,sim,(x,y)=>inView(x,y,40));
  const items=[];
  for(const c of world.cells){
    if(!inView(c.x,c.y))continue;
    if(c.crop||c.tilled>0)Props.soil(ctx,c);
    if(c.crop)items.push({kind:'crop',o:c,y:c.y+12});
    if(c.moita>.12)Mata.desenha(c,b=>items.push({kind:'decor',o:b,y:b.y}));
    if(c.fence>0)items.push({kind:'fence',o:c,y:c.y+18});
    if(overlay)claimFlag(c);
    if(hover===c||pinned===c){ctx.strokeStyle='#ffe07a';ctx.lineWidth=1;ctx.strokeRect(c.x-24,c.y-24,48,48)}
  }
  for(const L of sim.lands||[]){
    if(L.dead||!inView(L.x,L.y,L.r+20))continue;
    const gap=Lands.gapAt?Lands.gapAt(L):[0],N=L.fence.h.length;
    if(overlay||pinned===L){ctx.save();ctx.strokeStyle=L.seen?'#ffe07acc':'#ffffff55';ctx.setLineDash([5,6]);ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(L.x,L.y,L.r,L.r*.8,0,0,6.2832);ctx.stroke();ctx.restore()}
    for(let i=0;i<N;i++){
      const h=L.fence.h[i];if(!h||L.fence.wet?.[i])continue;
      const a0=L.fence.ang+(i+.1)/N*6.2832,a1=L.fence.ang+(i+.9)/N*6.2832;
      const x0=L.x+L.r*Math.cos(a0),y0=L.y+L.r*.8*Math.sin(a0),x1=L.x+L.r*Math.cos(a1),y1=L.y+L.r*.8*Math.sin(a1);
      ctx.strokeStyle=h===1?'#b0703e':h===2?'#9aa0ad':'#6e7280';ctx.lineWidth=h===1?2:3+h;
      ctx.beginPath();ctx.moveTo(x0,y0-2*h);ctx.lineTo(x1,y1-2*h);ctx.stroke();
      if(h>1){ctx.strokeStyle='#4a4d58';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}
    }
  }
  for(const d of sim.wat?.ditches||[]){if(!d.dead&&inView((d.a.x+d.b.x)/2,(d.a.y+d.b.y)/2,300)){Props.ditch(ctx,d);Obra.vala(ctx,d)}}
  for(const h of sim.arch?.houses||[]){
    if(h.dead||!inView(h.x,h.y,40))continue;
    ctx.save();ctx.translate(h.x,h.y);
    ctx.fillStyle='#8c6a43';ctx.fillRect(-11,-12,22,12);ctx.fillStyle='#6b4a2a';ctx.beginPath();ctx.moveTo(-14,-12);ctx.lineTo(0,-22);ctx.lineTo(14,-12);ctx.fill();
    ctx.fillStyle='#d9b98a';for(let i=0;i<Math.min(5,h.tablets);i++)ctx.fillRect(-9+i*4,-4,3,4);
    ctx.restore();
  }
  if(typeof CasaAdmin!=='undefined')CasaAdmin.desenha(ctx,sim,inView);
  if(sim.pl){
    if(overlay){
      ctx.save();ctx.setLineDash([3,5]);ctx.lineWidth=1.4;
      for(const z of sim.pl.zones){if(z.dead||!inView(z.x,z.y,z.r))continue;ctx.strokeStyle=Planning.COLOR[z.use];ctx.globalAlpha=.35+.4*z.q;ctx.beginPath();ctx.ellipse(z.x,z.y,z.r,z.r*.8,0,0,6.2832);ctx.stroke();ctx.globalAlpha=.8;ctx.fillStyle=Planning.COLOR[z.use];ctx.font='9px sans-serif';ctx.fillText(z.use,z.x-14,z.y)}
      ctx.setLineDash([]);ctx.globalAlpha=.5;ctx.lineWidth=2;ctx.strokeStyle='#d8c9a0';
      for(const r of sim.pl.roads){if(r.dead)continue;ctx.beginPath();ctx.moveTo(r.a.x,r.a.y);ctx.lineTo(r.b.x,r.b.y);ctx.stroke()}
      ctx.restore();
    }
    for(const M of sim.pl.monuments){
      if(!inView(M.x,M.y,60))continue;
      const k=M.built?1:Math.max(.15,M.prog/M.need),w=8+7*M.size;
      ctx.save();ctx.translate(M.x,M.y);ctx.globalAlpha=M.built?1:.65;
      if(M.type==='pirâmide'){
        const steps=2+M.size;for(let i=0;i<steps*k;i++){ctx.fillStyle=i%2?'#c9b27a':'#b39c63';const ww=w*2*(1-i/steps);ctx.fillRect(-ww/2,-i*5,ww,5)}
      }else{
        ctx.fillStyle='#9aa0ad';ctx.fillRect(-w/3,-4,2*w/3,4);ctx.fillRect(-w/5,-4-10*k,2*w/5,10*k);
        if(M.built){ctx.beginPath();ctx.arc(0,-18,3.5,0,6.2832);ctx.fill()}
      }
      ctx.restore();Obra.monumento(ctx,M,now,sim);
    }
  }
  for(const n of world.animals)if(!n.dead&&inView(n.x,n.y)&&!Corpo.levado(sim,n))items.push({kind:'animal',o:n,y:n.y});
  for(const d of world.deposits||[])if(inView(d.x,d.y))items.push({kind:'deposit',o:d,y:d.res==='p'?d.y-40:d.y});
  for(const d of sim.tech?.devices||[])if(!d.dead&&inView(d.x,d.y))items.push({kind:'device',o:d,y:d.y});
  for(const w of sim.works||[])if(inView(w.x,w.y,60))items.push({kind:'work',o:w,y:w.type==='ponte'&&w.done?w.y-30:w.y});
  for(const T of sim.temples||[])if(inView(T.x,T.y,40))items.push({kind:'temple',o:T,y:T.y});
  for(const F of sim.flags||[])if(!F.dead&&inView(F.x,F.y,30))items.push({kind:'flag',o:F,y:F.y});
  for(const it of statics)if(inView(it.o.x,it.o.y))items.push(it);
  // Fundos são fundados durante a simulação: entram a cada quadro.
  for(const f of world.funds)if(inView(f.x,f.y))items.push({kind:'fund',o:f,y:f.y});
  for(const h of sim.hearths||[])if(!h.dead&&inView(h.x,h.y))items.push({kind:'hearth',o:h,y:h.y});
  for(const w of sim.wat?.wells||[])if(!w.dead&&inView(w.x,w.y))items.push({kind:'well',o:w,y:w.y});
  for(const m of sim.fer?.list||[])if(!m.dead&&inView(m.x,m.y))items.push({kind:'smithy',o:m,y:m.y});
  for(const a of sim.agents){const p=pos(a,alpha),f=ExercitoVisual.offset(a);p.x+=f.dx;p.y+=f.dy;if(sumiu(a,now)>=1)continue;if(inView(p.x,p.y))items.push({kind:'agent',o:a,x:p.x,y:p.y})}
  for(const g of sim.graves)if(inView(g.x,g.y))items.push({kind:'grave',o:g,y:g.y-2});
  dentroDe=new Map();for(const a of sim.agents)if(a.dentro)dentroDe.set(a.dentro.caverna,(dentroDe.get(a.dentro.caverna)||0)+1);
  items.sort((a,b)=>(a.y??a.o.y)-(b.y??b.o.y));
  const fallingSet=new Map(falling.map(f=>[f.t,f]));
  for(const it of items){
    const o=it.o;
    if(it.kind==='decor')Art.draw(ctx,o.type,o.x,o.y,o.variant);
    else if(it.kind==='tree'){
      const f=fallingSet.get(o);
      if(f){
        const k=Math.min(1,(now-f.start)/700);
        Art.draw(ctx,'stump',o.x,o.y,o.variant);
        if(k<1){
          ctx.save();ctx.translate(o.x,o.y);ctx.rotate(f.dir*k*k*1.45);ctx.globalAlpha=1-k*k*.6;
          Art.draw(ctx,'wood',0,0,o.variant);ctx.restore();
        }else if(now-f.start<1500){
          ctx.globalAlpha=1-(now-f.start-700)/800;
          for(let j=0;j<3;j++)Art.draw(ctx,'log',o.x+f.dir*(10+j*7),o.y+2-j*2,0);
          ctx.globalAlpha=1;
        }
      }else if(o.removed){Props.stump(ctx,o)}
      else if(o.burning>0){Art.draw(ctx,o.type==='fruit'?'fruit':'wood',o.x,o.y,o.variant,0,0);Props.flames(ctx,o.x,o.y,now)}
      else if(o.regrow>0){Art.draw(ctx,o.regrow<8*FPM?'sapling':'stump',o.x,o.y,o.variant);if(o.burnt){ctx.fillStyle='#2a2228aa';ctx.fillRect(o.x-6,o.y-3,12,4)}}
      else if(o.type==='fruit')Art.draw(ctx,'fruit',o.x+Efeitos.g.tremor(o.uid,now),o.y,o.variant,0,o.stock/o.max);
      else Art.draw(ctx,'wood',o.x+Efeitos.g.tremor(o.uid,now),o.y,o.variant);
      if(overlay)claimFlag(o,o.y-30);
      if(hover===o||pinned===o)ring(o.x,o.y,14,'#ffe07a');
    }else if(it.kind==='deposit'){
      Props.deposit(ctx,o,now);
      if(hover===o||pinned===o)ring(o.x,o.y,14,'#ffe07a');
    }else if(it.kind==='device'){
      Props.device(ctx,o,heatSites.has(o));if(heatSites.has(o))OficiosVisual.chimney(o,now,-12);
      if(hover===o||pinned===o)ring(o.x,o.y,12,'#ffe07a');
    }else if(it.kind==='rock'){
      if(o.removed)continue;
      if(o.stock>.05){Props.ore(ctx,o);Efeitos.g.rachadura(ctx,o)}else{ctx.fillStyle='#6e687e';ctx.fillRect(o.x-6,o.y-3,12,3)}
      if(overlay)claimFlag(o,o.y-22);
      if(hover===o||pinned===o)ring(o.x,o.y,14,'#ffe07a');
    }else if(it.kind==='work'){
      if(!Obra.desenhar(ctx,o,now,sim))Props.work(ctx,o,now,heatSites.has(o));
      if(heatSites.has(o)&&o.type==='fornalha')OficiosVisual.chimney(o,now,-18);
      Obra.depois(ctx,o,now,sim);
      if(hover===o||pinned===o)ring(o.x,o.y,14,'#ffe07a');
    }else if(it.kind==='temple'){
      Props.temple(ctx,o,now);
      if(hover===o||pinned===o)ring(o.x,o.y,26,'#ffe07a');
    }else if(it.kind==='flag'){
      banner(o,now);
      if(hover===o||pinned===o)ring(o.x,o.y,12,'#ffe07a');
    }else if(it.kind==='crop')Props.crop(ctx,o);
    else if(it.kind==='fence')Props.fence(ctx,o);
    else if(it.kind==='animal'){
      {const bid='b'+(o.uid??o.id??''),inv=Efeitos.g.investida(bid,now),rec=Efeitos.g.recuo(bid,now),mx=Math.round((inv?inv.dx*2:0)+(rec?rec.dx:0));
      if(mx){ctx.save();ctx.translate(mx,0)}
      Props.animal(ctx,o,Math.floor(now/160+o.x));
      if(rec&&rec.claro){ctx.globalAlpha=rec.claro;ctx.fillStyle='#fff';ctx.fillRect(Math.round(o.x-7),Math.round(o.y-12),14,10);ctx.globalAlpha=1}
      if(mx)ctx.restore()}
      if(!o.wild&&o.tamer!=null&&overlay)claimFlag(o,o.y-16,o.tamer);
      if(hover===o||pinned===o)ring(o.x,o.y,10,'#ffe07a');
    }else if(it.kind==='cave'){
      Art.draw(ctx,'cave',o.x,o.y,o.id,0,qty(o.stock));
      Props.shelter(ctx,o);
      const mining=sim.agents.find(a=>a.dentro?.caverna===o&&a.task?.kind==='mineCave'&&a.task.phase==='work');
      if(mining)Props.deposit(ctx,{res:mining.task.r,x:o.x+13,y:o.y-22,stock:1,max:1},now);
      if(overlay&&o.owner&&groupColor(o.owner.group))ring(o.x,o.y,26,groupColor(o.owner.group));
      if(o.guards?.size)shield(o.x+14,o.y-26);
      sinalDentro(o);
      // Sinal da caverna (SPEC §24.2, #83): estaca verde = livre; estaca marrom = urso hibernando; ocupada não tem estaca.
      if(o.closed)Tampa.desenhar(ctx,o);
      if(!o.camp&&!o.closed){const hib=o.status==='hibernating',st=hib?'#7a4a22':(!o.owner||o.owner.dead||o.abandoned)?'#5fbf5f':null;if(st){const X=Math.round(o.x)-16,Y=Math.round(o.y)-24;ctx.fillStyle='#3a2a1a';ctx.fillRect(X+1,Y+3,2,9);ctx.fillStyle=st;ctx.fillRect(X-1,Y,7,4);if(hib){ctx.fillStyle='#f0e6d0';ctx.fillRect(X,Y+1,1,1);ctx.fillRect(X+4,Y+1,1,1)}}}
      if(hover===o||pinned===o)ring(o.x,o.y,22,'#ffe07a');
    }else if(it.kind==='shore')Props.shore(ctx,o);
    else if(it.kind==='grave')Props.grave(ctx,o);
    else if(it.kind==='smithy'){Props.smithy(ctx,o,now,heatSites.has(o));if(heatSites.has(o))OficiosVisual.chimney(o,now,-32);if(hover===o||pinned===o)ring(o.x,o.y-8,26,'#ffe07a')}
    else if(it.kind==='well'){Props.well(ctx,o);if(hover===o||pinned===o)ring(o.x,o.y,16,'#ffe07a')}
    else if(it.kind==='hearth'){
      Props.hearth(ctx,o);
      if(o.lit)Art.draw(ctx,'fire',o.x,o.y,0,Math.floor(now/110));
      // Panela de argila instalada sobre a fogueira.
      if(o.pot){ctx.fillStyle='#5c3a24';ctx.fillRect(Math.round(o.x)-6,Math.round(o.y)-13,12,7);ctx.fillStyle='#b8683a';ctx.fillRect(Math.round(o.x)-6,Math.round(o.y)-13,12,2);if(o.lit){ctx.fillStyle='#d8f0ff';ctx.fillRect(Math.round(o.x)-2,Math.round(o.y)-17,1,3);ctx.fillRect(Math.round(o.x)+2,Math.round(o.y)-18,1,3)}}
      if(hover===o||pinned===o)ring(o.x,o.y,18,'#ffe07a');
    }
    else if(it.kind==='fund'){
      if(!o.built){Obra.fundo(ctx,o,now,sim);if(hover===o||pinned===o)ring(o.x,o.y,20,'#ffe07a');continue}
      if(o.wall)Props.wall(ctx,o);
      Props.hall(ctx,o);
      Props.fundLevel(ctx,o);
      Props.depot(ctx,o);
      Obra.fundoPronto(ctx,o,now,sim);
      if(overlay&&groupColor(o.group))ring(o.x,o.y,24,groupColor(o.group));
      plate(o.x,o.y-34,String(o.id+1));
      if(o.guards?.size)shield(o.x+14,o.y-28);
      if(hover===o||pinned===o)ring(o.x,o.y,20,'#ffe07a');
    }else{
      if((o.stock.cr||0)>.5&&o.walking)Props.cart(ctx,it.x,it.y,o.dir<0?-1:1,Math.floor(now/160));
      const f=sumiu(o,now);
      if(f>0){
        // Na boca da caverna: anda até ela, encolhe e escurece; ao sair, o contrário.
        const c=naToca.get(o).c,x=it.x+(c.x-it.x)*f,y=it.y+(c.y-2-it.y)*f,k=1-.6*f;
        ctx.save();ctx.globalAlpha=1-f*f;ctx.filter='brightness('+(1-.7*f).toFixed(2)+')';ctx.translate(x,y);ctx.scale(k,k);ctx.translate(-x,-y);drawAgent(o,x,y,now);ctx.restore();
      }else drawAgent(o,it.x,it.y,now);
    }
  }
  for(const t of sim.fires)if(t.kind==='warFire'&&inView(t.x,t.y))Props.flames(ctx,t.x,t.y,now);
  falling=falling.filter(f=>now-f.start<1500);
  // Ícones flutuantes de ações.
  for(const f of floaters){
    const t=(now-f.start)/1300;
    if(t>=1||!inView(f.x,f.y))continue;
    ctx.globalAlpha=t<.15?t/.15:1-Math.max(0,(t-.55)/.45);
    ctx.drawImage(markCanvas(f.type),Math.round(f.x-7),Math.round(f.y-38-22*t),14,14);
  }
  ctx.globalAlpha=1;
  Obra.quadro(ctx,sim,now);ExercitoVisual.draw(ctx,sim,now,(x,y)=>(!MarcasMapa.on(sim)||cam.z>=.85)&&inView(x,y,20),groupColor);CombateVisual.draw(ctx,sim,now,(x,y)=>(!MarcasMapa.on(sim)||cam.z>=.85)&&inView(x,y,20),groupColor);Efeitos.g.desenharCorpos(ctx,now,actor,(x,y)=>(!MarcasMapa.on(sim)||cam.z>=.85)&&inView(x,y,20));Efeitos.g.desenhar(ctx,now,(x,y)=>(!MarcasMapa.on(sim)||cam.z>=.85)&&inView(x,y,10));
  floaters=floaters.filter(f=>now-f.start<1300);
  weather(now,view,end);
  night(now,alpha,view,end);
  if(typeof MostraLugar!=='undefined')MostraLugar.desenha(ctx,sim,inView,now);
  MarcasMapa.draw(ctx,sim,cam.z,(x,y)=>inView(x,y,20));
  drawMini(alpha);
}
// Tempo: chuva, neve, névoa de calor e céu de tempestade, região por região.
function weather(now,view,end){
  if(typeof Climate==='undefined'||!sim.climate)return;
  for(const r of Climate.overlay(sim)){
    const x0=Math.max(view.x,r.x-r.w/2),x1=Math.min(end.x,r.x+r.w/2),y0=Math.max(view.y,r.y-r.h/2),y1=Math.min(end.y,r.y+r.h/2);
    if(x0>=x1||y0>=y1)continue;
    if(r.event==='tempestade'){ctx.fillStyle='rgba(30,40,70,.28)';ctx.fillRect(x0,y0,x1-x0,y1-y0)}
    else if(r.event==='seca'||r.event==='calor'){ctx.fillStyle='rgba(255,190,90,.10)';ctx.fillRect(x0,y0,x1-x0,y1-y0)}
    else if(r.event==='geada'){ctx.fillStyle='rgba(220,240,255,.16)';ctx.fillRect(x0,y0,x1-x0,y1-y0)}
    const snow=r.temp<.2,rain=r.event==='tempestade'?1:Math.max(0,r.rain-.62)*2.4;
    if(rain<=.05)continue;
    const n=Math.round((x1-x0)*(y1-y0)/9000*rain);
    ctx.fillStyle=snow?'rgba(255,255,255,.85)':'rgba(190,220,255,.55)';
    for(let i=0;i<n;i++){
      const sx=((i*977+r.x)%(x1-x0)),sy=((i*571+now*(snow?.03:.35))%(y1-y0));
      const x=Math.round(x0+sx+(snow?3*Math.sin(now/600+i):-sy*.15)),y=Math.round(y0+sy);
      if(snow)ctx.fillRect(x,y,2,2);else ctx.fillRect(x,y,1,4);
    }
  }
}
// Tarde e noite: o vale escurece e só fogueiras, incêndios e tochas iluminam.
function night(now,alpha,view,end){
  const dark=Life.darkness(sim);
  if(dark<=.01)return;
  ctx.fillStyle=`rgba(14,18,52,${dark})`;
  ctx.fillRect(view.x-10,view.y-10,end.x-view.x+20,end.y-view.y+20);
  ctx.save();ctx.globalCompositeOperation='lighter';
  const glow=(x,y,r,a)=>{
    if(x<view.x-r||x>end.x+r||y<view.y-r||y>end.y+r)return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,`rgba(255,170,80,${a*dark})`);g.addColorStop(1,'rgba(255,170,80,0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  };
  const flick=k=>.85+.15*Math.sin(now/90+k);
  for(const t of sim.fires)glow(t.x,t.y-14,70,.9*flick(t.id));
  for(const h of sim.hearths||[])if(h.lit&&!h.dead)glow(h.x,h.y-8,56,.8*flick(h.id));
  for(const a of sim.agents){
    if(!(a.stock.tc>.05||a.cave.stock.tc>.05&&dist2(a,a.cave)<40))continue;
    if(a.task?.kind==='sleep'&&a.task.phase==='work')continue;
    const p=pos(a,alpha);glow(p.x,p.y-12,34,.7*flick(a.id));
  }
  ctx.restore();
}
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Bandeira com a cor de quem reivindica; dourada se a posse já é reconhecida como propriedade.
function claimFlag(o,y=o.y-20,forced){
  let id=forced;
  if(id==null){const own=Social.owner(sim,o);
    if(!own){
      // Reivindicação de grupo: flâmula triangular na cor do grupo.
      const g=typeof Claims!=='undefined'&&Claims.gowner(sim,o);if(!g)return;
      const c=sim.groups.find(q=>q.id===g.group)?.banner?.c1||groupColor(g.group)||'#ffffff';
      const x=Math.round(o.x+8),yy=Math.round(y);
      ctx.fillStyle='#3d2420';ctx.fillRect(x,yy,1,9);ctx.fillStyle=c;ctx.fillRect(x+1,yy,5,1);ctx.fillRect(x+1,yy+1,4,1);ctx.fillRect(x+1,yy+2,2,1);
      return;
    }
    id=own.id}
  const prop=sim.props?.has(o.uid);
  const x=Math.round(o.x+8),yy=Math.round(y);
  ctx.fillStyle='#3d2420';ctx.fillRect(x,yy,1,9);
  ctx.fillStyle=prop?'#ffcf67':tones[id%tones.length][0];ctx.fillRect(x+1,yy,6,4);
  if(prop){ctx.fillStyle='#fff3c4';ctx.fillRect(x+1,yy,2,1)}
}
// Bandeira de grupo (claims.js): mastro, pano que tremula com as cores e o padrão do grupo e o emblema.
// Sem pano, um mastro com o emblema entalhado no topo. Quanto mais forte, mais alta e mais viva.
const EMBLEM={sol:['.x.x.','..x..','xxxxx','..x..','.x.x.'],lua:['.xx..','x....','x....','x....','.xx..'],peixe:['.....','.xx.x','xxxxx','.xx.x','.....'],
  'árvore':['.xxx.','xxxxx','.xxx.','..x..','..x..'],pedra:['.....','.xxx.','xxxxx','xxxxx','.....'],espiral:['xxxxx','x...x','x.x.x','x.xxx','x....'],
  olho:['.....','.xxx.','x.x.x','.xxx.','.....'],montanha:['.....','..x..','.xxx.','xxxxx','.....'],onda:['.....','.x..x','x.xx.','.....','.....'],
  estrela:['..x..','xxxxx','.xxx.','.x.x.','.....'],cervo:['x...x','.x.x.','.xxx.','..x..','..x..'],'mão':['x.x.x','x.x.x','xxxxx','.xxx.','.xxx.']};
function banner(f,now){
  const b=f.banner||{c1:'#d8473f',c2:'#f4efe2',emblem:'sol',pattern:'liso'};
  const x=Math.round(f.x),y=Math.round(f.y),h=Math.round(22+5*Math.min(2,f.strength));
  ctx.fillStyle='#132b3040';ctx.fillRect(x-3,y,8,2);
  ctx.fillStyle='#3d2420';ctx.fillRect(x,y-h,2,h);ctx.fillStyle='#8a5a3c';ctx.fillRect(x,y-h,1,h);
  ctx.fillStyle='#ffd484';ctx.fillRect(x-1,y-h-2,4,2);
  if(!f.cloth){
    // Mastro entalhado: um disco com o emblema.
    ctx.fillStyle=b.c1;ctx.fillRect(x-4,y-h+1,10,9);ctx.fillStyle='#3d2420';ctx.fillRect(x-4,y-h+10,10,1);
    const E=EMBLEM[b.emblem]||EMBLEM.sol;ctx.fillStyle=b.c2;
    E.forEach((l,r)=>[...l].forEach((z,c)=>{if(z==='x')ctx.fillRect(x-1+c,y-h+3+r,1,1)}));
    return;
  }
  const W=14,H=9,wind=now/260+f.id;
  for(let c=0;c<W;c++){
    const dy=Math.round(1.3*Math.sin(wind+c*.55)*(c/W));
    for(let r=0;r<H;r++){
      let col=b.c1;
      if(b.pattern==='listras'&&r%3===1)col=b.c2;
      else if(b.pattern==='metade'&&c>=W/2)col=b.c2;
      else if(b.pattern==='faixa'&&r>=3&&r<=5)col=b.c2;
      else if(b.pattern==='bordas'&&(r===0||r===H-1||c===W-1))col=b.c2;
      else if(b.pattern==='cruz'&&(r===4||c===6))col=b.c2;
      ctx.fillStyle=col;ctx.fillRect(x+2+c,y-h+1+r+dy,1,1);
    }
  }
  const E=EMBLEM[b.emblem]||EMBLEM.sol,ec=b.pattern==='liso'||b.pattern==='bordas'?b.c2:'#2b2a33';
  ctx.fillStyle=ec;
  E.forEach((l,r)=>[...l].forEach((z,c)=>{if(z==='x'){const cc=5+c;ctx.fillRect(x+2+cc,y-h+3+r+Math.round(1.3*Math.sin(wind+cc*.55)*(cc/W)),1,1)}}));
  // Quem canta junto à bandeira: notas no ar.
  if(f.gather&&sim.frame-f.gather.frame<60&&Math.floor(now/400+f.id)%2){ctx.fillStyle='#fff3c4';const t=(now/30)%20;ctx.fillRect(x+6,y-h-4-t,1,3);ctx.fillRect(x+6,y-h-4-t,2,1)}
}
function ring(x,y,r,color){
  ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y+1,r,r*.42,0,0,Math.PI*2);ctx.stroke();
}
function plate(x,y,text){
  ctx.font='bold 9px Nunito,Arial,sans-serif';
  const w=Math.ceil(ctx.measureText(text).width)+8;
  ctx.fillStyle='#272630e6';ctx.fillRect(Math.round(x-w/2),Math.round(y-7),w,12);
  ctx.fillStyle='#ffcf67';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,Math.round(x),Math.round(y)-1);
}
function shield(x,y){ctx.drawImage(markCanvas('guard'),Math.round(x),Math.round(y),11,11)}
// ---------- O que cada um leva na mão e nas costas ----------
const GOODS_FRAME=g=>!!g.props?.frame;
function packKey(a){
  let best=null,bv=0;
  for(const k in a.stock){if((a.stock[k]||0)<.999)continue;const p=Economy.GOODS[k]?.aff?.pack;if(p&&p>bv){bv=p;best=k}}
  return best;
}
// A ferramenta principal: a que serve para o que a pessoa faz agora; sem tarefa que peça ferramenta, a última usada.
const TASKTOOL={gather:t=>t.r==='w'||t.site?.type==='wood'?'axe':null,clear:()=>'axe',mine:()=>'pick',mineCave:()=>'pick',plant:()=>'hoe',harvest:()=>'hoe',fence:()=>'axe',
  hunt:()=>'spear',assault:()=>'spear',raid:()=>'spear',guard:()=>'spear',slaughter:()=>'spear',build:()=>'axe',upgrade:()=>'pick',extract:()=>'pick'};
const equipMemo=new WeakMap();
function mainTool(a){
  const t=a.task;let kind=t&&TASKTOOL[t.kind]?.(t);
  if(typeof ArmasDistancia!=='undefined'&&ArmasDistancia.on(sim)){
    const used=a.weaponUsedUntil>=sim.frame?a.weaponUsed:ArmasDistancia.weapon(sim,a,t);
    if(used)return {kind:used,stone:used==='bow'};
  }
  const memo=equipMemo.get(a)||{};
  if(!kind)kind=memo.kind;
  if(!kind)return null;
  let best=null,bt=0;
  for(const k in a.stock){if((a.stock[k]||0)<.999)continue;const v=Economy.GOODS[k]?Economy.tierOf(k,kind):0;if(v>bt){bt=v;best=k}}
  if(best){memo.kind=kind;equipMemo.set(a,memo);return {key:best,kind,stone:bt>=2}}
  return null;
}
function drawHeld(a,x,y,dir,now){
  const t=a.task,work=t?.phase==='work'&&!a.walking;
  // Pescando: vara, linha e boia balançando.
  if(work&&(t.kind==='extract'||t.kind==='collect')&&(t.site?.res==='p'||t.site?.kind==='shore')){
    const hx=Math.round(x+dir*5),hy=Math.round(y-12),tx=hx+dir*16,ty=hy-12;
    ctx.strokeStyle='#8a5a3c';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(tx,ty);ctx.stroke();
    const bob=Math.round(1.5*Math.sin(now/260+a.id)),pull=Math.floor(now/1700+a.id)%5===0;
    ctx.strokeStyle='#e8e4d8aa';ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx+dir*4,hy+12+bob+(pull?2:0));ctx.stroke();
    ctx.fillStyle='#d8473f';ctx.fillRect(tx+dir*4-1,hy+11+bob+(pull?2:0),3,2);ctx.fillStyle='#fff';ctx.fillRect(tx+dir*4-1,hy+10+bob+(pull?2:0),3,1);
    if(pull){ctx.fillStyle='#bfe8ff';ctx.fillRect(tx+dir*4-3,hy+14,1,1);ctx.fillRect(tx+dir*4+3,hy+14,1,1)}
    return;
  }
  const T=mainTool(a);if(!T)return;
  const fighting=work&&(t.kind==='assault'||t.kind==='raid'||t.kind==='hunt');
  const swing=work?Math.sin(now/(fighting?65:140)+a.id)*(fighting?1.1:.8):(a.walking?.15*Math.sin(now/120):0);
  ctx.save();ctx.translate(Math.round(x+dir*6),Math.round(y-11));ctx.scale(dir,1);
  if(T.kind==='spear'&&fighting){ctx.translate(2+3*Math.max(0,Math.sin(now/65+a.id)),0);ctx.rotate(-.15)}
  else ctx.rotate(-.5+swing);
  const head=T.stone?'#8f8a9a':'#c79a5a',wood='#7a4a2c';
  ctx.fillStyle=wood;
  if(T.kind==='spear'){ctx.fillRect(-4,-1,16,1);ctx.fillStyle=head;ctx.fillRect(12,-2,3,3);ctx.fillRect(15,-1,1,1)}
  else if(T.kind==='bow'){ctx.strokeStyle=wood;ctx.beginPath();ctx.arc(-1,-2,7,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.strokeStyle='#e2dac7';ctx.beginPath();ctx.moveTo(-1,-9);ctx.lineTo(-1,5);ctx.stroke()}
  else if(T.kind==='dart'){ctx.fillRect(-3,-1,11,1);ctx.fillStyle=head;ctx.fillRect(7,-2,2,3)}
  else if(T.kind==='axe'){ctx.fillRect(-1,-9,1,10);ctx.fillStyle=head;ctx.fillRect(0,-9,3,4);ctx.fillRect(3,-8,1,2)}
  else if(T.kind==='pick'){ctx.fillRect(-1,-9,1,10);ctx.fillStyle=head;ctx.fillRect(-4,-10,8,2);ctx.fillRect(-5,-9,1,1);ctx.fillRect(4,-9,1,1)}
  else if(T.kind==='hoe'){ctx.fillRect(-1,-11,1,12);ctx.fillStyle=head;ctx.fillRect(0,-11,4,2)}
  else if(T.kind==='torch'){ctx.fillRect(-1,-7,1,8);ctx.fillStyle=Math.floor(now/90)%2?'#ffd35a':'#ff6a3c';ctx.fillRect(-2,-10,3,3)}
  else{ctx.fillRect(-1,-8,1,9);ctx.fillStyle=head;ctx.fillRect(-1,-9,3,2)}
  ctx.restore();
  // Golpe: um risco claro no ar no auge do movimento.
  if(fighting&&T.kind!=='bow'&&T.kind!=='dart'&&Math.sin(now/65+a.id)>.85){ctx.fillStyle='#fff7df';ctx.fillRect(Math.round(x+dir*16),Math.round(y-16),2,1);ctx.fillRect(Math.round(x+dir*18),Math.round(y-13),2,1);ctx.fillRect(Math.round(x+dir*16),Math.round(y-10),2,1)}
}
// Roupa e armadura por cima do corpo: cada estilo tem um desenho, cada tintura uma cor.
const CLOTH={vermelho:['#7a1f18','#c0392b'],azul:['#1d3766','#2f63b0'],amarelo:['#8a6a10','#e0b020'],couro:['#4a2c18','#8a5a32'],pele:['#5a4028','#a07850'],cru:['#9a8a6a','#e8dcc0']};
function drawOutfit(a,x,y,k){
  const o=a.outfit,arm=sim.armorOf?.(a)||0;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));if(k!==1)ctx.scale(k,k);
  const R=(px,py,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(px,py,w,h)};
  if(o){
    const [d,c]=CLOTH[o.color]||CLOTH.cru;
    switch(o.style){
      case 'tunica':R(-4,-10,8,8,d);R(-3,-10,6,7,c);R(-3,-6,6,1,d);break;
      case 'manto':R(-5,-11,10,10,d);R(-4,-11,8,9,c);R(-2,-11,4,1,d);break;
      case 'poncho':R(-5,-10,10,6,d);R(-4,-10,8,5,c);R(-4,-5,1,2,c);R(-1,-5,1,2,c);R(2,-5,1,2,c);R(-1,-10,2,1,d);break;
      case 'tanga':R(-3,-4,6,3,d);R(-2,-4,4,2,c);break;
      case 'capa':R(-5,-11,10,9,d);R(-4,-11,8,8,c);R(-4,-20,8,2,d);R(-5,-19,1,6,d);R(4,-19,1,6,d);R(-3,-20,6,1,c);break;
      case 'chapeu':R(-6,-19,12,2,d);R(-3,-22,6,3,c);R(-3,-20,6,1,d);break;
      case 'saia':R(-4,-5,8,4,d);R(-3,-5,6,3,c);R(-3,-3,6,1,'#fff3c4');break;
    }
  }
  if(arm>=.4){R(-4,-10,8,5,'#4a5058');R(-3,-10,6,4,'#9aa4ae');R(-3,-9,6,1,'#dfe6ec')}
  else if(arm>0){R(-4,-10,8,5,'#3d2416');R(-3,-10,6,4,'#7a4a28')}
  ctx.restore();
}
// Entrada na caverna (dentro.js, CV-4): só da tela. 0 = à vista, 1 = já sumiu lá dentro. A partida nunca lê isto.
const naToca=new WeakMap(),semMovimento=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function sumiu(a,now){
  const c=a.dentro?.caverna;let q=naToca.get(a);
  if(!q){if(!c)return 0;naToca.set(a,q={c,f:0,t:now})}
  const d=Math.max(0,Math.min(100,now-q.t))/450;q.t=now;if(c)q.c=c;
  q.f=semMovimento?(c?1:0):Math.max(0,Math.min(1,q.f+(c?d:-d)));
  if(!c&&q.f<=0){naToca.delete(a);return 0}
  return q.f;
}
// Quantos estão dentro: escuro da boca com um pontinho claro por pessoa e o número.
function sinalDentro(c){
  const n=dentroDe.get(c);if(!n)return;
  const x=Math.round(c.x),y=Math.round(c.y)-34;
  ctx.fillStyle='#1c1b24dd';ctx.fillRect(x-9,y-6,18,11);ctx.fillStyle='#ffd98a';ctx.fillRect(x-6,y-3,3,2);ctx.fillRect(x-7,y-1,5,4);
  ctx.fillStyle='#fff7df';ctx.font='bold 8px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(String(n),x+1,y);
}
let dentroDe=new Map();
function drawAgent(a,x,y,now){
  const po=MarcasMapa.on(sim)&&cam.z<.85?null:Poses.de(a,now,undefined,sim);if(po?.dx)x+=po.dx;if(po?.dy)y+=po.dy;
  const mal=Corpo.sinal(sim,a),cav=Corpo.cavalo(sim,a);
  if(overlay&&groupColor(a.group)){ctx.fillStyle=groupColor(a.group)+'88';ctx.beginPath();ctx.ellipse(x,y+1,8,3.4,0,0,Math.PI*2);ctx.fill()}
  if(pinned===a)ring(x,y,11,'#ffe07a');
  else if(hover===a)ring(x,y,11,'#ffffffaa');
  if(cav){Corpo.montaria(ctx,x,y,a.dir,Math.floor(now/120+a.id));y-=Corpo.ALTURA}
  else if(mal){const p=Corpo.passo(mal,a,now);x+=p.dx;y+=p.dy}
  const walk=a.walking&&!cav?(ExercitoVisual.step(a,now)??Math.floor(now/120+a.id)%4):0;
  const asleep=a.task?.kind==='sleep'&&a.task.phase==='work';
  const blink=asleep||(Math.floor(now/90)+a.id*13)%47===0;
  const bob=!a.walking&&a.task?.phase==='work'&&['fruit','wood','tool','raid'].includes(a.taskType)?(Math.floor(now/160+a.id)%2):0;
  // Crianças aparecem menores, crescendo com o corpo; quem dorme fica deitado.
  const k=a.adult?1:.5+.45*Math.min(1,a.dev.body);
  if(asleep){
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(-Math.PI/2*(a.id%2?1:-1));ctx.scale(k,k);
    actor(ctx,0,6,a.look?.tone??a.id%tones.length,0,a.dir,true);ctx.restore();
    if(Math.floor(now/700+a.id)%3===0)ctx.drawImage(markCanvas('sleep'),Math.round(x+2),Math.round(y-20),9,9);
    return;
  }
  const tone=a.look?.tone??a.id%tones.length,dir=a.dir<0?-1:1;
  const running=a.running&&a.walking&&!cav,sitting=a.task?.kind==='pause'&&a.task.phase==='work';
  const run=running?Math.floor(now/70+a.id)%4:walk;
  Aparencia.fundo(ctx,sim,a,x,y-(sitting?0:bob),k,dir,groupColor,sitting?k*.78:k);
  // Mochila nas costas (atrás do corpo).
  const pk=packKey(a);
  if(pk&&a.adult){const g=Economy.GOODS[pk],big=(g.aff?.pack||1)>1.4;ctx.fillStyle='#3d2420';ctx.fillRect(Math.round(x-dir*7-3),Math.round(y-17+(sitting?4:0)),6,big?10:8);ctx.fillStyle=g.props?.Z>.3?'#b9874f':'#8a5a3c';ctx.fillRect(Math.round(x-dir*7-2),Math.round(y-16+(sitting?4:0)),4,big?8:6);if(g.props&&GOODS_FRAME(g)){ctx.fillStyle='#c79a5a';ctx.fillRect(Math.round(x-dir*7-3),Math.round(y-19),1,13)}}
  // Na água, de canoa.
  if(sim.world.wet?.(a.x,a.y)){ctx.fillStyle='#3d2416';ctx.fillRect(Math.round(x-12),Math.round(y-3),24,5);ctx.fillStyle='#8b5a34';ctx.fillRect(Math.round(x-11),Math.round(y-4),22,3);ctx.fillStyle='#c8955c';ctx.fillRect(Math.round(x-10),Math.round(y-4),20,1);ctx.fillStyle='#d8f4ff99';ctx.fillRect(Math.round(x-14),Math.round(y+1),3,1);ctx.fillRect(Math.round(x+11),Math.round(y+1),3,1)}
  // Poeira de quem corre.
  if(running&&run%2===0){ctx.fillStyle='#e9dcc0aa';ctx.fillRect(Math.round(x-dir*8),Math.round(y-1),3,2);ctx.fillRect(Math.round(x-dir*12),Math.round(y-3),2,2)}
  if(sitting){
    // Sentado: corpo mais baixo, encolhido.
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(k,k*.78);actor(ctx,0,0,tone,0,a.dir,blink);ctx.restore();
    if(Math.floor(now/900+a.id)%2){ctx.fillStyle='#ffffffaa';ctx.fillRect(Math.round(x+dir*8),Math.round(y-15-(now/200%4)),2,1)}
  }else if(running){
    // Correndo: inclinado para a frente.
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.transform(1,0,-.16*dir,1,0,0);ctx.scale(k,k);actor(ctx,0,0,tone,run,a.dir,blink);ctx.restore();
  }else if(k<1){ctx.save();ctx.translate(Math.round(x),Math.round(y-bob));ctx.scale(k,k);actor(ctx,0,0,tone,walk,a.dir,blink);ctx.restore()}
  else if(Corpo.velho(a)){ctx.save();ctx.translate(Math.round(x),Math.round(y-bob));ctx.transform(1,0,-.12*dir,1,0,0);actor(ctx,0,0,tone,walk,a.dir,blink);Corpo.cabelo(ctx,a,0,0,1,dir);ctx.restore()}
  else actor(ctx,x,y-bob,tone,walk,a.dir,blink);
  if(sitting||running)Corpo.cabelo(ctx,a,x,y,k,dir,sitting?k*.78:k);
  if(!sitting&&(a.outfit||sim.armorOf?.(a)))drawOutfit(a,x,y-bob,k);
  Aparencia.desenhar(ctx,sim,a,x,y-(sitting?0:bob),k,dir,now,groupColor,sitting?k*.78:k);
  Corpo.desenhar(ctx,mal,a,x,y-(sitting?0:bob),k,dir,now,sitting?k*.78:k);
  Obra.tarefa(ctx,a,x,y,now);
  if(a.adult&&!sitting&&!po?.occupation&&!ExercitoVisual.armed(sim,a))drawHeld(a,x,y-bob,dir,now);
  {if(po&&!sitting){if(po.claro){ctx.globalAlpha=po.claro;ctx.fillStyle='#fff';ctx.fillRect(Math.round(x-6),Math.round(y-bob-22),12,22);ctx.globalAlpha=1}Poses.desenhar(ctx,po.pose,x,y-bob,po.dir,po.t,tone,po);if(po.pose==='martelar')Efeitos.g.martelo(a.id,x,y-bob,po.dir,now);else if(po.occupation)Efeitos.g.oficio(a.id,x,y-bob,po.dir,now,po)}}
  CombateVisual.badge(ctx,sim,a,x,y-bob,now,groupColor,dir);ExercitoVisual.badge(ctx,sim,a,x,y-bob,dir,now,groupColor);
  // Trombou num tronco ou pedra: estrelinhas girando.
  if(a.bumped!=null&&sim.frame-a.bumped<24){const t=now/110;ctx.fillStyle='#ffe07a';for(let i=0;i<3;i++){const an=t+i*2.1;ctx.fillRect(Math.round(x+6*Math.cos(an)),Math.round(y-27+2*Math.sin(an)),2,2)}}
  // Cantando o hino junto à bandeira.
  if(a.singing!=null&&sim.frame-a.singing<40&&Math.floor(now/300+a.id)%2){ctx.fillStyle='#fff3c4';const t=(now/40+a.id*7)%14;ctx.fillRect(Math.round(x+4),Math.round(y-28-t),1,3);ctx.fillRect(Math.round(x+4),Math.round(y-28-t),2,1)}
  // Tocha acesa.
  if(a.stock.tc>.05&&Life.darkness(sim)>.15){ctx.fillStyle='#8b5a3c';ctx.fillRect(Math.round(x+6),Math.round(y-14),1,7);ctx.fillStyle=Math.floor(now/90)%2?'#ffd35a':'#ff6a3c';ctx.fillRect(Math.round(x+5),Math.round(y-17),3,3)}
  if(a.carry&&qty(a.carry)>.05){
    let best='f',bv=0;for(const k of ['f','g','m','w','s'])if((a.carry[k]||0)>bv){bv=a.carry[k];best=k}
    if(toolSum(a.carry)>bv)best='t';
    ctx.drawImage(markCanvas({f:'apple',g:'grain',m:'meat',w:'wood',s:'stone',t:'tool'}[best]),Math.round(x+5),Math.round(y-16),8,8);
  }
  if(a.tokens?.length){ctx.fillStyle='#ffd35a';ctx.fillRect(Math.round(x-9),Math.round(y-14),3,3);ctx.fillStyle='#8a5a1a';ctx.fillRect(Math.round(x-8),Math.round(y-13),1,1)}
  if(a.task?.phase==='work'&&a.taskType&&a.taskType!=='eat'){
    ctx.drawImage(markCanvas(a.taskType),Math.round(x-5),Math.round(y-36),10,10);
    ctx.fillStyle='#1c1b24cc';ctx.fillRect(Math.round(x-7),Math.round(y-25),14,2);
    ctx.fillStyle='#8ce0a4';ctx.fillRect(Math.round(x-7),Math.round(y-25),Math.round(14*a.progress),2);
  }
}
function drawMini(alpha){
  const sx=mini.width/world.w,sy=mini.height/world.h;
  mctx.drawImage(miniGround,0,0);
  for(const c of world.cells)if(c.crop||c.fence){mctx.fillStyle=c.fence?'#c3844d':'#e5ac38';mctx.fillRect(Math.round(c.x*sx)-1,Math.round(c.y*sy)-1,3,3)}
  for(const f of world.funds){mctx.fillStyle=f.built?'#ff9a3c':'#8a7a6a';mctx.fillRect(Math.round(f.x*sx)-2,Math.round(f.y*sy)-2,5,5)}
  for(const t of sim.fires){mctx.fillStyle=Math.random()<.5?'#ff4a2a':'#ffd35a';mctx.fillRect(Math.round(t.x*sx)-1,Math.round(t.y*sy)-1,3,3)}
  for(const n of world.animals)if(!n.dead){mctx.fillStyle=n.species==='lobo'?'#3a3a4a':n.species==='javali'?'#6b4636':n.species==='cervo'?'#a8693c':'#f4efe2';mctx.fillRect(Math.round(n.x*sx),Math.round(n.y*sy),2,2)}
  for(const a of sim.agents){
    mctx.fillStyle=pinned===a?'#ffffff':tones[a.id%tones.length][0];
    mctx.fillRect(Math.round(a.x*sx)-1,Math.round(a.y*sy)-1,3,3);
  }
  MarcasMapa.mini(mctx,sim,sx,sy);
  const v=toWorld(0,0),e=toWorld(innerWidth,innerHeight);
  mctx.strokeStyle='#fff7df';mctx.lineWidth=2;
  mctx.strokeRect(v.x*sx,v.y*sy,(e.x-v.x)*sx,(e.y-v.y)*sy);
}

// ---------- Seleção ----------
function pick(sx,sy){
  const p=toWorld(sx,sy);
  let best=null,bd=1e9;
  const test=(o,x,y,r)=>{const d=Math.hypot(p.x-x,(p.y-y)*1.2);if(d<r&&d<bd){best=o;bd=d}};
  for(const a of sim.agents)if(!a.dentro){const f=ExercitoVisual.offset(a);test(a,a.x+f.dx,a.y+f.dy-9,13)}
  if(best)return best;
  for(const c of world.caves)test(c,c.x,c.y-10,22);
  for(const f of world.funds){
    test(f,f.x,f.y-10,20);
    // Depósitos do fundo desenhados ao lado (caixas no nível 1, casas nos níveis 2 e 3) também abrem o fundo.
    if(f.built){
      if(f.level>=1){test(f,f.x-20,f.y-4,12);test(f,f.x+18,f.y-4,12)}
      if(f.level>=2)test(f,f.x+32,f.y-12,20);
      if(f.level>=3)test(f,f.x-34,f.y-14,22);
      if(f.shelter)test(f,f.x-6,f.y-20,26);
    }
  }
  for(const h of world.shores)test(h,h.x,h.y,10);
  for(const n of world.animals)if(!n.dead)test(n,n.x,n.y-6,11);
  if(best)return best;
  for(const t of world.trees)test(t,t.x,t.y-(t.type==='fruit'?20:18),16);
  for(const r of world.rocks)if(!r.removed)test(r,r.x,r.y-8,14);
  for(const d of world.deposits||[])test(d,d.x,d.y-6,14);
  for(const d of sim.tech?.devices||[])if(!d.dead)test(d,d.x,d.y-8,12);
  for(const w of sim.works||[])if(!(w.type==='templo'&&w.done))test(w,w.x,w.y-8,14);
  for(const T of sim.temples||[])test(T,T.x,T.y-18,24);
  for(const h of sim.arch?.houses||[])if(!h.dead)test(h,h.x,h.y-10,20);
  for(const h of sim.hearths||[])if(!h.dead)test(h,h.x,h.y-6,16);
  for(const w of sim.wat?.wells||[])if(!w.dead)test(w,w.x,w.y-8,16);
  for(const m of sim.fer?.list||[])if(!m.dead)test(m,m.x,m.y-14,24);
  for(const d of sim.wat?.ditches||[])if(!d.dead){const k=Math.min(1,d.done/d.n);for(let i=0;i<=8;i++){const u=k*i/8;test(d,d.a.x+(d.b.x-d.a.x)*u,d.a.y+(d.b.y-d.a.y)*u,10)}}
  for(const F of sim.flags||[])if(!F.dead)test(F,F.x,F.y-18,12);
  if(best)return best;
  const c=world.cellAt(p.x,p.y);
  if(c&&(c.crop||c.fence>0||c.claims.size||c.tilled>0))return c;
  return best;
}
const line=(k,v)=>`<div class="infoLine"><span>${k}</span><b>${v}</b></div>`;
const who=id=>id==null||!sim.all[id]?'ninguém':esc(sim.all[id].name)+(sim.all[id].dead?' †':'');
const taskName=k=>({repararmoinho:'consertar o moinho',picarmo:'picar a pedra do moinho',moleiro:'cuidar do moinho',gather:'coletar',mine:'minerar',plant:'plantar',harvest:'colher',hunt:'caçar',tame:'domesticar',slaughter:'abater',craft:'fabricar',upgrade:'melhorar o abrigo',fence:'cercar',raid:'saquear',guard:'vigiar',shells:'catar conchas',leaves:'colher folhas',ritual:'se reunir',burnoffer:'queimar oferendas',build:'construir',extinguish:'apagar fogo',burn:'atear fogo',redeem:'cobrar marcas',fund:'usar o fundo',assault:'agredir',extract:'extrair recursos',process:'processar',tinker:'experimentar',install:'instalar',collect:'recolher armadilhas',repair:'consertar',clear:'desmatar',plantTree:'replantar',feast:'dar banquetes',attend:'ir a banquetes',market:'ir ao mercado',pave:'calçar caminhos',migrate:'migrar'})[k]||k;
function claimInfo(o){
  if(!o.claims)return '';
  const own=Social.owner(sim,o),prop=sim.props?.get(o.uid);
  const list=[...o.claims.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id,v])=>who(id)+' '+fmt(v,1)).join(' · ');
  return '<hr>'+line('Reivindicado por',own?who(own.id):'ninguém')+
    (list?`<p class="subtle">Força das reivindicações: ${list}</p>`:'')+
    (prop?`<p class="subtle">⚑ Reconhecido como propriedade: ${prop.respect===1?'1 pessoa se comprometeu':prop.respect+' pessoas se comprometeram'} a não usar${prop.respect?'':' (vale a norma geral de respeito)'}.</p>`:own?'<p class="subtle">Ainda não é propriedade: a reivindicação precisa ser respeitada por outras pessoas.</p>':'')+
    (o.guards?.size?line('Vigias agora',[...o.guards].map(g=>esc(g.name)).join(', ')):'')+
    pactsAbout(o);
}
// CV-4: quem está dentro da caverna e o que se conhece dela.
function dentroPainel(o){
  if(o.camp||!Dentro.on(sim))return '';
  const L=Dentro.gente(sim,o),B=sim.agents.filter(a=>a.boca===o);
  return line('Dentro agora',L.length+' / '+Dentro.vagas(o))+(L.length?'<p class="subtle">'+L.map(a=>who(a.id)).join(', ')+'</p>':'')+
    (B.length?'<p class="subtle">Na entrada: '+B.map(a=>who(a.id)).join(', ')+'</p>':'')+
    '<p class="subtle">'+(o.prof?(o.prof>=3?'Caverna profunda':'Caverna rasa')+'. ':'')+CavernasPainel.conhecida(sim,o)+'</p>';
}
function pactsAbout(o){
  const list=sim.pacts.filter(p=>!p.misunderstood&&p.ta.concat(p.tb).some(c=>c.obj===o.uid));
  return list.length?'<div class="infoLine"><span>Acordos sobre isto</span></div>'+list.slice(0,3).map(p=>`<p class="subtle">• ${esc(p.label)}</p>`).join(''):'';
}
function describe(o,dica=false){
  if(!o)return '';
  if(o.type==='agent'){
    const pacts=sim.pacts.filter(p=>Social.sideOf(p,o));
    const avatar=document.createElement('canvas');avatar.width=24;avatar.height=25;
    actor(avatar.getContext('2d'),12,23,o.id%tones.length,0,1);
    const group=sim.groups?.find(g=>g.id===o.group);
    const bad=sim.agents.filter(b=>b!==o&&Social.cheater(o,b.id)).map(b=>esc(b.name));
    const owned=[...(sim.props||[])].filter(([,p])=>p.owner===o.id).length;
    const tools=TOOLKEYS.filter(k=>(o.stock[k]+o.cave.stock[k])>.05).map(k=>Economy.GOODS[k].name);
    const kids=o.kids.map(id=>sim.all[id]).filter(Boolean);
    const alive=kids.filter(k=>!k.dead);
    const rel=(id,l)=>{const x=sim.all[id];return x?esc(x.name)+(x.dead?' (morto'+(x.sex==='f'?'a':'')+')':''):l};
    const cap=o.adult?'adulto'+(o.sex==='f'?'a':''):[Life.canWork(o)?'já trabalha':'',Life.canPact(o)?'já faz acordos':'',Life.canFight(o)?'já sabe se defender':''].filter(Boolean).join(', ')||'depende de quem cuida';
    const SK={f:'coleta',w:'madeira',k:'artesanato',s:'pedra',g:'plantio',h:'caça',b:'construção'};
    const skills=Object.keys(SK).map(k=>[k,Economy.sk(o,k),o.exp[k]||0]).sort((x,y)=>y[1]-x[1]);
    const learned=Object.entries(o.learn).filter(([,v])=>Math.abs(v)>.12).sort((x,y)=>y[1]-x[1]);
    const bar=v=>`<span class="cbar"><i style="width:${Math.round(v*100)}%"></i></span>`;
    const union=Social.exclusivePartner(sim,o);
    const fund=o.fund!=null?world.funds[o.fund]:null;
    const adopt=[...o.adopt].map(g=>Social.groupName(sim,g));
    return {head:`<div class="avatar"><img src="${avatar.toDataURL()}" width="36" style="image-rendering:pixelated" alt=""><div><h3>${esc(o.name)} <small class="subtle">${o.sex==='f'?'♀':'♂'} ${Math.floor(o.age)} anos</small></h3><span class="subtle">${esc(o.action)}</span></div>`,
      body:`<p class="subtle">${esc(o.detail||'')}</p>
      ${line('Energia',fmt(o.energy,0))}<div class="energy"><div style="width:${o.energy}%"></div></div>
      ${line('Saúde',fmt(o.hp,0))}<div class="energy hp"><div style="width:${Math.max(0,o.hp)}%"></div></div>
      ${line('Satisfação',fmt(o.sat,0))}<div class="energy sat"><div style="width:${o.sat}%"></div></div>
      ${typeof Health!=='undefined'&&Health.sick(o)>0?line('Enfermidade',pc(Health.sick(o)))+`<p class="subtle">${Object.entries(o.ills).map(([k,v])=>esc(Health.DIS[k].name)+' ('+pc(v)+')').join(' · ')}</p>`:''}
      ${o.pregnant?line('Grávida',fmt((o.pregnant.until-sim.frame)/FPM,1)+' min para o parto'):''}
      ${!o.adult?line('Desenvolvimento',cap)+`<p class="subtle">Trabalho ${pc(o.dev.work)} · acordos ${pc(o.dev.pact)} · corpo ${pc(o.dev.body)}</p>`:''}
      ${line('Força',fmt(o.strength,2))}${line('Confiança',pc(o.trust))}${line('Solidariedade',fmt(o.solidarity,2))}
      ${line('Status',pc(o.status||0))}${line('Grupo',group?`<span style="color:${groupColor(group.id)}">●</span> ${esc(group.name)} · ${group.members.length} pessoas · liderança ${who(group.leader)}`:'sem grupo')}
      ${adopt.length?line('Segue também as regras de',adopt.map(esc).join(', ')):''}
      ${(t=>t?line('Papel agora',esc(t)):'')(Aparencia.texto(sim,o))}
      ${typeof Encargo!=='undefined'&&!dica?Encargo.de(sim,o).slice(0,5).map((x,i)=>line(i?'':'O que lhe pedem',esc(x.texto))).join(''):''}
      ${(t=>t?line('Corpo agora',esc(t)):'')(Corpo.texto(sim,o))}
      ${o.roles?.length?line('Posições sociais',o.roles.map(esc).join(' · ')):''}
      ${o.service?line('Vínculo com '+who(o.service.patron),esc(o.service.kind)+' · '+pc(o.service.share)+' da produção'):''}
      ${Estratos.views(sim,o).slice(0,5).map(r=>line('Trocas de '+esc(Economy.GOODS[r.k].name),r.seen+' vistas · '+r.heard+' relatadas · liquidez '+pc(Math.min(1,r.liquid)))).join('')}
      ${line('Fundo a que se liga',fund?'fundo '+(fund.id+1):'nenhum')}
      ${line('Língua',esc(Lang.nameOfAgent(sim,o))+(o.langGray?' (fala de transição)':'')+((o.known||[]).filter(k=>k.c>.3).length?' · entende mais '+(o.known||[]).filter(k=>k.c>.3).length:''))}
      ${line('Talento para línguas',pc(Math.min(1,(o.langApt||1)/1.8)))}
      ${(()=>{const g=sim.groups?.find(g=>g.id===o.group);if(!g?.gov)return '';const held=Object.entries(g.gov).filter(([,x])=>x.holders?.includes(o.id)).map(([d])=>d);return (held.length?line('Autoridade reconhecida em',held.join(', ')):'')+(typeof Cargos!=='undefined'?Cargos.texto(sim,g).map(t=>'<p class="subtle">Regra do grupo · '+esc(t)+'.</p>').join(''):'')})()}
      ${o.tech?.size?line('Técnicas que conhece',o.tech.size)+`<p class="subtle">${[...o.tech].slice(0,6).map(id=>esc(Economy.GOODS[sim.tech.byId.get(id)?.out]?.name||id)).join(', ')}</p>`:''}
      ${o.news?.length?`<div class="infoLine"><span>Notícias que guarda</span></div><p class="subtle">${o.news.slice(-3).map(f=>who(f.actor)+' '+({assault:'agrediu',raid:'roubou',fundraid:'saqueou um fundo',breach:'quebrou um compromisso'}[f.kind]||f.kind)+(f.victim!=null?' '+who(f.victim):'')).join('<br>')}</p>`:''}
      ${(o.cutDebt||0)>.5?line('Árvores derrubadas sem replantar',fmt(o.cutDebt,0)):''}
      ${line('Mãe · pai',rel(o.mother,'—')+' · '+rel(o.father,'—'))}
      ${line('Filhos',kids.length?alive.length+' vivos de '+kids.length:'nenhum')}
      ${union!=null?line('União exclusiva com',who(union)):''}
      <hr><div class="infoLine"><span>Cultura</span></div>
      <div class="culture">${Life.TRAIT_TEXT.map((t,i)=>`<span>${t}</span>${bar(o.cul[i])}`).join('')}</div>
      <hr><div class="infoLine"><span>Habilidades (com prática)</span></div>
      <p class="subtle">${skills.slice(0,4).map(([k,v,e])=>SK[k]+' '+fmt(v,2)+(e>1?' · '+fmt(e,0)+' h de prática':'')).join('<br>')}</p>
      ${learned.length?`<p class="subtle">Aprendeu a ${learned.filter(([,v])=>v>0).slice(0,3).map(([k])=>'gostar de '+taskName(k)).concat(learned.filter(([,v])=>v<0).slice(0,2).map(([k])=>'evitar '+taskName(k))).join(', ')}.</p>`:''}
      ${(()=>{const u=Economy.KEYS.filter(k=>Economy.unit(k)&&(o.stock[k]+o.cave.stock[k])>=.999).map(k=>{const n=Math.round(o.stock[k]+o.cave.stock[k]);return (n>1?n+' × ':'')+Economy.GOODS[k].name});return line('Ferramentas e utensílios',u.length?u.map(esc).join(', '):'nenhum')})()}
      ${line('Fôlego',fmt(o.stamina??100,0)+(o.running?' · correndo':o.task?.kind==='pause'?' · descansando':''))}
      ${(()=>{const pk=packKey(o);return pk?line('Mochila',esc(Economy.GOODS[pk].name)):''})()}
      ${o.ident!=null&&o.group>=0?line('Identificação com o grupo',pc(o.ident)+(o.initiated>0?' · passou pelo rito':o.initiated==null&&o.adult?' · ainda sem rito de passagem':'')):''}
      ${(()=>{const g=sim.groups?.find(g=>g.id===o.group);return g?.hymn?line('Bandeira e hino',esc(g.banner.emblem+', '+g.banner.pattern)+' · «'+esc(g.hymn.name)+'»'):''})()}
      ${o.genome?`<hr><div class="infoLine"><span>Genoma</span></div><p class="subtle" style="font-family:monospace;font-size:10px;word-break:break-all">${Object.entries(o.genome).filter(([k])=>k!=='comportamento').map(([k,v])=>k+' '+v).join('<br>')}</p>
      <div class="infoLine"><span>Programa de comportamento</span></div><p class="subtle">${Genome.describe(sim,o).map(r=>(r.on?'<b>▶</b> ':'· ')+esc(r.text)+` <span style="opacity:.6">(peso ${pc(r.w)}, rigidez ${pc(r.rig)})</span>`).join('<br>')}</p>`:''}
      ${line('Marcas de crédito',o.tokens.length?o.tokens.length+' (de '+[...new Set(o.tokens.map(t=>sim.all[t.issuer].name))].map(esc).join(', ')+')':'nenhuma')}
      ${line('Bens reconhecidos como seus',owned)}
      ${bad.length?`<p class="subtle">Considera trapaceiros: ${bad.slice(0,5).join(', ')}</p>`:''}
      <hr><div class="infoLine"><span>Em mãos</span></div><p class="subtle">${goodsLabel(o.stock)}</p>
      ${qty(o.carry)>.01?`<div class="infoLine"><span>Levando</span></div><p class="subtle">${goodsLabel(o.carry)}</p>`:''}
      <div class="infoLine"><span>Abrigo (nível ${o.cave.level})</span></div><p class="subtle">${goodsLabel(o.cave.stock)}</p>
      <hr><div class="infoLine"><span>Pactos e crenças</span><b>${pacts.length}</b></div>${pacts.length?pacts.map(p=>`<p class="subtle">• ${esc(p.label)}${p.misunderstood?' · crença unilateral':''}${p.misses>=1?' · '+Math.floor(p.misses)+' falha'+(p.misses>=2?'s':''):''}</p>`).join(''):'<p class="subtle">Nenhum pacto ativo.</p>'}`};
  }
  if(o.kind==='smithy'){const ow=sim.all[o.owner];return {head:`<h3>Oficina do ferreiro</h3>`,
    body:`<p class="subtle">Edifício fixo. Quem tem acesso funde minério em barra com carvão, forja ferramentas e armaduras com barra e conserta a oficina. Estranhos pagam uma taxa em espécie ao dono, se ele a deixar aberta.</p>${line('Dono',ow?esc(ow.name):'—')}${line('Aberta a estranhos',o.open?'sim':'não')}${line('Estado',pc(o.integrity))}${line('Barras fundidas',fmt(o.smelted,1))}${line('Peças forjadas',o.forged)}${line('Taxas recebidas',fmt(o.fees,2))}${line('Quem usou',o.users.size)}`}}
  if(o.kind==='well')return {head:`<h3>Poço</h3>`,
    body:`<p class="subtle">Reduz a disenteria de quem mora até 220 passos. Quanto mais longe da água, menos rende; entope com o tempo e precisa ser limpo por quem o usa.</p>${line('Água',pc(o.q/Math.max(.01,o.q0)))}${line('Rendimento de origem',pc(o.q0))}${line('Quem o usou há pouco',o.users.size)}`};
  if(o.kind==='ditch')return {head:`<h3>Vala de irrigação${o.built?'':' (em obras)'}</h3>`,
    body:`<p class="subtle">Liga a margem a lotes plantados, um trecho de cada vez. Pronta, aumenta a fertilidade dos lotes no corredor. Assoreia e cai se ninguém a limpar.</p>${line('Trechos',o.done+' / '+o.n)}${line('Lotes irrigados',o.irrigated||0)}${line('Assoreamento',pc(o.silt))}${line('Quem trabalhou nela',o.builders?.size||0)}`};
  if(o.kind==='hearth'){
    const cap=Fogueiras.CAP[o.type],fund=o.fund!=null?world.funds[o.fund]:null;
    return {head:`<h3>${mark('fire')} Fogueira de ${o.type==='stone'?'pedra':'madeira'}${o.lit?'':' (apagada)'}</h3>`,
      body:`<p class="subtle">${o.type==='stone'?'Se o combustível acaba, apaga, mas as pedras ficam e ela pode ser reacendida com madeira.':'Se o combustível acaba, a fogueira some.'} Precisa de madeira para continuar acesa. Quem cozinha, defuma ou funde por perto a usa.</p>
      ${line('Combustível',fmt(o.fuel,0)+' / '+cap+' min')}${line('Quem a usou há pouco',o.users.size)}${line('Alimentada',o.fed+' vez'+(o.fed===1?'':'es'))}
      ${fund?line('Junto ao fundo','Fundo '+(fund.id+1)):'<p class="subtle">Não faz parte de nenhum fundo comum.</p>'}
      ${(()=>{const L=Fogueiras.dutiesOn(sim,o);return L.length?'<hr><div class="infoLine"><span>Obrigações</span><b>'+L.length+'</b></div>'+L.map(d=>'<p class="subtle">• '+esc(Fogueiras.describe(sim,d))+' · '+d.fed+' cumprida'+(d.fed===1?'':'s')+', '+d.missed+' falha'+(d.missed===1?'':'s')+'</p>').join(''):''})()}`};
  }
  if(o.kind==='tablets')return {head:`<h3>Casa de tabuletas</h3>`,
    body:`<p class="subtle">Guarda o registro de pactos e dívidas. ${o.keeper!=null&&sim.all[o.keeper]?'Administrador: '+esc(sim.all[o.keeper].name)+'.':'Sem administrador agora.'}</p>${line('Tabuletas',o.tablets)}${typeof RegistrosFundo!=='undefined'?RegistrosFundo.panel(sim,o):''}`};
  if(o.kind==='cave')return {head:`<h3>${mark('cave')} ${o.owner?'Abrigo de '+esc(o.owner.name):CavernaUso.on(sim)?'Caverna sem titular':'Caverna livre'}${o.owner&&o.abandoned?' (abandonado)':''}${o.status==='hibernating'?' · urso hibernando':''}${o.closed?' · '+(o.closed.modo==='queda'?'boca derrubada':'tampada com pedras'):''}</h3>`,
    body:`<p class="subtle">${o.owner?'':CavernaUso.on(sim)?'Sem titular reconhecido. O uso e a posse dependem da entrada, da preparação e dos acordos. ':'Ninguém a ocupou ainda: qualquer pessoa pode reivindicá-la, guardar coisas nela e melhorá-la. '}${CavernaUso.on(sim)?`Pilha do abrigo: ${CavernaUso.caveCapacity(o)} unidades. ${CavernaUso.externalCapacity(sim,o)>0?`Estruturas construídas acrescentam ${CavernaUso.externalCapacity(sim,o)} unidades ao pouso. `:''}Melhorias preservam o abrigo.`:`Guarda até ${CavernaUso.capacity(sim,o,Economy.CAVE_CAP[o.level])} unidades. Melhorias com madeira e pedra aumentam a capacidade e reduzem o apodrecimento.`}</p>
    ${line('Nível',o.level+' / '+(Economy.CAVE_CAP.length-1))}${CavernaUso.on(sim)&&o.upgradePaid?line('Materiais já aplicados',goodsLabel(o.upgradePaid.goods)):''}${line(CavernaUso.on(sim)?'Ocupação do pouso':'Ocupação',fmt(CavernaUso.on(sim)?sim.econ.load(o.stock):qty(o.stock),1)+' / '+CavernaUso.capacity(sim,o,Economy.CAVE_CAP[o.level]+(o.silo?Economy.SILO_CAP:0)))}
    <p class="subtle">${goodsLabel(o.stock)}</p>${line('Vigias agora',o.guards.size)}${dentroPainel(o)}${pactsAbout(o)}`};
  if(o.kind==='flag'){
    const g=sim.groups.find(q=>q.id===o.group),b=o.banner||{};
    const near=sim.agents.filter(x=>Math.hypot(x.x-o.x,x.y-o.y)<o.radius);
    return {head:`<h3>Bandeira de ${esc(g?.name||'um grupo que já não existe')}</h3>`,
      body:`<p class="subtle">${o.cloth?'Pano':'Mastro entalhado'} com ${esc(b.emblem||'?')} (${esc(b.pattern||'liso')}). Fincada por ${who(o.by)}. Reforça o que o grupo reivindica num raio de ${Math.round(o.radius)} passos; enfraquece se ninguém a vigia nem canta junto dela.</p>
      ${line('Força',fmt(o.strength,2))}${g?.hymn?line('Hino','«'+esc(g.hymn.name)+'»'):''}
      ${line('Vigias agora',[...(o.guards||[])].filter(x=>!x.dead).length)}${line('Gente por perto',near.length+' ('+near.filter(x=>x.group===o.group).length+' do grupo)')}`};
  }
  if(o.kind==='shore')return {head:`<h3>${mark('shell')} Conchas na beira do rio</h3>`,
    body:`${line('Conchas',fmt(o.stock)+' / '+fmt(o.max,1))}<p class="subtle">Não alimentam nem servem de ferramenta. Valem só pelo que cada cultura atribui a elas: guardar, trocar ou oferecer em reuniões.</p>`};
  if(o.kind==='fund'&&!o.built){
    const need=Economy.FUND_BUILD,p=o.progress;
    const top=[...o.builders.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([id])=>who(id)).join(', ');
    return {head:`<h3>${mark('build')} Clareira ${o.id+1} · fundo por construir</h3>`,
      body:`<p class="subtle">Ninguém pertence a um fundo por natureza. Este lugar só vira fundo comum se alguém trouxer material e trabalho, por vontade própria, por pacto ou por norma.</p>
      ${line('Madeira',fmt(p.w)+' / '+need.w)}${line('Pedra',fmt(p.s)+' / '+need.s)}${line('Trabalho',fmt(p.h)+' / '+need.h+' h')}
      ${top?`<p class="subtle">Quem já ajudou: ${top}</p>`:''}${pactsAbout(o)}`};
  }
  if(o.kind==='fund'){
    const g=sim.groups?.find(g=>g.id===o.group);
    const top=[...o.depositors.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id])=>who(id)).join(', ');
    const linked=sim.agents.filter(a=>a.fund===o.id).length;
    const sleeping=sim.agents.filter(a=>a.task?.kind==='sleep'&&a.task.site===o).length;
    const CC=typeof Conselhos!=='undefined'?Conselhos.of(sim,o):null;
    const mostra=CC&&typeof FundoMostra!=='undefined'&&FundoMostra.on(sim);
    const cons=mostra?line('Membros',CC.mem.size)+line('Coesão · sobrecarga informacional',pc(Math.min(1,CC.cohesion))+' · '+fmt(CC.load,2))+(CC.fed!=null?line('Federado com','fundo '+(CC.fed+1)+(CC.delegate!=null?' · delegado '+who(CC.delegate):'')):'')+(typeof DoisCargos!=='undefined'&&DoisCargos.texto(sim,CC)?'<p class="subtle">'+esc(DoisCargos.texto(sim,CC))+'.</p>':'')+(dica?'':FundoMostra.painel(sim,o)):CC?line('Regime de coordenação',Conselhos.NOME[CC.regime]+' · '+CC.mem.size+' membros')+line('Coesão · sobrecarga informacional',pc(Math.min(1,CC.cohesion))+' · '+fmt(CC.load,2))+(CC.regime==='plano'&&CC.planner!=null?line('Planejador',who(CC.planner)+(CC.entrenched?' (entrincheirado)':'')):'')+(CC.regime==='jfi'&&CC.iter?line('Iteração participativa',CC.iter+' rodadas · desajuste '+pc(Math.min(1,CC.resid||0))):'')+(CC.fed!=null?line('Federado com','fundo '+(CC.fed+1)+(CC.delegate!=null?' · delegado '+who(CC.delegate):'')):'')+'<p class="subtle">O regime sai do voto dos membros quando há coesão e língua comum. Muita gente para pouca informação favorece delegar.</p>':'';
    const goodCoord=CC&&!mostra&&sim.cfg.regimePorBem!==0&&!CC.forced?Object.entries(CC.goodRegimes||{}).map(([k,r])=>
      line(Economy.GOODS[k]?.name||k,Conselhos.NOME[r])).join(''):'';
    const trial=CC&&!mostra&&sim.cfg.regimePorBem!==0&&!CC.forced&&CC.trial?
      line('Experimento em andamento',(Economy.GOODS[CC.trial.good]?.name||CC.trial.good)+' · '+Conselhos.NOME[CC.trial.regime]+' · '+Math.max(0,Math.ceil((CC.trial.until-sim.frame)/120))+' min'):'';
    return {head:`<h3>${mark('build')} Fundo comum ${o.id+1}</h3>`,
    body:`${!dica&&typeof QuadroFundo!=='undefined'?QuadroFundo.painel(sim,o):''}${line('Pessoas ligadas a ele',linked)}${cons}${goodCoord}${trial}<p class="subtle">A ligação vem de depósitos, ajuda na construção, pactos e de conviver com quem o usa.</p>
    ${line('Abrigo coletivo',o.shelter?'nível '+o.shelter+' · '+sleeping+' dormindo agora':'não há')}
    ${o.shelter<Economy.SHELTER_UP.length?`<p class="subtle">Próxima melhoria: madeira ${fmt(o.sprog.w)}/${Economy.SHELTER_UP[o.shelter].w} · pedra ${fmt(o.sprog.s)}/${Economy.SHELTER_UP[o.shelter].s} · trabalho ${fmt(o.sprog.h)}/${Economy.SHELTER_UP[o.shelter].h} h</p>`:''}
    <p class="subtle">À noite, protege mais quanto mais gente dorme ali e quanto mais gente vigia.</p>
    ${line('Conchas oferecidas',fmt(o.offerings||0))}
    ${typeof TomaFundo!=='undefined'&&TomaFundo.texto(sim,o)?line('Quem manda no fundo',TomaFundo.texto(sim,o)):''}
    ${typeof Descontos!=='undefined'?Descontos.texto(sim,o).map(d=>line('Separa '+Math.round(100*d.parte)+'%: '+d.nome,fmt(d.tem,1)+' guardado · '+d.votos+' votos')).join(''):''}
    ${typeof Objetivos!=='undefined'&&!(typeof QuadroFundo!=='undefined'&&QuadroFundo.on(sim)&&!dica)?Objetivos.texto(sim,o).map(x=>line(x[0],esc(x[1]))).join(''):''}
    ${typeof Cabeca!=='undefined'?Cabeca.texto(sim,o).map(x=>line(x[0],x[1])).join(''):''}
    ${typeof Faixa!=='undefined'?Faixa.texto(sim,o,fmt).map(x=>line(x[0],x[1])).join(''):''}
    ${typeof Zelo!=='undefined'?Zelo.texto(sim,o).map(x=>line(x[0],esc(x[1]))).join(''):''}
    ${!dica&&typeof Caderno!=='undefined'?Caderno.painel(sim,o):''}
    ${typeof FundoVivido!=='undefined'&&o.meta?line('Reserva combinada',fmt(o.meta.porPessoa,1)+' de comida por pessoa · '+o.meta.sim+' de '+o.meta.votos+' votos'):''}
    ${line('Nível',o.level+' / '+(Economy.FUND_CAP.length-1))}${line('Ocupação',fmt(qty(o.stock),1)+' / '+Economy.FUND_CAP[o.level])}
    ${sim.rules.filter(r=>r.site===o.id).length?'<div class="infoLine"><span>Normas votadas para este lugar</span></div>'+sim.rules.filter(r=>r.site===o.id).map(r=>'<p class="subtle">• '+esc(r.label)+'</p>').join(''):''}
    <p class="subtle">${goodsLabel(o.stock)}</p>
    <hr>${line('Saque máximo',pc(o.quota.cap))}${line('Contribuição mínima',pc(o.quota.min))}
    ${line('Grupo que mais o usa',g?`<span style="color:${groupColor(g.id)}">●</span> ${esc(g.name)} · liderança ${who(g.leader)}`:'nenhum')}
    ${top?`<p class="subtle">Principais contribuintes recentes: ${top}</p>`:''}
    ${line('Vigias agora',o.guards.size)}${!dica&&typeof Potes!=='undefined'?Potes.noFundo(sim,o):''}${pactsAbout(o)}`};
  }
  if(o.kind==='plot'){
    const kn=sim.agents.map(a=>a.know?.get(o.id)).filter(Boolean);
    const guess=kn.length?kn.reduce((v,k)=>v+k.sum/k.n,0)/kn.length:null;
    const cr=o.crop;
    return {head:`<h3>${mark('plant')} Terreno</h3>`,
      body:`${line('Fertilidade real',o.arable?pc(o.fert):'alagado')}
      <p class="subtle">${kn.length?(kn.length>1?kn.length+' pessoas têm':'1 pessoa tem')+' alguma estimativa desta terra, por experiência ou por ouvir dizer · média '+pc(guess):'Ninguém sabe ainda quanto esta terra rende.'}</p>
      ${cr?line('Plantação',esc((typeof Agro!=='undefined'&&Agro.CROPS[cr.kind||'g']?.name)||'grãos')+' · '+pc(Math.min(1,cr.growth))+' crescida')+line('Plantada por',who(cr.planter))+(cr.mix?'<p class="subtle">Parte de uma roça com culturas misturadas.</p>':''):line('Plantação','nenhuma')}
      ${o.N!=null&&o.arable?line('Nitrogênio do solo',pc(o.N))+line('Pragas',o.pest>.6?'muitas':o.pest>.25?'algumas':'poucas')+(o.lastCrop?line('Última cultura',esc(Agro.CROPS[o.lastCrop]?.name||o.lastCrop)):''):''}
      ${line('Cerca',o.fence>0?'nível '+o.fence:'não')}
      ${(()=>{const n=world.animals.filter(n=>n.pen===o&&!n.dead).length;return n?line('Cabras no cercado',n):''})()}
      ${claimInfo(o)}`};
  }
  if(o.kind==='rock')return {head:`<h3>${mark('stone')} Jazida de pedra</h3>`,
    body:`${line('Pedra',fmt(o.stock)+' / '+fmt(o.max,0))}${line('Minerando agora',o.crew||0)}
    <p class="subtle">Picaretas aumentam a extração. A pedra serve para ferramentas melhores, abrigos e marcas de crédito.</p>${claimInfo(o)}`};
  if(o.kind==='deposit'){
    const D=Nature.DEPOSITS[o.res]||{name:o.res};
    return {head:`<h3>${mark(o.res==='p'?'fish':'stone')} ${esc(D.name)}${o.water?' · '+esc(o.water):''}</h3>`,
      body:`${line('Estoque',fmt(o.stock)+' / '+fmt(o.max,0))}${line('Trabalhando agora',o.crew||0)}
      <p class="subtle">${o.living?'Recurso vivo: renova-se em proporção ao que resta. Abaixo de um limiar a reprodução falha e ele pode desaparecer (tragédia dos comuns). Quanto mais se tira, menos rende cada hora de trabalho.':'Recurso mineral: o que se tira não volta.'}</p>
      ${o.stock<o.max*.35&&o.living?'<p class="subtle">⚠ Está baixo: rende pouco e corre risco de colapso.</p>':''}${claimInfo(o)}`};
  }
  if(o.kind==='work'){
    const D=Works.DESIGNS[o.type]||{name:o.type};
    const names=[...(o.builders?.keys()||[])].slice(0,5).map(who).join(', ');
    return {head:`<h3>${mark('build')} ${esc(D.name[0].toUpperCase()+D.name.slice(1))}${o.done?'':' (em obra)'}</h3>`,
      body:(o.done?'':line('Andamento',pc(Works.progress(o))+' · '+Obra.etapa(o.type,Math.min(.999,Works.progress(o)))))+(o.owner!=null?line('Feita por',who(o.owner)):'')+(names?line('Quem trabalhou',names):'')+(typeof LugarObra!=='undefined'&&o.porque?'<p class="subtle"><b>Por que aqui:</b> '+esc(LugarObra.texto(sim,o))+'</p>':'')+
      (()=>{const d=typeof MoinhoTempo!=='undefined'?MoinhoTempo.describe(sim,o):null;return d?line('Agora',d.estado)+line('Força da água',pc(d.agua))+line('Corte da pedra',pc(d.corte))+line('Madeira',pc(d.madeira))+line('Moleiro no posto',d.moleiro!=null?who(d.moleiro):'ninguém'):''})()+
      `<p class="subtle">${({torre:'Torre de vigia: com lenha no braseiro, à noite vê até 350 passos e avisa de fera ou ataque. Sem lenha não serve.',moinho:'Mói grão com a força do rio: leva menos tempo e rende mais farinha. Quem construiu usa de graça; os outros pagam em farinha.',panela:'Permite cozinhar pratos na água: amolece grãos e raízes, mata micróbios e tira toxinas.',fornalha:'Fogo forte para pratos no forno.',decantador:'Fermenta, decanta caldos e prepara extratos de ervas.',poco:'Água limpa: menos disenteria para quem mora perto.',escavacao:o.found?'Escavação que encontrou '+esc(Economy.GOODS[o.found]?.name||'algo')+'.':'Escavação que não achou nada.',muro:'Muro de pedra em volta do fundo: dificulta saques e afasta feras.',ponte:'Ponte sobre o rio: encurta caminhos.',templo:'Templo em construção.',praca:'Praça: lugar de encontro de quem mora perto do fundo. Quem a frequenta ganha satisfação e laços, e a cultura de quem passa por ela se aproxima da de quem a ergueu. Enfeitá-la com conchas aumenta a satisfação de cada visita.'})[o.type]||''}</p>`+(o.done&&o.type==='praca'?line('Visitas',o.visits||0)+line('Ornamento',(o.orn||0)+' de 3'):'')};
  }
  if(o.kind==='temple'){
    const T=Life.TRAIT_TEXT;
    const creed=o.creed.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,2).map(([v,i])=>T[i]).join(' e ');
    return {head:`<h3>${mark('ritual')} Templo do fundo ${o.fund+1}</h3>`,
      body:`${line('Ritos realizados',o.rites)}${line('Ornamento',(o.orn||0)+' de 3')}${line('Presentes no último',o.lastN||0)}${line('Quem preside',o.officiant!=null?who(o.officiant):'ninguém')}
      <p class="subtle">Credo: ${esc(creed)}. Quem participa dos ritos se aproxima desse credo e cria laços com os presentes; o credo se move com quem o frequenta.</p>`};
  }
  if(o.kind==='device'){
    const T=Technic.DEVICES?.[o.type];
    return {head:`<h3>${mark('tool')} ${esc(T?.name||o.type)}</h3>`,
      body:`${line('Dono',who(o.owner))}${line('Estado',pc(Math.max(0,o.cond??1)))}${line('Acumulado',fmt(o.stock||0))}
      <p class="subtle">Instalações trabalham sozinhas enquanto o dono faz outra coisa: capturam, guardam ou aquecem. Elas se desgastam e precisam de conserto.</p>`};
  }
  if(o.kind==='animal'){
    const SP=Nature.SPECIES[o.species]||{},nm=SP.name||o.species,name=nm[0].toUpperCase()+nm.slice(1);
    const traits=[SP.predator?'Predador: ataca pessoas e animais pequenos. Tochas, muros e companhia afastam.':'',SP.venom?'Venenosa: pica quem passa muito perto.':'',SP.crops?'Revira plantações sem cerca.':'',SP.risk>.4&&!SP.predator?'Revida quando caçado.':'',SP.tame?(o.wild?'Pode ser levado a um cercado.':'Vive num cercado e se reproduz.'):'',SP.milk?'Domesticado, dá leite.':'',SP.eggs?'Domesticada, dá ovos.':'',SP.draft?'Domesticado, puxa arado.':''].filter(Boolean).join(' ');
    return {head:`<h3>${mark(SP.tame?'tame':SP.predator?'attack':'hunt')} ${esc(name)}${o.cao?' (cão da casa)':o.wild?'':' (domesticado)'}</h3>`,
      body:`${line('Vida',fmt(o.hp,1))}${line('Carne',fmt(o.meat,1))}${line('Alimentado',pc(Math.max(0,o.food??0)))}${line('Idade',fmt(o.age||0,0)+' min · geração '+(o.gen||0))}
      ${o.genes?line('Temperamento',(o.genes.bold>.62?'ousado':o.genes.bold<.38?'arisco':'cauteloso')+' · '+(o.genes.herd>.6?'vive em bando':o.genes.herd<.4?'solitário':'às vezes em bando')+' · '+(o.genes.speed>.6?'rápido':o.genes.speed<.4?'lento':'passo médio')):''}
      <p class="subtle">${traits} Come ${({pasto:'capim e brotos',onivoro:'pasto, frutas caídas e o que achar',carne:'o que caça'})[Nature.DIET?.[o.species]]||'o que acha'}. Herda o temperamento dos pais.</p>
      ${o.tamer!=null?line('Domesticada por',who(o.tamer)):''}${claimInfo(o)}`};
  }
  const fruit=o.type==='fruit';
  return {head:`<h3>${mark(fruit?'apple':'wood')} ${fruit?'Árvore frutífera':'Pinheiro'}</h3>`,
    body:(o.removed?`<p class="subtle">${o.burnt?'Queimada':'Derrubada'}. ${typeof Mata!=='undefined'&&Mata.on(sim)?'Pode brotar outra se a moita voltar e houver árvore viva por perto, ou se alguém plantar.':'Árvores não voltam sozinhas: só cresce outra aqui se alguém plantar uma muda ou semente.'}</p>`:o.regrow>0?`<p class="subtle">${o.brotou&&o.planter==null?'Muda que nasceu sozinha':'Muda plantada'}${o.planter!=null?' por '+who(o.planter):''}. Fica adulta em ${fmt(o.regrow/FPM,1)} min.</p>`:
    `${line(fruit?'Frutas':'Madeira',fmt(o.stock)+' / '+o.max)}${line('Coletando agora',o.crew||0)}
    <p class="subtle">${fruit?'Produz frutas por safra, com variação sazonal.':'A madeira acaba quando a árvore cai. Ela só volta se alguém replantar.'}</p>`)+claimInfo(o)};
}function showPin(){
  const pin=$('pin');
  if(!pinned){pin.hidden=true;return}
  const d=describe(pinned),dentroHtml=typeof MostraLugar!=='undefined'?MostraLugar.painel(sim,pinned,esc):'';
  const close=`<button data-unpin aria-label="Fechar">${icon('close',16)}</button></div>`;
  pin.innerHTML=(pinned.type==='agent'?d.head+close:`<div class="avatar">${d.head}${close}`)+(dentroHtml||'')+d.body+(dentroHtml?'':Lugares.painel(sim,pinned,esc))+UnidadeConta.painel(sim,pinned,esc)+CustosPainel.property(sim,pinned,esc)+
    (pinned.type==='agent'?`<button class="follow" data-follow>${following?'Parar de seguir':'Seguir com a câmera'}</button>`:'');
  pin.hidden=false;
}
$('pin').onclick=e=>{
  if(e.target.closest('[data-unpin]')){pinned=null;following=false;showPin()}
  if(e.target.closest('[data-follow]')){following=!following;showPin()}
};
function showTip(sx,sy){
  const tip=$('tooltip');
  if(!hover||hover===pinned){tip.hidden=true;return}
  const d=describe(hover,true);
  tip.innerHTML=(hover.type==='agent'?d.head+'</div>':d.head)+(hover.type==='agent'?`${(t=>t?`<p class="subtle"><b>${esc(t)}</b></p>`:'')([Aparencia.texto(sim,hover),Corpo.texto(sim,hover)].filter(Boolean).join(' · '))}<p class="subtle">${esc(hover.detail||'')}</p><div class="energy"><div style="width:${hover.energy}%"></div></div><p class="subtle">Em mãos: ${goodsLabel(hover.stock)}</p>`:d.body);
  tip.hidden=false;
  const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.min(innerWidth-w-8,sx+16)+'px';
  tip.style.top=Math.min(innerHeight-h-8,sy+16)+'px';
}

// ---------- Interface ----------
function updateUI(force){
  $('tick').textContent='Dia '+Life.day(sim)+' · '+Life.period(sim);
  $('live').textContent=paused?'Pausado':'Ao vivo';$('live').classList.toggle('idle',paused);
  const t={f:0,w:0,s:0,k:0};
  for(const a of sim.agents)for(const b of [a.stock,a.carry,a.cave.stock]){t.f+=foodSum(b);t.w+=b.w;t.s+=b.s;t.k+=toolSum(b)}
  let common=0;for(const f of world.funds)common+=qty(f.stock);
  const props=sim.props?.size||0,groups=sim.groups?.length||0,tokens=sim.tokens.filter(x=>!x.dead).length;
  const energy=sim.agents.reduce((v,a)=>v+a.energy,0)/sim.agents.length;
  const inv=$('inventory');
  if(!inv.children.length||force){
    inv.innerHTML=[['apple','f','Comida'],['wood','w','Madeira'],['stone','s','Pedra'],['tool','k','Ferramentas'],['build','c','Fundos'],['credit','t','Marcas'],['claim','p','Propriedades'],['agent','e','Habitantes · grupos']].map(([m,k,l])=>
      `<button data-inv="${k}" title="${l}"><canvas width="32" height="32"></canvas><span><b>0</b><small>${l}</small></span></button>`).join('');
    inv.querySelectorAll('canvas').forEach((c,i)=>pixelMark(c.getContext('2d'),['apple','wood','stone','tool','build','credit','claim','agent'][i]));
  }
  const vals={f:fmt(t.f,0),w:fmt(t.w,0),s:fmt(t.s,0),k:fmt(t.k,1),c:fmt(common,0),t:tokens,p:props,e:sim.agents.length+' · '+groups+' · '+fmt(energy,0)+'⚡'};
  inv.querySelectorAll('[data-inv]').forEach(b=>b.querySelector('b').textContent=vals[b.dataset.inv]);
  // Diário.
  const ev=sim.events,key=ev.length+':'+(ev.at(-1)?.frame??0)+':'+ev.at(-1)?.text;
  if(key!==feedKey||force){
    feedKey=key;
    const list=ev.slice(-6).reverse();
    $('feed').innerHTML=list.map((e,i)=>`<button data-ev="${ev.length-1-i}"><img src="${markCanvas(e.type).toDataURL()}" width="20" height="20" style="image-rendering:pixelated" alt=""><span>${esc(e.text)}</span><small>${clock(e.frame??e.tick*FPM)}</small></button>`).join('')+
      (ev.length?'<button class="all" data-all>Ver todo o diário</button>':'<p class="subtle" style="margin:6px 2px">Os acontecimentos do vale aparecem aqui.</p>');
  }
  if(pinned)showPin();
}
$('feed').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if('all' in b.dataset){
    const html='<p class="intro">Os 150 acontecimentos mais recentes, do mais novo ao mais antigo.</p>'+sim.events.slice().reverse().map(e=>`<button class="history" data-go="${e.agent??''}"><span>${clock(e.frame??e.tick*FPM)}</span>${mark(e.type)}${esc(e.text)}</button>`).join('');
    const box=openModal('Diário do vale',html,640);
    box.onclick=ev=>{const g=ev.target.closest('[data-go]');if(g&&g.dataset.go!==''){$('modal').close();focusAgent(sim.all[+g.dataset.go])}};
    return;
  }
  const e2=sim.events[+b.dataset.ev];
  if(e2&&e2.agent!=null)focusAgent(sim.all[e2.agent]);
};
function focusAgent(a){if(!a||a.dead)return;pinned=a;following=true;cam.x=a.x;cam.y=a.y;clampCam();showPin()}
$('logHead').onclick=()=>{const ev=$('events');ev.classList.toggle('shut');$('logHead').setAttribute('aria-expanded',String(!ev.classList.contains('shut')))};
$('inventory').onclick=()=>sim&&Analysis.open(sim,previous);
function setPaused(p){
  paused=p;
  $('play').innerHTML=icon(paused?'play':'pause');
  $('play').title=paused?'Continuar (Espaço)':'Pausar (Espaço)';
  updateUI();
}
$('play').onclick=()=>setPaused(!paused);
$('rates').onclick=e=>{
  const b=e.target.closest('[data-rate]');if(!b)return;
  rate=+b.dataset.rate;all('#rates button').forEach(x=>x.classList.toggle('active',x===b));
};
$('analyse').onclick=()=>sim&&Analysis.open(sim,previous);
$('config').onclick=()=>sim&&Editor.open(sim);
$('help').onclick=()=>showGuide();
$('close').onclick=()=>$('modal').close();
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))$('modal').close()});
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
$('fx').onclick=()=>{const n=Efeitos.alternar();if(sim)sim.visualOn=Efeitos.g.teto()>0;notice('Efeitos: '+n+(Efeitos.reduz()?' (movimento reduzido pelo sistema)':''),1600)};
$('galeriaBtn').onclick=()=>Galeria.abrir();if(location.hash==='#galeria')setTimeout(()=>Galeria.abrir(),300);
$('sound').onclick=()=>{sound=!sound;$('sound').innerHTML=icon(sound?'sound':'mute');notice(sound?'Sons ligados':'Sons desligados',1200);if(sound)beep('pact',performance.now()+1000)};
$('download').onclick=async()=>{
  try{
    const html=await (await fetch(location.href)).text();
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));
    a.download='Entrevales.html';a.click();
  }catch{notice('Não foi possível salvar a página.')}
};
all('#mapbuttons [data-cam]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.cam;
  if(k==='in')zoom(1.25);else if(k==='out')zoom(.8);
  else{following=false;const c0=world.funds[0]||world.anchors?.[0]||world.caves[0];cam.x=c0.x;cam.y=c0.y;clampCam()}
});
// Arrastar, zoom e clique no mapa.
let drag=null;
scene.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,moved:false};scene.setPointerCapture(e.pointerId);scene.style.cursor='grabbing'});
scene.addEventListener('pointermove',e=>{
  if(!sim)return;
  if(drag){
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>4){drag.moved=true;following=false}
    if(drag.moved){cam.x=drag.cx-dx/cam.z;cam.y=drag.cy-dy/cam.z;clampCam();$('tooltip').hidden=true;return}
  }
  const p=toWorld(e.clientX,e.clientY),marker=MarcasMapa.pick(sim,p.x,p.y,cam.z);
  hover=marker?null:pick(e.clientX,e.clientY);
  scene.style.cursor=drag?'grabbing':hover||marker?'pointer':'grab';scene.title=marker?.label||'';
  if(marker)$('tooltip').hidden=true;else showTip(e.clientX,e.clientY);
});
scene.addEventListener('pointerup',e=>{
  if(drag&&!drag.moved&&sim){
    const p=toWorld(e.clientX,e.clientY),marker=MarcasMapa.pick(sim,p.x,p.y,cam.z);
    if(marker){cam.x=marker.x;cam.y=marker.y;cam.z=Math.max(1.6,cam.z);following=false;clampCam();$('tooltip').hidden=true}
    else{const o=pick(e.clientX,e.clientY);pinned=o;following=false;showPin();$('tooltip').hidden=true}
  }
  drag=null;scene.style.cursor=hover?'pointer':'grab';
});
scene.addEventListener('pointerleave',()=>{hover=null;$('tooltip').hidden=true});
scene.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12,e.clientX,e.clientY)},{passive:false});
let miniDrag=false;
const miniGo=(e,snap=false)=>{const r=mini.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*mini.width,y=(e.clientY-r.top)/r.height*mini.height;const m=snap?MarcasMapa.pickMini(sim,x,y,mini.width/world.w,mini.height/world.h):null;cam.x=m?m.x:x/mini.width*world.w;cam.y=m?m.y:y/mini.height*world.h;if(m)cam.z=Math.max(1.6,cam.z);following=false;clampCam()};
mini.addEventListener('pointerdown',e=>{miniDrag=true;mini.setPointerCapture(e.pointerId);miniGo(e,true)});
mini.addEventListener('pointermove',e=>miniDrag&&miniGo(e));
mini.addEventListener('pointerup',()=>miniDrag=false);
addEventListener('keydown',e=>{
  if($('modal').open||e.target.closest('input,select,textarea'))return;
  const k=e.key;
  if(k===' '){e.preventDefault();setPaused(!paused)}
  else if(k==='a'||k==='A')Analysis.open(sim,previous);
  else if(k==='n'||k==='N')Editor.open(sim);
  else if(k==='f'||k==='F')$('full').click();
  else if(k==='c'||k==='C')all('[data-cam=home]')[0].click();
  else if(k==='g'||k==='G'){overlay=!overlay;notice(overlay?'Mostrando grupos e reivindicações (bandeira dourada = propriedade reconhecida)':'Camada de grupos oculta',2200)}
  else if(k==='+'||k==='=')zoom(1.25);
  else if(k==='-'||k==='_')zoom(.8);
  else if(k==='?'||k==='h'||k==='H')showGuide();
  else if(k==='Escape'){pinned=null;following=false;showPin()}
  else if(['1','2','4','8'].includes(k))all('#rates [data-rate="'+k+'"]')[0]?.click();
});
addEventListener('resize',()=>{resize();clampCam()});
resize();
// Acesso para depuração no console: Entrevales.sim, Entrevales.run(minutos).
window.Entrevales={get sim(){return sim},run(m=1){for(let i=0;i<m*FPM;i++){for(const a of sim.agents){a.px=a.x;a.py=a.y}Economy.advance(sim)}sim.effects.length=0;updateUI(true)},pin(o,z=3){pinned=o;following=false;cam.x=o.x;cam.y=o.y;cam.z=z;clampCam();showPin()},overlay(v=true){overlay=v},
  // Teste sem interface: roda uma simulação à parte e resume os indicadores a cada `every` minutos.
  test(over={},mins=60,every=20){
    const cfg=Object.assign(Economy.defaults(),{seed:'r1'},over),w=World.make(cfg),s=Economy.create(cfg,w,World.random(cfg.seed+'sim'));
    const keys=['births','deaths','matings','refusals','rituals','offerings','burned','fires','arson','treesBurned','votes','merges','splits','raids','swaps','estrBoycott'];
    const C={},out=[];let err=null;
    try{for(let i=0;i<mins;i++){Economy.step(s);const m=s.stats;for(const k of keys)C[k]=(C[k]||0)+(m[k]||0);
      if((i+1)%every===0)out.push({t:i+1,pop:m.population,ch:m.children,preg:m.pregnant,en:Math.round(m.energy||0),fb:m.fundsBuilt,
        sh:s.world.funds.reduce((v,f)=>v+f.shelter,0),sl:m.sheltered,gr:m.groups+'/'+Math.round(m.grouped*100),gp:m.groupPacts,un:m.unions,
        pat:+m.patriarchy.toFixed(2),ctl:+m.control.toFixed(2),sat:Math.round(m.sat),cd:+m.cultDiv.toFixed(2),estr:+m.estr.toFixed(2),spec:+m.specialization.toFixed(2),
        err:+(m.error||0).toExponential(1),rules:s.rules.filter(r=>r.kind!=='property').map(r=>(r.scope!=null?'g'+r.scope+':':'')+r.kind).join(' '),
        ...Object.fromEntries(keys.map(k=>[k,Math.round(C[k]*10)/10]))})}}catch(e){err=e.stack}
    window.S=s;
    const causes={};for(const a of s.all)if(a.dead)causes[a.cause]=(causes[a.cause]||0)+1;
    return {err,out,causes,groups:s.groups.map(g=>g.name+' '+g.members.length+' ['+g.cul.map(x=>x.toFixed(2)).join(' ')+']')};
  }};
window.Lab=Laboratorio({
    state:()=>sim,reset:start,pause:setPaused,focus:o=>window.Entrevales.pin(o),
    refresh:()=>{hover=pinned=null;following=false;$('pin').hidden=true;sim.effects.length=0;updateUI(true)}
  });
  window.addEventListener('keydown',e=>{
    if(e.key==='F8'&&sim){e.preventDefault();window.Lab.panel()}
  });
  $('play').innerHTML=icon('pause');
const first=defaults();first.seed=newSeed();
launch(first);
setTimeout(()=>notice('Clique para inspecionar · G grupos · A análise · N nova simulação · F8 laboratório',5000),2800);
requestAnimationFrame(loop);
})();
