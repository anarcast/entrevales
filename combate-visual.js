/* AN-3: eventos de combate por motivo e efeitos de tela sem alterar o motor. */
var CombateVisual=(()=>{
  const on=s=>!!s&&s.cfg?.animCombate!==0;
  const enabled=s=>on(s)&&s.visualOn;
  const reduced=()=>typeof Efeitos!=='undefined'&&Efeitos.reduz();
  const war=(s,a,b)=>a&&b&&a.group>=0&&b.group>=0&&a.group!==b.group&&
    (s.pol?.wars||[]).some(w=>!w.over&&(w.a===a.group&&w.b===b.group||w.b===a.group&&w.a===b.group));
  function reason(s,a,b,why,cause){
    if(why==='war'||war(s,a,b)&&(a.army!=null||b.army!=null))return 'guerra';
    if(why==='raid'||why==='theft'||a.task?.kind==='raid'||b.task?.kind==='raid')return 'roubo';
    if(cause==='caça'||why==='hunt')return 'caça';
    if(cause==='conflito'||cause==='agressão'||why)return 'briga';
    return 'outro';
  }
  const physical=(cause,why)=>!!why||['conflito','agressão','caça'].includes(cause);
  const weapon=(s,a)=>s.econ.toolTier(a,'spear')>0?'spear':'fist';
  function data(s,a,b,dmg,cause,why,hit=true){
    return {de:a.id,em:b.kind==='animal'?'b'+(b.uid??b.id):b.id,
      x0:a.x,y0:a.y,x1:b.x,y1:b.y,dano:dmg,motivo:reason(s,a,b,why,cause),
      razao:why||null,arma:weapon(s,a),acertou:hit,morreu:hit&&b.hp<=0,
      tom:b.look?.tone??(typeof b.id==='number'?b.id%9:0),ga:a.group,gb:b.group};
  }
  function miss(s,a,b,why,cause='conflito'){if(enabled(s))s.visual('golpe',data(s,a,b,0,cause,why,false))}
  function loot(s,a,o,k,n){if(enabled(s)&&n>0)s.visual('saque',{de:a.id,x0:o.x,y0:o.y,x1:a.x,y1:a.y,bem:k,n})}
  function witness(s,b,a,kind){if(enabled(s)&&['assault','defense','raid'].includes(kind))s.visual('testemunha',{de:b.id,x0:b.x,x1:a.x,kind})}
  function surrender(s,a,b){if(enabled(s))s.visual('rendicao',{de:a.id,em:b.id,x:a.x,y:a.y})}
  function death(s,a){if(enabled(s))s.visual('queda',{id:a.id,x:a.x,y:a.y,tom:a.look?.tone??a.id%9,dir:a.dir<0?-1:1})}
  let world=null;
  const battles=new Map(),parcels=[],gestures=new Map(),recent=new Map(),reasons=new Map();
  function reset(s){if(world===s)return;world=s;battles.clear();parcels.length=0;gestures.clear();recent.clear();reasons.clear()}
  function collect(s,now){
    reset(s);
    for(const [k,b] of battles)if(s.frame-b.frame>360)battles.delete(k);
    for(const [k,g] of recent)if(s.frame-g>120)recent.delete(k);
    for(const [k,g] of gestures)if(now-g.when>800)gestures.delete(k);
    for(const [k,g] of reasons)if(now-g.when>850)reasons.delete(k);
    if(!enabled(s)){battles.clear();parcels.length=0;gestures.clear();recent.clear();reasons.clear();return}
    for(const v of s.vis||[]){
      const d=v.d;if(!d)continue;
      if(v.t==='saque'){parcels.push({...d,when:now});if(parcels.length>80)parcels.shift();continue}
      if(v.t==='rendicao'){gestures.set(d.de,{when:now,kind:'render'});continue}
      if(v.t==='testemunha'){gestures.set(d.de,{when:now,kind:d.kind==='raid'?'apontar':'afastar',dir:d.x1>=d.x0?1:-1});continue}
      if(v.t!=='golpe')continue;
      const a=s.all[d.de],b=typeof d.em==='number'?s.all[d.em]:null;
      if(d.razao&&['defense','grudge','execution','theft','duty'].includes(d.razao))reasons.set(d.de,{why:d.razao,when:now});
      if(d.motivo==='guerra'&&a&&b){
        const x=(d.x0+d.x1)/2,y=(d.y0+d.y1)/2,k=Math.round(x/80)+','+Math.round(y/80);
        const old=battles.get(k),n=(old?.n||0)+1;
        battles.set(k,{x,y,ga:d.ga??a.group,gb:d.gb??b.group,frame:s.frame,n});
        recent.set(a.id,s.frame);recent.set(b.id,s.frame);
        if(battles.size>100)battles.delete(battles.keys().next().value);
      }
    }
  }
  function marks(s){
    if(world!==s||!enabled(s))return [];
    return [...battles.values()].filter(b=>s.frame-b.frame<=120&&
      (s.pol?.wars||[]).some(w=>!w.over&&(w.a===b.ga&&w.b===b.gb||w.b===b.ga&&w.a===b.gb)));
  }
  const rect=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
  function draw(ctx,s,now,inView,color){
    if(world!==s||!enabled(s))return;
    ctx.save();
    for(const b of battles.values()){
      if(s.frame-b.frame>360||!inView(b.x,b.y))continue;
      ctx.globalAlpha=.25*(1-(s.frame-b.frame)/360);
      for(let i=0;i<Math.min(9,b.n+2);i++)rect(ctx,b.x+(i%3-1)*12,b.y+Math.floor(i/3)*5,9,2,'#4b3a2c');
      ctx.globalAlpha=1;
    }
    for(let i=parcels.length-1;i>=0;i--){
      const p=parcels[i],t=(now-p.when)/650;
      if(t>=1){parcels.splice(i,1);continue}
      const f=reduced()?1:t,x=p.x0+(p.x1-p.x0)*f,y=p.y0+(p.y1-p.y0)*f-(reduced()?0:Math.sin(Math.PI*t)*17);
      if(!inView(x,y))continue;
      rect(ctx,x-3,y-3,7,6,'#302d2b');rect(ctx,x-2,y-2,5,4,'#c6a071');rect(ctx,x,y-2,1,4,'#f6d391');
      rect(ctx,x-8,y+4,3,1,'#d1ba8e');
    }
    ctx.restore();
  }
  function badge(ctx,s,a,x,y,now,color,dir){
    if(!enabled(s)||!a.adult)return;
    if(a.group>=0&&(recent.has(a.id)||a.army!=null&&(s.pol?.wars||[]).some(w=>!w.over&&(w.a===a.group||w.b===a.group)))){
      const c=color(a.group);if(c){rect(ctx,x+dir*4-2,y-14,5,3,'#30272e');rect(ctx,x+dir*4-1,y-14,3,2,c)}
    }
    if(a.combat?.mode==='flee'||['combatFlee','shotFlee','shotShelter'].includes(a.task?.kind)){
      const z=reduced()?0:Math.floor(now/180+a.id)%3;rect(ctx,x-dir*7,y-23+z*3,2,3,'#b6e8f2');
    }
    const motive=reasons.get(a.id);if(motive){const symbol={defense:'Defesa',grudge:'Vingança',execution:'Execução',theft:'Roubo',duty:'Pacto'}[motive.why];ctx.save();ctx.font='bold 8px sans-serif';ctx.textAlign='center';ctx.fillStyle='#f3e6d0';ctx.fillText(symbol,Math.round(x),Math.round(y-30));ctx.restore()}
  }
  function pose(s,a,now){
    if(!enabled(s)||!a.adult)return null;
    const dir=a.dir<0?-1:1,t=((now+a.id*103)%600)/600,r=gestures.get(a.id);
    if(r?.kind==='render'&&now-r.when<800)return {pose:'render',t:(now-r.when)/800,dir,dx:0,dy:reduced()?0:3};
    if(a.combat?.mode==='flee'||['combatFlee','shotFlee','shotShelter'].includes(a.task?.kind))return {pose:'fugir',t,dir,dx:0};
    if(a.combat?.role==='defender'&&a.combat.mode==='fight')return {pose:'defender',t,dir,dx:0};
    if(r&&now-r.when<800&&r.kind!=='render'&&!a.walking)return {pose:r.kind,t:(now-r.when)/800,dir:r.dir||dir,dx:0};
    if(a.hp<45&&a.walking)return {pose:'mancar',t,dir,dx:0,dy:reduced()?0:t<.5?1:0};
    return null;
  }
  function drawPose(ctx,po,x,y,dir,t,tone,braco){
    if(po==='fugir'){braco(ctx,x-3,y-13,x-7,y-20,tone);braco(ctx,x+3,y-13,x+7,y-20,tone);return true}
    if(po==='defender'){braco(ctx,x-dir*3,y-13,x+dir*6,y-14,tone);braco(ctx,x+dir*3,y-13,x+dir*8,y-11,tone);return true}
    if(po==='render'){braco(ctx,x-3,y-13,x-4,y-5,tone);braco(ctx,x+3,y-13,x+4,y-5,tone);return true}
    if(po==='apontar'){braco(ctx,x+dir*3,y-13,x+dir*12,y-14,tone);return true}
    if(po==='afastar'){braco(ctx,x-dir*3,y-13,x-dir*4,y-19,tone);return true}
    if(po==='mancar'){braco(ctx,x-dir*3,y-13,x-dir*4,y-7,tone);return true}
    return false;
  }
  return {on,enabled,physical,data,miss,loot,witness,surrender,death,collect,draw,marks,badge,pose,drawPose};
})();
