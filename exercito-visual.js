/* AN-4: posição de desenho, fileira, ânimo e estandarte de exércitos que existem. */
var ExercitoVisual=(()=>{
  const enabled=s=>!!s&&s.visualOn&&s.cfg.animExercito!==0&&s.cfg.exercito!==0;
  const reduced=()=>typeof Efeitos!=='undefined'&&Efeitos.reduz();
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  let sim=null;
  const offsets=new Map(),roles=new Map(),loot=new Map(),groups=[],fallen=[];
  function reset(s){
    if(sim===s)return;
    sim=s;offsets.clear();roles.clear();loot.clear();groups.length=0;fallen.length=0;
  }
  function collect(s){
    reset(s);if(!enabled(s)){loot.clear();return}
    for(const v of s.vis||[]){
      if(v.t!=='saque'||!(v.d?.n>0))continue;
      const a=s.all[v.d.de];if(a?.army==null)continue;
      loot.set(a.id,{army:a.army,k:v.d.bem,frame:s.frame,n:v.d.n});
      if(loot.size>500)loot.delete(loot.keys().next().value);
    }
  }
  function limited(a,x,y){
    const dx=x-a.x,dy=y-a.y,n=Math.hypot(dx,dy),m=n>12?12/n:1;
    return reduced()?{dx:0,dy:0}:{dx:dx*m,dy:dy*m};
  }
  const moving=a=>a.task?.kind==='march'&&a.walking&&a.combat?.mode!=='fight'&&a.combat?.mode!=='flee';
  function members(s,army,active=true){
    return [...(army.men||[])].map(id=>s.all[id]).filter(a=>a&&!a.dead&&(!active||a.army===army.id));
  }
  function center(list,fallback){
    return list.length?{x:list.reduce((v,a)=>v+a.x,0)/list.length,y:list.reduce((v,a)=>v+a.y,0)/list.length}:fallback;
  }
  function prepare(s){
    reset(s);offsets.clear();roles.clear();groups.length=0;fallen.length=0;
    if(!enabled(s))return;
    for(const [id,l] of loot)if(s.frame-l.frame>8*120||s.all[id]?.dead)loot.delete(id);
    for(const army of s.armies?.list||[]){
      if(army.over){
        if(s.frame>army.endAt)continue;
        const cmd=s.all[army.cmd];
        if(cmd?.dead&&s.frame-(cmd.diedAt??s.frame)<40)fallen.push({x:cmd.x,y:cmd.y,g:army.g});
        for(const a of members(s,army,false)){
          if(a.army!=null)continue;
          const l=loot.get(a.id);if(l?.army===army.id&&(a.stock[l.k]||0)>0)roles.set(a.id,{army,phase:'return',loaded:true});
        }
        continue;
      }
      const men=members(s,army),cmd=s.all[army.cmd];
      if(!men.length)continue;
      const living=cmd&&!cmd.dead&&men.includes(cmd)?cmd:null;
      if(!living&&cmd?.dead)fallen.push({x:cmd.x,y:cmd.y,g:army.g});
      const c=center(men,army.rally),morale=clamp(army.morale??.5,0,1);
      groups.push({id:army.id,x:living?.x??c.x,y:living?.y??c.y,g:army.g,n:men.length,phase:army.phase,morale,cmd:living?.id??null,rally:army.rally});
      for(const a of men)roles.set(a.id,{army,phase:army.phase,cmd:a===living,morale,walking:moving(a)});
      if(army.phase==='muster'){
        const local=men.filter(a=>dist(a,army.rally)<=80&&a.combat?.mode!=='fight'&&!a.dentro).sort((a,b)=>a.id-b.id);
        const r=clamp(10+local.length*1.8,14,36);
        for(let i=0;i<local.length;i++){
          const a=local[i];if(a===living)continue;
          const t=2*Math.PI*i/Math.max(2,local.length);
          offsets.set(a.id,limited(a,army.rally.x+Math.cos(t)*r,army.rally.y+Math.sin(t)*r*.75));
        }
      }else if(army.phase==='march'){
        const local=men.filter(a=>moving(a)&&!a.dentro&&(!living||dist(a,living)<140));
        if(local.length<2)continue;
        const lead=living&&moving(living)?living:center(local,c);
        const dx=army.target.x-lead.x,dy=army.target.y-lead.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
        const file=local.filter(a=>a!==living).sort((a,b)=>a.id-b.id),width=file.length<3?2:3;
        const spread=10+9*(1-morale),depth=12+8*(1-morale);
        for(let i=0;i<file.length;i++){
          const a=file[i],row=Math.floor(i/width)+1,col=i%width-(width-1)/2;
          offsets.set(a.id,limited(a,lead.x-ux*row*depth-uy*col*spread,lead.y-uy*row*depth+ux*col*spread));
        }
      }
    }
  }
  const offset=a=>offsets.get(a.id)||{dx:0,dy:0};
  const step=(a,now)=>roles.get(a.id)?.walking&&!reduced()?Math.floor(now/120)%4:null;
  const marks=s=>enabled(s)&&sim===s?groups.map(g=>({...g})):[];
  function armed(s,a){
    const r=roles.get(a.id);
    return enabled(s)&&r&&r.phase!=='return'&&a.adult&&a.combat?.mode!=='fight'&&
      (r.walking||r.phase==='muster'&&dist(a,r.army.rally)<80)&&s.econ.toolTier(a,'spear')>0;
  }
  const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
  function bannerColor(s,g,color){
    const b=s.groups.find(x=>x.id===g)?.banner;
    return {c1:b?.c1||color(g)||'#ddd1bd',c2:b?.c2||'#fff0cc'};
  }
  function badge(ctx,s,a,x,y,dir,now,color){
    if(!enabled(s))return;
    const r=roles.get(a.id);if(!r)return;
    const c=bannerColor(s,r.army.g,color);
    if(r.phase==='return'){
      if(r.loaded){rect(ctx,x-dir*8-3,y-12,7,10,'#372a23');rect(ctx,x-dir*8-2,y-11,5,8,'#b18b56');rect(ctx,x-dir*8-2,y-9,5,1,'#e1bf80')}
      return;
    }
    if(r.cmd&&!(typeof Aparencia!=='undefined'&&Aparencia.papeis(s,a).some(p=>p.papel==='comandante'))){
      rect(ctx,x-dir*9,y-33,1,31,'#7a4a2c');rect(ctx,x-dir*9-4,y-33,9,7,c.c1);rect(ctx,x-dir*9-1,y-31,3,3,c.c2);
    }
    if(armed(s,a)){
      const hx=x+dir*6,hy=y-11,low=r.morale<.35;
      ctx.save();ctx.strokeStyle='#926640';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(hx-dir*3,hy+9);ctx.lineTo(hx+dir*(low?11:3),hy-(low?3:14));ctx.stroke();ctx.restore();
      rect(ctx,hx+dir*(low?11:3)-1,hy-(low?4:16),3,3,'#dfe4dc');
    }
    if(r.walking&&!reduced()){
      const f=(now%240)/240,alpha=ctx.globalAlpha;ctx.globalAlpha=alpha*.27*(1-f);rect(ctx,x-dir*(4+7*f),y+1,3,2,'#b3a17b');ctx.globalAlpha=alpha;
    }
  }
  function draw(ctx,s,now,inView,color){
    if(!enabled(s))return;
    ctx.save();
    for(const g of groups)if(g.phase==='muster'&&inView(g.rally.x,g.rally.y)){
      const c=bannerColor(s,g.g,color);ctx.strokeStyle=c.c1;ctx.globalAlpha=.65;ctx.setLineDash([3,4]);
      ctx.beginPath();ctx.ellipse(g.rally.x,g.rally.y,24,15,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
      rect(ctx,g.rally.x,g.rally.y-15,1,16,'#7a4a2c');rect(ctx,g.rally.x,g.rally.y-15,8,6,c.c1);rect(ctx,g.rally.x+3,g.rally.y-14,2,3,c.c2);
    }
    for(const f of fallen)if(inView(f.x,f.y)){
      const c=bannerColor(s,f.g,color);rect(ctx,f.x-8,f.y+2,14,1,'#7a4a2c');rect(ctx,f.x-7,f.y+3,8,4,c.c1);rect(ctx,f.x-5,f.y+4,3,2,c.c2);
    }
    ctx.restore();
  }
  return {collect,prepare,offset,step,marks,armed,badge,draw};
})();
