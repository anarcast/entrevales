/* AN-12: sinais de acontecimentos reais, seleção no mapa e sinais sonoros locais. */
var MarcasMapa=(()=>{
  const on=s=>!!s&&s.cfg.animMarcas!==0;
  const names={battle:'Batalha',army:'Exército',fire:'Incêndio',work:'Obra grande',feast:'Banquete',ill:'Surto'};
  const colors={battle:'#d94b48',army:'#c69242',fire:'#fa7629',work:'#89725a',feast:'#4d9672',ill:'#9862b6'};
  let sim=null,marks=[],last=new Map();
  function reset(s){if(sim!==s){sim=s;marks=[];last=new Map()}}
  const finite=o=>Number.isFinite(o?.x)&&Number.isFinite(o?.y);
  function cluster(items,size){
    const m=new Map();
    for(const o of items){
      if(!finite(o))continue;
      const key=Math.floor(o.x/size)+','+Math.floor(o.y/size);
      const v=m.get(key)||{x:0,y:0,n:0};v.x+=o.x;v.y+=o.y;v.n++;m.set(key,v);
    }
    return [...m.values()].map(x=>({x:x.x/x.n,y:x.y/x.n,n:x.n}));
  }
  function armies(s){
    const current=typeof ExercitoVisual!=='undefined'?ExercitoVisual.marks(s):[];
    if(current.length)return current;
    return (s.armies?.list||[]).filter(a=>!a.over&&!a.war?.over).flatMap(a=>{
      const living=[...(a.men||[])].map(id=>s.all[id]).filter(p=>p&&!p.dead&&p.army===a.id);
      const cmd=s.all[a.cmd],at=cmd&&!cmd.dead?cmd:living[0];
      return at?[{x:at.x,y:at.y,n:living.length,g:a.g}]:[];
    });
  }
  function prepare(s){
    reset(s);marks=[];if(!on(s))return;
    function add(kind,items,label=null){
      for(const o of items)if(finite(o))marks.push({kind,x:o.x,y:o.y,n:o.n||1,label:label||names[kind]});
    }
    if(typeof CombateVisual!=='undefined')add('battle',CombateVisual.marks(s));
    add('army',armies(s));
    add('fire',cluster((s.fires||[]).filter(t=>t.burning>0),100));
    const builders=s.agents.filter(a=>a.task?.phase==='work'&&['construct','contribute','found','build','buildfund'].includes(a.task.kind));
    add('work',(s.works||[]).filter(w=>{
      const d=Works.DESIGNS[w.type];return !w.dead&&!w.done&&(d?.collective||d?.h>=2.5)&&builders.some(a=>a.task.work===w||a.task.site===w||a.task.design===w.type&&Math.hypot(a.x-w.x,a.y-w.y)<80);
    }));
    add('work',(s.world?.funds||[]).filter(f=>!f.built&&builders.some(a=>a.task.site===f)));
    add('feast',(s.pol?.feasts||[]).filter(f=>!f.done&&f.until>=s.frame).map(f=>f.site));
    if(typeof Health!=='undefined'){
      for(const disease of ['gripe','disenteria','febre','vermes']){
        const sick=s.agents.filter(a=>!a.dead&&(a.ills?.[disease]||0)>=.1&&Health.doente(a));
        add('ill',cluster(sick,140).filter(x=>x.n>=3),'Surto: '+(Health.DIS[disease]?.name||disease));
      }
    }
    // De perto, agrupar incêndios e surtos; de longe, os mais ativos permanecem legíveis.
    marks=Object.keys(names).flatMap(k=>marks.filter(m=>m.kind===k).sort((a,b)=>b.n-a.n).slice(0,15));
  }
  const list=s=>on(s)&&sim===s?marks:[];
  function icon(ctx,kind,x,y,size){
    ctx.save();ctx.translate(x,y);ctx.scale(size/20,size/20);
    ctx.fillStyle='#20252be8';ctx.strokeStyle=colors[kind];ctx.lineWidth=2;
    ctx.beginPath();if(ctx.roundRect)ctx.roundRect(-10,-10,20,20,4);else ctx.rect(-10,-10,20,20);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#fff3dc';ctx.fillStyle='#fff3dc';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();
    if(kind==='battle'){ctx.moveTo(-5,-5);ctx.lineTo(5,5);ctx.moveTo(5,-5);ctx.lineTo(-5,5);ctx.stroke()}
    else if(kind==='army'){ctx.moveTo(-4,6);ctx.lineTo(-4,-6);ctx.lineTo(6,-6);ctx.lineTo(6,0);ctx.lineTo(-4,0);ctx.stroke()}
    else if(kind==='fire'){ctx.moveTo(0,-7);ctx.quadraticCurveTo(7,1,4,5);ctx.quadraticCurveTo(0,8,-4,5);ctx.quadraticCurveTo(-8,1,0,-7);ctx.fill()}
    else if(kind==='work'){ctx.moveTo(-5,5);ctx.lineTo(4,-4);ctx.stroke();ctx.fillRect(-4,-7,11,4)}
    else if(kind==='feast'){ctx.moveTo(-6,0);ctx.quadraticCurveTo(-5,7,0,7);ctx.quadraticCurveTo(5,7,6,0);ctx.closePath();ctx.stroke();ctx.fillRect(-5,-4,10,2)}
    else{ctx.moveTo(-6,0);ctx.lineTo(6,0);ctx.moveTo(0,-6);ctx.lineTo(0,6);ctx.stroke()}
    ctx.restore();
  }
  const mapZoom=z=>z<=1.25;
  function draw(ctx,s,z,visible){
    if(!on(s)||!mapZoom(z))return;
    for(const m of list(s)){
      if(!visible(m.x,m.y))continue;
      const y=m.y-17/z;icon(ctx,m.kind,m.x,y,23/z);
      ctx.save();ctx.font='bold '+(10/z)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='top';
      ctx.strokeStyle='#1d2428';ctx.lineWidth=3/z;ctx.fillStyle='#fff7df';
      const text=z>=.85||m.kind==='battle'||m.kind==='army'?m.label+(m.n>1?' '+m.n:''):m.n>1?String(m.n):'';if(text){ctx.strokeText(text,m.x,y+13/z);ctx.fillText(text,m.x,y+13/z)}
      ctx.restore();
    }
  }
  function mini(ctx,s,sx,sy){
    for(const m of list(s))icon(ctx,m.kind,m.x*sx,m.y*sy,13);
  }
  function pick(s,wx,wy,z){
    if(!mapZoom(z))return null;
    let best=null,d=14/z;
    for(const m of list(s)){
      const e=Math.hypot(wx-m.x,wy-(m.y-17/z));if(e<d){d=e;best=m}
    }
    return best;
  }
  function pickMini(s,x,y,sx,sy){
    let best=null,d=9;
    for(const m of list(s)){
      const e=Math.hypot(x-m.x*sx,y-m.y*sy);if(e<d){d=e;best=m}
    }
    return best;
  }
  function cue(s,now,visible,play){
    reset(s);if(!on(s))return;
    function trigger(key,type,interval){
      if(now-(last.get(key)??-Infinity)<interval)return false;
      last.set(key,now);if(last.size>300)last.delete(last.keys().next().value);play(type,now);return true;
    }
    // Tiro real e contato real têm precedência sobre som de trabalho.
    for(const v of s.vis||[]){
      const d=v.d;if(!d||!visible(d.x0,d.y0)&&!visible(d.x1,d.y1))continue;
      if(v.t==='tiro'&&trigger('arrow','arrow',180))return;
      if(v.t==='golpe'&&d.acertou!==false&&d.arma!=='bow'&&d.arma!=='dart'&&trigger('clash',d.arma==='spear'?'clash':'raid',180))return;
    }
    for(const e of s.effects||[])if(e.type==='stone'&&visible(e.x,e.y)&&trigger('stone','stone',350))return;
    for(const army of s.armies?.list||[]){
      if(army.over||army.phase!=='march')continue;
      const a=s.all[army.cmd];
      if(a&&!a.dead&&a.task?.kind==='march'&&a.walking&&visible(a.x,a.y)&&trigger('drum:'+army.id,'drum',1400))return;
    }
    for(const a of s.agents){
      const t=a.task;if(a.dead||a.walking||t?.phase!=='work'||!visible(a.x,a.y))continue;
      let type=null;
      if(t.kind==='mine'||t.kind==='gather'&&t.r==='s')type='stone';
      else if((t.kind==='clear'||t.kind==='gather'&&t.r==='w')&&s.econ.toolTier(a,'axe')>0)type='axe';
      else if(!t.give&&(['construct','contribute','build'].includes(t.kind)||Poses.TABELA[t.kind]?.pose==='martelar'))type='hammer';
      if(type&&trigger(type+':'+a.id,type,650))return;
    }
  }
  return {on,prepare,list,draw,mini,pick,pickMini,cue,mapZoom};
})();
