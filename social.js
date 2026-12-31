/* Instituições. Nenhuma instituição é primitiva: só há uma gramática de cláusulas
   (dar, depositar, socorrer, proteger, abster-se, conceder uso, repassar parte do que se extrai,
   informar, boicotar, ser exclusivo, sustentar, não atacar, não queimar, comparecer, seguir regras
   de outro grupo, aceitar uniões, ajudar a construir) aplicável a qualquer objeto do mundo,
   inclusive pessoas, grupos e informação.
   Pactos combinam cláusulas entre pessoas, entre uma pessoa e um grupo, ou entre grupos (com votação).
   Normas surgem quando uma prática se difunde na população inteira ou dentro de um grupo.
   Grupos são só padrões de laços, pactos e cultura: aparecem, se fundem, se dividem e se dissolvem.
   "Propriedade" só existe quando uma reivindicação é protegida e respeitada por gente suficiente. */
const Social = (() => {
  'use strict';
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const {min,max,sqrt,abs,log1p,exp}=Math;
  const FPM=120, EPS=1e-8;
  const time=s=>s.frame/FPM;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const pct=x=>Math.round(x*100)+'%';
  const fmt=x=>x.toFixed(1).replace('.',',');

  // ---------- Jogos ----------
  // Simultâneo 2×2. Ordem m=[CC,CD,DC,DD]; C = cumprir/aceitar.
  function solve(m,rng=Math.random){
    const pure=[];let best=-1,risk=-Infinity,value=-Infinity;
    for(let i=0;i<4;i++){
      const du=m[i][0]-m[i^2][0],dv=m[i][1]-m[i^1][1];
      if(du>=0&&dv>=0){
        pure.push(i);
        const loss=du*dv,sum=m[i][0]+m[i][1];
        if(loss>risk||(loss===risk&&sum>value)){best=i;risk=loss;value=sum}
      }
    }
    let p,q;
    if(best>=0){p=+(best<2);q=+(best%2===0)}
    else{
      const [[a,e],[b,f],[c,g],[d,h]]=m;
      p=clamp((h-g)/((e-f)+(h-g)));q=clamp((d-b)/((a-c)+(d-b)));
      best=2*+(rng()>=p)+ +(rng()>=q);
    }
    const w=[p*q,p*(1-q),(1-p)*q,(1-p)*(1-q)];
    const utility=[0,1].map(j=>w.reduce((s,x,i)=>s+x*m[i][j],0));
    return {matrix:m,pure,mixed:!pure.length,p,q,choice:best,a:best<2,b:best%2===0,utility};
  }
  // Sequencial: A já agiu (ou decide confiar); B responde por indução retroativa.
  function sequential(m,first='A',noise=0){
    const bHonor=m[0][1]+noise>=m[1][1];
    const aTrust=bHonor?m[0][0]>=m[2][0]:m[1][0]>=m[2][0];
    const choice=aTrust?(bHonor?0:1):(bHonor?2:3);
    const pure=[];
    for(let i=0;i<4;i++){const du=m[i][0]-m[i^2][0],dv=m[i][1]-m[i^1][1];if(du>=0&&dv>=0)pure.push(i)}
    return {matrix:m,pure,mixed:false,p:+aTrust,q:+bHonor,choice,a:aTrust,b:bHonor,utility:m[choice],sequential:true,first};
  }
  function orient(g){
    const t=i=>((i&1)<<1)|(i>>1);
    return {...g,matrix:[0,1,2,3].map(i=>{const x=g.matrix[t(i)];return [x[1],x[0]]}),pure:g.pure.map(t),choice:t(g.choice),
      a:g.b,b:g.a,p:g.q,q:g.p,utility:[g.utility[1],g.utility[0]],first:g.first==='A'?'B':g.first==='B'?'A':g.first};
  }
  function play(s,m,seq=false,noise=0){
    const g=seq?sequential(m,'A',noise):solve(m,s.rng);
    s.games.n++;if(g.mixed)s.games.mixed++;if(seq)s.games.seq++;
    return g;
  }

  // ---------- Reputação, informação e status ----------
  function rel(a,j){
    if(typeof j==='object')j=j.id;
    const r=a.rep.get(j);
    if(!r)return clamp(.5+.3*(a.trust-.55),.2,.8);
    return (r.g+1)/(r.g+r.b+2);
  }
  // Encontros repetidos constroem familiaridade própria, mesmo sem parentesco ou pacto.
  function familiarity(a,b,frame=a?._socialFrame){
    const h=a?.contactHistory?.get(typeof b==='object'?b.id:b);
    if(!h)return 0;
    const now=frame??h.last;
    return clamp((h.n/(h.n+2))*Math.pow(.5,max(0,now-h.last)/(8*FPM)));
  }
  function cheater(a,j){const r=a.rep.get(typeof j==='object'?j.id:j);return !!r&&r.b>=1.4&&rel(a,j)<.4}
  function role(a,name){
    const e=a?.exp||{},v={guard:e.guard||0,raider:e.raid||0,fighter:e.violence||0};
    const score=v[name]||0,others=Object.entries(v).filter(([k])=>k!==name).reduce((m,[,x])=>max(m,x),0);
    return score>=.8&&score>=others*1.15;
  }
  function observe(s,obs,j,ok,w=1){
    if(!obs||obs.id===j||obs.dead)return;
    let r=obs.rep.get(j);if(!r){r={g:0,b:0};obs.rep.set(j,r)}
    if(ok)r.g+=w;else r.b+=w;
    const tot=r.g+r.b;if(tot>24){r.g*=24/tot;r.b*=24/tot}
    if(typeof Regras!=='undefined')Regras.learn(s,obs,j,ok,w);
  }
  function witnesses(s,actor,place,ok,w=.6,radius=140){
    for(const b of s.agents)if(b!==actor&&abs(b.x-place.x)<radius&&dist(b,place)<radius)observe(s,b,actor.id,ok,w);
  }
  function tie(a,b,w){if(!a||!b||a===b||a.dead||b.dead)return;a.ties.set(b.id,(a.ties.get(b.id)||0)+w);b.ties.set(a.id,(b.ties.get(a.id)||0)+w)}
  function grudge(a,j,w){if(!a||a.dead||a.id===j)return;a.grudge.set(j,(a.grudge.get(j)||0)+w)}
  // Fofoca: cada um repassa o que sabe sobre terceiros, ponderado pela confiança na fonte.
  function gossip(s,a,b,full=false){
    for(const [src,dst] of [[a,b],[b,a]]){
      const report=hasRule(s,'report',src);
      const k=full?99:Math.ceil((report?5:2)*s.cfg.gossip);
      const items=[...src.rep.entries()].filter(([j])=>j!==dst.id).sort((x,y)=>(y[1].b*2+y[1].g*.5)-(x[1].b*2+x[1].g*.5)).slice(0,k);
      const w=.35*rel(dst,src.id)*s.cfg.gossip*(1-.6*Life.estrangement(dst,src))*Lang.intel(src,dst);
      Estratos.tell(s,src,dst,Math.min(1,w*(report?1.5:1)),full||report);
      for(const [j,r] of items){
        let t=dst.rep.get(j);if(!t){t={g:0,b:0};dst.rep.set(j,t)}
        t.g+=r.g*w*.5;t.b+=r.b*w;
      }
      // Conhecimento do terreno (SPEC §15.4): dentro do grupo como antes; entre grupos só com laço >0,45 ou pacto de informar/ajudar entre os dois, e pesado pela inteligibilidade (Lang.intel) e pela confiança. cfg.knowShare=0 volta ao antigo.
      const mesmo=full||src.group>=0&&src.group===dst.group;
      const ponte=!mesmo&&s.cfg.knowShare!==0&&((src.ties.get(dst.id)||0)>.45||s.pacts.some(p=>isIndividual(p)&&((p.a===src.id&&p.b===dst.id)||(p.a===dst.id&&p.b===src.id))&&p.ta.concat(p.tb).some(c=>c.verb==='report'||c.verb==='aid')));
      if(mesmo||ponte){
        const f=mesmo?.6:.6*Lang.intel(src,dst)*(.4+.6*rel(dst,src.id));
        let n=0;
        for(const [cell,kn] of src.know){if(n++>6)break;const d=dst.know.get(cell)||{sum:0,n:0};if(d.n<kn.n){d.sum+=kn.sum/kn.n*f;d.n+=f;dst.know.set(cell,d);if(ponte){const T=s.tot??={};T.knowEntreGrupos=(T.knowEntreGrupos||0)+1}}}
      }
    }
    s.acc.gossip++;tie(a,b,.08);
    Conduct.share(s,a,b);
    if(typeof Spots!=='undefined')Spots.tell(s,a,b);
    if(typeof Visao!=='undefined')Visao.conta(s,a,b);
    if(typeof Gruta!=='undefined')Gruta.tell(s,a,b);
    if(typeof ContaLarga!=='undefined')ContaLarga.conversa(s,a,b);
    if(typeof Zelo!=='undefined')Zelo.conversa(s,a,b);
    if(typeof MapaFundo!=='undefined')MapaFundo.conta(s,a,b); // RF-22: o que se viu, contado a quem planeja o fundo
  }

  // ---------- Grupos: consulta ----------
  const G=(s,id)=>id==null||id<0?null:s.groups.find(g=>g.id===id)||null;
  function groupName(s,id){const g=G(s,id);return g?g.name:(s.groupNames?.[id]||'grupo '+id)}
  // Uma regra vale para todos (scope nulo), para os membros do grupo ou para quem aderiu às regras do grupo.
  // Uma norma vale para todos, para um grupo (e quem aderiu a ele), ou só no lugar de um fundo.
  const applies=(r,a)=>{
    if(r.site!=null){const f=s0w?.funds?.[r.site];if(!f?.built||Math.hypot(a.x-f.x,a.y-f.y)>=240+20*(f.shelter||0))return false}
    if(!(r.scope==null||a.group===r.scope||!!a.adopt?.has(r.scope)))return false;
    // Condição geral do "quando" (cond.js): a norma só vale para quem está naquela situação.
    return !r.cond||typeof Cond==='undefined'||!s0||Cond.test(s0,a,r.cond);
  };
  let s0w=null,s0=null;
  function use(s){s0=s;s0w=s.world}
  // Num pacto mal-entendido só o lado de quem acredita nele se obriga e julga.
  function binds(p,side){return !p.misunderstood||(side==='a'?p.a:p.b)===p.believer}
  // Lados de um pacto: uma pessoa ou um grupo inteiro.
  function sideOf(p,a){
    if(p.misunderstood)return p.believer===a.id?(p.believer===p.a?'a':'b'):null;
    if((p.ea||p.eb)&&typeof Entes!=='undefined'){const e=Entes.sideOf(p,a);if(e!==undefined)return e} // lado ente (#146)
    if(p.ga!=null?a.group===p.ga:p.a===a.id)return 'a';
    if(p.gb!=null?a.group===p.gb:p.b===a.id)return 'b';
    return null;
  }
  function onSide(p,side,a){if((p.ea||p.eb)&&typeof Entes!=='undefined'){const e=Entes.onSide(p,side,a);if(e!==undefined)return e}return side==='a'?(p.ga!=null?a.group===p.ga:p.a===a.id):(p.gb!=null?a.group===p.gb:p.b===a.id)}
  function repOf(s,p,side){
    if((p.ea||p.eb)&&typeof Entes!=='undefined'){const e=Entes.repOf(s,p,side);if(e!==undefined)return e} // lado ente (#146)
    const gid=side==='a'?p.ga:p.gb,id=side==='a'?p.a:p.b;
    if(gid!=null){const g=G(s,gid);if(g){const l=s.all[g.leader];if(l&&!l.dead)return l}}
    return s.all[id];
  }
  function sideName(s,p,side){if((p.ea||p.eb)&&typeof Entes!=='undefined'){const e=Entes.sideName(s,p,side);if(e!==undefined)return e}const gid=side==='a'?p.ga:p.gb;return gid!=null?groupName(s,gid):s.all[side==='a'?p.a:p.b].name}
  function sideSize(s,p,side){if((p.ea||p.eb)&&typeof Entes!=='undefined'){const e=Entes.sideSize(s,p,side);if(e!==undefined)return e}const gid=side==='a'?p.ga:p.gb;if(gid==null)return 1;const g=G(s,gid);return g?g.members.length:1}
  const isIndividual=p=>p.ga==null&&p.gb==null;

  // ---------- Reivindicações ----------
  function claim(s,a,obj,x){
    if(!obj?.claims||!a||a.dead)return;
    if(obj.kind==='cave'&&!CavernaUso.canClaim(s,a,obj))return;
    obj.claims.set(a.id,(obj.claims.get(a.id)||0)+x*(.5+(a.strategy?.claim??.5)));
    a.claims.add(obj.uid);
  }
  function claimsOf(s,obj){
    if(obj.kind==='cave'&&!CavernaUso.on(s))return obj.owner?new Map([[obj.owner.id,3]]):new Map();
    if(obj.kind==='tree'||obj.kind==='rock'||obj.kind==='deposit'){
      const cell=s.world.cellAt(obj.x,obj.y),m=new Map(obj.claims);
      for(const [k,v] of cell.claims)m.set(k,(m.get(k)||0)+.8*v);
      return m;
    }
    // Destinos temporários de tarefas podem não ter registro de propriedade.
    return obj.claims??[];
  }
  function owner(s,obj){
    if(!obj)return null;
    if(obj.kind==='cave'&&!CavernaUso.on(s))return obj.abandoned||!obj.owner?null:{id:obj.owner.id,strength:3};
    if(obj.kind==='agent'||obj.kind==='fund'||obj.kind==='shore')return null;
    let best=null,bv=0,second=0;
    for(const [k,v] of claimsOf(s,obj)){if(v>bv){second=bv;bv=v;best=k}else if(v>second)second=v}
    return best!=null&&bv>=.8&&bv>=1.4*second&&!s.all[best]?.dead?{id:best,strength:bv}:null;
  }
  function covers(s,c,obj){
    if(!c.obj)return false;
    if(c.obj===obj.uid)return true;
    {const co=s.objects.get(c.obj);if(co?.kind==='land'&&obj.x!=null)return Math.hypot(obj.x-co.x,obj.y-co.y)<co.r}
    if(c.area!=null){
      const cell=s.objects.get(c.obj);if(!cell||cell.c==null)return false;
      const o=obj.kind==='plot'?obj:s.world.cellAt(obj.x,obj.y);
      return abs(o.c-cell.c)<=c.area&&abs(o.r-cell.r)<=c.area;
    }
    if(obj.kind!=='plot'&&obj.kind!=='agent'){const cell=s.world.cellAt(obj.x,obj.y);return c.obj===cell.uid}
    return false;
  }
  // Cláusulas de um agente: [pacto, cláusula, representante do outro lado, lado].
  function myClauses(s,a,verb){
    const out=[];
    for(const p of s.pacts){
      const side=sideOf(p,a);if(!side)continue;
      const list=side==='a'?p.ta:p.tb;
      for(const c of list)if(c.verb===verb)out.push([p,c,repOf(s,p,side==='a'?'b':'a'),side]);
    }
    return out;
  }
  function granted(s,a,obj,own){
    const o=s.all[own];if(!o)return null;
    if(a.service?.patron===own&&a.service.kind==='servidão'&&a.group===o.group&&
       ['plot','tree','deposit','rock'].includes(obj.kind))return a.service;
    for(const [p,c,,side] of myClauses(s,o,'grant'))if(onSide(p,side==='a'?'b':'a',a)&&covers(s,c,obj))return p;
    if(typeof Avos!=='undefined'){const x=Avos.grant(s,a,obj,own);if(x)return x}
    return null;
  }
  // Há entre a e b um pacto em vigor (individual ou entre seus lados)?
  function bound(s,a,b){
    for(const p of s.pacts){const sa=sideOf(p,a);if(sa&&onSide(p,sa==='a'?'b':'a',b))return p}
    return null;
  }
  function blocks(s,g,a,obj,mode){
    if(g===a)return false;
    if(mode==='raid')return !(obj.kind==='cave'&&obj.owner===a);
    const against=g.guardAgainst;
    const insider=g.group>=0&&(g.group===a.group||a.adopt.has(g.group));
    if(against==='cheaters')return cheater(g,a.id);
    if(against==='outsiders')return !insider&&!bound(s,g,a);
    if(obj.kind==='fund'){
      if(cheater(g,a.id))return true;
      for(const [p,c,,side] of myClauses(s,g,'grant'))if(c.obj===obj.uid&&onSide(p,side==='a'?'b':'a',a))return false;
      return false;
    }
    if(obj.kind==='agent')return !(insider&&!cheater(g,a.id));
    const own=owner(s,obj);
    if(own&&own.id===a.id)return false;
    if(own&&granted(s,a,obj,own.id))return false;
    if(insider&&!cheater(g,a.id))return false;
    if(bound(s,g,a))return false;
    return true;
  }
  function access(s,a,obj,mode){
    const out={cost:0,resist:0,owner:null};
    if(!obj)return out;
    if(obj.convite&&mode!=='raid'&&Pouso.convidado(s,a,obj))return out; // chamado para dormir ali (pouso.js)
    const guards=new Set(obj.guards||[]);
    if(obj.kind==='tree'||obj.kind==='rock'||obj.kind==='deposit'){for(const g of s.world.cellAt(obj.x,obj.y).guards)guards.add(g)}
    for(const g of guards)if(!g.dead&&blocks(s,g,a,obj,mode))out.resist+=g.strength*(1+.35*(s.econ.toolTier(g,'spear'))+.16*(1-Math.exp(-(g.exp?.guard||0)/6)))*(g.task?.h?min(1.2,.5+g.task.h):1)*(typeof Vigia!=='undefined'?Vigia.alert(s,g,obj):1);
    // Um pacto dá ao vigia uma área de resposta. Ele pode trabalhar por perto e intervir
    // quando percebe uma tentativa, sem ficar preso ao objeto durante todo o turno.
    if(mode!=='raid'&&obj.uid!=null)for(const g of s.agents){
      if(g===a||g.dead||guards.has(g)||dist(g,obj)>155||dist(g,a)>125||!blocks(s,g,a,obj,mode))continue;
      const pledged=myClauses(s,g,'protect').some(([,c])=>c.obj===obj.uid);
      if(pledged)out.resist+=.72*g.strength*(1+.35*s.econ.toolTier(g,'spear')+.16*(1-Math.exp(-(g.exp?.guard||0)/6)));
    }
    if(mode!=='raid'&&typeof Vigia!=='undefined')out.resist+=Vigia.extra(s,a,obj,g=>blocks(s,g,a,obj,mode));
    if(typeof LutaLugar!=='undefined'&&out.resist>0)out.resist*=1+LutaLugar.casa(s,a,obj);
    if(s.caesN&&typeof Caes!=='undefined')out.resist+=Caes.resist(s,a,obj);
    if(mode==='raid'&&s.torreN&&typeof Torre!=='undefined')out.resist+=Torre.wakes(s,a,obj,g=>blocks(s,g,a,obj,mode));
    if(obj.kind==='plot'&&obj.fence>0&&out.resist>0)out.resist+=.3*obj.fence;
    // Obrigações de abstenção (de pessoas ou de grupos inteiros, como territórios).
    for(const [p,c,partner] of myClauses(s,a,'abstain'))if(covers(s,c,obj))out.cost+=.45+.6*s.cfg.pressure*(.3+rel(a,partner))+.15*(p.misses?0:1);
    if(typeof Claims!=='undefined'){const g=Claims.access(s,a,obj,mode);out.cost+=g.cost;out.resist+=g.resist}
    if(typeof Lands!=='undefined'&&s.cfg.lands!==0){const g=Lands.access(s,a,obj,mode);out.cost+=g.cost;out.resist+=g.resist}
    if(typeof Direito!=='undefined'&&mode!=='raid'&&obj.kind!=='land')out.cost+=Direito.freio(s,a,obj);
    if(mode!=='raid'&&typeof Regras!=='undefined')out.cost+=Regras.commonsAccess(s,a,obj).cost;
    const own=owner(s,obj);
    if(mode==='raid'||!own||own.id===a.id||obj.kind==='fund')return out;
    out.owner=own.id;
    if(granted(s,a,obj,own.id))return out;
    const ownerAgent=s.all[own.id];
    const r=rule(s,'respect',a);
    // Espelho de respeitar: onde vale o dever de usar o que é reivindicado por outro, usar fica mais barato (e até compensa).
    const tr=rule(s,'trespass',a);
    if(tr)out.cost-=s.cfg.pressure*(.12+.08*min(3,own.strength))*(.6+tr.opinion);
    if(a.group>=0&&a.group===ownerAgent.group&&!r)return out;
    if(r)out.cost+=s.cfg.pressure*(.18+.12*min(3,own.strength))*(.6+r.opinion)*(1+.5*ownerAgent.status);
    if(s.props.has(obj.uid))out.cost+=.25*s.cfg.pressure;
    out.cost+=.05*min(3,own.strength)*a.solidarity*s.cfg.altruism*(1-min(.8,1.5*Life.estrangement(a,ownerAgent)));
    if(cheater(a,own.id))out.cost*=.35;
    return out;
  }
  function used(s,a,obj,info){
    if(typeof Lands!=='undefined'&&s.cfg.lands!==0)Lands.used(s,a,obj,info);
    if(typeof Claims!=='undefined'&&Claims.used(s,a,obj,info))return;
    const own=owner(s,obj);
    if(!own&&typeof Regras!=='undefined')Regras.useCommons(s,a,obj,info);
    if(!own||own.id===a.id){
      if(!own&&obj.kind!=='animal'&&obj.kind!=='shore'&&obj.kind!=='fund'&&obj.kind!=='agent')claim(s,a,obj,.1);
      return;
    }
    if(granted(s,a,obj,own.id)){a.lastGrant=obj;return}
    const victim=s.all[own.id];
    const abst=myClauses(s,a,'abstain').filter(([,c])=>covers(s,c,obj));
    const breach=info.breach||abst.length>0||hasRule(s,'respect',a);
    // Usar sem pedir e sem pacto nem norma contra é o costume de que "trespass" nasce, se muitos o repetem sem punição.
    if(!breach&&victim&&!victim.dead&&dist(victim,obj)<220&&s.rng()<.15)record(s,a,'trespass');
    if(!breach){const tr=rule(s,'trespass',a);if(tr)tally(s,a,true,tr);return}
    s.acc.violations++;
    if(typeof Regras!=='undefined')Regras.shame(s,a,obj);
    obj.breached=(obj.breached||0)+1;
    if(typeof Polity!=='undefined')Polity.offense(s,a,victim,obj,info);
    const seen=dist(victim,obj)<220||(typeof Vigia!=='undefined'?Vigia.seen(s,obj):obj.guards.size>0)||s.rng()<.45;
    if(seen){observe(s,victim,a.id,false,1);grudge(victim,a.id,1)}
    witnesses(s,a,obj,cheater(victim,a.id),.5);
    for(const [p,c,,side] of abst){
      settleClause(p,side,c,a.id,false,1);tally(s,a,false,null);
      if(p.misses===1)s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:a.id,text:a.name+' usou '+what(obj)+' que '+(isIndividual(p)?'prometera deixar para '+victim.name:'estava no território do outro lado de um acordo')+'.'});
    }
    if(info.got>.3&&s.rng()<.25)s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:a.id,text:a.name+' tirou '+fmt(info.got)+' de '+what(obj)+' reivindicado por '+victim.name+'.'});
  }
  function blocked(s,a,obj,acc){
    for(const g of obj.guards)if(g!==a){claim(s,g,obj,.25);observe(s,g,a.id,false,.6)}
    if(acc.owner!=null){const o=s.all[acc.owner];claim(s,o,obj,.15)}
  }
  function raidCost(s,a,victim,site){
    const c=s.cfg;
    let pen=.31*c.pressure*(.2+a.trust)+.32*c.altruism*a.solidarity;
    if(typeof Dissuasao!=='undefined')pen=Dissuasao.base(s,a,victim,pen); // RE-11 (#385): freio moral pesa conforme o Estado é real
    if(site.kind==='fund')pen*=1.5-a.social.betray;
    if(typeof Direito!=='undefined')pen+=Direito.freio(s,a,site);
    if(a.surtoUntil>s.frame)pen*=Pavor.norm(s,a);
    if(victim){
      const rv=rel(a,victim.id),e=Life.estrangement(a,victim);
      if(a.reprisals?.get(victim.id)?.raid>s.frame)pen-=.65;
      pen*=.35+rv;
      if(cheater(a,victim.id)&&hasRule(s,'boycott',a))pen*=.4;
      if(a.grudge.get(victim.id))pen*=.5;
      // Estranhamento cultural: é mais fácil atacar quem parece estranho.
      pen*=1-min(.7,1.5*e);
      if(a.group>=0&&a.group===victim.group){pen*=1.8;const r=rule(s,'peace',a);if(r)pen+=.8*c.pressure*(.5+r.opinion)}
      if(typeof Protecao!=='undefined')pen+=Protecao.raidPenalty(s,a,site);
      if(typeof Migrante!=='undefined')pen+=Migrante.truce(s,a,victim);
      if(typeof Polity!=='undefined')pen=Polity.raidPenalty(s,a,victim,site,pen);
      if(Life.kin(a,victim))pen+=.6;
      if(typeof Reparacao!=='undefined')pen+=Reparacao.clanRisk(s,a,victim); // RE-12B (#390): parentela grande espera revide
      pen*=1+.6*victim.status;
      // Pactos de não agressão.
      let peacePen=0,peacePacts=null;
      for(const [p,cl,,side] of myClauses(s,a,'peace'))if(onSide(p,side==='a'?'b':'a',victim)){pen+=.7+.9*c.pressure;peacePen+=.7+.9*c.pressure;(peacePacts??=[]).push([p,side])}
      const feud=a.group>=0&&victim.group>=0?s.feuds.get(key2(a.group,victim.group)):0;
      if(feud){pen*=max(.3,1-.15*feud);peacePen*=max(.3,1-.15*feud)}
      // COORD. agenda #1 (Issue #154): quanto do custo do ataque vem só do pacto de paz; peaceOpportunity() usa isso.
      a._peaceDeter=peacePacts?{victim,pen:peacePen,pacts:peacePacts}:null;
      if(typeof Dissuasao!=='undefined')pen+=Dissuasao.physical(s,a,victim,site); // RE-11 (#385): medo da reação de aliados e do alvo
    }
    return pen;
  }
  // COORD. agenda #1 (Issue #154): separar oportunidade, abstenção e quebra num pacto de paz.
  // Há oportunidade quando o ataque a quem o pacto protege compensaria sem o pacto (value+pen>0).
  // Há abstenção quando, com oportunidade, é o pacto que tira o ganho (value<=0). Sem oportunidade o estado é desconhecido:
  // só a abstenção com oportunidade conta como prática da norma de paz (ver o registro de 'peace' no minuto).
  // value: o valor líquido do ataque já com o custo moral (raidCost). cfg.peaceOpportunity=0 volta a contar a paz sem oportunidade.
  function peaceOpportunity(s,a,victim,value){
    const D=a._peaceDeter;if(!D||D.victim!==victim||(s.cfg.peaceOpportunity??1)<=0)return;
    if(!(value+D.pen>0))return;
    const C=s.coord??={peaceOpp:0,peaceAbst:0,peaceBroke:0,peaceUnknown:0,peacePractice:0};
    for(const [p,side] of D.pacts){
      const o=p.peaceOpp??={a:-1e9,b:-1e9},b=p.peaceAbst??={a:-1e9,b:-1e9};
      if(o[side]!==s.frame){o[side]=s.frame;C.peaceOpp++}
      if(value<=0&&b[side]!==s.frame){b[side]=s.frame;C.peaceAbst++}
    }
  }
  function raided(s,a,victim,obj,loot){
    if(!victim||victim.dead)return;
    if(dist(a,victim)<85)Estratos.capture(s,a,victim,loot);
    const punishment=cheater(victim,a.id)||a.grudge?.get(victim.id)>0;
    const justified=cheater(a,victim.id);
    observe(s,victim,a.id,false,loot>0?1.2:.6);
    grudge(victim,a.id,1);
    if(typeof Seguro!=='undefined')Seguro.claim(s,victim,a,loot);
    for(const b of s.agents){
      if(b===a||b===victim||dist(b,obj)>150)continue;
      observe(s,b,a.id,cheater(b,victim.id),.5);
      if(b.group>=0&&b.group===victim.group&&b.group===a.group)b.peaceDemand=s.frame;
    }
    if(a.group>=0&&a.group===victim.group)victim.peaceDemand=s.frame;
    // Quebra de paz pactuada.
    for(const [p,c,,side] of myClauses(s,a,'peace'))if(onSide(p,side==='a'?'b':'a',victim)){
      if((s.cfg.peaceOpportunity??1)>0)(s.coord??={peaceOpp:0,peaceAbst:0,peaceBroke:0,peaceUnknown:0,peacePractice:0}).peaceBroke++;
      settleClause(p,side,c,a.id,false,1);
      if(p.misses===1)s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:a.id,text:a.name+' atacou '+victim.name+' apesar da paz entre '+sideName(s,p,'a')+' e '+sideName(s,p,'b')+'.'});
    }
    if(a.group>=0&&victim.group>=0&&a.group!==victim.group){const k=key2(a.group,victim.group);s.feuds.set(k,(s.feuds.get(k)||0)+.5)}
    if(justified||punishment)s.acc.punish++;
    if(typeof Polity!=='undefined')Polity.raided(s,a,victim,obj,loot);
    if(typeof Reparacao!=='undefined')Reparacao.offense(s,a,victim,obj,loot); // RE-12B (#390): a vítima escolhe a resposta ao dano
  }
  const key2=(x,y)=>x<y?x+':'+y:y+':'+x;
  function what(obj){
    return obj.kind==='tree'?(obj.type==='fruit'?'uma árvore frutífera':'um pinheiro'):obj.kind==='plot'?'um terreno':obj.kind==='rock'?'uma jazida':
      obj.kind==='animal'?Nature.animalName(obj):obj.kind==='cave'?'a caverna':obj.kind==='agent'?obj.name:obj.kind==='fund'?'o fundo '+(obj.id+1):
      obj.kind==='deposit'?'um '+Nature.DEPOSITS[obj.res].name:obj.kind==='device'?'um'+(obj.type==='armadilha'||obj.type==='canal'?'a ':' ')+Technic.DEVICES[obj.type].name:'um recurso';
  }

  // ---------- Normas ----------
  const RULES={
    aid:{label:f=>'Socorrer o vizinho sem comida com '+pct(f)+' das reservas'},
    brigade:{label:()=>'Acudir juntos aos incêndios num raio de 300 px'},
    give:{label:(f,r)=>'Partilhar '+pct(f)+' da produção'+(r&&r!=='all'?' de '+res(r):'')+' com o vizinho mais pobre'},
    deposit:{label:(f,r)=>'Destinar '+pct(f)+' da produção'+(r&&r!=='all'?' de '+res(r):'')+' ao fundo comum'},
    guard:{label:f=>'Vigiar o fundo comum com '+pct(f)+' do trabalho'},
    fundcap:{label:f=>'Cada um retira, por minuto, no máximo '+pct(f)+' do estoque de um fundo'},
    fundmin:{label:f=>'Só retira do fundo quem já pôs nele ao menos '+pct(f)+' do que produz'},
    tribute:{label:f=>'Entregar '+pct(f)+' da produção à liderança do grupo'},
    rent:{label:f=>'Quem usa recurso reivindicado por outro repassa '+pct(f)+' do que extrai'},
    respect:{label:()=>'Não usar recursos protegidos por outra pessoa'},
    boycott:{label:()=>'Recusar acordos com quem trapaceia e barrá-los nos fundos'},
    report:{label:()=>'Contar aos outros quem descumpriu acordos'},
    honor:{label:()=>'Aceitar e honrar marcas de crédito'},
    build:{label:()=>'Ajudar a construir o fundo comum e o abrigo coletivo'},
    ritual:{label:()=>'Reunir-se ao entardecer e oferecer conchas'},
    burn:{label:()=>'Queimar oferendas no fogo ao anoitecer'},
    nofire:{label:()=>'Não atear fogo à mata'},
    care:{label:f=>'Dar '+pct(f)+' da comida a quem cria os filhos que tem com você'},
    exclusive:{label:()=>'Quem está unido não se deita com outros'},
    endogamy:{label:()=>'Não se unir a gente de fora do grupo'},
    peace:{label:()=>'Não atacar gente do próprio grupo'},
    fine:{label:()=>'Multar quem descumpre o combinado; quem flagra fica com a multa'},
    quota:{label:()=>'Não tirar de cardumes, juncais e trigais quase esgotados'},
    wergeld:{label:()=>'Pagar à família de quem foi morto para encerrar a vingança'},
    secret:{label:()=>'Ensinar o ofício só a parentes e aprendizes'},
    feast:{label:()=>'Quem tem fartura oferece banquete aos vizinhos'},
    market:{label:()=>'Não brigar no lugar das trocas'},
    repay:{label:()=>'Retribuir a quem ofereceu banquete'},
    avenge:{label:()=>'Revidar contra quem atacar um parente'},
    defend:{label:()=>'Defender quem é do grupo quando for atacado'},
    noassault:{label:()=>'Não agredir gente do próprio grupo'},
    nosteal:{label:()=>'Não roubar abrigos nem pessoas do próprio grupo'},
    nooutgroupraid:{label:()=>'Não saquear pessoas de fora do grupo'},
    nooutgroupassault:{label:()=>'Não agredir pessoas de fora do grupo'},
    executeRulebreaker:{label:()=>'Executar quem descumpre as regras do grupo'},
    guardExecuteRulebreaker:{label:()=>'Vigias executam infratores reconhecidos pelo grupo'},
    fightOutsiders:{label:()=>'Atacar pessoas de fora do grupo'},
    guardFightOutsiders:{label:()=>'Combatentes atacam pessoas de fora do grupo'},
    raidOutsiders:{label:()=>'Saquear pessoas de fora do grupo'},
    specialistRaidOutsiders:{label:()=>'Saqueadores atacam pessoas de fora do grupo'},
    raidRulebreakers:{label:()=>'Saquear infratores reconhecidos pelo grupo'},
    pactAid:{label:()=>'Buscar pactos de ajuda mútua com outros membros'},
    pactGuard:{label:()=>'Buscar pactos de proteção com outros membros'},
    pactPeace:{label:()=>'Buscar pactos de paz com outros membros'},
    pactRaid:{label:()=>'Buscar pactos de saque conjunto com outros membros'},
    pactOutgroup:{label:()=>'Buscar pactos de agressão contra outsiders'},
    pactBoycott:{label:()=>'Buscar pactos de boicote contra outsiders'},
    pactAny:{label:()=>'Buscar algum pacto mutuamente aceitável'},
    nofundraid:{label:()=>'Não saquear fundos comuns'},
    replant:{label:()=>'Quem derruba árvore planta outra'},
    lowfish:{label:()=>'Não pescar em cardume quase esgotado'},
    // Espelhos de normas que proíbem (as de conduta ficam em conduct.js e claims.js; veja Conduct.MIRROR).
    trespass:{label:()=>'Usar recursos protegidos por outra pessoa'},
    open:{label:()=>'Quem está unido também se deita com outros'},
    exogamy:{label:()=>'Unir-se a gente de fora do grupo'},
    pardon:{label:()=>'Aceitar acordos com quem trapaceou'},
    teach:{label:()=>'Ensinar o ofício a qualquer um'},
    composed:{label:()=>'Norma composta'}
  };
  const res=r=>({all:'cada bem',food:'comida',f:'frutas',g:'grãos',m:'carne',w:'madeira',s:'pedra',c:'conchas',v:'folhas'})[r]||r;
  function rule(s,kind,a=null){return s.rules.find(r=>r.kind===kind&&(a?applies(r,a):r.scope==null&&r.site==null))}
  function hasRule(s,kind,a=null){return !!rule(s,kind,a)}
  function register(s,kind,frac=0,emergent=false,extra={}){
    const label=extra.label||RULES[kind].label(frac,extra.res);
    const r={kind,action:kind,frac,res:extra.res||'all',label,emergent,since:time(s),support:0,due:0,mass:0,opinion:.55,scope:null,...extra};
    if(!emergent&&kind!=='access'){
      r.initial=true;r.opinion=.65;
      const duplicate=s.rules.findIndex(x=>x.initial&&x.kind===kind&&x.res===r.res&&x.scope===r.scope&&(x.when||'always')===(r.when||'always')&&JSON.stringify(x.cond||null)===JSON.stringify(r.cond||null));
      if(duplicate>=0)s.rules.splice(duplicate,1);
    }
    s.rules.push(r);return r;
  }
  function record(s,a,key,frac=0){
    if(!s.cfg.evolve||!a||a.dead)return;
    if(s.cfg.langAdicoGate!==0&&typeof Lang!=='undefined'){
      const [kind,sig]=key.split(':');
      const def=kind==='composed'?s.composedDefs?.[sig]:null;
      if(Lang.level(s,a)<Conduct.normLanguageLevel({kind,clause:def?.clause}))return;
    }
    if(typeof Regras!=='undefined'&&!Regras.adopts(s,a,key))return;
    if(!s.conventions[key])s.conventions[key]={votes:{},cool:{}};
    s.conventions[key].votes[a.id]={at:time(s),frac};
  }
  const ruleText=(s,r)=>(r.scope!=null?groupName(s,r.scope)+': ':'')+r.label;
  // Uma convenção vira norma geral (≥20% da população) ou norma de um grupo (≥45% dos membros).
  function diffuse(s){
    if(!s.cfg.evolve)return;
    const N=s.agents.length;
    const RG=typeof Regras!=='undefined'?Regras:null,KG=RG?RG.constOf(s,null):{thresh:.2,start:6,window:22};
    for(const [key,c] of Object.entries(s.conventions)){
      for(const [id,v] of Object.entries(c.votes))if(time(s)-v.at>=KG.window||s.all[id]?.dead)delete c.votes[id];
      const [kind,rk]=key.split(':');
      if(!RULES[kind])continue;
      const ids=Object.keys(c.votes).map(Number);
      const handle=(scope,voters,size)=>{
        const n=voters.length,fraction=n/max(1,size);
        const ck=scope==null?'*':scope;
        const current=s.rules.find(r=>r.convention===key&&(r.scope??null)===scope);
        if(current){
          current.prevalence=fraction;
          if(time(s)-current.since>=12&&(fraction<(scope==null?.08:.15)||(current.due>10&&current.support<.25))){
            s.rules=s.rules.filter(r=>r!==current);c.cool[ck]=time(s)+16;
            s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Norma abandonada · '+ruleText(s,current)});
          }
          return;
        }
        if(time(s)<KG.start||n<2||time(s)<(c.cool[ck]||0))return;
        const support=fraction*Math.sqrt(s.cfg.pressure)/(RG?RG.kindThresh(s,kind):1);
        // O limiar de adesão é estado do grupo (nível constitucional), e muda com a experiência (regras.js).
        if(scope==null?support<KG.thresh:(support<(RG?RG.constOf(s,scope).thresh:.45)||size<3))return;
        // Fora do grupo mais representado, exigir ao menos a prevalência
        // que sustenta uma norma geral. Uma comunidade isolada decide por si.
        if(scope==null&&s.groups.some(g=>{
          const outside=N-g.members.length;
          return outside>0&&voters.filter(id=>s.all[id].group!==g.id).length<.08*outside;
        }))return;
        if(s.rules.some(r=>r.site==null&&r.kind===kind&&(r.res||'all')===(rk||'all')&&(r.scope==null||r.scope===scope)))return;
        const frac=voters.reduce((v,id)=>v+c.votes[id].frac,0)/n;
        if(kind==='deposit'&&frac>0&&typeof ConsultaFundo!=='undefined'&&!ConsultaFundo.allowIncrease(s,scope,voters))return;
        // Norma composta: a cláusula (com ofício e condições) nasceu num pacto e vem junto (regras.js).
        const def=kind==='composed'?s.composedDefs?.[rk]:null;
        if(kind==='composed'&&!def)return;
        const r=register(s,kind,frac,true,{convention:key,prevalence:fraction,res:rk,scope,...(def?{label:def.label,clause:def.clause}:{})});
        if(typeof Reify!=='undefined'&&s.cfg.reifyReform!==0)for(const id of voters)Reify.bumpCRED(s.all[id],Reify.chaveRegra(s,{kind,scope}));
        // Uma norma geral absorve as normas iguais de grupos.
        if(scope==null)s.rules=s.rules.filter(x=>x===r||!(x.convention===key&&x.scope!=null));
        s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Nova norma · '+ruleText(s,r)});
      };
      handle(null,ids,N);
      for(const g of s.groups){
        handle(g.id,ids.filter(id=>s.all[id].group===g.id),g.members.length);
      }
    }
  }

  // ---------- Inicialização ----------
  function goodsOf(k){
    if(k==='food')return Economy.FOOD;
    if(k!=='all')return [k];
    return Economy.loose();
  }
  const DEFAULT_NAMES=['Clã do Rio','Gente da Colina','Povo do Bosque','Os do Vale','Gente das Pedras','Os do Lago'];
  function fields(s,a){
    const parents=[s.all[a.mother],s.all[a.father]].filter(x=>x?.strategy);
    const rand=World.random(s.cfg.seed+'-estrategia-'+a.id);
    a.strategy={};
    for(const key of ['coop','fraud','loyal','copy','trade','claim','explore','invent','discipline']){
      const mean=parents.length?parents.reduce((v,x)=>v+x.strategy[key],0)/parents.length:.5;
      a.strategy[key]=clamp(mean+(rand()-.5)*(parents.length?.18:.6));
    }
    a.experience=new Map();a.reprisals=new Map();
    a.trust=.35+.43*s.rng();a.social={betray:.4};
    a.ledger=s.world.funds.map(()=>({sum:{},drawn:{}}));
    a.generated={};a.creditFrame=s.frame;a.lastOutput={};
    a.obligations=0;a.fulfilled=0;a.nextContact=s.frame+1+Math.floor(10*s.rng());a.busyUntil=0;
    a.lastContact=-1;a.retryContact=0;a.nextMate=0;a.lastRitual=-1e9;a.contactHistory=new Map();a._socialFrame=s.frame;
    a.rep=new Map();a.ties=new Map();a.grudge=new Map();a.given=0;a.rate={f:1.1,g:0,m:0,w:.4,s:0};a.minuteProd={};
    a.adopt=new Set();a.neighbors=[];
    a.lastHelp=new Map();
    disposition(s,a);
  }
  // Recém-nascido: laços com a mãe e quem se acredita pai.
  function join(s,a){
    fields(s,a);
    a.trust=.6;
    const m=s.all[a.mother];
    if(m){tie(a,m,1.5);a.group=m.group;for(const g of m.adopt)a.adopt.add(g)}
    neighbors(s,a);
  }
  function neighbors(s,a){
    a.neighbors=s.agents.filter(b=>a!==b).sort((b,c)=>dist(a.cave,b.cave)-dist(a.cave,c.cave)).slice(0,10).map(b=>b.id);
  }
  // Limite de saque e contribuição mínima de um fundo: valem as normas iniciais fundcap/fundmin (as mais restritivas);
  // configurações antigas por fundo (cfg.fundRules) continuam lidas.
  function fundQuota(s,id){
    const old=s.cfg.fundRules?.[id]||{};let cap=old.cap??1,mn=old.min??0;
    for(const r of s.rules||[]){if(r.scope!=null||r.cond)continue;if(r.kind==='fundcap'&&r.frac>0)cap=Math.min(cap,r.frac);if(r.kind==='fundmin')mn=Math.max(mn,r.frac)}
    return {cap,min:mn};
  }
  function init(s){
    const c=s.cfg;s0w=s.world;s0=s;
    s.games={n:0,mixed:0,seq:0,honored:0,due:0};s.pacts=[];s.rules=[];s.cooperation=0;
    s.conventions={};s.nextReview=0;s.reportReady=false;s.props=new Map();s.groups=[];s.seqLog=[];s.prices={};s.pactSerial=0;
    s.feuds=new Map();s.gpCool=new Map();s.groupNames={};s.groupSerial=0;s.groupLog=[];
    s.excl=a=>exclusivePartner(s,a);
    s.onCuckold=(m,x,f)=>cuckold(s,m,x,f);
    s.onDeath=(a,cause,killer)=>death(s,a,cause,killer);
    s.onFireHarm=(by,victim,obj)=>fireHarm(s,by,victim,obj);
    // Regras pré-configuradas já são instituições reais para quem vive sob elas (SPEC §18.4): semeiam a.instBelief com .60
    // (reify.js) nas chaves que o portão consulta, só para quem a regra alcança (todos, ou os membros do grupo de escopo).
    // Depois o valor sobe ou cai com a experiência, como qualquer outro.
    const seedBelief=(kind,scope)=>{
      const keys=[typeof Reify!=='undefined'?Reify.chaveRegra(s,{kind,scope}):'rule:'+kind];
      if(['deposit','guard','fundcap','fundmin','access'].includes(kind))for(const f of s.world.funds)keys.push('fund:'+f.id);
      if(kind==='aid')keys.push('pact:aid');
      if(kind==='give')keys.push('pact:share');
      for(const a of s.agents){
        if(scope!=null&&a.group!==scope)continue;
        const B=a.instBelief??={};
        (a.presetRules??=new Set()).add(kind);
        for(const k of keys)if(!(B[k]?.s>=.6))B[k]={s:.6,trust:.7,last:0,old:0};
      }
    };
    if(c.contribution>0){register(s,'deposit',c.contribution);seedBelief('deposit',null)}
    if(c.reciprocity>0){register(s,'aid',c.reciprocity);seedBelief('aid',null)}
    if(c.protection>0){register(s,'guard',c.protection);seedBelief('guard',null)}
    const seedPending=[],flushSeeds=()=>{for(const [k,sc] of seedPending.splice(0))seedBelief(k,sc)};
    const addTerms=(terms,scope)=>{
      const map={deposit:'deposit',give:'give',aid:'aid',guard:'guard',watch:'guard'};
      for(const t of terms||[]){
        const kind=map[t.action]||t.action;
        if(!RULES[kind])continue;
        // Normas com parcela (partilhar, contribuir...) precisam de parcela; as demais valem como sinal.
        const flag=!['aid','give','deposit','guard','tribute','rent','care','fundcap','fundmin'].includes(kind);
        if(flag||t.frac>0){
          const when=t.when||'always';
          const cond=typeof Cond!=='undefined'?Cond.normal(t.cond):null;
          const res=['give','deposit'].includes(kind)?t.resource||'all':'all';
          const r=register(s,kind,t.frac||0,false,{res,scope,when,cond});
          seedPending.push([kind,scope]);
          const condition={safe:'reserva de 3 alimentos',need:'vizinho sem comida',low:'fundo com menos de 3 alimentos'}[when];
          if(condition)r.label+=' · '+condition;
          if(cond)r.label+=' · quando '+Cond.text(cond);
        }
      }
    };
    addTerms(c.terms,null);flushSeeds();
    for(const f of s.world.funds){
      const {cap,min:mn}=fundQuota(s,f.id);
      f.quota={cap,min:mn};f.accessRule=null;f.depositors=new Map();
      if(cap<1||mn>0)f.accessRule=register(s,'access',0,false,{label:'Fundo '+(f.id+1)+' · saque até '+pct(cap)+' · contribuição mínima '+pct(mn),fund:f.id});
    }
    for(const a of s.agents)fields(s,a);
    for(const a of s.agents)neighbors(s,a);
    // Grupos iniciais: blocos de vizinhos com cultura própria, laços entre si e regras só suas.
    // Reservar primeiro quem tem destino explícito. As vagas restantes seguem a distribuição geral.
    const assigned=(a,k)=>a.cave.spawn?.[k]??-1;
    const profiles=c.profiles||[],poolP=s.agents.filter(a=>!profiles[assigned(a,'profile')]);
    const draw=World.random(c.seed+'-perfis');
    let acc=0;
    profiles.forEach((profile,i)=>{
      const chosen=s.agents.filter(a=>assigned(a,'profile')===i);
      const quota=Math.round((acc+profile.share)*s.agents.length)-Math.round(acc*s.agents.length);
      acc+=profile.share;
      while(chosen.length<quota&&poolP.length)chosen.push(poolP.splice(Math.floor(draw()*poolP.length),1)[0]);
      for(const a of chosen){
        a.profile=i;
        if(profile.adapt){
          a.profileAdapt={...profile.adapt};
          if(a.cave.spawn)a.cave.spawn={...a.cave.spawn,adapt:{...profile.adapt,...a.cave.spawn.adapt}};
        }
        for(const k in a.strategy)if(Number.isFinite(profile[k]))a.strategy[k]=clamp(profile[k]);
      }
    });
    const defs=c.groups||[];
    const total=defs.reduce((v,g)=>v+g.share,0),scale=total>1?1/total:1;
    const free=new Set(s.agents.map(a=>a.id)),seeds=[];
    defs.forEach((d,i)=>{
      const n=Math.round(d.share*scale*s.agents.length);
      const pool=[...free].map(id=>s.all[id]).filter(a=>assigned(a,'group')===i||!defs[assigned(a,'group')]?.share);
      const pinned=pool.filter(a=>assigned(a,'group')===i);
      if(!pool.length||(!n&&!pinned.length))return;
      let seed=pinned[0]||pool[Math.floor(s.rng()*pool.length)];
      if(!pinned.length&&seeds.length)seed=pool.reduce((b,x)=>{const dx=min(...seeds.map(z=>dist(z.cave,x.cave))),db=min(...seeds.map(z=>dist(z.cave,b.cave)));return dx>db?x:b},pool[0]);
      seeds.push(seed);
      const members=pinned.concat(pool.filter(x=>!pinned.includes(x)).sort((x,y)=>dist(x.cave,seed.cave)-dist(y.cave,seed.cave)).slice(0,max(0,n-pinned.length)));
      for(const a of members)for(const key of ['claim','fraud'])a.strategy[key]=clamp(a.strategy[key]+(d[key]??.5)-.5);
      const center=Array.isArray(d.culture)?d.culture.map(Number):Life.culture(s.rng,null,1);
      const id=s.groupSerial++;
      for(const m of members){free.delete(m.id);m.group=id;m.cul=Life.culture(s.rng,center,.45*c.diversity)}
      for(const m of members){
        const near=members.filter(x=>x!==m).sort((x,y)=>dist(x.cave,m.cave)-dist(y.cave,m.cave)).slice(0,6);
        for(const x of near)if(!(m.ties.get(x.id)>=.7)){tie(m,x,.7);observe(s,m,x.id,true,.5)}
      }
      const name=(d.name||'').trim()||DEFAULT_NAMES[i%DEFAULT_NAMES.length];
      s.groupNames[id]=name;
      s.groups.push({id,name,members:members.map(m=>m.id),leader:members[0].id,initial:true,def:i,born:0,cul:center});
      addTerms(d.terms,id);flushSeeds();
    });
    for(const a of s.agents)disposition(s,a);
  }
  function disposition(s,a){
    const broken=a.obligations?(1-a.fulfilled/a.obligations):.5;
    const bias=a.strategy?.fraud??.5,imp=s.cfg.imprint??1,loyal=a.strategy?.loyal??.5;
    // Perfil de conduta (regras.js, marca das condições iniciais): trapaça empurra para quebrar o combinado, lealdade segura.
    a.social.betray=clamp((.3+.42*broken+.28*(1-a.trust)+.35*(1-a.energy/100))/(.65+.42*s.cfg.pressure+.32*a.solidarity*s.cfg.altruism)+(.5+1.3*imp)*(bias-.5)-.9*imp*(loyal-.5));
  }
  function tally(s,a,ok,r){
    s.games.due++;if(ok)s.games.honored++;
    s.cooperation=s.games.honored/s.games.due;
    a.obligations=.84*a.obligations+1;a.fulfilled=.84*a.fulfilled+(+ok);
    a.trust=.9*a.trust+.1*(+ok);
    disposition(s,a);
    if(r){
      if(typeof Reify!=='undefined')Reify.viveu(s,a,r,ok);
      r.due++;r.support=(r.mass*r.support+(+ok))/(r.mass+1);r.mass=min(40,r.mass+1);
      const prior=r.initial?4:1;
      r.opinion=(r.mass*r.support+prior*(r.initial?.65:.55))/(r.mass+prior);
      if(r.initial&&r.scope!=null){
        a.civicGroup=r.scope;
        a.civic=.85*(a.civic||0)+.15*(ok?1:-1);
      }
    }
  }

  // ---------- Fundos ----------
  function decay(s,a){
    if(a.creditFrame===s.frame)return;
    const w=Math.pow(.8,(s.frame-a.creditFrame)/FPM);
    for(const k in a.generated)a.generated[k]*=w;
    for(const z of a.ledger)if(z)for(const k in z.sum)z.sum[k]*=w;
    a.creditFrame=s.frame;
  }
  // Fundos são fundados durante a simulação (oficios.js): a conta de cada pessoa num fundo novo nasce vazia.
  const led=(a,f)=>a.ledger[f.id]??={sum:{},drawn:{}};
  function ratio(a,f,r){const x=led(a,f).sum[r]||0;return x<1e-8?0:clamp(x/max(1e-8,a.generated[r]||0))}
  function usedFund(s,a,f,r){
    const L=led(a,f),list=L.drawn[r]||(L.drawn[r]=[]);
    while(list.length&&list[0].frame<=s.frame-FPM)list.shift();
    return list.reduce((v,x)=>v+x.qty,0);
  }
  function allow(s,a,f,r,credit=false,known=null){
    if(typeof Descontos!=='undefined'&&f.separado){const v=Descontos.livre(s,a,f,known||f.stock);if(v!==(known||f.stock))known=v}
    const stock=known||f.stock;
    // OR-2 (#718, parcial): guarda qual regra respondeu, para a saída gravar a razão. Só anota; não muda o valor. cfg.razaoSaida=0 desliga.
    const R=(z,v)=>{if(s.cfg.razaoSaida!==0)(a._porque??={})[f.id+':'+r]=z;return v};
    if(!f.built)return R('sem_obra',0);
    decay(s,a);
    for(const g of f.guards)if(g!==a&&blocks(s,g,a,f))return R('vigia',0);
    if(f.group>=0&&a.group!==f.group&&!a.adopt.has(f.group)){
      const members=s.agents.filter(b=>b.group===f.group);
      if(hasRule(s,'boycott',members[0]||a)&&members.filter(b=>cheater(b,a.id)).length>members.length*.3)return R('boicote',0);
    }
    if(credit)return R('credito',stock[r]||0);
    if(f.portaSaiu?.size&&typeof Pertencer!=='undefined'){const d=Pertencer.devido(s,f,a,r,stock);if(d!=null)return R('saida',d)}
    if(typeof Previdencia!=='undefined'){const p=Previdencia.racao(s,a,f,r,usedFund(s,a,f,r),known);if(p>0)return R('previdencia',known?min(p,stock[r]||0):p)}
    const papel=typeof PapelFundo!=='undefined'?PapelFundo.direito(s,a,f,r):0,P=v=>{a._papel=f.id+':'+r;return R('papel',min(v,stock[r]||0))}; // quinhão por papel (#727)
    if(a._papel===f.id+':'+r)a._papel=null;
    if(f.entrada&&typeof Faixa!=='undefined'){const c=Faixa.teto(s,a,f,r,stock);if(c!=null)return papel>c?P(papel):R('entrada',c)}
    if(typeof Conselhos!=='undefined'){const c=Conselhos.allow(s,a,f,r,known);if(c!=null)return papel>c?P(papel):R('conselho',clamp(c,0,stock[r]||0))}
    if(ratio(a,f,r)+1e-8<f.quota.min)return papel>0?P(papel):R('cota_minima',0);
    if(f.quota.cap>=1)return R('livre',stock[r]||0);
    const drawn=usedFund(s,a,f,r);
    R('cota',0);
    const cota=clamp(((stock[r]||0)+drawn)*f.quota.cap-drawn,0,stock[r]||0);
    return papel>cota?P(papel):cota;
  }
  function put(s,a,f,r,qty){
    decay(s,a);const z=led(a,f).sum;z[r]=(z[r]||0)+qty;
    f.depositors.set(a.id,(f.depositors.get(a.id)||0)+qty);
    a.given+=qty*.5;
    if(typeof Conselhos!=='undefined')Conselhos.put(s,a,f,r,qty);
    ContasRacao.put(s,a,f,r,qty);
    if(typeof FundoVivido!=='undefined')FundoVivido.pos(s,a,f,r,qty);
    if(typeof Descontos!=='undefined')Descontos.entrou(s,f,r,qty);
    if(typeof TomaFundo!=='undefined')TomaFundo.entrou(s,a,f,r,qty);
    if(typeof Faixa!=='undefined')Faixa.entrou(s,f,r,qty);
  }
  function take(s,a,f,r,qty,credit=false){
    if(qty<=1e-8)return;
    decay(s,a);
    const papel=a._papel===f.id+':'+r;if(papel)a._papel=null; // quinhão por papel (#727)
    if(!credit&&f.separado&&typeof PapelFundo!=='undefined')PapelFundo.tirou(s,a,f,r,qty);
    if(typeof Descontos!=='undefined')Descontos.saiu(s,a,f,r);
    const drawn=usedFund(s,a,f,r)+qty;
    led(a,f).drawn[r].push({frame:s.frame,qty});
    if(typeof Conselhos!=='undefined')Conselhos.take(s,a,f,r,qty,credit);
    const direito=typeof Previdencia!=='undefined'&&Economy.FOOD.includes(r)&&drawn<=.8+1e-8&&Previdencia.direito(s,a,f);
    if(direito){const t=s.tot??={};t.prevRacao=(t.prevRacao||0)+1}
    if(s.cfg.razaoSaida!==0){
      const z=credit?'credito':a.task?.kind==='raid'?'saque':direito?'previdencia':a._porque?.[f.id+':'+r]??'sem_consulta';
      const t=s.tot??={};t['saida_'+z]=(t['saida_'+z]||0)+1;
      const L=f.saidas??=[];L.push({frame:s.frame,quem:a.id,r,qty,razao:z});if(L.length>20)L.shift();
    }
    ContasRacao.take(s,a,f,r,qty,credit);
    if(typeof Reify!=='undefined'&&s.cfg.reifyReform!==0&&a.task?.kind==='fund'&&a.energy<40&&Economy.FOOD.includes(r))Reify.bumpCRED(a,'fund:'+f.id);
    const legal=credit||direito||papel||!f.accessRule||ratio(a,f,r)+1e-8>=f.quota.min&&drawn<=(f.stock[r]+drawn)*f.quota.cap+1e-8;
    if(typeof ReifyRegimes!=='undefined')ReifyRegimes.partilha(s,a,f,r,qty,legal,credit);
    if(legal&&a.task?.kind!=='raid'&&typeof CustosPainel!=='undefined')CustosPainel.flow(s,'partilha',a,f,qty);
    if(typeof QuadroFundo!=='undefined')QuadroFundo.anota(s,a,f,r,qty,legal);
    if(!f.accessRule)return;
    tally(s,a,legal,f.accessRule);
    if(!legal)witnesses(s,a,f,false,.6);
  }
  // Construção: ninguém está ligado a um fundo antes de ajudar a erguê-lo ou de pactuar sobre ele.
  function progressOf(f,need,prog){return (min(1,prog.w/need.w)+min(1,prog.s/need.s)+min(1,prog.h/need.h))/3}
  const blockedFoundation=(s,f)=>s.world.funds.some(g=>g.built&&dist(g,f)<240);
  function openStage(s,c){
    const f=s.world.funds[c.fund];
    if(!f)return false;
    return c.stage===0?!f.built&&!blockedFoundation(s,f):f.built&&f.shelter<c.stage;
  }
  // Ataques esperados por minuto sobre uma pessoa com esse "perigo" percebido. Vem da experiência do mundo, não de uma constante:
  // ataques por adulto por minuto nos últimos 30 min (s.history), repartidos pelo perigo de cada um em relação à média (até 4×).
  // `danger` sobe com ataques por perto (de qualquer pessoa), então usá-lo direto como taxa própria superestima o risco.
  function attackRate(s,danger){
    const m=Math.floor(s.frame/Life.FPM);
    if(s._ar?.m!==m){
      const H=s.history.slice(-30);let at=0;for(const h of H)at+=+h.attacks||0;
      const ad=max(1,s.agents.filter(a=>a.adult&&!a.dead).length);
      let sum=0;for(const a of s.agents)sum+=a.danger||0;
      s._ar={m,base:(H.length?at/H.length:0)/ad,mean:sum/max(1,s.agents.length)};
    }
    const {base,mean}=s._ar;
    return base*(mean>1e-3?Math.min(4,(danger||0)/mean):1);
  }
  // Ganho de um estágio de abrigo coletivo, em unidades de valor da comida (mesma conta do abrigo em lands.js `fundValue`):
  // quem dormiria ali (adultos do grupo ou depositantes, a menos de 480) sofre menos nos ataques noturnos. Defesa de dormir no
  // fundo = .18·nível + .12·aliados (até 6); em casa = .08·nível da toca + .12·aliados da casa (`Life.defense`). Dano de um ataque =
  // (16+14r)·(1−defesa), com r=.5 e fator 1,6 (energia e vida), a 34 de energia por unidade de comida; a taxa de ataques é
  // `attackRate`; só vale na parte noturna do dia; pesado pela solidariedade de quem decide; horizonte 25 min + idade do fundo.
  let nightFrac=null;
  function shelterGain(s,a,f,V){
    const L=f.shelter,kin=a.solidarity*(s.cfg.collective??1);
    const near=s.agents.filter(b=>b.adult&&!b.dead&&b.cave&&dist(b,f)<480&&(f.group<0||b.group===f.group||b.adopt?.has(f.group)||f.depositors.has(b.id)));
    if(!near.length)return 0;
    if(nightFrac==null){let k=0;for(let i=0;i<48;i++)if(Life.isNight({frame:i*Life.DAY/48,dayOffset:0}))k++;nightFrac=k/48}
    const n=near.length,dmg=1.6*(16+14*.5)/34;
    const def=l=>l>0?.18*l+.12*min(6,n-1):0;
    const mates=new Map();for(const x of s.agents)if(x.cave)mates.set(x.cave,(mates.get(x.cave)||0)+1);
    let g=0;
    for(const b of near){
      const home=.08*(b.cave.level||0)+.12*min(6,(mates.get(b.cave)||1)-1);
      const d=max(0,def(L+1)-home)-max(0,def(L)-home);
      g+=(b===a?1:clamp(kin))*attackRate(s,b.danger)*d;
    }
    const horizon=Valor.segurancaOn(s)?Valor.horizonte(s,a):25+max(0,(s.frame-(f.born||0))/Life.FPM);
    return g*horizon*nightFrac*dmg*(V?.f||.3);
  }  function buildProject(s,a,V){
    if(!a.adult||a.pregnant)return null;
    if(s.frame<(a.buildAt||0))return a.buildCache;
    a.buildAt=s.frame+40+Math.floor(s.rng()*40);
    let best=null;
    const ruleB=rule(s,'build',a),ruleD=rule(s,'deposit',a);
    const pullRule=(ruleB?.35*(.5+ruleB.opinion):0)+(ruleD?.2*(.5+ruleD.opinion):0);
    const clauses=myClauses(s,a,'build');
    for(const f of s.world.funds){
      const d=s.world.reach(a.cave,f);if(d>560)continue;
      const pull=pullRule+clauses.reduce((v,[,c])=>v+(c.fund===f.id?.5*sqrt(c.frac/.2):0),0);
      let v,kind;
      if(!f.built){
        if(s.cfg.fenceFund!==false||blockedFoundation(s,f))continue;
        let tb=0;for(const [id,w] of f.builders)if(id!==a.id)tb+=(a.ties.get(id)||0)*min(1,w);
        v=.1*a.solidarity*s.cfg.collective+.22*a.cul[2]+.18*a.cul[3]+.025*min(10,f.nearN||0)+.12*min(3,tb)
          +.3*progressOf(f,s.econ.FUND_BUILD,f.progress)+pull-.0005*d;
        kind='fund';
      }else if(f.shelter<s.econ.SHELTER_UP.length&&(a.fund===f.id||d<320)){
        // Valor derivado do ganho do estágio (shelterGain); o empurrão de normas e pactos de construir continua somando.
        v=shelterGain(s,a,f,V)+pull*.8;
        kind='shelter';
      }else continue;
      if(!best||v>best.value)best={site:f,kind,value:v,derived:kind==='shelter'};
    }
    a.buildCache=best&&best.value>(best.derived?0:.1)?best:null;
    return a.buildCache;
  }
  function contributed(s,a,f,x){
    let n=0;
    for(const [id] of [...f.builders.entries()].sort((p,q)=>q[1]-p[1])){if(id===a.id)continue;if(n++>4)break;tie(a,s.all[id],.06*min(2,x))}
    for(const [p,c,partner,side] of myClauses(s,a,'build'))if(c.fund===f.id){p.last[side]=s.frame;observe(s,partner,a.id,true,.4);tally(s,a,true,null)}
    const r=rule(s,'build',a);if(r)tally(s,a,true,r);
    record(s,a,'build');
    a.buildAt=0;
  }
  function founded(s,f){
    const list=[...f.builders.entries()].sort((p,q)=>q[1]-p[1]).map(([id])=>s.all[id]).filter(b=>b&&!b.dead);
    for(let i=0;i<list.length;i++)for(let j=i+1;j<min(list.length,8);j++)tie(list[i],list[j],.25);
    const names=list.slice(0,2).map(b=>b.name).join(' e ');
    s.events.push({tick:s.tick,frame:s.frame,type:'build',agent:list[0]?.id??null,
      text:'Fundo comum '+(f.id+1)+' construído'+(names?' por '+names+(list.length>2?' e mais '+(list.length-2):''):'')+'.'});
    s.emit('build',list[0]?.id??null,'',1,f.x,f.y);
    for(const b of list)b.buildAt=0;
    // Quem ergue um fundo vivendo sob uma regra pré-configurada de depósito, guarda ou saque já o trata como instituição real
    // (a regra existia antes do fundo): semeia 'fund:id' em .60, e daí em diante Reify.minute espalha e ajusta pela experiência.
    for(const b of list){
      const B=b.instBelief;if(!B||!b.presetRules)continue;
      if(['deposit','guard','fundcap','fundmin','access'].some(k=>b.presetRules.has(k)))B['fund:'+f.id]??={s:.6,trust:.7,last:s.tick,old:0};
    }
  }
  // Onde dormir: o próprio abrigo ou um abrigo coletivo de fundo, se ali não for barrado.
  function sleepSite(s,a){
    let best=CavernaUso.canSleep(s,a,a.cave)?a.cave:null,bv=best ? .08*a.cave.level+(a.cave.owner===a?.04:0) : -Infinity;
    for(const f of s.world.funds){
      if(!f.built||f.shelter<1)continue;
      const d=dist(a,f);if(d>480)continue;
      if([...f.guards].some(g=>g!==a&&blocks(s,g,a,f)))continue;
      if(f.group>=0&&a.group!==f.group&&!a.adopt.has(f.group)&&f.depositors.get(a.id)==null&&a.cul[5]<.5)continue;
      const v=.18*f.shelter+.025*min(12,f.sleepersPrev||0)+.06*f.guards.size+(a.fund===f.id?.1:0)+.08*a.cul[2]-d/1000;
      if(v>bv){bv=v;best=f}
    }
    // Dormir junto: a caverna de alguém com quem há laço e desejo recíproco (os dois querem). Sem regra de casamento:
    // a coabitação, quando surge, vem de pares que preferem passar a noite no mesmo lugar.
    a.sleepWith=null;
    if(s.cfg.coSleep===1&&a.adult&&a.ties?.size){
      let n=0;
      for(const [id,t] of a.ties){
        if(t<(s.cfg.coSleepTie??.3)||++n>12)continue;
        const y=s.all[id];if(!y||y.dead||!y.adult||y.sex===a.sex||y.cave===a.cave||Life.kin(a,y))continue;
        // Onde o par vai passar a noite: se já dorme, é lá; senão, vai quem tem a casa pior (empate pelo id),
        // para os dois não se cruzarem indo cada um à casa do outro.
        const ys=y.task?.kind==='sleep'?y.task.site:null;
        if(ys===a.cave)continue;
        if(!ys&&(y.cave.level<a.cave.level||(y.cave.level===a.cave.level&&y.id>a.id)))continue;
        const c=ys||y.cave,d=dist(a,c);if(d>480||c.kind==='fund'||!CavernaUso.canSleep(s,a,c))continue;
        const ua=mateUtility(s,a,y).u;if(!(ua>0))continue;
        if(!(mateUtility(s,y,a).u>0))continue;
        // Só pesa o caminho a mais em relação a voltar para a própria casa.
        const v=.08*c.level+.3*min(1,ua)+.03*min(2,t)-max(0,d-dist(a,a.cave))/1500;
        if(v>bv){bv=v;best=c;a.sleepWith=y.id}
      }
    }
    // Quem ainda dorme em pouso precário pode pernoitar na caverna de outro, pagando aluguel ou guardando a entrada (urbano.js, #86).
    if(CavernaUso.on(s)&&(!best||best.camp)){
      for(const c of s.world.caves){
        if(!CavernaUso.canSleep(s,a,c)||dist(a,c)>480)continue;
        const rights=access(s,a,c);if(rights.resist>.1)continue;
        const v=.25+.08*c.level-dist(a,c)/1000-rights.cost+CavernaUso.sleepBenefit(s,a,c);
        if(v>bv){best=c;bv=v}
      }
    }
    if(best===a.cave&&a.cave.camp&&typeof Urbano!=='undefined'&&Urbano.lodge){const L=Urbano.lodge(s,a);if(L)best=L}
    if(best?.convite)Pouso.chega(s,a,best);
    return best;
  }
  // Vigia noturna: quem se comprometeu a proteger o fundo, ou segue a norma de vigiar, às vezes passa a noite de guarda.
  function nightWatch(s,a){
    if(!a.adult||a.pregnant||s.rng()>.3)return null;
    for(const [,c] of myClauses(s,a,'protect')){const o=s.objects.get(c.obj);if(o?.kind==='fund'&&o.built&&o.shelter>0)return o}
    const r=rule(s,'guard',a),f=a.fund!=null?s.world.funds[a.fund]:null;
    if(r&&f?.built&&f.shelter>0&&s.rng()<r.frac*2&&!(s.torreN&&Torre.enough(s,f)))return f;
    return null;
  }
  function carer(s,a){
    let best=null,bd=Infinity;
    for(const b of s.agents){
      if(!b.adult)continue;
      const w=Life.kin(a,b)?1:b.group>=0&&b.group===a.group?3:8;
      const d=dist(a,b)*w;if(d<bd){bd=d;best=b}
    }
    return best;
  }

  // ---------- Rituais ----------
  function gatherSite(s,a){
    if(s.frame<(a.gatherAt||0))return a.gatherCache;
    a.gatherAt=s.frame+60;
    let site=a.fund!=null?s.world.funds[a.fund]:null;
    if(!site){
      let bd=Infinity;
      for(const f of s.world.funds){const d=dist(a.cave,f)*(f.built?1:1.6);if(d<bd&&d<700){bd=d;site=f}}
    }
    // Quem pactuou comparecer a um lugar vai a esse lugar.
    const cl=myClauses(s,a,'ritual')[0];
    if(cl)site=s.objects.get(cl[1].obj)||site;
    a.gatherCache=site;return site;
  }
  function ritualPull(s,a,kind){
    const r=rule(s,kind,a);let v=r?.3*(.5+r.opinion)*s.cfg.pressure:0;
    if(kind==='ritual')v+=.3*myClauses(s,a,'ritual').length;
    return v;
  }
  function ritual(s,a,obj,others,kind){
    for(const b of others){tie(a,b,.12);Life.influence(s,a,b,.6)}
    if(kind==='burn'||others.length)record(s,a,kind);
    if(kind==='ritual'){
      a.lastRitual=s.frame;if(s.visualOn)s.visual('ato',{tipo:'rito',de:a.id,em:a.id,x0:a.x,y0:a.y,x1:a.x,y1:a.y});
      for(const [p,c,partner,side] of myClauses(s,a,'ritual')){p.last[side]=s.frame;observe(s,partner,a.id,true,.3)}
    }
    const r=rule(s,kind,a);if(r)tally(s,a,true,r);
    // Prestígio de quem oferece diante de muitos.
    a.given+=.15*others.length;
  }

  // ---------- Fogo ----------
  function arsonTarget(s,a){
    // Em guerra, pensa-se mais vezes em fogo.
    const atWar=a.group>=0&&s.pol?.wars?.some(w=>!w.over&&(w.a===a.group||w.b===a.group));
    if(s.rng()>(atWar?.35:.12))return null;
    const W=s.world;
    let best=null;
    // Abrir terra: queimar mata perto de onde se planta.
    if(a.planted||s.econ.toolTier(a,'hoe')){
      const cand=[];
      for(const t of W.trees){
        if(t.removed||t.burning||t.regrow>0||abs(t.x-a.cave.x)>260||abs(t.y-a.cave.y)>260)continue;
        const o=owner(s,t);if(o&&o.id!==a.id)continue;
        const cell=W.cellAt(t.x,t.y);if(!cell.arable||s.cfg.fireTactics!==0&&!Life.canControlledBurn(s,a,t))continue;
        cand.push(t);
      }
      for(const t of cand){
        // Queimar abre roça de uma vez: vale pelo trabalho de derrubada que poupa, e o fogo leva junto a mata vizinha.
        let near=0;for(const u of cand)if(u!==t&&abs(u.x-t.x)<60&&dist(u,t)<60)near++;
        const v=.3+.45*a.boldness*(s.econ.toolTier(a,'hoe')?1:.6)+.14*min(5,near)-.0015*dist(a,t);
        if(!best||v>best.value)best={tree:t,motive:'clear',value:v};
      }
    }
    // Agressão: queimar o que é de quem se odeia ou estranha.
    let enemy=null,ev=0;
    for(const [j,w] of a.grudge){const b=s.all[j];if(!b||b.dead)continue;const v=w+2*Life.estrangement(a,b);if(v>ev){ev=v;enemy=b}}
    if(enemy&&ev>1.2){
      for(const uid of enemy.claims){
        const t=s.objects.get(uid);if(!t||t.kind!=='tree'||t.burning||t.regrow>0)continue;
        if(dist(a,t)>520)continue;
        const v=.1+.3*min(2.5,ev)*a.boldness-.002*dist(a,t);
        if(!best||v>best.value)best={tree:t,motive:'attack',value:v,enemy:enemy.id};
      }
    }
    // Guerra: queimar a mata e as fruteiras do grupo inimigo enfraquece quem vive delas.
    const war=a.group>=0&&s.pol?.wars?.find(w=>!w.over&&(w.a===a.group||w.b===a.group));
    if(war){
      const foe=war.a===a.group?war.b:war.a;
      // Alvos: árvores reivindicadas pelo inimigo ou à volta das casas dele.
      const homes=[...W.caves,...(W.camps||[])].filter(c=>!c.abandoned&&c.owner&&!c.owner.dead&&c.owner.group===foe);
      for(const t of W.trees){
        if(t.removed||t.burning||t.regrow>0||abs(t.x-a.x)>520||abs(t.y-a.y)>520)continue;
        let o=owner(s,t);o=o&&s.all[o.id]?.group===foe&&!s.all[o.id]?.dead?s.all[o.id]:null;
        if(!o){const h=homes.find(c=>abs(c.x-t.x)<160&&dist(c,t)<160);if(h)o=h.owner}
        if(!o)continue;
        // Vale pelo que o inimigo perde: quanto mais carregada a árvore, maior o estrago.
        const crop=W.cellAt(t.x,t.y).crop,pressure=s.cfg.fireTactics!==0&&crop&&s.all[crop.planter]?.group===foe ? .3 : 0;
        const v=.2+.3*a.boldness+.09*min(7,t.stock||0)*(1+.3*min(3,a.grudge.get(o.id)||0))-.002*dist(a,t)+pressure+(s.cfg.fumaca!==0&&homes.some(c=>dist(c,t)<90)?.25:0);
        if(!best||v>best.value)best={tree:t,motive:'attack',value:v,enemy:o.id};
      }
    }
    return best;
  }
  function arsonCost(s,a,tree,motive){
    const safe=s.cfg.fireTactics!==0&&motive==='clear'&&Life.canControlledBurn(s,a,tree);
    let c=(safe?.1:.25)*s.cfg.pressure*(.3+a.trust)+.2*a.solidarity*s.cfg.altruism;
    for(const [p,cl] of myClauses(s,a,'noburn'))if(covers(s,cl,tree))c+=.9+.5*s.cfg.pressure;
    const r=rule(s,'nofire',a);if(r)c+=.7*(.5+r.opinion)*s.cfg.pressure;
    if(dist(a.cave,tree)<150)c+=.3;
    if(typeof Protecao!=='undefined')c+=Protecao.arsonPenalty(s,a,tree);
    return c;
  }
  function arson(s,a,tree,motive){
    const safe=s.cfg.fireTactics!==0&&motive==='clear'&&tree.controlledBurn!=null;
    const oldProhibited=rule(s,'nofire',a)||myClauses(s,a,'noburn').some(([,c])=>covers(s,c,tree));
    const reform=typeof FogoGuerra!=='undefined'&&s.cfg.warFireReform!==0;
    const adicoProhibited=reform&&FogoGuerra.prohibited(s,a,tree),prohibited=oldProhibited||adicoProhibited;
    const legit=reform&&motive==='attack'&&!prohibited&&FogoGuerra.legitimate(s,a,tree);
    if(!safe||prohibited)for(const b of s.agents){
      if(b===a||dist(b,tree)>220)continue;
      if(legit&&a.group>=0&&b.group===a.group)observe(s,b,a.id,true,.4);
      else{observe(s,b,a.id,false,motive==='attack'?1:.5);record(s,b,'nofire')}
    }
    const o=owner(s,tree),v=o?s.all[o.id]:reform?FogoGuerra.victim(s,tree):null;if(v&&(!safe||v.id!==a.id)){grudge(v,a.id,1.5);observe(s,v,a.id,false,1)}
    for(const [p,c] of myClauses(s,a,'noburn'))if(covers(s,c,tree)){
      settleClause(p,sideOf(p,a),c,a.id,false,1);
      if(p.misses===1)s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:a.id,text:a.name+' ateou fogo onde '+sideName(s,p,sideOf(p,a))+' prometera não queimar.'});
    }
    if(typeof Incendio!=='undefined'&&!legit&&!adicoProhibited)Incendio.trial(s,a,tree,{safe,prohibited,victim:v&&v.id!==a.id?v:null});
    const r=rule(s,'nofire',a);if(r)tally(s,a,false,r);
  }
  function fireHarm(s,by,victim,obj){
    if(by==null||!victim||victim.dead||victim.id===by)return;
    grudge(victim,by,1.2);observe(s,victim,by,false,1);record(s,victim,'nofire');
    if(typeof Piro!=='undefined')Piro.harm(s,by,victim,obj);
  }
  function extinguished(s,a,fire){
    a.given+=.4;a.fireCare=Math.min(1,(a.fireCare??.3)+.04);
    for(const b of s.agents){
      if(b===a||dist(b,fire)>180)continue;
      if(b.task?.kind==='extinguish')tie(a,b,.15);
      if([...b.claims].some(u=>{const o=s.objects.get(u);return o&&dist(o,fire)<160}))observe(s,b,a.id,true,.5);
    }
    if(s.rng()<.3)record(s,a,'nofire');
  }

  // ---------- Reprodução ----------
  function exclusivePartner(s,a){
    for(const p of s.pacts){
      if(!isIndividual(p))continue;
      const side=sideOf(p,a);if(!side)continue;
      if((side==='a'?p.ta:p.tb).some(c=>c.verb==='exclusive'))return side==='a'?p.b:p.a;
    }
    return null;
  }
  function unionPact(s,a,b){return s.pacts.find(p=>isIndividual(p)&&((p.a===a.id&&p.b===b.id)||(p.a===b.id&&p.b===a.id))&&[...p.ta,...p.tb].some(c=>c.verb==='exclusive'))}
  function guardians(s,y){
    const out=[];
    for(const p of s.pacts)for(const [side,list] of [['a',p.ta],['b',p.tb]])for(const c of list)
      if(c.verb==='protect'&&c.obj===y.uid&&binds(p,side)){const g=repOf(s,p,side);if(g&&!g.dead)out.push(g)}
    return out;
  }
  function wedBetween(s,g1,g2){
    return s.pacts.some(p=>p.ga!=null&&p.gb!=null&&((p.ga===g1&&p.gb===g2)||(p.ga===g2&&p.gb===g1))&&[...p.ta,...p.tb].some(c=>c.verb==='wed'));
  }
  const youngKids=a=>a.kids.reduce((n,id)=>n+(id!=null&&!a.allKids?.[id]?.dead?1:0),0);
  function kidsUnder(s,a,age){let n=0;for(const id of a.kids){const k=s.all[id];if(k&&!k.dead&&k.age<age)n++}return n}
  function mateUtility(s,x,y){
    const c=s.cfg,e=Life.estrangement(x,y);
    let u=x.libido*(typeof Reproducao!=='undefined'?Reproducao.libido(s,x):1)*(.3+.16*min(2,x.ties.get(y.id)||0))+.06*y.status+.04*(y.sat/50);
    u+=.1*(kidsUnder(s,x,8)<2?1:.3);
    u-=.9*e;
    if(cheater(x,y.id))u-=.3;
    let endo=0;
    const ex=exclusivePartner(s,x);
    if(ex!=null&&ex!==y.id){
      const p=s.all[ex];
      u-=.25+.45*c.pressure*(.3+rel(x,ex))+.35*x.cul[4]-.2*(p?.dead?1:0);
      const r=rule(s,'exclusive',x);if(r)u-=.35*c.pressure*(.5+r.opinion);
    }
    const ey=exclusivePartner(s,y);
    if(ey!=null&&ey!==x.id){
      const z=s.all[ey];
      u-=.15+(z&&dist(z,y)<200?.35*z.strength:0);
      const r=rule(s,'exclusive',x);if(r)u-=.2*(.5+r.opinion);
    }
    for(const g of guardians(s,y))if(g!==x)u-=.2+(dist(g,y)<160?.5*g.strength:0);
    // Espelho da exclusividade: onde vale o dever de também se deitar com outros, o ciúme e a regra pesam menos e a variedade conta a favor.
    const ro=rule(s,'open',x);
    if(ro){
      u+=.08*c.pressure*(.5+ro.opinion);
      if(ex!=null&&ex!==y.id)u+=.3*c.pressure*(.5+ro.opinion);
    }
    const r=rule(s,'endogamy',x);
    if(r&&x.group>=0&&y.group!==x.group&&!wedBetween(s,x.group,y.group)){endo=.45*(.5+r.opinion)*c.pressure;u-=endo}
    // Espelho da endogamia: onde vale o dever de se unir a gente de fora do grupo, quem é de dentro pesa menos.
    const rx=rule(s,'exogamy',x);
    if(rx&&x.group>=0)u+=(y.group!==x.group?.4:-.25)*(.5+rx.opinion)*c.pressure;
    if(typeof Moral!=='undefined')u+=Moral.kinBias(s,x,ex!=null&&ex!==y.id,!!(r&&x.group>=0&&y.group!==x.group&&!rx&&!wedBetween(s,x.group,y.group)));
    // Quem prevê pouca ajuda familiar futura valoriza formar uma família enquanto ainda é fértil.
    if(Life.fertile(s,x)&&Life.fertile(s,y))u+=.18*Life.reproductivePlan(s,x);
    // Quem pode engravidar pesa o custo de mais uma criança sem apoio.
    if(x.sex==='f'&&Life.fertile(s,x)){
      const care=myClauses(s,y,'care').some(([p])=>onSide(p,sideOf(p,y)==='a'?'b':'a',x));
      u-=.1*kidsUnder(s,x,5)-(care?.12:0)+.05*(x.energy<50?1:0);
    }
    return {u,endo,estr:e};
  }
  function mating(s,a,b){
    if(a.sex===b.sex||!a.adult||!b.adult||Life.kin(a,b))return false;
    if(s.frame<a.nextMate||s.frame<b.nextMate)return false;
    if(a.pregnant&&b.pregnant)return false;
    const f=a.sex==='f'?a:b,m=f===a?b:a;
    const uf=mateUtility(s,f,m),um=mateUtility(s,m,f);
    const g=play(s,[[uf.u,um.u],[-.01,0],[0,-.01],[0,0]]);
    f.nextMate=s.frame+Math.round(FPM*(.8+1.2*s.rng()));m.nextMate=s.frame+Math.round(FPM*(.6+s.rng()));
    if(!(g.a&&g.b)){
      s.acc.refusals++;
      for(const [x,ux] of [[f,uf],[m,um]])if(ux.u<=0&&(ux.endo>0||ux.estr>.25))record(s,x,'endogamy');
      return false;
    }
    f.mates.set(m.id,s.frame);m.mates.set(f.id,s.frame);
    for(const x of [f,m])for(const [id,fr] of x.mates)if(s.frame-fr>12*FPM)x.mates.delete(id);
    s.acc.matings++;tie(f,m,.4);Life.influence(s,f,m,.5);Life.influence(s,m,f,.5);
    // Os espelhos de exclusividade e endogamia: cumprir (ou o costume nascer de) se deitar com mais de um e unir-se a gente de fora.
    for(const [x,y] of [[f,m],[m,f]]){
      const ro=rule(s,'open',x);if(ro&&x.mates.size>1)tally(s,x,true,ro);
      if(x.mates.size>1&&exclusivePartner(s,x)==null&&s.rng()<.05)record(s,x,'open');
      const rx=rule(s,'exogamy',x);if(rx&&x.group>=0)tally(s,x,y.group!==x.group,rx);
      if(x.group>=0&&y.group>=0&&y.group!==x.group&&s.rng()<.08)record(s,x,'exogamy');
    }
    // Uniões exclusivas violadas: o parceiro pode descobrir.
    for(const [x,y] of [[f,m],[m,f]]){
      const ex=exclusivePartner(s,x);if(ex==null||ex===y.id)continue;
      const z=s.all[ex];if(!z||z.dead)continue;
      const p=unionPact(s,x,z);
      const r=rule(s,'exclusive',x);if(r)tally(s,x,false,r);
      const found=s.rng()<(dist(z,x)<220?.65:.3);
      if(p)p.misses++;
      if(found){
        observe(s,z,x.id,false,1.5);grudge(z,x.id,1);grudge(z,y.id,1.5);record(s,z,'exclusive');
        s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:x.id,text:z.name+' descobriu que '+x.name+' se deitou com '+y.name+', rompendo a união.'});
      }
      witnesses(s,x,x,false,.3,110);
    }
    for(const [x,y] of [[f,m],[m,f]]){const ey=exclusivePartner(s,y);if(ey!=null&&ey!==x.id&&s.rng()<.3)record(s,s.all[ey],'exclusive')}
    let txt='';
    if(Life.fertile(s,f)&&Life.fertile(s,m)&&Life.conceive(s,f,m)){
      txt=s.rng()<.35?f.name+' engravidou.':'';
    }
    if(s.visualOn)s.visual('ato',{tipo:'uniao',de:f.id,em:m.id,x0:f.x,y0:f.y,x1:m.x,y1:m.y});
    s.emit('love',f.id,txt,1,(f.x+m.x)/2,(f.y+m.y)/2);
    return true;
  }
  function cuckold(s,mother,ex,father){
    if(!ex||ex.dead)return;
    observe(s,ex,mother.id,false,1.5);grudge(ex,mother.id,1);if(father)grudge(ex,father.id,1.5);
    const p=unionPact(s,mother,ex);if(p)p.misses+=2;
    record(s,ex,'exclusive');
    s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:ex.id,text:ex.name+' desconfia que o filho de '+mother.name+' não é seu.'});
  }

  // ---------- Mortes ----------
  function death(s,a,cause,killer){
    const viuvo=typeof Casamento!=='undefined'?Casamento.daCaverna(s,a):null; // antes de os pactos acabarem
    const regs=s.arch?.houses.length?s.pacts.filter(p=>p.reg&&(p.a===a.id||p.b===a.id)):null;
    for(let i=s.pacts.length-1;i>=0;i--){
      const p=s.pacts[i];
      if((p.ga==null&&p.a===a.id)||(p.gb==null&&p.b===a.id)){endPact(s,p);s.pacts.splice(i,1)}
    }
    for(const t of a.tokens){t.dead=true;if(typeof CartorioGarantias!=='undefined')CartorioGarantias.expired(s,t)}a.tokens=[];
    // Herança das reivindicações: o filho adulto mais velho, ou quem tinha mais laços.
    const kids=a.kids.map(id=>s.all[id]).filter(k=>k&&!k.dead&&k.adult).sort((x,y)=>y.age-x.age);
    let heir=kids[0]||null;
    if(!heir){let bw=1;for(const [j,w] of a.ties){const b=s.all[j];if(b&&!b.dead&&b.adult&&w>bw){bw=w;heir=b}}}
    for(const uid of a.claims){
      const o=s.objects.get(uid);if(!o?.claims)continue;
      const v=o.claims.get(a.id)||0;o.claims.delete(a.id);
      const quem=o.kind==='cave'&&viuvo||heir;if(quem===viuvo&&viuvo)(s.tot??={}).herdaCaverna=(s.tot.herdaCaverna||0)+1;
      if(quem&&v>0){o.claims.set(quem.id,(o.claims.get(quem.id)||0)+v*.8);quem.claims.add(uid)}
    }
    Estratos.inherit(s,a,heir);
    if(typeof Direito!=='undefined')Direito.herda(s,a,heir);
    if(typeof Escritura!=='undefined'&&(regs||s.escDividas?.length))Escritura.death(s,a,heir,regs||[]);
    a.claims.clear();
    Technic.forget(s,a);
    for(const d of s.tech.devices)if(d.owner===a.id)d.owner=heir?heir.id:-1;
    // Herança da moradia (SPEC §25.1): obras de casa (palhoça, taipa, sobrado, monumento) do morto passam ao herdeiro; a obra continua na caverna, o herdeiro só ganha o título.
    for(const w of s.works||[])if(w.owner===a.id&&w.home&&typeof Works!=='undefined'&&Works.DESIGNS[w.type]?.capBonus){w.owner=heir?heir.id:-1;if(heir)s.tot.casaHerdada=(s.tot.casaHerdada||0)+1}
    if(typeof Mutirao!=='undefined')Mutirao.herda(s,a,heir);
    if(typeof Polity!=='undefined')Polity.death(s,a,cause,killer,heir);
    if(killer&&!killer.dead){
      for(const b of s.agents){
        const w=Life.kin(a,b)?2:(b.ties.get(a.id)||0)>.5?1:b.group>=0&&b.group===a.group?.6:0;
        if(!w)continue;
        grudge(b,killer.id,w);observe(s,b,killer.id,false,w*.6);
        if(b.group>=0&&b.group===killer.group)b.peaceDemand=s.frame;
      }
      if(a.group>=0&&killer.group>=0&&a.group!==killer.group){const k=key2(a.group,killer.group);s.feuds.set(k,(s.feuds.get(k)||0)+2)}
    }
  }

  // ---------- Avaliação de cláusulas ----------
  function prodRate(a,r){return goodsOf(r).reduce((v,k)=>v+(a.rate[k]||0),0)}
  function riskOf(s,obj,owner){
    if(!obj)return .2;
    // Risco = chance de ataque (ameaça já sentida, roubos no vale) × o que se perderia (estoque, lavoura, criação).
    const pressure=.15+.45*min(2,owner?.threat||0)+.1*min(3,(s.acc?.raids||0)/max(1,s.agents.length)*10);
    let stake=1;
    if(obj.kind==='plot')stake+=(obj.crop?.8:0)+.5*s.world.animals.filter(n=>n.pen===obj&&!n.dead).length;
    if(obj.kind==='tree')stake+=.06*obj.stock;
    if(obj.kind==='cave')stake+=.07*s.econ.quantity(obj.stock);
    if(obj.kind==='fund')stake+=.05*s.econ.quantity(obj.stock)+.1*(obj.sleepersPrev||0)/5;
    let v=pressure*min(4,stake);
    if(obj.kind==='agent')v+=.25*(obj.danger||0)+(obj.pregnant?.25:0)+.15*(obj.sex==='f'?1:0)*obj.libido*.3;
    return v;
  }
  function valueRes(V,r){const ks=goodsOf(r);return ks.reduce((v,k)=>v+(V[k]||0),0)/ks.length}
  function needOf(s,a){return 1+(a.pregnant?1.2:0)+((a.lactating||0)>s.frame?.6:0)+.25*kidsUnder(s,a,8)}
  // Retorna [custo para quem cumpre, benefício para o parceiro] por minuto.
  function clauseValue(s,actor,partner,c,Va,Vp){
    switch(c.verb){
      case 'give':case 'share':{
        const amt=c.frac*(c.verb==='share'?min(1.4,prodRate(actor,c.res)*.7):prodRate(actor,c.res));
        const toPartner=c.to==null||c.to===partner.id;
        return [amt*valueRes(Va,c.res),toPartner?amt*valueRes(Vp,c.res):amt*.15];
      }
      case 'deposit':{const amt=c.frac*prodRate(actor,c.res);return [amt*valueRes(Va,c.res),amt*.3*valueRes(Vp,c.res)]}
      case 'aid':{
        const need=clamp((70-partner.energy)/50+.2);
        const amt=c.frac*s.econ.foodOf(actor.cave.stock)*need*.5;
        return [amt*Va.f*clamp((70-actor.energy)/50+.2),amt*Vp.f*1.3];
      }
      case 'protect':{
        const h=c.frac*actor.capacity,obj=s.objects.get(c.obj);
        return [h*.6*s.cfg.disutility,h*actor.strength*.9*riskOf(s,obj,partner)];
      }
      case 'abstain':{
        const u=actor.usage.get(c.obj)||0,obj=s.objects.get(c.obj);
        const rr=obj?.kind==='tree'?(obj.type==='fruit'?'f':'w'):obj?.kind==='rock'?'s':'g';
        const blocked=obj?min(1,(obj.guards?.size||0)*.5+(obj.fence||0)*.4):0;
        const stake=obj?(obj.crop?.9:0)+.3*(obj.fence||0)+.25*min(3,owner(s,obj)?.strength||0)+.15*(obj.breached||0):0;
        const area=c.area?1+.5*c.area:1;
        return [(.04+.22*min(3,u)*(Va[rr]||.5))*(1-.7*blocked)*area,(.12+.3*min(3,u)*(Vp[rr]||.5)+stake*(.4+.6*s.cfg.pressure))*area];
      }
      case 'grant':{
        const obj=s.objects.get(c.obj);
        if(obj?.kind==='fund')return [.06+.02*s.econ.quantity(obj.stock)/10,.12+.05*s.econ.quantity(obj.stock)*Vp.f/4];
        const rr=obj?.kind==='tree'?(obj.type==='fruit'?'f':'w'):obj?.kind==='rock'?'s':'g';
        return [.08+.06*(partner.usage.get(c.obj)||0),.45*(Vp[rr]||.5)*1.1];
      }
      case 'lend':{
        const key=c.res||'food',stock=(partner.stock?.[key]||0)+(partner.cave?.stock?.[key]||0);
        const target=key==='food'?2:.7,shortage=clamp((target-stock)/target);
        const hunger=key==='food'?clamp((72-partner.energy)/42):0;
        const forecast=key==='food'?clamp(prodRate(partner,'food')*.35,0,.7):0;
        const urgency=clamp(.15+.55*shortage+.45*hunger-forecast);
        const value=Vp[key]||.3;
        return [.22*(Va[key]||.3),(.2+.7*urgency)*value];
      }
      case 'report':return [.03,.06+.05*[...actor.rep.values()].filter(r=>r.b>=1.4).length];
      case 'boycott':{
        const rivalry=actor.group>=0&&partner.group===actor.group;
        return [.04+.05*actor.cul[5],.04+(rivalry?.08:0)+.08*min(1,partner.threat||0)];
      }
      case 'exclusive':{
        // Exclusividade: custa o desejo de quem promete; vale mais para quem não pode ter certeza de quem são seus filhos.
        let cost=.06+.22*actor.libido*(1-actor.cul[4])*(actor.mates.size>1?1.4:1);
        // R1-5 (#510): a prontidão dos dois pesa como custo; o ganho inclui ajuda com filhos, comida em comum e abrigo. cfg.reproSemPortao=0 desliga.
        let extra=0;
        if(s.cfg.reproSemPortao!==0&&typeof Reproducao!=='undefined'){cost+=.1*(1-min(Reproducao.readiness(s,actor),Reproducao.readiness(s,partner)));extra=.1+.14*min(1,kidsUnder(s,actor,8))+(partner.cave?.04:0)}
        const certainty=partner.sex==='m'?.28*(1+.5*partner.cul[4]):.06+.1*min(1,kidsUnder(s,partner,8));
        return [cost,.05+.2*partner.cul[4]+certainty+extra];
      }
      case 'care':{
        const amt=c.frac*prodRate(actor,'food')*.8*(c.sus?Sustento.mult(s,partner):1);
        const mine=(partner.kids||[]).some(id=>actor.kids.includes(id))||(c.sus&&Sustento.parents(s,actor,partner))?.5:0;
        return [amt*Va.f*(1-mine),amt*Vp.f*needOf(s,partner)];
      }
      case 'peace':return [.06+.1*actor.boldness*(1-actor.solidarity/2.5),.12+.3*min(1,partner.threat+(partner.danger||0)*.5)+(s.frame-partner.peaceDemand<6*FPM?.14:0)];
      case 'brigade':return [.05+.05*(actor.danger||0),.1+.12*min(1,partner.claims.size/4)+(s.fires.length?.1:0)]; // brigada de incêndio (SPEC §27.3, #60): custa pouco, vale pelo que o parceiro protege
      case 'noburn':{const obj=s.objects.get(c.obj);return [.02+.08*actor.boldness*(s.econ.toolTier(actor,'torch')?1:.3),.1+.06*(partner.claims.size)+(obj?.crop?.2:0)]}
      case 'ritual':return [.04+.05*(1-actor.cul[2]),.05+.22*partner.cul[2]];
      case 'adopt':{const n=s.rules.filter(r=>r.scope===c.group).length;return [.04*n+.1*(1-actor.cul[5])*.5,.08+.03*n]}
      case 'wed':return [.02,.05+(hasRule(s,'endogamy',partner)?.2:0)];
      case 'build':return [c.frac*actor.capacity*.4,sqrt(c.frac/.2)*(.12+.25*partner.cul[2]+.12*partner.solidarity)];
      case 'formPact':return [.06+.04*(actor.pactsCount||0),.12+.12*rel(actor,partner.id)+.08*(actor.group>=0&&actor.group===partner.group?1:0)];
      case 'do':case 'not':return Conduct.value(s,actor,partner,c,Va,Vp);
      default:return [0,0];
    }
  }
  // Parte da utilidade de um pacto que depende só da relação entre os dois (não das cláusulas).
  // propose() calcula uma vez por par e reaproveita em toda a grade de frações (desempenho; mesmo resultado).
  function pactRel(s,me,peer){
    // Quem mal se entende confia menos no que foi combinado.
    const estrangement=Life.estrangement(me,peer),intel=Lang.intel(me,peer),fam0=familiarity(me,peer,s.frame),esc=s.arch?.houses.length&&typeof Escritura!=='undefined'?Escritura.cover(s,me,peer):0,familiar=esc>0?max(fam0,.7*esc):fam0;
    const R=typeof Regras!=='undefined'?Regras:null;
    let trust=rel(me,peer.id)*(1-.65*estrangement)*(.05+.95*intel)*(.35+.65*familiar)*(R?R.faith(s,me):1);
    const bond=.05+.08*min(2,me.ties.get(peer.id)||0);
    // Modo da relação (regras.js): comunismo cotidiano (sem contas), troca ou costume hierárquico.
    const MA=R?R.modeAdj(s,me,peer):null;
    if(MA&&MA.trust!=null)trust=max(trust,MA.trust*(.6+.4*intel));
    const past=me.experience?.get(peer.id);
    if(past)trust*=1+(past.rate-.5)*min(1,past.n/3);
    const willingness=.5+(me.strategy?.coop??.5);
    return {trust,bond,costK:MA?MA.cost:null,willingness,pat:R?R.patience(s,me):1,cheat:cheater(me,peer.id)?1.2:0};
  }
  function pactUtility(s,me,peer,mine,theirs,Vm,Vp,scale=1,X=null){
    let cost=0,benefit=0,help=0;
    for(const c of mine){const [k,b]=clauseValue(s,me,peer,c,Vm,Vp);cost+=k;help+=b}
    for(const c of theirs){const [,b]=clauseValue(s,peer,me,c,Vp,Vm);benefit+=b}
    X=X||pactRel(s,me,peer);
    if(X.costK!=null)cost*=X.costK;
    // Horizonte: quem olha mais longe dá mais valor ao que o pacto devolve depois.
    return (X.trust*benefit*1.15*scale)*X.pat*(1-.5*((Comportamento.on(s)?Comportamento.prefs(me):me.behavior5D)?.discountRate||0))+X.bond+.22*X.willingness*me.solidarity*s.cfg.altruism*help-cost-X.cheat;
  }

  // ---------- Desenhos de pacto ----------
  function nearestClaim(s,a,b,minUse=0){
    let best=null,bv=0;
    for(const uid of a.claims){
      const o=s.objects.get(uid);if(!o||o.dead)continue;
      const own=owner(s,o);if(!own||own.id!==a.id)continue;
      const u=(b.usage.get(uid)||0)+(dist(b,o)<260?.5:0);
      if(u>=minUse&&u+own.strength*.2>bv){bv=u+own.strength*.2;best=o}
    }
    return best;
  }
  function resOf(o){return o.kind==='well'?'all':o.kind==='tree'?(o.type==='fruit'?'f':'w'):o.kind==='rock'?'s':o.kind==='animal'?'m':'g'}
  function C(verb,frac,extra={}){return {verb,frac,res:'all',...extra}}
  const spec=(p,q)=>{let best='f',bv=-1;for(const k of ['f','w','s','g','m']){const v=(p.rate[k]||0)-(q.rate[k]||0)*.8;if(v>bv){bv=v;best=k}}return best};
  // Filtro de contexto dos pactos (SPEC Reforma Estrutural 5.1, Issue #377). Os pactos simples aid e share só entram na lista quando há motivo: escassez
  // (comida do próprio e da caverna abaixo de 2, ou o outro tem sobrando um bem que este não tem), emergência (ferido ou exausto) ou parentesco.
  // Além disso, pacto trivial (aid, share, peace, inform) repetido entre os mesmos dois perde utilidade (−.03 por repetição, produto de Nash ÷ (1+.8n));
  // a memória some pela metade a cada 10 min e não vale em emergência. O trabalho assalariado segue em estratos.js. cfg.pactoContexto=0 devolve o anterior.
  const TRIVIAL=new Set(['aid','share','peace','inform']);
  const emergencia=x=>(x.hp??100)<60||x.energy<30;
  function motivo(s,a,b){
    const food=x=>s.econ.foodOf(x.stock)+s.econ.foodOf(x.cave.stock);
    if(food(a)<2||food(b)<2||emergencia(a)||emergencia(b)||Life.kin(a,b))return true;
    const tem=(x,k)=>(x.stock[k]||0)+(x.cave.stock[k]||0),ra=spec(a,b),rb=spec(b,a);
    return (tem(a,ra)>3&&tem(b,ra)<1)||(tem(b,rb)>3&&tem(a,rb)<1);
  }
  const pairKey=(a,b,k)=>(a.id<b.id?a.id+':'+b.id:b.id+':'+a.id)+':'+k;
  function repeticao(s,a,b,kind){
    if(s.cfg.pactoContexto===0||!TRIVIAL.has(kind)||emergencia(a)||emergencia(b))return 0;
    const h=s.trivialHist?.get(pairKey(a,b,kind));return h?h.n*Math.pow(.5,(s.frame-h.f)/(10*FPM)):0;
  }
  // Pactos escolhidos pela experiência (SPEC Custos Indiretos, Eixo III; RE-10B, Issue #384). Quem tem o outro por trapaceiro (cheater) não propõe nem aceita com ele
  // pacto de reciprocidade simples (aid, give, share) sem garantia ou serviço. Quem aprendeu (a.causalMatrix, causal.js) que dano à roça traz fome valoriza pacto com
  // cláusula de guarda (protect, noburn) e propõe vigilância de roça; quem aprendeu que pescar no limite some com o peixe valoriza e propõe a trégua de pesca.
  // O valor é somado à utilidade de quem acredita; nada é imposto. cfg.causalPactos=0 desliga.
  const crenca=(x,k)=>Math.max(0,x.causalMatrix?.[k]||0);
  const rocaCrenca=x=>max(crenca(x,'lavoura>fome'),crenca(x,'solo>fome'));
  const pescaCrenca=x=>crenca(x,'pesca>sumico');
  const simples=t=>t.some(c=>c.verb==='aid'||c.verb==='give'||c.verb==='share')&&!t.some(c=>c.verb==='protect'||c.verb==='build'||c.verb==='care');
  function ganhoCausal(s,x,terms){
    if(s.cfg.causalPactos===0||!x.causalMatrix)return 0;
    let g=0;
    if(terms.some(c=>c.verb==='protect'||c.verb==='noburn'))g+=.15*rocaCrenca(x);
    if(terms.some(c=>c.verb==='quota'||(c.verb==='not'&&c.act==='extract')))g+=.2*pescaCrenca(x);
    return g;
  }
  function designs(s,a,b){
    const out=[],fund=a.fund!=null?s.world.funds[a.fund]:null;
    const ctx=s.cfg.pactoContexto===0||motivo(s,a,b);
    if(!ctx){const t=s.tot??={};t.pactoSemMotivo=(t.pactoSemMotivo||0)+1}
    if(ctx)out.push({kind:'aid',grid:true,make:(x,y)=>({ta:[C('aid',x,{res:'food'})],tb:[C('aid',y,{res:'food'})]})});
    const ra=spec(a,b),rb=spec(b,a);
    // Combina necessidades locais em ofertas novas, sujeitas à mesma negociação.
    const hungry=x=>s.econ.foodOf(x.stock)+s.econ.foodOf(x.cave.stock)<2;
    const exposed=x=>x.threat>.15||x.grudge.size>0;
    if(hungry(a)||hungry(b)||s.cfg.scarcityF>.5)
      out.push({kind:'socorro e informação',make:()=>({ta:[C('aid',.12),C('report',0)],tb:[C('aid',.12),C('report',0)]})});
    if(exposed(a)||exposed(b))
      out.push({kind:'paz e socorro',make:()=>({ta:[C('peace',0),C('aid',.1)],tb:[C('peace',0),C('aid',.1)]})});
    if(ra!==rb&&familiarity(a,b,s.frame)>.4)
      out.push({kind:'partilha e paz',make:()=>({ta:[C('give',.15,{res:ra}),C('peace',0)],tb:[C('give',.15,{res:rb}),C('peace',0)]})});
    if(ctx)out.push({kind:'share',grid:true,make:(x,y)=>({ta:[C('give',x,{res:ra})],tb:[C('give',y,{res:rb})]})});
    for(const [pact,kind] of [['seekAid','aid'],['seekPeace','peace'],['seekGuard','guard'],['seekOutgroup','outgroup'],['seekBoycott','boycott']]){
      const clause={verb:'do',act:'formPact',tgt:{type:'pactkind',kind},cond:{type:'always'}};
      out.push({kind:pact,make:()=>({ta:[{...clause,tgt:{...clause.tgt}}],tb:[{...clause,tgt:{...clause.tgt}}]})});
    }
    out.push({kind:'outgroup',make:()=>({ta:[{verb:'do',act:'assault',tgt:{type:'outsider'},cond:{type:'always'},window:6},{verb:'do',act:'raid',tgt:{type:'outsider'},cond:{type:'always'},window:6}],tb:[{verb:'do',act:'assault',tgt:{type:'outsider'},cond:{type:'always'},window:6},{verb:'do',act:'raid',tgt:{type:'outsider'},cond:{type:'always'},window:6}]})});
    out.push({kind:'boycott',make:()=>({ta:[C('boycott',0,{who:'outsiders'})],tb:[C('boycott',0,{who:'outsiders'})]})});
    out.push({kind:'execution',make:()=>({ta:[{verb:'do',act:'execute',tgt:{type:'rulebreaker'},cond:{type:'always'}}],tb:[{verb:'do',act:'execute',tgt:{type:'rulebreaker'},cond:{type:'always'}}]})});
    out.push({kind:'sanctionRaid',make:()=>({ta:[{verb:'do',act:'raid',tgt:{type:'rulebreaker'},cond:{type:'always'}}],tb:[{verb:'do',act:'raid',tgt:{type:'rulebreaker'},cond:{type:'always'}}]})});
    const oa=nearestClaim(s,a,b,0),ob=nearestClaim(s,b,a,0);
    if(oa&&ob)out.push({kind:'recognize',make:()=>({ta:[C('abstain',0,{obj:ob.uid,area:ob.kind==='plot'?areaFor(s,b,ob):undefined})],tb:[C('abstain',0,{obj:oa.uid,area:oa.kind==='plot'?areaFor(s,a,oa):undefined})]})});
    // Espelho: cada um se obriga a usar o que o outro reivindica (uso comum, trabalho no terreno alheio).
    if(oa&&ob)out.push({kind:'commonuse',make:()=>({ta:[{verb:'do',act:'use',tgt:{type:'obj',uid:ob.uid},cond:{type:'always'},frac:0,res:'all',window:10}],tb:[{verb:'do',act:'use',tgt:{type:'obj',uid:oa.uid},cond:{type:'always'},frac:0,res:'all',window:10}]})});
    if(oa&&(b.usage.get(oa.uid)||dist(b,oa)<220)){
      const area=oa.kind==='plot'?areaFor(s,a,oa):undefined;
      out.push({kind:'access',grid:true,make:(x,y)=>({ta:[C('grant',0,{obj:oa.uid,area})],tb:[C('share',y,{obj:oa.uid,area,res:resOf(oa),to:a.id})]})});
      out.push({kind:'exclude',grid:true,make:(x,y)=>({ta:[C('give',x,{res:resOf(oa)})],tb:[C('abstain',0,{obj:oa.uid,area})]})});
    }
    if(ob&&(a.usage.get(ob.uid)||dist(a,ob)<220)){
      const area=ob.kind==='plot'?areaFor(s,b,ob):undefined;
      out.push({kind:'access',grid:true,make:(x,y)=>({ta:[C('share',x,{obj:ob.uid,area,res:resOf(ob),to:b.id})],tb:[C('grant',0,{obj:ob.uid,area})]})});
    }
    const asset=oa||a.cave;
    out.push({kind:'guard',grid:true,make:(x,y)=>({ta:[C('give',x,{res:'all'})],tb:[C('protect',y*.6,{obj:asset.uid})]})});
    if(fund?.built&&dist(b.cave,fund)<420)out.push({kind:'fund',grid:true,make:(x,y)=>({ta:[C('deposit',x,{fund:fund.id})],tb:[C('protect',y*.6,{obj:fund.uid,against:'cheaters'})]})});
    if(fund?.built&&a.planted&&dist(a.cave,fund)<300){
      const cell=s.world.cellAt(fund.x,fund.y);
      out.push({kind:'commons',grid:true,make:(x,y)=>({ta:[C('deposit',x,{fund:fund.id,res:'g'})],tb:[C('protect',y*.6,{obj:cell.uid,area:2,against:'outsiders'})]})});
    }
    // Fundar juntos: os dois se comprometem a ajudar a erguer o mesmo fundo.
    const committed=new Set([...myClauses(s,a,'build'),...myClauses(s,b,'build')].map(([,c])=>c.fund));
    const site=s.world.funds.filter(f=>!committed.has(f.id)&&[a,b].every(x=>
      s.world.reach(x.cave,f)<(f.built&&x.fund!==f.id?320:460))&&
      (f.built?f.shelter<s.econ.SHELTER_UP.length:!blockedFoundation(s,f)))
      .sort((x,y)=>s.world.reach(a.cave,x)+s.world.reach(b.cave,x)-s.world.reach(a.cave,y)-s.world.reach(b.cave,y))[0];
    if(site){
      const work=frac=>C('build',frac,{fund:site.id,stage:site.built?site.shelter+1:0});
      out.push({kind:'cofound',grid:true,make:(x,y)=>({ta:[work(x)],tb:[work(y)]})});
    }
    // Comparecer juntos às oferendas.
    const gs=gatherSite(s,a);
    if(gs&&(a.cul[2]>.45||b.cul[2]>.45))out.push({kind:'gathering',make:()=>({ta:[C('ritual',0,{obj:gs.uid})],tb:[C('ritual',0,{obj:gs.uid})]})});
    // Não queimar a mata em volta um do outro.
    const ca=s.world.cellAt(a.cave.x,a.cave.y),cb=s.world.cellAt(b.cave.x,b.cave.y);
    if(s.fires.length||s.econ.toolTier(a,'torch')||s.econ.toolTier(b,'torch'))
      out.push({kind:'nofire',make:()=>({ta:[C('noburn',0,{obj:cb.uid,area:2})],tb:[C('noburn',0,{obj:ca.uid,area:2})]})});
    // Brigada de incêndio e contrato de lenha (SPEC §27.3, #60). cfg.firePacts=0 desliga. arson_raid fica para quando houver incêndio doloso (#66).
    if(s.cfg.firePacts!==0&&typeof Fogueiras!=='undefined'){
      if(s.fires.length||Fogueiras.live(s).length)out.push({kind:'brigade',make:()=>({ta:[C('brigade',0,{r:300})],tb:[C('brigade',0,{r:300})]})});
      const hb=Fogueiras.live(s).find(h=>h.lit&&h.owner===b.id&&h.owner!==a.id);
      if(hb&&(a.stock.w||0)+(a.cave.stock.w||0)>=2)out.push({kind:'fuel',grid:true,make:(x,y)=>({ta:[C('give',x*.5,{res:'w',to:b.id})],tb:[C('give',y*.5,{res:'food',to:a.id})]})});
    }
    out.push({kind:'peace',make:()=>({ta:[C('peace',0)],tb:[C('peace',0)]})});
    const leader=s.agents.filter(c=>c!==a&&c!==b&&c.adult&&dist(c,a)<500).sort((x,y)=>y.status-x.status)[0];
    if(leader&&leader.status>.55)out.push({kind:'third',grid:true,third:leader.id,make:(x,y)=>({ta:[C('give',x,{to:leader.id})],tb:[C('give',y,{to:leader.id})]})});
    out.push({kind:'inform',make:()=>({ta:[C('report',0)],tb:[C('report',0)]})});
    const bad=s.agents.find(c=>c!==a&&c!==b&&cheater(a,c.id)&&cheater(b,c.id));
    if(bad)out.push({kind:'boycott',target:bad.id,make:()=>({ta:[C('boycott',0,{who:bad.id})],tb:[C('boycott',0,{who:bad.id})]})});
    for(const k of s.econ.KEYS){
      const g=s.econ.GOODS[k];if(!g.tool)continue;
      if(a.cave.stock[k]+a.stock[k]>=1.4&&s.econ.toolTier(b,g.tool)<g.tier){
        out.push({kind:'lend',grid:true,make:(x,y)=>({ta:[C('lend',0,{res:k})],tb:[C('give',y,{res:'all'})]})});break;
      }
    }
    if(typeof Sustento!=='undefined')out.push(...Sustento.designs(s,a,b));
    if(typeof Doentes!=='undefined')out.push(...Doentes.designs(s,a,b));
    // Uniões: as mesmas cláusulas para qualquer um dos dois lados; o que é aceito depende de quem ganha o quê.
    if(a.sex!==b.sex&&a.adult&&b.adult&&!Life.kin(a,b)&&exclusivePartner(s,a)==null&&exclusivePartner(s,b)==null&&(typeof Reproducao==='undefined'||Reproducao.unionAllowed(s,a,b))){
      // R1-5 (#510): a união dura de 25 a 50 min e rende por minuto; compara-se o total de ao menos metade do mínimo (dur 12), como o sustento (dur 8). cfg.uniaoDuracao=0 volta a contar 1 min.
      const dU=s.cfg.uniaoDuracao===0?undefined:12;
      out.push({kind:'union',dur:dU,make:()=>({ta:[C('exclusive',0,{to:b.id})],tb:[C('exclusive',0,{to:a.id})]})});
      out.push({kind:'union',dur:dU,grid:true,make:(x,y)=>({ta:[C('exclusive',0,{to:b.id}),C('care',x)],tb:[C('exclusive',0,{to:a.id}),C('care',y)]})});
      out.push({kind:'pledge',dur:dU,grid:true,make:(x,y)=>({ta:[C('exclusive',0,{to:b.id})],tb:[C('care',y)]})});
      out.push({kind:'pledge',dur:dU,grid:true,make:(x,y)=>({ta:[C('care',x)],tb:[C('exclusive',0,{to:a.id})]})});
      out.push({kind:'custody',grid:true,make:(x,y)=>({ta:[C('exclusive',0,{to:b.id})],tb:[C('protect',y*.4,{obj:a.uid})]})});
      out.push({kind:'custody',grid:true,make:(x,y)=>({ta:[C('protect',x*.4,{obj:b.uid})],tb:[C('exclusive',0,{to:a.id})]})});
    }
    if(s.cfg.causalPactos!==0){
      // Vigia mútua (RE-14B): também quem de fato perdeu lavoura propõe revezar, sem precisar de teoria sobre a causa. cfg.vigiaMutua=0 desliga.
      if((max(rocaCrenca(a),rocaCrenca(b))>.3||s.cfg.vigiaMutua!==0&&(a.perdaLavoura||0)+(b.perdaLavoura||0)>=2)){
        // Cada um vigia a roça do outro (a lavoura que plantou); sem as duas lavouras, não há o que revezar.
        const roca=x=>s.world.cells.find(c=>c.crop&&c.crop.planter===x.id),ca=roca(a),cb=roca(b);
        if(ca&&cb&&ca!==cb)
        out.push({kind:'vigia da roça',grid:true,make:(x,y)=>({ta:[C('protect',x*.5,{obj:cb.uid,area:2,against:'outsiders'})],tb:[C('protect',y*.5,{obj:ca.uid,area:2,against:'outsiders'})]})})}
      if(max(pescaCrenca(a),pescaCrenca(b))>.3){const q={verb:'not',act:'extract',tgt:{type:'low',res:'p'},cond:{type:'always'}};
        out.push({kind:'trégua de pesca',make:()=>({ta:[{...q,tgt:{...q.tgt}}],tb:[{...q,tgt:{...q.tgt}}]})})}
    }
    out.push(...Conduct.designs(s,a,b,C));
    // Pactos compostos: ofício e várias condições juntas (regras.js).
    if(typeof Regras!=='undefined'&&s.cfg.compose!==0)out.push(...Regras.compose(s,a,b,C));
    return s.cfg.langAdicoGate===0?out:out.filter(d=>Conduct.canEncode(s,a,b,d.make(.2,.2)));
  }
  function areaFor(s,a,cell){
    let r=0;
    for(const uid of a.claims){const o=s.objects.get(uid);if(o?.kind==='plot'&&(owner(s,o)?.id===a.id))r=max(r,max(abs(o.c-cell.c),abs(o.r-cell.r)))}
    return min(2,r);
  }
  function describe(s,c,a){
    const obj=c.obj?s.objects.get(c.obj):null;
    const where=!obj?'':c.area?'a terra num raio de '+c.area+' lote'+(c.area>1?'s':'')+' em volta de '+what(obj):obj.kind==='cave'?(obj.owner?'a caverna de '+obj.owner.name:'uma caverna livre'):what(obj);
    const nm=id=>s.all[id]?.name||'?';
    switch(c.verb){
      case 'give':return 'dá '+pct(c.frac)+' da produção'+(c.res!=='all'?' de '+res(c.res):'')+(c.to!=null?' a '+nm(c.to):'');
      case 'share':return 'repassa '+pct(c.frac)+' do que extrair de '+where+(c.to!=null?' a '+nm(c.to):'');
      case 'deposit':return 'deposita '+pct(c.frac)+' da produção'+(c.res!=='all'?' de '+res(c.res):'')+' no fundo '+(c.fund+1);
      case 'aid':return 'socorre com '+pct(c.frac)+' das reservas se faltar comida';
      case 'protect':return 'vigia '+(obj?.kind==='fund'?'o fundo '+(obj.id+1):where)+' com '+pct(c.frac)+' do tempo'+(c.against==='cheaters'?' contra trapaceiros':c.against==='outsiders'?' contra quem é de fora':'');
      case 'abstain':return 'não usa '+where;
      case 'grant':return 'permite o uso de '+where;
      case 'lend':return 'empresta '+(s.econ.GOODS[c.res]?.name||'uma ferramenta')+' por 6 min';
      case 'report':return 'conta o que sabe sobre trapaças';
      case 'boycott':return 'boicota '+nm(c.who);
      case 'exclusive':return 'só se deita com '+nm(c.to);
      case 'care':return 'dá '+pct(c.frac)+' da comida que produz durante gravidez e criação dos filhos';
      case 'peace':return 'não ataca o outro lado'+(c.bloodMoratorium?.length?' e adia a cobrança de '+c.bloodMoratorium.length+' dívida(s) de sangue':'');
      case 'noburn':return 'não ateia fogo em '+where;
      case 'ritual':return 'comparece às oferendas em '+where;
      case 'adopt':return 'segue as regras de '+groupName(s,c.group);
      case 'wed':return 'aceita uniões com gente do outro lado';
      case 'build':return (c.stage?'ajuda a ampliar o abrigo ao nível '+c.stage+' no fundo ':'ajuda a construir o fundo ')+(c.fund+1)+' (meta de '+pct(c.frac)+' do tempo)';
      case 'do':case 'not':return Conduct.describe(s,c,a);
    }
    return c.verb;
  }
  const FRACS=[.1,.2,.3,.4,.5];
  function propose(s,a,b,had=null,only=null){
    const baseA=typeof Oportunidade!=='undefined'?Oportunidade.threshold(s,a):0,baseB=typeof Oportunidade!=='undefined'?Oportunidade.threshold(s,b):0;
    const Va=s.econ.values(a),Vb=s.econ.values(b);
    let options=[];
    // Retorno decrescente: o segundo ou terceiro pacto do mesmo tipo (com outras pessoas) vale menos que o primeiro de um tipo novo.
    const same={};for(const p of s.pacts)if(isIndividual(p)&&(p.a===a.id||p.b===a.id||p.a===b.id||p.b===b.id)){const k=p.kind;same[k]=(same[k]||0)+((p.a===a.id||p.b===a.id)?1:0)+((p.a===b.id||p.b===b.id)?1:0)}
    // Ponto de ameaça (melhor alternativa de cada um) e custos de transação por desenho (regras.js).
    const R=typeof Regras!=='undefined'?Regras:null,th=R?R.disagree(s,a,b):null;
    const blood=bloodOpen(s,a,b);
    const Xa=pactRel(s,a,b),Xb=pactRel(s,b,a);
    // Custo de combinar em tempo (custos.js, #645); cfg.custosReais=0 volta a Regras.txCost.
    const CR=R&&typeof Custos!=='undefined'&&Custos.on(s)?Custos.par(s,a,b):null;
    const conta=(x,y,meu,dele,Vx,Vy)=>{let pago=0,vem=0;for(const c of meu)pago+=clauseValue(s,x,y,c,Vx,Vy)[0];for(const c of dele)vem+=clauseValue(s,y,x,c,Vy,Vx)[1];return {pago,vem}};
    for(const d of designs(s,a,b)){
      // Um par pode ter vários pactos, mas não dois do mesmo tipo.
      if(had?.has(d.kind)||only&&!only(d))continue;
      const grid=d.grid?FRACS:[0];
      if(blood){const tt=d.make(.2,.2);if([...tt.ta,...tt.tb].some(c=>c.verb==='peace'||c.verb==='aid'||c.verb==='give'||c.verb==='share')){const t=s.tot??={};t.truceRefuse=(t.truceRefuse||0)+1;continue}}
      const trapaca=s.cfg.causalPactos!==0&&(cheater(a,b.id)||cheater(b,a.id));
      if(trapaca){const tt=d.make(.2,.2);if(simples([...tt.ta,...tt.tb])){const t=s.tot??={};t.pactoRecusaTrapaca=(t.pactoRecusaTrapaca||0)+1;continue}}
      let best=null,bu=-1e9,bv=-1e9;
      let tx=null;
      if(CR){const m=d.make(.2,.2);tx=Custos.trato(s,CR,d.kind,m.ta,m.tb,conta(a,b,m.ta,m.tb,Va,Vb),conta(b,a,m.tb,m.ta,Vb,Va))}else if(R)tx=R.txCost(s,a,b,d.kind);
      const limA=CR?tx.falaA:baseA,limB=CR?tx.falaB:baseB;
      // Desempenho (mesmo resultado): afinidade, pressão meta, preferência de conduta e parceria não dependem das frações
      // da grade; são calculadas uma vez por desenho (a diretiva só se alguma combinação for viável).
      const rep=repeticao(s,a,b,d.kind);
      const affA=R?.16*R.affinity(s,a,d.kind)+R.metaPressure(s,a,d.kind):0,affB=R?.16*R.affinity(s,b,d.kind)+R.metaPressure(s,b,d.kind):0;
      let dirMemo=null;
      for(const x of grid)for(const y of grid){
        const terms=d.make(x||.2,y||.2);
        const ua=pactUtility(s,a,b,terms.ta,terms.tb,Va,Vb,1,Xa)-(tx?tx.a:0)+affA-.03*rep+ganhoCausal(s,a,terms.ta.concat(terms.tb)),ub=pactUtility(s,b,a,terms.tb,terms.ta,Vb,Va,1,Xb)-(tx?tx.b:0)+affB-.03*rep+ganhoCausal(s,b,terms.ta.concat(terms.tb));
        if(s.probePact){bu=max(bu,ua);bv=max(bv,ub)}
        // baseA/baseB: valor de uma tarefa inteira; o pacto de sustento rende por minuto e dura ao menos 8 (d.dur), então compara-se o total.
        if(ua*(d.dur||1)<=limA||ub*(d.dur||1)<=limB)continue;
        const directive=dirMemo??=(typeof Conduct!=='undefined'?Conduct.pactPreference(s,a,b,d.kind)+Conduct.pactPreference(s,b,a,d.kind):0)+(R?R.partner(s,a,b)+R.partner(s,b,a):0);
        // Barganha de Nash com ponto de desacordo: vence o desenho que mais soma acima do que cada um teria sem o pacto.
        const sa=th?R.surplus(ua,th.da):ua,sb=th?R.surplus(ub,th.db):ub;
        const learned=x=>x.designResults?.get(d.kind)??.5;
        const np=sa*sb*Math.exp(clamp(directive+learned(a)+learned(b)-1,-2,2))/(1+.6*(same[d.kind]||0))/(1+.8*rep);
        if(!best||np>best.np)best={d,terms,ua,ub,np,tx};
      }
      if(s.probePact)s.probePact(d.kind,!!best,bu,bv);
      if(R)R.noteOffer(s,d.kind,!!best);
      if(best)options.push(best);
    }
    if(!options.length)return null;
    // Escolha racional: o desenho com maior produto dos ganhos (solução de barganha de Nash).
    options.sort((x,y)=>y.np-x.np);
    let pick=options[0];
    // Escolha estocástica (exploração): quem fecha acordo não escolhe sempre o melhor do papel; os desenhos viáveis são sorteados
    // em proporção ao ganho e ainda recebem um bônus de curiosidade quando são raros (assim sobram acordos diferentes, não um só).
    if(options.length>1&&s.cfg.explore!==0){
      const seen=s.reg?.div?.kinds;
      const w=options.map(o=>Math.pow(max(1e-9,o.np),1.4)*(1+1.6/(1+(seen?.get(o.d.kind)||0)/3))*(R?R.kindWeight(s,a,b,o.d.kind,!!o.d.composed):1));
      let r=s.rng()*w.reduce((p,q)=>p+q,0);
      for(let i=0;i<w.length;i++){r-=w[i];if(r<=0){pick=options[i];break}}
    }
    let sign=play(s,[[pick.ua,pick.ub],[-.022,0],[0,-.022],[0,0]]);
    if(R){const F=s.reg?.funnel;if(F){(F.picked||(F.picked=new Map())).set(pick.d.kind,(F.picked.get(pick.d.kind)||0)+1);if(sign.a&&sign.b)(F.signed||(F.signed=new Map())).set(pick.d.kind,(F.signed.get(pick.d.kind)||0)+1)}}
    const {ta,tb}=pick.terms;
    const fidelity=Lang.intel(a,b),estrangement=Life.estrangement(a,b);
    const confusion=clamp((.9-fidelity)*(.35+.65*estrangement)*(1-.7*familiarity(a,b,s.frame))*.55+(typeof Fala!=='undefined'?Fala.confusion(s,a,b,{ta,tb}):0));
    let confusedBeliever=null;
    // Uma parte pode assentir, enquanto a outra entende os termos como inaceitáveis.
    if(sign.a&&sign.b&&s.rng()<confusion){
      if(s.rng()<.5){sign={...sign,b:false};confusedBeliever=a}
      else{sign={...sign,a:false};confusedBeliever=b}
    }
    if(CR){Custos.conversa(s,CR,pick.d.kind,pick.tx,sign.a&&sign.b);Custos.falou(s,a,b,pick.d.kind,sign.a&&sign.b)}
    if(!(sign.a&&sign.b)){
      // Um lado pode interpretar um assentimento unilateral como acordo mútuo.
      // Só quem assentiu age conforme o pacto que acredita existir.
      if(!confusedBeliever&&sign.a!==sign.b&&s.rng()<confusion)confusedBeliever=sign.a?a:b;
      if(confusedBeliever){
          const believer=confusedBeliever,other=believer===a?b:a;
          const clauses=sign.a?ta:tb,otherClauses=sign.a?tb:ta;
          const phantom={id:++s.pactSerial,a:a.id,b:b.id,ga:null,gb:null,ta,tb,label:believer.name+' acredita que '+other.name+' aceitou '+pick.d.kind,
            kind:pick.d.kind,sign,game:sign,misunderstood:true,believer:believer.id,since:time(s),round:time(s),activeA:false,activeB:false,
            until:time(s)+1.5+2*s.rng(),misses:0,frame:s.frame,last:{a:-1e9,b:-1e9},believedClauses:clauses,expectedClauses:otherClauses};
          s.pacts.push(phantom);s.acc.pactMisunderstandings=(s.acc.pactMisunderstandings||0)+1;(s.tot??={}).malEntendidos=(s.tot.malEntendidos||0)+1; // s.acc zera a cada minuto; s.tot acumula
          if(s.rng()<.35)s.emit('pact',believer.id,believer.name+' acredita que '+other.name+' aceitou um pacto de '+kindName(pick.d.kind)+'.',0,(a.x+b.x)/2,(a.y+b.y)/2);
      }
      return null;
    }
    if(TRIVIAL.has(pick.d.kind)&&s.cfg.pactoContexto!==0){const H=s.trivialHist??=new Map(),k=pairKey(a,b,pick.d.kind),h=H.get(k);H.set(k,{n:(h?h.n*Math.pow(.5,(s.frame-h.f)/(10*FPM)):0)+1,f:s.frame})}
    const union=pick.d.kind==='union'||pick.d.kind==='pledge'||pick.d.kind==='custody';
    const label=a.name+' '+(ta.map(c=>describe(s,c,a)).join(' e ')||'aceita')+' · '+b.name+' '+(tb.map(c=>describe(s,c,b)).join(' e ')||'aceita');
    if(R&&pick.tx){R.paid(s,a,b,pick.tx);s.reg.powerGap+=abs(th.oa-th.ob);s.reg.threatN++}
    return {id:++s.pactSerial,a:a.id,b:b.id,ga:null,gb:null,ta,tb,label,kind:pick.d.kind,sign,game:sign,since:time(s),round:time(s),power:th?th.oa-th.ob:0,tx:pick.tx?.total||0,
      activeA:false,activeB:false,until:time(s)+(union?25+25*s.rng():8+12*s.rng()),misses:0,frame:s.frame,last:{a:-1e9,b:-1e9}};
  }

  // Pedido dirigido (sustento.js): a foi até b para tratar só de um assunto; a negociação é a mesma de um encontro.
  function ask(s,a,b,only){
    s.falaPar=null;const p=propose(s,a,b,null,only),fala=typeof Custos!=='undefined'?Custos.gastou(s):0;
    if(fala)CustosTroca.hold(s,a,b,fala,fala,'pactos'); // #646: pedir também leva o tempo de se entender
    if(!p)return null;
    stipulate(s,p,a,b);s.pacts.push(p);startPact(s,p,a,b);return p;
  }
  // ---------- Pactos com grupos ----------
  function centroidCell(s,g){
    let x=0,y=0,n=0;for(const id of g.members){const m=s.all[id];if(m){x+=m.cave.x;y+=m.cave.y;n++}}
    return s.world.cellAt(x/max(1,n),y/max(1,n));
  }
  function fundOfGroup(s,gid){return s.world.funds.find(f=>f.built&&f.group===gid)||null}
  function groupDesigns(s,A,B,a,b){
    const out=[];
    const ca=A?centroidCell(s,A):s.world.cellAt(a.cave.x,a.cave.y),cb=B?centroidCell(s,B):s.world.cellAt(b.cave.x,b.cave.y);
    const fb=B?fundOfGroup(s,B.id):null,fa=A?fundOfGroup(s,A.id):null;
    const ra=spec(a,b),rb=spec(b,a);
    out.push({kind:'peace',make:()=>({ta:[C('peace',0)],tb:[C('peace',0)]})});
    out.push({kind:'tribute',grid:true,make:(x)=>({ta:[C('give',x*.4,{res:'food'})],tb:[C('peace',0)]})});
    out.push({kind:'tribute',grid:true,make:(x,y)=>({ta:[C('peace',0)],tb:[C('give',y*.4,{res:'food'})]})});
    out.push({kind:'nofire',make:()=>({ta:[C('noburn',0,{obj:cb.uid,area:3})],tb:[C('noburn',0,{obj:ca.uid,area:3})]})});
    out.push({kind:'exchange',grid:true,make:(x,y)=>({ta:[C('give',x*.4,{res:ra})],tb:[C('give',y*.4,{res:rb})]})});
    // Amizade comercial entre grupos (SPEC §21.3, #97): paz e troca no mesmo pacto. A grade de frações já deixa um lado dar mais que o outro: o saldo
    // em aberto não é erro, é o que obriga a se reencontrar; faltar à troca quebra a paz do mesmo pacto (a falta pesa nas duas cláusulas). cfg.tradeFriendship=0 desliga.
    if(s.cfg.tradeFriendship!==0&&ra!==rb)out.push({kind:'amizade comercial',grid:true,make:(x,y)=>({ta:[C('peace',0),C('give',x*.3,{res:ra})],tb:[C('peace',0),C('give',y*.3,{res:rb})]})});
    if(A&&B){
      out.push({kind:'territory',make:()=>({ta:[C('abstain',0,{obj:cb.uid,area:2})],tb:[C('abstain',0,{obj:ca.uid,area:2})]})});
      // Espelho da paz entre grupos: cada lado se obriga a agredir gente do outro (guerra combinada).
      if(A&&B)out.push({kind:'warpact',make:()=>({ta:[{verb:'do',act:'assault',tgt:{type:'group',id:B.id},cond:{type:'always'},frac:0,res:'all',window:8,once:true}],tb:[{verb:'do',act:'assault',tgt:{type:'group',id:A.id},cond:{type:'always'},frac:0,res:'all',window:8,once:true}]})});
      // Espelho do território: cada lado se obriga a usar a terra do outro (uso comum da fronteira).
      out.push({kind:'commonland',make:()=>({ta:[{verb:'do',act:'use',tgt:{type:'area',uid:cb.uid,r:260},cond:{type:'always'},frac:0,res:'all',window:10}],tb:[{verb:'do',act:'use',tgt:{type:'area',uid:ca.uid,r:260},cond:{type:'always'},frac:0,res:'all',window:10}]})});
      out.push({kind:'alliance',make:()=>({ta:[C('peace',0),C('wed',0)],tb:[C('peace',0),C('wed',0)]})});
      const enemy=s.groups.find(g=>g!==A&&g!==B&&(s.feuds.get(key2(A.id,g.id))||0)>1&&(s.feuds.get(key2(B.id,g.id))||0)>1);
      if(enemy){const l=s.all[enemy.leader];if(l)out.push({kind:'alliance',make:()=>({ta:[C('peace',0),C('boycott',0,{who:l.id})],tb:[C('peace',0),C('boycott',0,{who:l.id})]})})}
    }
    if(!A&&B){
      out.push({kind:'vassal',grid:true,make:(x,y)=>({ta:[C('give',x,{res:'all'})],tb:[C('protect',y*.25,{obj:a.cave.uid})]})});
      if(fb)out.push({kind:'admission',grid:true,make:(x)=>({ta:[C('adopt',0,{group:B.id}),C('deposit',x,{fund:fb.id})],tb:[C('grant',0,{obj:fb.uid}),C('peace',0)]})});
      else out.push({kind:'admission',make:()=>({ta:[C('adopt',0,{group:B.id})],tb:[C('peace',0)]})});
    }
    if(A&&!B&&fa)out.push({kind:'admission',grid:true,make:(x,y)=>({ta:[C('grant',0,{obj:fa.uid}),C('peace',0)],tb:[C('adopt',0,{group:A.id}),C('deposit',y,{fund:fa.id})]})});
    if(typeof Claims!=='undefined')out.push(...Claims.groupDesigns(s,A,B,a,b));
    if(typeof FogoGuerra!=='undefined')out.push(...FogoGuerra.designs(s,a,b));
    return s.cfg.langAdicoGate===0?out:out.filter(d=>Conduct.canEncode(s,a,b,d.make(.2,.2)));
  }
  // Utilidade de um membro do lado `side` num pacto de grupo: arca com as cláusulas do seu lado
  // e recebe uma fração do que o outro lado entrega (cada membro do outro lado cumpre a sua parte).
  function memberUtility(s,x,p,side,ta,tb,rep,Vx=s.econ.values(x),Vr=s.econ.values(rep)){
    const mine=side==='a'?ta:tb,theirs=side==='a'?tb:ta;
    const scale=sideSize(s,p,side==='a'?'b':'a')/max(1,sideSize(s,p,side));
    return pactUtility(s,x,rep,mine,theirs,Vx,Vr,min(3,scale));
  }
  // O porta-voz negocia. Cada competência afetada ratifica o pacote inteiro.
  const mandate={peace:'guerra',protect:'guerra',boycott:'guerra',give:'partilha',
    share:'partilha',deposit:'partilha',aid:'partilha',care:'partilha',build:'partilha',
    grant:'juizo',abstain:'juizo',noburn:'juizo',adopt:'juizo',ritual:'rito'};
  const pactDomain=(s,c)=>s.cfg.warFireReform!==0&&c.act==='burn'?(c.verb==='do'?'guerra':'juizo'):s.cfg.warFireReform!==0&&c.act==='formPact'&&typeof FogoGuerra!=='undefined'&&FogoGuerra.isFirePact(c.tgt?.kind)?(c.tgt.kind==='fireTruce'?'juizo':'guerra'):mandate[c.verb]||'fala';
  function ratify(s,g,terms,ballots){
    const domains=[...new Set(terms.map(c=>pactDomain(s,c)))];
    if(!domains.length)domains.push('fala');
    const n=ballots.size,yes=[...ballots.values()].filter(Boolean).length;
    const results=domains.map(domain=>{
      const v=typeof Polity!=='undefined'?Polity.tally(s,g,domain,yes,n,ballots):
        {mode:'assembleia',ok:n>0&&yes>=n*.5};
      return {domain,mode:v.mode,ok:v.ok};
    });
    return {yes,n,domains,results,ok:results.every(r=>r.ok),mode:results[0].mode};
  }
  function vote(s,g,p,side,ta,tb){
    const other=repOf(s,p,side==='a'?'b':'a'),leader=s.all[g.leader];
    const ballots=new Map();
    for(const id of g.members){
      const x=s.all[id];if(!x||x.dead||!Life.canPact(x))continue;
      if(!Conduct.canEncode(s,x,leader||other,{ta,tb})){ballots.set(x.id,false);continue}
      let u=memberUtility(s,x,p,side,ta,tb,other);
      if(leader&&x!==leader)u+=.1*(rel(x,leader.id)-.45)+.06*min(1,x.ties.get(leader.id)||0);
      ballots.set(x.id,u>0);
    }
    const R=ratify(s,g,[...ta,...tb],ballots);
    // Voto separado (COORD. agenda #5, Issue #158): em pacote com mais de um domínio (passagem, proteção, pagamento...), cada domínio é votado só pelas cláusulas dele (R.sep). R.ok segue sendo o do pacote.
    if(s.cfg.votoSeparado===0||R.domains.length<2)return R;
    R.sep=R.domains.map(d=>{
      const tA=ta.filter(c=>pactDomain(s,c)===d),tB=tb.filter(c=>pactDomain(s,c)===d),bd=new Map();
      for(const id of g.members){
        const x=s.all[id];if(!x||x.dead||!Life.canPact(x))continue;
        if(!Conduct.canEncode(s,x,leader||other,{ta:tA,tb:tB})){bd.set(x.id,false);continue}
        let u=memberUtility(s,x,p,side,tA,tB,other);
        if(leader&&x!==leader)u+=.1*(rel(x,leader.id)-.45)+.06*min(1,x.ties.get(leader.id)||0);
        bd.set(x.id,u>0);
      }
      const y=[...bd.values()].filter(Boolean).length,v=typeof Polity!=='undefined'?Polity.tally(s,g,d,y,bd.size,bd):{ok:bd.size>0&&y>=bd.size*.5};
      return {domain:d,ok:v.ok,yes:y,n:bd.size};
    });
    return R;
  }
  // Iniciativa da minoria contribuinte (COORD. agenda #5, Issue #158): quem mais contribui entre os descontentes com o porta-voz pode levar uma proposta à pauta sem passar por ele.
  // Contribuintes = membros adultos com a.given >= mediana do grupo (precisa de 3+). Descontentes = contribuintes com relação ao porta-voz abaixo de .4. Se são pelo menos 1/3 dos
  // contribuintes e a é o que mais deu entre eles, a pode propor em nome do grupo (a votação do grupo continua valendo: a maioria ainda precisa aprovar). Um por grupo a cada 20 min.
  // Mede s.tot.minoriaIniciativa. cfg.minoria=0 desliga.
  function petition(s,a,g){
    if(s.cfg.minoria===0||!g||g.leader==null||g.leader===a.id||!a.adult)return false;
    const leader=s.all[g.leader];if(!leader||leader.dead)return false;
    const ms=g.members.map(id=>s.all[id]).filter(m=>m&&!m.dead&&m.adult);if(ms.length<4)return false;
    const gv=ms.map(m=>m.given||0).sort((x,y)=>x-y),med=gv[Math.floor(gv.length/2)];
    const con=ms.filter(m=>(m.given||0)>=med&&m!==leader);if(con.length<3||!con.includes(a))return false;
    const dis=con.filter(m=>rel(m,leader.id)<.4);if(!dis.includes(a)||dis.length*3<con.length)return false;
    if(dis.some(m=>(m.given||0)>(a.given||0)))return false;
    const cd=s.petCool??=new Map();if(s.frame<(cd.get(g.id)||0))return false;
    cd.set(g.id,s.frame+20*FPM);
    const T=s.tot??={};T.minoriaIniciativa=(T.minoriaIniciativa||0)+1;
    s.events.push({tick:s.tick,frame:s.frame,type:'vote',agent:a.id,text:a.name+' e outros que mais contribuem em '+g.name+' levaram uma proposta à pauta sem o porta-voz.'});
    return true;
  }  function proposeGroup(s,a,b){
    const baseA=typeof Oportunidade!=='undefined'?Oportunidade.threshold(s,a):0,baseB=typeof Oportunidade!=='undefined'?Oportunidade.threshold(s,b):0;
    const A=a.group>=0&&G(s,a.group)&&(G(s,a.group).leader===a.id||petition(s,a,G(s,a.group)))?G(s,a.group):null;
    const B=b.group>=0&&G(s,b.group)?.leader===b.id?G(s,b.group):null;
    if(!A&&!B)return null;
    if(A&&B&&A===B)return null;
    if(A&&!B&&b.group===A.id)return null;
    if(B&&!A&&a.group===B.id)return null;
    const ka=A?'g'+A.id:'a'+a.id,kb=B?'g'+B.id:'a'+b.id,ck=ka<kb?ka+'|'+kb:kb+'|'+ka;
    if(s.frame<(s.gpCool.get(ck)||0))return null;
    s.gpCool.set(ck,s.frame+6*FPM);
    // Custo de organizar a coalizão (carona, North & Thomas): convocar e convencer um grupo inteiro cansa o proponente.
    const CT=typeof CustosTroca!=='undefined'?CustosTroca.groupContext(s,a,b,A,B):null;
    if(!CT&&typeof Regras!=='undefined'&&!Regras.coalition(s,a,A,B))return null;
    const count=g=>s.pacts.filter(p=>p.ga===g.id||p.gb===g.id).length;
    if((A&&count(A)>=5)||(B&&count(B)>=5))return null;
    if(s.pacts.some(p=>(p.ga??'a'+p.a)===(A?A.id:'a'+a.id)&&(p.gb??'a'+p.b)===(B?B.id:'a'+b.id)||(p.gb??'a'+p.b)===(A?A.id:'a'+a.id)&&(p.ga??'a'+p.a)===(B?B.id:'a'+b.id)))return null;
    const proto={a:a.id,b:b.id,ga:A?A.id:null,gb:B?B.id:null};
    const Va=CT?s.econ.values(a):null,Vb=CT?s.econ.values(b):null;
    const budget=(x,y,own,other,Vx,Vy)=>({pago:own.reduce((v,c)=>v+clauseValue(s,x,y,c,Vx,Vy)[0],0),vem:other.reduce((v,c)=>v+clauseValue(s,y,x,c,Vy,Vx)[1],0)});
    // Desempenho (mesmo resultado): entre uma alternativa e outra nada muda no mundo, então os valores dos dois porta-vozes servem para todas.
    let Wa=null,Wb=null;
    const assess=(ta,tb,kind)=>{
      Wa??=s.econ.values(a);Wb??=s.econ.values(b);
      let ua=memberUtility(s,a,proto,'a',ta,tb,b,Wa,Wb),ub=memberUtility(s,b,proto,'b',ta,tb,a,Wb,Wa),tx=null;
      if(CT){tx=CustosTroca.groupCost(s,CT,kind,ta,tb,budget(a,b,ta,tb,Va,Vb),budget(b,a,tb,ta,Vb,Va));ua-=tx.a;ub-=tx.b;}
      return {ua,ub,tx,ok:CT?ua*20>tx.falaA+CT.reportA&&ub*20>tx.falaB+CT.reportB:ua>baseA&&ub>baseB};
    };
    const options=[];
    const groupBlood=A&&B&&typeof Polity!=='undefined'&&Polity.truceDebts?.(s,A,B).length;
    for(const d of groupDesigns(s,A,B,a,b)){
      const fireWeight=s.cfg.warFireReform!==0&&typeof FogoGuerra!=='undefined'&&FogoGuerra.isFirePact(d.kind)&&typeof Regras!=='undefined'?Regras.kindWeight(s,a,b,d.kind,false):1;
      if(groupBlood){const terms=d.make(.2,.2);if([...terms.ta,...terms.tb].some(c=>c.verb==='peace'))continue}
      const grid=d.grid?[.1,.2,.3,.4]:[0];
      let best=null,bu=-1e9,bv=-1e9;
      for(const x of grid)for(const y of grid){
        const t=d.make(x||.2,y||.2);
        const {ua,ub,tx,ok}=assess(t.ta,t.tb,d.kind);
        if(s.probePact){bu=max(bu,ua);bv=max(bv,ub)}
        if(!ok)continue;
        const np=ua*ub*fireWeight;if(!best||np>best.np)best={d,t,ua,ub,np,tx};
      }
      if(s.probePact)s.probePact('g:'+d.kind,!!best,bu,bv);
      if(best)options.push(best);
    }
    Wa=Wb=null;
    if(!options.length)return null;
    options.sort((x,y)=>y.np-x.np);
    // Uma contraproposta distinta por encontro. Nunca reutilizar o voto anterior.
    let pick,votes;
    for(const candidate of options.slice(0,2)){
      votes={};
      for(const [g,side] of [[A,'a'],[B,'b']]){
        if(!g)continue;
        const v=vote(s,g,proto,side,candidate.t.ta,candidate.t.tb);
        votes[side]=v;s.acc.votes++;
        if(!v.ok){
          const reason=v.results.filter(r=>!r.ok).map(r=>r.domain).join(', ');
          s.events.push({tick:s.tick,frame:s.frame,type:'vote',agent:g.leader,text:g.name+' rejeitou '+kindName(candidate.d.kind)+' com '+(g===A?(B?B.name:b.name):(A?A.name:a.name))+' ('+v.yes+' de '+v.n+' a favor, sem aprovação em '+reason+').'});
          break;
        }
      }
      if(Object.values(votes).every(v=>v.ok)){pick=candidate;break}
    }
    // Aprovação parcial (voto separado): o pacote caiu, mas se alguns domínios passam em todos os lados, o acordo segue só com as cláusulas desses domínios, se ainda sobra cláusula dos dois lados e os dois representantes continuam ganhando.
    if(!pick&&s.cfg.votoSeparado!==0&&options.length){
      const c=options[0],sides=[[A,'a'],[B,'b']].filter(x=>x[0]);
      const vs=sides.map(([g,side])=>vote(s,g,proto,side,c.t.ta,c.t.tb));
      const T=s.tot??={};
      if(vs.every(v=>v.sep)){
        const okD=new Set(vs[0].sep.map(x=>x.domain).filter(d=>vs.every(v=>v.sep.find(x=>x.domain===d)?.ok)));
        const ta2=c.t.ta.filter(x=>okD.has(pactDomain(s,x))),tb2=c.t.tb.filter(x=>okD.has(pactDomain(s,x)));
        if(okD.size&&okD.size<vs[0].sep.length&&ta2.length&&tb2.length){
          const {ua,ub,tx,ok}=assess(ta2,tb2,c.d.kind);
          if(CT?ok:ua>0&&ub>0){
            const vv={};let all=true;
            for(const [g,side] of sides){const v=vote(s,g,proto,side,ta2,tb2);vv[side]=v;s.acc.votes++;if(!v.ok)all=false}
            if(all){pick={d:c.d,t:{...c.t,ta:ta2,tb:tb2},ua,ub,np:ua*ub,tx};votes=vv;T.votoParcial=(T.votoParcial||0)+1;
              s.events.push({tick:s.tick,frame:s.frame,type:'vote',agent:a.id,text:'O pacote de '+kindName(c.d.kind)+' caiu, mas passaram em voto separado: '+[...okD].join(', ')+'.'})}
          }
        }
        if(!pick)T.votoSemParcial=(T.votoSemParcial||0)+1;
      }
    }
    if(!pick){if(CT)CustosTroca.failedGroup(s,a,b,options[0]?.tx,options[0]?.d.kind);return null}
    const sign=play(s,[[pick.ua,pick.ub],[-.022,0],[0,-.022],[0,0]]);
    if(!(sign.a&&sign.b)){if(CT)CustosTroca.failedGroup(s,a,b,pick.tx,pick.d.kind);return null}
    const p={id:++s.pactSerial,...proto,ta:pick.t.ta,tb:pick.t.tb,kind:pick.d.kind,sign,game:sign,since:time(s),round:time(s),
      activeA:false,activeB:false,until:time(s)+20+20*s.rng(),misses:0,frame:s.frame,last:{a:-1e9,b:-1e9},votes,group:true};
    p.label=sideName(s,p,'a')+' '+p.ta.map(c=>describe(s,c,a)).join(' e ')+' · '+sideName(s,p,'b')+' '+p.tb.map(c=>describe(s,c,b)).join(' e ');
    if(CT)CustosTroca.signed(s,p,a,b,pick.tx);
    const vt=Object.entries(votes).map(([sd,v])=>(sd==='a'?sideName(s,p,'a'):sideName(s,p,'b'))+' aprovou por '+v.yes+' de '+v.n+' em '+v.domains.join(' e ')).join(' · ');
    s.events.push({tick:s.tick,frame:s.frame,type:'vote',agent:a.id,text:'Acordo de '+kindName(p.kind)+' ('+vt+') · '+p.label});
    return p;
  }
  const kindName=k=>({arsonRaid:'ataque incendiario conjunto',arsonFund:'incendiar fundos inimigos',arsonClaim:'incendiar recursos reivindicados',arsonUse:'incendiar recursos usados pelo inimigo',arsonCheater:'incendiar bens de trapaceiros',fireTruce:'tregua de incendios',seekArsonRaid:'buscar pactos incendiarios',seekArsonFund:'buscar pactos contra fundos inimigos',seekArsonClaim:'buscar pactos contra bens reivindicados',seekArsonUse:'buscar pactos contra bens usados pelo inimigo',seekArsonCheater:'buscar pactos contra bens de trapaceiros',seekFireTruce:'buscar treguas de incendio',brigade:'brigada de incêndio',fuel:'contrato de lenha',peace:'paz',tribute:'tributo',nofire:'não queimar',exchange:'troca',territory:'território',alliance:'aliança',vassal:'proteção',admission:'adesão',surrender:'rendição',truce:'trégua',nosteal:'não roubar',defense:'defesa mútua',guardian:'proteção armada',hit:'encomenda de agressão',revenge:'vingança conjunta',execution:'execução de infratores',sanctionRaid:'saque de infratores',fundpeace:'paz no fundo',replant:'replantio',fishtruce:'trégua de pesca',expedition:'expedição contra grupo',outgroup:'agressão e saque contra quem é de fora',boycott:'boicote a quem é de fora',seekAid:'compromisso de buscar pactos de ajuda',seekPeace:'compromisso de buscar pactos de paz',seekGuard:'compromisso de buscar pactos de proteção',seekOutgroup:'compromisso de buscar pactos contra outsiders',seekBoycott:'compromisso de buscar pactos de boicote'})[k]||k;
  // Pacto entre grupos que resulta de uma guerra ou de uma submissão: os dois lados já aceitaram.
  function imposePact(s,A,B,ta,tb,kind,len=25){
    const a=s.all[A.leader],b=s.all[B.leader];if(!a||!b||a.dead||b.dead)return null;
    const debts=kind==='truce'&&typeof Polity!=='undefined'?Polity.truceDebts?.(s,A,B)||[]:[];
    if(debts.length&&![ta,tb].every(list=>debts.every(d=>list.some(c=>c.verb==='peace'&&c.bloodMoratorium?.includes(d.id)))))return null;
    const sign={a:true,b:true,pure:[0],mixed:false,choice:0,utility:[0,0],matrix:[[0,0],[0,0],[0,0],[0,0]]};
    const p={id:++s.pactSerial,a:a.id,b:b.id,ga:A.id,gb:B.id,ta,tb,kind,sign,game:sign,since:time(s),round:time(s),
      activeA:false,activeB:false,until:time(s)+len,misses:0,frame:s.frame,last:{a:-1e9,b:-1e9},votes:{},group:true,imposed:true};
    p.label=sideName(s,p,'a')+' '+p.ta.map(c=>describe(s,c,a)).join(' e ')+' · '+sideName(s,p,'b')+' '+p.tb.map(c=>describe(s,c,b)).join(' e ');
    if(debts.length){
      p.bloodMoratorium=debts.map(d=>d.id);
      for(const d of debts){
        d.until=max(d.until,s.frame+len*FPM);d.moratoriumUntil=s.frame+len*FPM;d.defaulted=false;
        for(const id of d.kin){const kin=s.all[id],leader=s.all[kin?.group===A.id?A.leader:B.leader];if(kin&&!kin.dead&&leader&&leader!==kin)grudge(kin,leader.id,.2*(1-d.paid/max(.05,d.due)))}
      }
      const tot=s.tot??={};tot.truceMoratoria=(tot.truceMoratoria||0)+1;
    }
    s.pacts.push(p);startPact(s,p,a,b);
    if(kind==='surrender'&&typeof CombateVisual!=='undefined')CombateVisual.surrender(s,a,b);
    return p;
  }
  function startPact(s,p,a,b){
    if(s.visualOn)s.visual('ato',{tipo:'pacto',de:a.id,em:b.id,x0:a.x,y0:a.y,x1:b.x,y1:b.y});
    if(typeof ReifyPratica!=='undefined')ReifyPratica.signed(s,p,a,b);
    if(typeof FogoGuerra!=='undefined')FogoGuerra.formed(s,p,a,b);
    if(typeof Direito!=='undefined')Direito.pacto(s,p,a,b);
    for(const [side,list] of [['a',p.ta],['b',p.tb]])for(const c of list){
      if(c.verb==='adopt'){const x=repOf(s,p,side);if(x)x.adopt.add(c.group)}
      if(c.verb==='lend'&&side==='a'&&(!CavernaUso.on(s)||dist(a,b)<=65)){const x=s.econ.use(a,c.res,1);if(x>0)b.borrowed.push({key:c.res,from:a.id,until:s.frame+6*FPM,n:x})}
    }
  }
  function endPact(s,p){
    if(p.misunderstood)return;
    for(const [side,list] of [['a',p.ta],['b',p.tb]])for(const c of list)if(c.verb==='adopt'){
      const id=side==='a'?p.a:p.b,x=s.all[id];if(x)x.adopt.delete(c.group);
    }
  }

  // ---------- Troca imediata e crédito ----------
  function avail(a,k){return CavernaUso.available(a,k)}
  const gainLin=(v,n)=>v*n*(1-n/14);
  // Trava factual (SPEC #225 §19.2): dívida de sangue aberta (s.pol.blood) entre as partes e ainda pouco paga. A vítima (ou parente) recusa paz e troca com o autor.
  // cfg.bloodLock=0 desliga. O valor devido vem de Regras.peoplePrice (polity.js:death); pagamento em polity 'compensate'.
  function bloodOpen(s,a,b){
    if(!((s.cfg.bloodLock??1)>0)||!s.pol?.blood?.length)return null;
    for(const d of s.pol.blood){
      if(d.done||d.paid>=(s.cfg.truceBloodLock===0?.5*d.due:d.due-.05))continue;
      if((d.killer===a.id&&d.kin.includes(b.id))||(d.killer===b.id&&d.kin.includes(a.id)))return d;
    }
    return null;
  }
  function barter(s,a,b){
    if(bloodOpen(s,a,b)){const t=s.tot??={};t.bloodRefuse=(t.bloodRefuse||0)+1;return false}
    const Va=s.econ.values(a),Vb=s.econ.values(b);
    const goods=s.econ.KEYS.filter(k=>!s.econ.GOODS[k].inactive&&(avail(a,k)>=.25||avail(b,k)>=.25));
    const useA={...Va},useB={...Vb};
    // Valor adicional da revenda conforme os negócios conhecidos por cada um.
    if(typeof Polity!=='undefined'){Polity.moneyValues(s,a,Va);Polity.moneyValues(s,b,Vb)}
    for(const [person,V,use] of [[a,Va,useA],[b,Vb,useB]])for(const k of goods)
      if(V[k]>use[k])V[k]=use[k]+(V[k]-use[k])*(.5+(person.strategy?.trade??.5));
    let best=null;
    const opportunity=typeof Oportunidade!=='undefined'?Oportunidade:null;
    const CT=typeof CustosTroca!=='undefined'?CustosTroca.pair(s,a,b):null;
    const baseA=CT?0:opportunity?.threshold(s,a)??0,baseB=CT?0:opportunity?.threshold(s,b)??0;
    const tokenValue=(holder,list)=>list.reduce((v,t)=>v+t.value*(ContasRacao.factor(s,holder,t)??rel(holder,t.issuer)),0);
    const authorityB=ContasRacao.authorityFor(s,b);
    const honorA=hasRule(s,'honor',a);
    // Trocar sem se entender é possível por gestos, mas rende menos.
    const port=typeof SacraCirculacao!=='undefined'?SacraCirculacao.port(s,a,b):null;
    const talk=.62+.38*Lang.intel(a,b);
    // Bens unitários (ferramentas, cestos, mochilas) só trocam de mão em unidades inteiras.
    const U=k=>s.econ.unit(k);
    const mk=typeof Marca!=='undefined'&&s.cfg.marca!==0;
    for(const r1 of goods){
      if(avail(a,r1)<(U(r1)?1:.25))continue;
      if(Va[r1]>=Vb[r1]*.9)continue;
      if(mk&&Marca.hold(s,a,r1))continue;
      const seenA=mk?1-Marca.expect(s,b,a,r1):1;
      for(const f1 of [.2,.4]){
        let q1=avail(a,r1)*f1;
        if(U(r1)){q1=f1<.3?1:Math.floor(avail(a,r1)*f1);if(q1<(f1<.3?1:2)||q1>avail(a,r1))continue}
        if(q1<.15)continue;
        const pays=[];
        for(const r2 of goods){if(r2!==r1&&avail(b,r2)>=(U(r2)?1:.25)&&Vb[r2]<Va[r2]*.95&&!(mk&&Marca.hold(s,b,r2)))pays.push({kind:'good',seen:mk?1-Marca.expect(s,a,b,r2):1,r:r2,max:U(r2)?avail(b,r2):avail(b,r2)*.5})}
        const held=b.tokens.filter(t=>!t.dead&&(t.authority||t.issuer!==a.id));
        if(held.length)pays.push({kind:'tokens',list:held});
        if(b.stock.s+b.cave.stock.s+b.stock.w+b.cave.stock.w>=.06&&!cheater(a,b.id)&&Lang.intel(a,b)>.35){
          if(familiarity(a,b,s.frame)>.42&&Life.estrangement(a,b)<.78&&s.tokens.filter(t=>!t.dead&&!t.authority&&t.issuer===b.id).length<6)pays.push({kind:'credit'});
          if(authorityB&&max(avail(b,'s'),avail(b,'w'))>=.06&&ContasRacao.factor(s,a,{authority:authorityB,issuer:b.id})>.35)pays.push({kind:'credit',authority:authorityB});
        }
        for(const pay of pays){
          const fixed=pay.kind==='good'&&port?SacraCirculacao.price(port,r1,pay.r):null;
          const prices=fixed?[1]:[.4,.6,.8,1,1.3,1.7,2.2,3];
          for(const price of prices){
            let ua,ub,q2;
            const giveA=gainLin(Va[r1],q1),getB=gainLin(Vb[r1],q1)*seenA;
            if(pay.kind==='good'){
              q2=fixed?q1*fixed:q1*price*Va[r1]/max(.01,Va[pay.r]);
              if(U(pay.r))q2=Math.round(q2);
              if(q2>pay.max||q2<(U(pay.r)?1:.15))continue;
              ua=gainLin(Va[pay.r],q2)*pay.seen-giveA;ub=getB-gainLin(Vb[pay.r],q2);
            }else if(pay.kind==='tokens'){
              const tv=tokenValue(a,pay.list);
              const ratio=min(1,q1*price/max(.01,pay.list.reduce((v,t)=>v+t.value,0)));
              q2=ratio;
              if(pay.list.some(t=>t.authority)){
                const selected=[];let left=q1*price;
                for(const t of pay.list){if(left<=EPS)break;selected.push(t);left-=t.value}
                q2=selected;ua=tokenValue(a,selected)*Va.f*.9-giveA;ub=getB-tokenValue(b,selected)*Vb.f*.85;
              }else{ua=tv*ratio*Va.f*.9-giveA;ub=getB-tokenValue(b,pay.list)*ratio*Vb.f*.85;}
            }else{
              q2=q1*price*Va[r1]/max(.01,Va.f);
              if(pay.authority&&q2>pay.authority.limit)continue;
              const trust=(ContasRacao.factor(s,a,{authority:pay.authority,issuer:b.id})??rel(a,b.id))*(honorA?1.1:1);
              ua=q2*trust*Va.f*.8*s.cfg.utility-giveA;
              ub=getB-q2*Vb.f*.55*(1+.6*(1-b.social.betray));
            }
            const understood=fixed?max(talk,.92):talk;
            ua*=understood;ub*=understood;
            const tx=CT?CustosTroca.trade(s,a,b,CT,r1,q1,pay,q2,pay.kind==='good'?gainLin(Va[pay.r],q2):0,gainLin(Vb[r1],q1),pay.seen??1,seenA,Va,Vb):null;
            if(tx){ua-=tx.da;ub-=tx.db}else if(opportunity){ua=opportunity.trade(s,ua);ub=opportunity.trade(s,ub)}
            if(ua<=max(.02,baseA)||ub<=max(.02,baseB))continue;
            const np=ua*ub;
            if(!best||np>best.np)best={r1,q1,pay,q2,ua,ub,np,price,fixed,tx};
          }
        }
      }
    }
    if(!best){if(port)SacraCirculacao.rejected(s,port);return false}
    const {r1,q1,pay,q2}=best;
    if(best.tx&&!CustosTroca.confirm(s,a,b,best.tx,best.ua,best.ub)){if(typeof Tecnicas!=='undefined'){Tecnicas.aperto(s,a,'disputa');Tecnicas.aperto(s,b,'disputa')}if(port)SacraCirculacao.rejected(s,port);return best.tx}
    const got=s.econ.use(a,r1,q1);b.stock[r1]+=got;
    if(mk)Marca.sold(s,a,b,r1,got);
    let text,barterFrames=30,tradeVolume=got;
    if(pay.kind==='good'){
      const back=s.econ.use(b,pay.r,q2);a.stock[pay.r]+=back;tradeVolume+=back;
      if(typeof ContaHoras!=='undefined')ContaHoras.troca(s,a,b,r1,got,pay.r,back);
      if(typeof UnidadeConta!=='undefined')barterFrames=UnidadeConta.trade(s,a,b,r1,got,pay.r,back);
      if(best.fixed)SacraCirculacao.traded(s,port,a,b,got+back);
      if(mk)Marca.sold(s,b,a,pay.r,back);
      // A troca só depende da revenda se o valor de uso isolado não bastava.
      Estratos.movement(s,a,b,r1,got,Vb[r1]>useB[r1]&&
        (gainLin(useB[r1],got)-gainLin(Vb[pay.r],back))*talk<=.02);
      Estratos.movement(s,b,a,pay.r,back,Va[pay.r]>useA[pay.r]&&
        (gainLin(useA[pay.r],back)-gainLin(Va[r1],got))*talk<=.02);
      s.acc.flows.trade+=got+back;s.acc.swaps++;
      {const T=s.tot??={},k=min(best.ua,best.ub)<.25?'opportunitySmall':'opportunityUseful';T[k+'N']=(T[k+'N']||0)+1;T[k+'V']=(T[k+'V']||0)+got+back}
      // Circulação (SPEC §30.4, #53): troca dentro do grupo × entre grupos, e entre conhecidos × estranhos (só leitura; alimenta a aba Circulação).
      {const T=s.tot??={},v=got+back,known=familiarity(a,b,s.frame)>.42,gk=a.group<0||b.group<0?'Sem':a.group===b.group?'Intra':'Inter';
       T['circ'+gk+'N']=(T['circ'+gk+'N']||0)+1;T['circ'+gk+'V']=(T['circ'+gk+'V']||0)+v;
       T[known?'circConhN':'circEstrN']=(T[known?'circConhN':'circEstrN']||0)+1;T[known?'circConhV':'circEstrV']=(T[known?'circConhV':'circEstrV']||0)+v}
      const food=s.econ.FOOD;
      const priceIn=(k,qk,qf)=>{(s.prices[k]=s.prices[k]||[]).push({frame:s.frame,p:qf/max(.01,qk)});if(s.prices[k].length>60)s.prices[k].shift();if(typeof Relatos!=='undefined')Relatos.price(s,a,b,k,qf/max(.01,qk))};
      if(food.includes(pay.r)&&!food.includes(r1))priceIn(r1,got,back);
      else if(food.includes(r1)&&!food.includes(pay.r))priceIn(pay.r,back,got);
      text=a.name+' trocou '+fmt(got)+' de '+s.econ.GOODS[r1].name+' por '+fmt(back)+' de '+s.econ.GOODS[pay.r].name+' com '+b.name+'.';
      record(s,a,'trade');record(s,b,'trade');
    }else if(pay.kind==='tokens'){
      const selected=Array.isArray(q2)?q2:[];
      if(!Array.isArray(q2)){const total=pay.list.reduce((v,t)=>v+t.value,0);let need=q2*total;
        for(const t of pay.list.slice()){if(need<=EPS)break;selected.push(t);need-=t.value}}
      if(typeof UnidadeConta!=='undefined')barterFrames=UnidadeConta.trade(s,a,b,r1,got,null,0,selected.reduce((v,t)=>v+t.value,0));
      for(const t of selected)moveToken(s,t,b,a);
      s.acc.flows.credit+=got;s.acc.tokenMoves++;s.acc.credTokenV=(s.acc.credTokenV||0)+got;
      text=a.name+' entregou '+fmt(got)+' de '+s.econ.GOODS[r1].name+' a '+b.name+' em troca de marcas de terceiros.';
    }else{
      if(typeof UnidadeConta!=='undefined')barterFrames=UnidadeConta.trade(s,a,b,r1,got,null,0,q2);
      const mat=avail(b,'s')>=.06?'s':'w';const m=s.econ.use(b,mat,.06);s.acc.input[mat]+=m;
      let tok;
      if(pay.authority)tok=ContasRacao.create(s,b,a,{type:pay.authority.type,id:pay.authority.id},q2,mat);
      else{tok={id:s.tokens.length,issuer:b.id,holder:a.id,value:q2,born:s.frame,dead:false,mat};
        s.tokens.push(tok);a.tokens.push(tok);if(typeof UnidadeConta!=='undefined')UnidadeConta.issued(s,tok,b,a);}
      s.acc.flows.credit+=got;s.acc.issued++;s.acc.credIssueV=(s.acc.credIssueV||0)+got;s.acc.credIssuedNominal=(s.acc.credIssuedNominal||0)+q2;
      text=b.name+' recebeu '+fmt(got)+' de '+s.econ.GOODS[r1].name+' de '+a.name+' e deixou uma marca valendo '+(tok.unit?UnidadeConta.text(s,tok.unit):fmt(q2)+' em comida')+'.';
      if(s.visualOn)s.visual('ato',{tipo:'credito',de:b.id,em:a.id,x0:b.x,y0:b.y,x1:a.x,y1:a.y});
      s.emit('credit',b.id,s.rng()<.6?text:'',q2);text='';
    }
    tie(a,b,.25);observe(s,a,b.id,true,.3);observe(s,b,a.id,true,.3);
    if(typeof Polity!=='undefined')Polity.traded(s,a,b,r1,pay.kind==='good'?pay.r:pay.kind,got);
    if(typeof ComercioLugar!=='undefined')ComercioLugar.trocou(s,a,b,r1,pay.kind==='good'?pay.r:null,got);
    if(text&&(s.rng()<.35))s.emit('trade',a.id,text,got);else if(text)s.emit('trade',a.id,'',got);
    if(typeof CustosPainel!=='undefined')CustosPainel.flow(s,'troca',a,b,tradeVolume);
    if(best.tx){CustosTroca.made(s,a,b,best.tx);return best.tx}
    return typeof UnidadeConta!=='undefined'&&UnidadeConta.on(s)?barterFrames:true;
  }
  function moveToken(s,t,from,to){
    from.tokens=from.tokens.filter(x=>x!==t);
    if(!t.authority&&t.issuer===to.id){t.dead=true;s.acc.redeemed++;s.acc.credRedeemV=(s.acc.credRedeemV||0)+(t.value||0);if(typeof UnidadeConta!=='undefined')UnidadeConta.settled(s,t,from,true);if(typeof CartorioGarantias!=='undefined')CartorioGarantias.settled(s,t,t.value);return} // #188
    t.holder=to.id;to.tokens.push(t);if(typeof CartorioGarantias!=='undefined')CartorioGarantias.transferred(s,t,to);
    ContasRacao.moved(s,t,from,to);
  }
  function redeem(s,holder,issuer,tok){
    const Vi=s.econ.values(issuer);
    const food=s.econ.foodOf(issuer.stock)+s.econ.foodOf(issuer.cave.stock);
    const due=min(tok.value,food);
    const outstanding=s.tokens.filter(t=>!t.dead&&!t.authority&&t.issuer===issuer.id).length;
    const honor=rule(s,'honor',issuer);
    const stake=s.cfg.pressure*(.25+.35*issuer.status)+.12*outstanding+(honor?.5*s.cfg.pressure:0)+.15*(issuer.pactsCount||0);
    const uHonor=-due*Vi.f*.6+.1,uDefault=-stake*(1+s.cfg.punishment*.3);
    const uHolderHonor=due*s.econ.values(holder).f,uHolderDefault=-tok.value*.3;
    const m=[[uHolderHonor,uHonor],[uHolderDefault,uDefault],[0,0],[0,0]];
    const g=play(s,Comportamento.adjustGame(s,holder,issuer,m),true,(.5-issuer.social.betray)*.25);
    Comportamento.recordGame(s,holder,issuer,g,true);
    s.seqLog.push({frame:s.frame,kind:'credit',a:holder.id,b:issuer.id,game:g,label:'Resgate de marca de '+issuer.name+' por '+holder.name+' · valor '+fmt(tok.value)});
    if(s.seqLog.length>30)s.seqLog.shift();
    tok.dead=true;holder.tokens=holder.tokens.filter(t=>t!==tok);
    let paid=0;
    if(g.b&&due>EPS){
      let left=due;
      for(const k of s.econ.FOOD){if(left<=EPS)break;const x=s.econ.use(issuer,k,left);holder.stock[k]+=x;paid+=x;left-=x}
      s.acc.flows.credit+=paid;s.acc.redeemed++;s.acc.credRedeemV=(s.acc.credRedeemV||0)+paid;
      observe(s,holder,issuer.id,true,1);tie(holder,issuer,.3);record(s,issuer,'honor');
      tally(s,issuer,true,honor);
      s.emit('credit',holder.id,s.rng()<.4?issuer.name+' honrou uma marca de '+holder.name+'.':'',paid);
    }else{
      s.acc.defaults++;
      observe(s,holder,issuer.id,false,1.5);grudge(holder,issuer.id,1);
      tally(s,issuer,false,honor);
      s.emit('betray',issuer.id,issuer.name+' não honrou uma marca de '+holder.name+'.',0);
    }
    if(typeof ReifyRegimes!=='undefined')ReifyRegimes.account(s,holder,'pessoa',issuer.id,g.b&&paid+EPS>=tok.value);
    if(typeof UnidadeConta!=='undefined')UnidadeConta.settled(s,tok,holder,g.b&&paid+EPS>=tok.value);
    if(typeof CartorioGarantias!=='undefined')CartorioGarantias.settled(s,tok,paid);
    return {honored:g.b&&paid>EPS,paid};
  }

  // ---------- Encontros ----------
  function encounter(s,a){
    if(typeof Combate!=='undefined'&&Combate.busy(s,a))return;
    if(s.frame<a.nextContact||s.frame<a.busyUntil)return;
    a.nextContact=s.frame+3+Math.floor(s.rng()*5);
    const market=(a.task?.kind==='market'&&dist(a,a.task.site)<85)||s.frame-(a.atMarket??-1e9)<.5*FPM;
    const reach=market?85:36;
    let best=reach,b=null;
    for(const o of s.agents){
      if(a===o||o.busyUntil>s.frame||(typeof Combate!=='undefined'&&Combate.busy(s,o)))continue;
      if((a.lastContact===o.id&&a.retryContact>s.frame)||(o.lastContact===a.id&&o.retryContact>s.frame))continue;
      if(abs(a.x-o.x)>best||abs(a.y-o.y)>best)continue;
      const d=dist(a,o);if(d>best)continue;
      if((a.dentro||o.dentro)&&Dentro.separados(a,o))continue;
      if(o.task?.kind==='sleep'&&a.task?.kind!=='sleep')continue;
      if(s.world.walk(a,o)(0).dist>reach+12)continue;
      b=o;best=d;
    }
    if(!b)return;
    a._socialFrame=b._socialFrame=s.frame;
    for(const [x,y] of [[a,b],[b,a]]){
      x.contactHistory??=new Map();
      const h=x.contactHistory.get(y.id)||{n:0,last:s.frame};
      h.n=h.n*Math.pow(.5,max(0,s.frame-h.last)/(8*FPM))+1;h.last=s.frame;x.contactHistory.set(y.id,h);
    }
    a.lastContact=b.id;b.lastContact=a.id;
    a.busyUntil=b.busyUntil=s.frame+24;
    a.retryContact=b.retryContact=s.frame+200;
    Lang.meet(s,a,b);
    if(typeof Relatos!=='undefined')Relatos.meet(s,a,b);
    if(typeof Moral!=='undefined')Moral.meet(s,a,b);
    if(typeof Custos!=='undefined'){Custos.conta(s,a,b);Custos.conta(s,b,a)}
    if(typeof Relig!=='undefined')Relig.meet(s,a,b);
    if(typeof Tecnicas!=='undefined')Tecnicas.meet(s,a,b);
    if(typeof Faixa!=='undefined')Faixa.meet(s,a,b);
    if(typeof Cabeca!=='undefined')Cabeca.meet(s,a,b);
    if(typeof Objetivos!=='undefined')Objetivos.meet(s,a,b);
    if(typeof Mira!=='undefined')Mira.meet(s,a,b);
    if(typeof Passos!=='undefined')Passos.meet(s,a,b);
    if(typeof LugarFim!=='undefined')LugarFim.meet(s,a,b);
    if(typeof Aparelhos!=='undefined')Aparelhos.meet(s,a,b);
    gossip(s,a,b);
    // Cultura circula em cada encontro, e mais entre quem se parece.
    Life.influence(s,a,b);Life.influence(s,b,a);
    if(!Life.canPact(a)||!Life.canPact(b))return;
    if(typeof Reparacao!=='undefined'&&(Reparacao.meet(s,a,b)||Reparacao.meet(s,b,a)))return;
    const boycotted=(x,y)=>{
      if(x.reprisals?.get(y.id)?.boycott>s.frame)return true;
      const pact= myClauses(s,x,'boycott').some(([,c])=>c.who===y.id||c.who==='outsiders'&&y.group!==x.group);
      // Espelho do boicote: onde vale o dever de aceitar acordos com quem trapaceou, a má fama sozinha não fecha a porta.
      if(!pact&&cheater(x,y.id)&&hasRule(s,'pardon',x)&&!(x.reprisals?.get(y.id)?.boycott>s.frame))return false;
      return pact||cheater(x,y.id)&&(hasRule(s,'boycott',x)||x.grudge.get(y.id)>1);
    };
    if(typeof Heredit!=='undefined'&&Heredit.refuses(s,a,b)){if((s.cfg.boycottMate??1)>0&&a.sex!==b.sex&&a.adult&&b.adult)mating(s,a,b);return}
    if(boycotted(a,b)||boycotted(b,a)){
      record(s,boycotted(a,b)?a:b,'boycott');s.acc.punish++;
      if(s.visualOn){const x=boycotted(a,b)?a:b,y=x===a?b:a;s.visual('ato',{tipo:'recusa',de:x.id,em:y.id,x0:x.x,y0:x.y,x1:y.x,y1:y.y})}
      if(s.rng()<.3)s.emit('punish',a.id,(boycotted(a,b)?a.name+' recusou negociar com '+b.name:b.name+' recusou negociar com '+a.name)+' por causa da má fama.',0,(a.x+b.x)/2,(a.y+b.y)/2);
      // A má fama fecha a negociação (troca, pacto), não a intimidade: se deitar ou não com quem se tem por trapaceiro é decidido
      // em mateUtility, que já desconta o trapaceiro. Sem isto, a má fama que só cresce corta cada vez mais encontros antes do
      // acasalamento (queda da reprodução com o tempo). cfg.boycottMate=0 volta ao antigo.
      if((s.cfg.boycottMate??1)>0&&a.sex!==b.sex&&a.adult&&b.adult){s.acc.boycottMate=(s.acc.boycottMate||0)+1;mating(s,a,b)}
      return;
    }
    // Negociar com quem se tem por trapaceiro, sem boicote nem represália, é o costume de que "pardon" nasce.
    for(const [x,y] of [[a,b],[b,a]])if(cheater(x,y.id)){
      const rp=rule(s,'pardon',x);if(rp)tally(s,x,true,rp);
      else if(s.rng()<.1)record(s,x,'pardon');
    }
    // Estranhamento: quem é pouco aberto evita quem tem costumes muito diferentes.
    const e=Life.estrangement(a,b);
    if(e>.3&&min(a.cul[5],b.cul[5])<.45&&s.rng()<e*(market ? 0.18 : 0.34)){
      s.acc.estrBoycott=(s.acc.estrBoycott||0)+1;
      if(s.rng()<.08)s.emit('punish',a.id,(a.cul[5]<b.cul[5]?a.name+' evitou '+b.name:b.name+' evitou '+a.name)+', que tem costumes estranhos.',0,(a.x+b.x)/2,(a.y+b.y)/2);
      return;
    }
    // BUSY_BARGAIN (SPEC #223.1): negociar prende os dois no lugar, sem produzir (a.wait faz a tick retornar). cfg.busyBargain=0 desliga; escala os frames.
    // Sinal de convívio na tela (efeitos.js, #672): só leitura, nada muda sem a tela.
    const sinal=tipo=>{if(s.visualOn)s.visual('ato',{tipo,de:a.id,em:b.id,x0:a.x,y0:a.y,x1:b.x,y1:b.y})};
    const hold=(n,kind='pactos')=>{if(kind!=='troca')sinal(typeof Lang!=='undefined'&&Lang.effective(s,a,b)<2?'confusa':'conversa');else sinal('troca');const k=s.cfg.busyBargain??1;if(!(k>0))return;const f=Math.round(n*k),wa=a.wait||0,wb=b.wait||0;a.wait=max(wa,f);b.wait=max(wb,f);const t=s.tot??={};t.busyFrames=(t.busyFrames||0)+2*f;t.busyEvents=(t.busyEvents||0)+1;if(typeof CustosPainel!=='undefined')CustosPainel.time(s,a,b,a.wait-wa,b.wait-wb,kind);if(typeof LivroTempo!=='undefined'){LivroTempo.fala(s,a,a.wait-wa,kind);LivroTempo.fala(s,b,b.wait-wb,kind)}};
    if(market){
      const traded=barter(s,a,b)||barter(s,b,a);if(traded){if(typeof traded==='object')sinal('troca'),CustosTroca.hold(s,a,b,traded.a===a.id?traded.fa:traded.fb,traded.a===a.id?traded.fb:traded.fa);else hold(typeof traded==='number'?traded:30,'troca');return}
      // Sem coincidência de desejos: ficaram conversando à toa (custo de busca).
      hold(6,'busca');const t=s.tot??={};t.busyMiss=(t.busyMiss||0)+1;
    }
    if(mating(s,a,b))return;
    if(typeof Polity!=='undefined'&&Polity.encounter(s,a,b))return;
    if(!market){const traded=barter(s,a,b)||barter(s,b,a);if(traded){if(typeof traded==='object')sinal('troca'),CustosTroca.hold(s,a,b,traded.a===a.id?traded.fa:traded.fb,traded.a===a.id?traded.fb:traded.fa);else hold(typeof traded==='number'?traded:30,'troca');return}}
    if(s.rng()<.4){let gp=proposeGroup(s,a,b);if(!gp&&!(typeof CustosTroca!=='undefined'&&CustosTroca.on(s)&&(a.ct4FailedAt===s.frame||b.ct4FailedAt===s.frame)))gp=proposeGroup(s,b,a);if(gp){hold(gp.ct4Treaty?.talk||30,typeof CustosPainel!=='undefined'?CustosPainel.pactKind(gp):'pactos');s.pacts.push(gp);startPact(s,gp,s.all[gp.a],s.all[gp.b]);s.emit('pact',a.id,'',0,(a.x+b.x)/2,(a.y+b.y)/2);return}if(typeof CustosTroca!=='undefined'&&CustosTroca.on(s)&&(a.ct4FailedAt===s.frame||b.ct4FailedAt===s.frame))return}
    const count=x=>s.pacts.filter(p=>(p.ga==null&&p.a===x.id)||(p.gb==null&&p.b===x.id)).length;
    // O mesmo par pode somar pactos de tipos diferentes (socorro e proteção, por exemplo), até três.
    const had=new Set(s.pacts.filter(p=>isIndividual(p)&&((p.a===a.id&&p.b===b.id)||(p.a===b.id&&p.b===a.id))).map(p=>p.kind));
    if(count(a)>=4||count(b)>=4||had.size>=3)return;
    s.falaPar=null;const p=propose(s,a,b,had),fala=typeof Custos!=='undefined'?Custos.gastou(s):0; // #646: as rodadas de fato usadas
    if(!p){if(fala)hold(fala);return}
    hold(fala||20,typeof CustosPainel!=='undefined'?CustosPainel.pactKind(p):'pactos');
    stipulate(s,p,a,b);
    s.pacts.push(p);
    startPact(s,p,a,b);
    if(typeof Regras!=='undefined')Regras.noteFormed(s,p,a,b);
    tie(a,b,p.kind==='union'||p.kind==='pledge'||p.kind==='custody'?.6:.15);
    s.emit('pact',a.id,(p.kind==='union'||p.kind==='pledge'||p.kind==='custody'?'União · ':'Pacto · ')+p.label,0,(a.x+b.x)/2,(a.y+b.y)/2);
  }

  // Os dois lados aceitam o prazo mais curto. O prejudicado escolhe a reação prevista.
  function stipulate(s,p,a,b){
    const horizon=(x,y)=>Math.round(14+14*rel(x,y)+12*familiarity(x,y,s.frame)+8*x.strategy.loyal);
    const reaction=x=>x.boldness>1.05?(x.threat>.2?'revide':'saque'):x.strategy.loyal>.5?'multa':'boicote';
    const legacy=max(Math.ceil(p.until-time(s)),min(horizon(a,b),horizon(b,a)));
    const term=p.ta.concat(p.tb).some(c=>c.once||c.verb==='lend')?p.until-time(s):Valor.segurancaOn(s)?max(1,Math.round(min(legacy,Valor.horizonte(s,a),Valor.horizonte(s,b)))):legacy;
    p.until=time(s)+term;
    p.review={term,next:s.frame+FPM,rounds:0,history:[],reaction:{a:reaction(a),b:reaction(b)},
      expected:{a:rel(b,a),b:rel(a,b)},a:{due:0,met:0},b:{due:0,met:0}};
    const va=s.econ.values(a),vb=s.econ.values(b);
    for(const [actor,peer,list,x,y] of [[a,b,p.ta,va,vb],[b,a,p.tb,vb,va]])
      for(const c of list)c.promisedValue=clamp(clauseValue(s,actor,peer,c,x,y)[1],.05,3);
    pactLabel(s,p);
  }
  function pactLabel(s,p){
    const r=p.review;
    p.label=['a','b'].map(side=>{
      const x=s.all[p[side]],list=side==='a'?p.ta:p.tb;
      return x.name+' '+list.map(c=>describe(s,c,x)).join(' e ')+' (em caso de quebra pelo outro, '+r.reaction[side]+')';
    }).join(' · ')+' · '+fmt(r.term)+' min, com saída por quebra da outra parte';
  }
  // Emenda (SPEC Reforma 2, R2-3; #528): pacto que vai bem pode ganhar UMA cláusula por lado na renovação, tirada do que o par proporia hoje, se os dois ganharem com o
  // conjunto e conseguirem dizê-lo. Um tratado longo nasce assim, de emendas, e não de um sorteio. Máximo de 3 cláusulas por lado; cfg.emendas=0 desliga.
  function amendPact(s,p,A,B){
    if(s.cfg.emendas===0||p.ta.length>=3&&p.tb.length>=3)return false;
    const serial=s.pactSerial,d=propose(s,A,B,new Set([p.kind]));
    if(d&&!d.misunderstood)s.pactSerial=serial; // só se olha o que seria proposto: não conta como pacto assinado
    if(!d||d.misunderstood||d.a!==A.id)return false;
    const key=c=>c.verb+'|'+(c.res||'')+'|'+(c.act||'');
    const extra=(mine,other)=>mine.length<3?other.find(c=>!c.once&&c.verb!=='lend'&&c.verb!=='build'&&!mine.some(x=>key(x)===key(c))):null;
    const na=extra(p.ta,d.ta),nb=extra(p.tb,d.tb);
    if(!na&&!nb)return false;
    const ta=na?[...p.ta,{...na}]:p.ta,tb=nb?[...p.tb,{...nb}]:p.tb;
    if(!Conduct.canEncode(s,A,B,{ta,tb}))return false;
    const va=s.econ.values(A),vb=s.econ.values(B);
    if(pactUtility(s,A,B,ta,tb,va,vb)<=pactUtility(s,A,B,p.ta,p.tb,va,vb)||pactUtility(s,B,A,tb,ta,vb,va)<=pactUtility(s,B,A,p.tb,p.ta,vb,va))return false;
    for(const [actor,peer,c,x,y] of [[A,B,na&&ta[ta.length-1],va,vb],[B,A,nb&&tb[tb.length-1],vb,va]])
      if(c)c.promisedValue=clamp(clauseValue(s,actor,peer,c,x,y)[1],.05,3);
    p.ta=ta;p.tb=tb;pactLabel(s,p);
    const T=s.tot??={};T.emendas=(T.emendas||0)+1;
    s.emit('pact',A.id,A.name+' e '+B.name+' acrescentaram uma cláusula ao pacto.',0);
    return true;
  }
  function reviewPact(s,p){
    const r=p.review,A=s.all[p.a],B=s.all[p.b];
    for(const {side,ok,weight} of r.history){
      const x=side==='a'?A:B,y=x===A?B:A;
      const h=y.experience.get(x.id)||{rate:.5,n:0};
      h.rate+=min(.5,.3*weight)*(Number(ok)-h.rate);h.n++;
      y.experience.set(x.id,h);
      if(typeof Custos!=='undefined')Custos.viu(s,y,x,p.kind,ok,weight);
      const results=y.designResults??=new Map();
      results.set(p.kind,.8*(results.get(p.kind)??.5)+.2*Number(ok));
      if(ok&&h.rate>.7){
        const norm=({aid:'pactAid',guard:'pactGuard',peace:'pactPeace',boycott:'pactBoycott',expedition:'pactRaid'})[p.kind];
        if(norm)record(s,y,norm);
      }
    }
    r.history.length=0;r.next=s.frame+FPM;
    const quality=side=>r[side].due?r[side].met/r[side].due:r.expected[side];
    const failed=['a','b'].find(side=>r[side].faults>=2&&quality(side)<.65*r.expected[side]);
    if(p.misses>=3||failed){
      const side=failed||p.unrepaired?.[0]?.side;
      if(side){
        const x=side==='a'?A:B,y=x===A?B:A,act=r.reaction[side==='a'?'b':'a'];
        const text=y.name+' encerrou o pacto com '+x.name+' por descumprimento. ';
        let effect='';
        if(act==='multa'){
          const paid=s.econ.use(x,'f',min(.5,max(0,avail(x,'f')-1)));
          y.stock.f+=paid;s.acc.flows.compensation+=paid;
          effect=paid>EPS?'Multa de '+fmt(paid)+' de frutas.':'Sem excedente para pagar a multa.';
        }else if(act==='revide'){grudge(y,x.id,1.6);effect='Decidiu buscar revide.'}
        else{
          y.reprisals.set(x.id,{[act==='saque'?'raid':'boycott']:s.frame+6*FPM});
          effect='Por seis minutos, '+(act==='saque'?'admite saquear o infrator.':'vai boicotar o infrator.');
        }
        s.emit('betray',y.id,text+effect,0);
        p.exempt=true;
      }
      return false;
    }
    const early=time(s)<p.until;
    const strained=side=>r[side].faults>0&&quality(side)<r.expected[side];
    // Pacto que vai bem (sem faltas, cumprido quase todo) persiste: renova-se sozinho, vira veterano e semeia o costume.
    if(typeof Regras!=='undefined'&&time(s)>=p.until&&r.rounds<8&&!p.ta.concat(p.tb).some(c=>c.once||['lend','build','exclusive'].includes(c.verb))&&Regras.thriving(s,p)&&(()=>{const va=s.econ.values(A),vb=s.econ.values(B);return pactUtility(s,A,B,p.ta,p.tb,va,vb)>0&&pactUtility(s,B,A,p.tb,p.ta,vb,va)>0})()){
      r.rounds++;p.until=time(s)+r.term*(1+.25*min(4,r.rounds));
      for(const side of ['a','b'])r[side]={due:0,met:0};
      Regras.veteran(s,p,A,B);amendPact(s,p,A,B);
      s.emit('pact',A.id,A.name+' e '+B.name+' renovaram o pacto de '+kindName(p.kind)+', que tem dado certo.',0);
      return true;
    }
    if(early&&(r.rounds||!['a','b'].some(strained)||dist(A,B)>160))return true;
    if(r.rounds>=2||p.ta.concat(p.tb).some(c=>c.once||['lend','build','exclusive'].includes(c.verb)))return early;
    const terms=[p.ta,p.tb].map(list=>list.map(c=>({...c})));
    let changed=false;
    for(const [i,side] of ['a','b'].entries()){
      if(quality(side)<r.expected[side])for(const c of terms[i]){
        if(c.frac>.05&&['give','share','aid','protect','deposit'].includes(c.verb)){c.frac*=.8;changed=true}
      }
    }
    const va=s.econ.values(A),vb=s.econ.values(B);
    if(!r.a.due&&!r.b.due&&!p.ta.concat(p.tb).some(c=>['not','peace','abstain','noburn'].includes(c.verb)))return false;
    if(early&&!changed)return true;
    if(pactUtility(s,A,B,terms[0],terms[1],va,vb)<=0||pactUtility(s,B,A,terms[1],terms[0],vb,va)<=0)return early;
    for(const [i,list] of [p.ta,p.tb].entries())list.forEach((c,j)=>{
      if(c.frac>0){c.promisedValue*=terms[i][j].frac/c.frac;c.frac=terms[i][j].frac}
    });
    r.rounds++;p.until=time(s)+r.term;
    for(const side of ['a','b']){r.expected[side]=.5*(quality(side)+r.expected[side]);r[side]={due:0,met:0}}
    pactLabel(s,p);
    s.emit('pact',A.id,A.name+' e '+B.name+(changed?' renegociaram':' renovaram')+' o pacto por '+r.term+' min.',0);
    return true;
  }
  // ---------- Cumprimento ----------
  function valuation(s,a,b,x,y,ruleObj){
    const cfg=s.cfg,strength=ruleObj?ruleObj.opinion:rel(a,b.id);
    const receipt=y?y.receipt:0;
    if(!x)return (me,peer)=>peer?receipt:0;
    const altruism=cfg.altruism*a.solidarity*(.25+.3*(x.need||0))*x.outlay;
    const commitment=ruleObj?.initial?1+.3*(strength-.4)+.16*(a.civicGroup===a.group?a.civic||0:0):1;
    const stake=cfg.pressure*(.18+.24*strength+.16*a.trust+.24*familiarity(a,b,s.frame))*(ruleObj?1.48*commitment:1)+.2*a.status+.05*(a.pactsCount||0);
    const punish=cfg.punishment*.25*(b.grudge?.size>0?1.2:1);
    const traits=a.strategy;
    const memory=a.experience?.get(b.id);
    const incentive=traits ? .4*(traits.loyal-traits.fraud)+.25*(traits.coop-.5)
      +(ruleObj?0:.5*traits.copy*((memory?.rate??.5)-.5)):0;
    const joint=.12+.3*strength,prefs=Comportamento.on(s)?Comportamento.prefs(a):a.behavior5D||{};
    const inGroup=1-.25*(prefs.parochialism||0)*(a.group>=0&&a.group===b.group?0:1);
    return (me,peer)=>{
      const ret=y?(peer?joint:-.12*(1-strength)):.07*strength;
      const own=(peer?receipt:0)+(me?ret+altruism+incentive-x.outlay:-(stake+punish*(1+.5*(prefs.strongReciprocity||0)))*(peer||!y?1:.64));
      const counterpart=peer?(y?.12-x.outlay:0):(me?-.12:0);
      const inequity=own<counterpart?(prefs.inequityAlpha||0)*(counterpart-own):(prefs.inequityBeta||0)*(own-counterpart);
      const adjusted=own-inequity,risk=prefs.riskAversion||0;
      return (Math.sign(adjusted)*Math.sqrt(Math.abs(adjusted))*risk+adjusted*(1-risk))*inGroup;
    };
  }
  function resolve(s,a,b,x,y,seq,ruleObj=null){
    const u=valuation(s,a,b,x,y,ruleObj),v=valuation(s,b,a,y,x,ruleObj);
    const m=Comportamento.adjustGame(s,a,b,[0,1,2,3].map(i=>[u(i<2,i%2===0),v(i%2===0,i<2)]));
    if(seq){
      const honors=m[0][0]+(.5-a.social.betray)*.3>=m[2][0];
      s.games.n++;s.games.seq++;
      const pure=[];for(let i=0;i<4;i++){const du=m[i][0]-m[i^2][0],dv=m[i][1]-m[i^1][1];if(du>=0&&dv>=0)pure.push(i)}
      const game={matrix:m,pure,mixed:false,p:+honors,q:1,choice:honors?0:2,a:honors,b:true,utility:m[honors?0:2],sequential:true,first:'B'};Comportamento.recordGame(s,a,b,game,true);return {game,honors};
    }
    const g=play(s,m);Comportamento.recordGame(s,a,b,g,false);
    return {game:g,honors:g.a};
  }
  // Para onde vai o que se entrega a um lado: à pessoa, ou ao fundo do grupo, ou à sua liderança.
  function recipient(s,p,side){
    const gid=side==='a'?p.ga:p.gb;
    if(gid!=null){const f=fundOfGroup(s,gid);if(f)return f}
    return repOf(s,p,side);
  }
  function coParent(s,a){
    for(const id of a.kids){
      const k=s.all[id];if(!k||k.dead||k.age>=8)continue;
      const other=s.all[k.mother===a.id?k.father:k.mother];
      if(other&&!other.dead&&other!==a)return other;
    }
    return null;
  }
  // A ajuda recebida deixa memória, sem gerar um saldo exigível.
  function aidRecipient(s,a,near,r){
    let best=null,score=-Infinity;
    for(const b of near){
      if(b.dead||cheater(a,b.id)||(r.scope!=null&&b.group!==r.scope)||(r.prev&&!Previdencia.vuln(s,b)))continue;
      if(typeof Doentes!=='undefined'&&Doentes.denied(s,a,b))continue;
      const stock=s.econ.foodOf(b.cave.stock)+s.econ.foodOf(b.stock);
      const elderNeed=Life.careNeed(s,b);
      if(stock>=1&&elderNeed<.65)continue;
      if(stock>=2)continue;
      const last=a.lastHelp.get(b.id);
      const recognition=last==null?0:Math.pow(.5,(s.frame-last)/(10*FPM));
      const priority=1-stock+clamp((60-b.energy)/60)+.4*elderNeed+.15*recognition;
      if(priority>score){best=b;score=priority}
    }
    return best;
  }
  // Uma reserva comum pode começar sem regra ou contrato de depósito.
  function offerFood(s,a,f,plan,parcels,add){
    const E=s.econ;
    if(!a.adult||!f?.built||a.energy<50)return;
    if(s.cfg.granaryAdvantage===0&&(!(s.cfg.altruism>0)||!(a.solidarity>0)))return;
    if(E.foodOf(a.production)<=EPS)return;
    const known=typeof Relatos!=='undefined'&&Relatos.on(s)?Relatos.stock(s,a,f):null;
    const room=Economy.FUND_CAP[f.level]-E.load(known||f.stock);
    if(room<=EPS||f.quota.cap<=0)return;
    let reserve=0,output=0,free=0;
    const available={};
    for(const k of E.FOOD){
      const shared=plan.shared[k]||0;
      const kept=max(0,a.cave.stock[k]+a.stock[k]-shared-(a.seedKeep?.[k]||0));
      reserve+=kept;
      if(E.unit(k)||a.production[k]<=EPS)continue;
      output+=a.production[k];
      const x=min(kept,a.production[k]-shared,a.stock[k]-shared);
      if(x>EPS){available[k]=x;free+=x}
    }
    for(const p of parcels.values()){
      if(p.to===f)return;
      if(p.src==='cave')for(const k of E.FOOD)reserve-=p.goods[k]||0;
    }
    // Descontar a refeição seguinte e a demanda de quem depende da casa.
    const surplus=reserve-(2+(typeof Pluvio!=='undefined'?Pluvio.dryRisk(s,a):0)+(typeof Marcador!=='undefined'?Marcador.winterRisk(s,a):0))*needOf(s,a)-max(0,80-a.energy)/40;
    if(min(free,surplus)<=EPS)return;
    const users=s.agents.filter(b=>b!==a&&b.fund===f.id&&b.cave!==a.cave);
    if(!users.length)return;
    const target=min(Economy.FUND_CAP[f.level],1+users.length*.6);
    const gap=target-(known?E.FOOD.reduce((v,k)=>v+(known[k]||0),0):E.foodOf(f.stock));
    if(gap<=EPS)return;
    let hungry=0,trust=0,contributors=0;
    for(const b of users){
      if(b.energy<60||E.foodOf(b.stock)+E.foodOf(b.cave.stock)<1)hungry++;
      trust+=rel(a,b.id);
      if(f.depositors.has(b.id))contributors++;
    }
    const access=f.quota.cap*(1-f.quota.min);
    const reciprocity=access*(.5*trust/users.length+.5*contributors/users.length);
    const need=.45*gap/target+.55*min(1,hungry/3);
    let preservation=0;
    if(s.cfg.granaryAdvantage!==0&&![...f.guards].some(g=>g!==a&&blocks(s,g,a,f))){
      const C=typeof Conselhos!=='undefined'?Conselhos.of(s,f):null;
      const recover=C&&C.regime!=='livre'?0:access*(trust/users.length);
      const base=1-Math.pow(1-clamp(s.cfg.spoilage,0,.99),1/FPM),home=Economy.storageKeep(s,a.cave),common=Economy.storageKeep(s,f);
      // Projeta a diferenca de sobrevivencia do estoque em oito minutos, ponderada pela chance de retirada.
      for(const [k,x] of Object.entries(available)){
        const rot=E.GOODS[k].rot||0;
        preservation+=x/free*max(0,Math.pow(1-base*rot*common,8*FPM)-Math.pow(1-base*rot*home,8*FPM))*recover;
      }
    }
    if((!(s.cfg.altruism>0)||!(a.solidarity>0))&&preservation<=0)return;
    const benefit=s.cfg.altruism*a.solidarity*need*(.4+.6*a.trust)+.35*reciprocity+preservation;
    const cost=.17+.00065*s.world.reach(a,f);
    if(benefit<=cost)return;
    const amount=min(free,surplus,room,gap,output*min(.3,.35*(benefit-cost)));
    if(amount<.05)return;
    for(const k in available)available[k]*=amount/free;
    add(f,available,{voluntary:true,output},'common');
  }
  function decide(s,a){
    const plan={parcels:[],guards:[],shared:{}};
    decay(s,a);
    for(const k of s.econ.KEYS){
      const n=a.production[k];if(!(n>1e-7))continue;
      a.generated[k]=(a.generated[k]||0)+n;a.minuteProd[k]=(a.minuteProd[k]||0)+n;if(typeof LivroTempo!=='undefined')LivroTempo.fez(s,a,k,n);
      a.lastOutput[k]={frame:s.frame,amount:n};
    }
    if(!Life.canPact(a)&&!a.adult){plan.parcels=[];return plan}
    const Va=s.econ.values(a);
    const parcels=new Map();
    const add=(to,goods,pledge,flow,src='stock')=>{
      const key=(to.kind==='fund'?'F':'a')+to.id+':'+flow+':'+src;
      if(!parcels.has(key))parcels.set(key,{to,goods:{},pledges:[],flow,src});
      const p=parcels.get(key);
      for(const [k,n] of Object.entries(goods)){p.goods[k]=(p.goods[k]||0)+n;if(src==='stock')plan.shared[k]=(plan.shared[k]||0)+n}
      p.pledges.push(pledge);
    };
    const shirk=typeof Regras!=='undefined'?Regras.payFactor(s,a):1;
    const fromProduction=(r,frac)=>{
      frac*=shirk;
      const g={};
      for(const k of goodsOf(r)){
        // Só add reserva produção, depois da decisão de cumprir.
        const left=max(0,a.production[k]-(plan.shared[k]||0));
        // Bens unitários: só se partilha a peça inteira.
        const n=s.econ.whole(k,min(left,a.production[k]*frac));
        if(n>1e-6)g[k]=n;
      }
      return g;
    };
    const total=g=>Object.values(g).reduce((v,x)=>v+x,0);
    const valueOf=(V,g)=>Object.entries(g).reduce((v,[k,n])=>v+(V[k]||0)*n,0);
    Estratos.obligation(s,a,fromProduction,add,plan);
    a.pactsCount=0;
    for(const p of s.pacts){
      const side=sideOf(p,a);if(!side)continue;
      a.pactsCount++;
      const oside=side==='a'?'b':'a';
      const partner=repOf(s,p,oside);if(!partner||partner===a||partner.dead)continue;
      const mine=side==='a'?p.ta:p.tb,theirs=side==='a'?p.tb:p.ta;
      const Vp=s.econ.values(partner);
      for(const c of mine){
        let job=null;
        if(c.verb==='give'){
          const g=fromProduction(c.res,c.frac);
          const to=c.to!=null?s.all[c.to]:recipient(s,p,oside);
          if(total(g)>1e-6&&to&&!to.dead)job={goods:g,to,flow:c.to!=null?'tribute':to.kind==='fund'?'common':p.kind==='guard'||p.kind==='lend'||p.kind==='vassal'?'rent':p.kind==='tribute'?'tribute':'gift'};
        }else if(c.verb==='share'){
          const lo=a.lastObj;
          if(lo&&covers(s,c,lo)){const g=fromProduction(c.res==='all'?'all':c.res,c.frac);const to=s.all[c.to]??partner;if(total(g)>1e-6&&!to.dead)job={goods:g,to,flow:'rent'}}
        }else if(c.verb==='deposit'){
          const f=s.world.funds[c.fund];
          const g=f?.built?fromProduction(c.res,c.frac):{};
          if(total(g)>1e-6)job={goods:g,to:f,flow:'common'};
        }else if(c.verb==='aid'){
          if(s.econ.foodOf(partner.cave.stock)+s.econ.foodOf(partner.stock)<1){
            const g={};for(const k of s.econ.FOOD){const n=a.cave.stock[k]*c.frac;if(n>1e-6)g[k]=n}
            if(total(g)>1e-6)job={goods:g,to:partner,flow:'gift',src:'cave',need:1};
          }
        }else if(c.verb==='care'){
          // Sustento: só quando o parceiro está grávido, amamentando ou criando filhos pequenos.
          if(needOf(s,partner)>1){
            const g=fromProduction('food',min(1,c.frac*(c.sus?Sustento.mult(s,partner):1)));
            const reserve=total(g)<=1e-6&&s.econ.foodOf(partner.cave.stock)+s.econ.foodOf(partner.stock)<1.5;
            if(reserve)for(const k of s.econ.FOOD){const n=a.cave.stock[k]*c.frac*.5;if(n>1e-6)g[k]=n}
            if(total(g)>1e-6)job={goods:g,to:partner,flow:'gift',need:1,src:reserve?'cave':'stock'};
          }
        }else if(c.verb==='protect'){
          const o=s.objects.get(c.obj);if(!o||o.dead)continue;
          job={guard:o,frac:c.frac,against:c.against||null};
        }else if(c.verb==='report'){
          gossip(s,a,partner,true);
          const pl={pact:p,side,clause:c,done:false};fulfill(s,a,pl,true);continue;
        }
        if(!job)continue;
        const outlay=job.guard?job.frac*a.capacity*.6*s.cfg.disutility:valueOf(Va,job.goods)*.7+(job.flow==='gift'&&typeof CustosTroca!=='undefined'?CustosTroca.giftCost(s,a,job.goods,Va,job.to):0);
        const back=theirs.reduce((v,t)=>v+clauseValue(s,partner,a,t,Vp,Va)[1],0)*(p.ga!=null||p.gb!=null?min(3,sideSize(s,p,oside)/max(1,sideSize(s,p,side))):1);
        const x={outlay,need:job.need||0},y=theirs.length?{receipt:back}:null;
        const seq=s.frame-p.last[oside]<2*FPM;
        const {game,honors}=resolve(s,a,partner,x,y,seq);
        p.game=side==='a'?game:orient(game);p.round=time(s);p.activeA=side==='a';p.activeB=side==='b';
        if(honors){
          const pl={pact:p,side,clause:c,done:false};
          if(job.guard)plan.guards.push({obj:job.guard,frac:job.frac,pledge:pl,against:job.against});
          else add(job.to,job.goods,pl,job.flow,job.src||'stock');
        }else{
          tally(s,a,false,null);const hid=typeof Acompanha!=='undefined'&&Acompanha.oculta(s,p,side,c,a,partner);
          if(!hid&&!p.misunderstood)observe(s,partner,a.id,false,1);
          s.acc.violations++;if(!hid)Polity.offense(s,a,partner,a);
          if(!hid)grudge(partner,a.id,.5);
          if(!hid&&!p.misses&&s.visualOn)s.visual('ato',{tipo:'rompido',de:a.id,em:partner.id,x0:a.x,y0:a.y,x1:a.x,y1:a.y});
          if(!p.misses)s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:a.id,text:a.name+' rompeu a promessa '+(isIndividual(p)?'a '+partner.name:'do acordo entre '+sideName(s,p,'a')+' e '+sideName(s,p,'b'))+'.'});
          if(!hid){settleClause(p,side,c,a.id,false);if(typeof Tecnicas!=='undefined')Tecnicas.aperto(s,repOf(s,p,side==='a'?'b':'a'),'calote')}
        }
      }
    }
    // Normas que valem para este agente (gerais, do seu grupo ou de grupos a que aderiu).
    const near=a.neighbors.slice(0,6).map(i=>s.all[i]).filter(b=>b&&!b.dead);
    const myFund=a.fund!=null?s.world.funds[a.fund]:null;
    const active=r=>{
      if(!applies(r,a))return false;
      if(r.when==='safe')return s.econ.foodOf(a.cave.stock)>=3;
      if(r.when==='need')return near.some(b=>(r.scope==null||b.group===r.scope)&&s.econ.foodOf(b.stock)+s.econ.foodOf(b.cave.stock)<1);
      if(r.when==='low'){
        const f=r.scope!=null?fundOfGroup(s,r.scope)||myFund:myFund;
        return f?.built&&s.econ.foodOf(f.stock)<3;
      }
      return true;
    };
    const rank=r=>(r.site!=null?6:r.scope===a.group?4:r.scope!=null?2:0)+(r.when&&r.when!=='always'?1:0);
    const applicable=new Map();
    for(const r of s.rules){
      if(!['aid','give','deposit','guard','tribute','rent','care'].includes(r.kind)||!active(r))continue;
      const key=r.kind+':'+r.res+(r.prev?':prev':''),prev=applicable.get(key);
      if(!prev||rank(r)>rank(prev))applicable.set(key,r);
    }
    for(const r of applicable.values()){
      let job=null;
      if(r.kind==='aid'){
        const needy=aidRecipient(s,a,near,r);
        if(needy){const g={};for(const k of s.econ.FOOD){const n=a.cave.stock[k]*r.frac;if(n>1e-6)g[k]=n}if(total(g)>1e-6)job={goods:g,to:needy,flow:'gift',src:'cave',need:1}}
      }else if(r.kind==='give'){
        const poor=near.filter(b=>!cheater(a,b.id)&&(r.scope==null||b.group===r.scope)).sort((x,y)=>s.econ.foodOf(x.cave.stock)-s.econ.foodOf(y.cave.stock))[0];
        const g=fromProduction(r.res,r.frac);if(poor&&total(g)>1e-6)job={goods:g,to:poor,flow:'gift'};
      }else if(r.kind==='deposit'){
        const f=r.scope!=null?fundOfGroup(s,r.scope)||myFund:myFund;
        if(f?.built){const g=fromProduction(r.res,r.frac);if(total(g)>1e-6)job={goods:g,to:f,flow:'common'}}
      }else if(r.kind==='guard'){
        const f=r.scope!=null?fundOfGroup(s,r.scope)||myFund:myFund;
        if(f?.built&&s.rng()<.5)job={guard:f,frac:r.frac,against:hasRule(s,'boycott',a)?'cheaters':r.scope!=null?'outsiders':null};
      }else if(r.kind==='tribute'){
        const leader=leaderOf(s,a);
        if(leader&&leader!==a){const g=fromProduction('all',r.frac);if(total(g)>1e-6)job={goods:g,to:leader,flow:'tribute'}}
      }else if(r.kind==='rent'){
        const lo=a.lastObj,own=lo&&owner(s,lo);
        if(own&&own.id!==a.id&&a.service?.patron!==own.id&&!myClauses(s,a,'share').some(([,c])=>covers(s,c,lo))){
          const g=fromProduction('all',r.frac);if(total(g)>1e-6)job={goods:g,to:s.all[own.id],flow:'rent'};
        }
      }else if(r.kind==='care'){
        const co=coParent(s,a);
        if(co&&(co.cave!==a.cave||co.sex==='f')&&needOf(s,co)>1){const g=fromProduction('food',r.frac);if(total(g)>1e-6)job={goods:g,to:co,flow:'gift',need:1}}
      }
      if(!job)continue;
      const b=job.to?.kind==='agent'?job.to:near[0]||a;
      const outlay=job.guard?job.frac*a.capacity*.6*s.cfg.disutility:valueOf(Va,job.goods)*.7+(job.flow==='gift'&&typeof CustosTroca!=='undefined'?CustosTroca.giftCost(s,a,job.goods,Va,job.to):0);
      const {game,honors}=resolve(s,a,b,{outlay,need:job.need||0},{receipt:.25},false,r);
      r.game=game;
      if(honors){
        const pl={rule:r,done:false,key:r.kind==='give'||r.kind==='deposit'?r.kind+':'+r.res:r.kind,frac:r.frac};
        if(job.guard)plan.guards.push({obj:job.guard,frac:job.frac,pledge:pl,against:job.against});
        else add(job.to,job.goods,pl,job.flow,job.src||'stock');
      }else{
        tally(s,a,false,r);s.acc.violations++;
        Polity.offense(s,a,job.to?.kind==='agent'?job.to:null,a);
      }
    }
    // Ajuda espontânea só com produção livre, após as obrigações.
    if(s.cfg.altruism>0&&s.econ.foodOf(a.cave.stock)>2&&s.econ.foodOf(a.production)>EPS){
      const peer=aidRecipient(s,a,near.filter(b=>b!==a&&b.cave!==a.cave),{});
      if(peer){
        const share=min(.45,.22*a.solidarity*s.cfg.altruism*(1+clamp((60-peer.energy)/60))*(typeof Regras!=='undefined'?Regras.generosity(s):1));
        const gift=fromProduction('food',share);
        if(total(gift)>EPS)add(peer,gift,{voluntary:true},'gift');
      }
    }
    if(a.entrada&&typeof Pertencer!=='undefined')Pertencer.oferta(s,a,plan,parcels,add); // OR-22: "traga sua parte"
    if(![...applicable.values()].some(r=>r.kind==='deposit')&&!myClauses(s,a,'deposit').length)
      if(typeof FundoVivido!=='undefined'&&FundoVivido.on(s))FundoVivido.oferta(s,a,myFund,plan,parcels,add);else offerFood(s,a,myFund,plan,parcels,add);
    plan.parcels=[...parcels.values()];
    disposition(s,a);
    return plan;
  }
  // Reparar a própria falta não quita a de outro membro ou outra obrigação.
  function settleClause(p,side,c,agentId,ok,weight=isIndividual(p)?1:.34){
    if(p.review){
      const r=p.review;
      const value=weight*(c.promisedValue||1);
      r[side].due+=value;
      if(ok)r[side].met+=value;
      else r[side].faults=(r[side].faults||0)+1;
      r.history.push({side,ok,weight});
    }
    if(ok&&weight>0)p._reifyKept=(p._reifyKept||0)+weight; // reify.js #571: cláusula cumprida conta como uso do pacto
    const debts=p.unrepaired??=[];
    const i=debts.findIndex(d=>d.side===side&&d.clause===c&&d.agentId===agentId);
    if(!ok){
      p.misses+=weight;
      if(i<0)debts.push({side,clause:c,agentId,amount:weight});
      else debts[i].amount+=weight;
    }else if(i>=0){
      const d=debts[i],paid=min(weight,d.amount);
      d.amount-=paid;p.misses=max(0,p.misses-paid);
      if(d.amount<EPS)debts.splice(i,1);
      if(p.misses<EPS)p.misses=0;
    }
  }
  function fulfill(s,a,pl,ok=true){
    if(!pl||pl.done||pl.voluntary)return;
    pl.done=true;
    if(pl.pact?.exempt)return;
    if(pl.service){
      if(ok&&pl.service.kind==='guarda paga')pl.service.guards=(pl.service.guards||0)+1;
      return;
    }
    tally(s,a,ok,pl.rule||null);
    if(pl.pact){
      const p=pl.pact,partner=repOf(s,p,pl.side==='a'?'b':'a');
      const hid=!ok&&typeof Acompanha!=='undefined'&&Acompanha.oculta(s,p,pl.side,pl.clause,a,partner);
      if(!hid){settleClause(p,pl.side,pl.clause,a.id,ok);if(!ok&&typeof Tecnicas!=='undefined')Tecnicas.aperto(s,partner,'calote')}
      if(ok){
        p.last[pl.side]=s.frame;
        if(partner){observe(s,partner,a.id,true,.8);tie(a,partner,isIndividual(p)?.2:.05)}
        const c=pl.clause;
        const key=c.verb==='give'?(c.to!=null||p.kind==='tribute'||p.kind==='vassal'?'tribute':'give:'+c.res):c.verb==='share'?'rent':c.verb==='deposit'?'deposit:'+c.res:
          c.verb==='protect'?(s.objects.get(c.obj)?.kind==='fund'?'guard':null):c.verb==='aid'?'aid':c.verb==='report'?'report':c.verb==='care'?'care':null;
        if(key)record(s,a,key,c.frac);
      }else if(partner&&!p.misunderstood&&!hid)observe(s,partner,a.id,false,1);
    }else if(ok&&pl.key)record(s,a,pl.key,pl.frac);
  }
  function delivered(s,a,p,n){
    if(n<=EPS)return;
    if(p.to.kind==='fund'){
      if(typeof CustosPainel!=='undefined')CustosPainel.flow(s,'partilha',a,p.to,n);
      const offer=p.pledges.find(pl=>pl.voluntary&&pl.output>0);
      if(offer){
        record(s,a,'deposit:food',n/offer.output);
        s.acc.voluntaryDeposits=(s.acc.voluntaryDeposits||0)+n;
      }
      return;
    }
    if(p.to.kind==='agent'){
      Estratos.receipt(s,a,p,n);
      if(p.pledges.some(pl=>pl.service))return;
      a.given+=n;tie(a,p.to,.1*n);observe(s,p.to,a.id,true,.3);
      if(p.flow==='gift'){
        if(typeof CustosPainel!=='undefined')CustosPainel.flow(s,CustosPainel.giftKind(p),a,p.to,n);
        a.generosity=(a.generosity||0)+n;
        if(typeof CustosTroca!=='undefined')CustosTroca.gift(s,a,p,n);
        if(typeof SacraCirculacao!=='undefined')SacraCirculacao.gift(s,a,p.to,n);
        if(p.pledges.some(pl=>(pl.rule?.kind||pl.clause?.verb)==='aid'))p.to.lastHelp.set(a.id,s.frame);
      }
    }
  }
  function leaderOf(s,a){
    if(a.group<0)return null;
    const g=G(s,a.group);
    return g?s.all[g.leader]:null;
  }

  // ---------- Ciclo ----------
  function update(s){
    if(s.reportReady){s.reportReady=false;s.games={n:0,mixed:0,seq:0,honored:0,due:0};s.cooperation=0}
    for(let i=s.pacts.length-1;i>=0;i--){
      const p=s.pacts[i];
      const gone=(p.ga!=null&&!G(s,p.ga))||(p.gb!=null&&!G(s,p.gb))||(p.ga==null&&s.all[p.a].dead)||(p.gb==null&&s.all[p.b].dead);
      const closed=p.kind==='cofound'&&p.ta[0]?.stage!=null&&!openStage(s,p.ta[0]);
      if(!gone&&!closed&&p.review&&(s.frame>=p.review.next||time(s)>=p.until||p.misses>=3)){
        if(!reviewPact(s,p))p.until=time(s);
      }
      if(!gone&&!closed&&p.misses<3&&time(s)<p.until)continue;
      const a=s.all[p.a],b=s.all[p.b];
      // Fala (#511): quem agiu achando que havia acordo sente-se deixado na mão; o outro estranha a cobrança. A mágoa dos dois pode chamar mediador.
      if(p.misunderstood&&!gone&&s.cfg.falaCusto!==0){const eu=p.believer===a.id?a:b,outro=eu===a?b:a;grudge(eu,outro.id,.6);grudge(outro,eu.id,.3);(s.tot??={}).malEntendidoDisputas=(s.tot.malEntendidoDisputas||0)+1}
      if(p.misses>=3){if(!p.misunderstood&&!p.exempt){observe(s,a,p.b,false,.5);observe(s,b,p.a,false,.5)}
        if(!isIndividual(p))s.events.push({tick:s.tick,frame:s.frame,type:'betray',agent:null,text:'O acordo de '+kindName(p.kind)+' entre '+sideName(s,p,'a')+' e '+sideName(s,p,'b')+' foi rompido.'})}
      a.retryContact=b.retryContact=s.frame+160;
      endPact(s,p);
      s.pacts.splice(i,1);
    }
    for(const a of s.agents)encounter(s,a);
    if(s.frame>=s.nextReview){diffuse(s);s.nextReview=s.frame+43}
    // Ao anoitecer: quem pactuou comparecer às oferendas e faltou é cobrado.
    const ph=Life.phase(s),prev=s.socialPhase??ph;s.socialPhase=ph;
    if(prev<.74&&ph>=.74){
      for(const p of s.pacts)for(const [side,list] of [['a',p.ta],['b',p.tb]])for(const c of list){
        if(c.verb!=='ritual')continue;
        const who=isIndividual(p)?[s.all[side==='a'?p.a:p.b]]:[];
        for(const x of who){if(!x||x.dead)continue;if(s.frame-x.lastRitual>.25*Life.DAY){p.misses+=.5;const os=side==='a'?'b':'a';if(binds(p,os)){const o=repOf(s,p,os);observe(s,o,x.id,false,.4)}}}
      }
      for(const r of s.rules)if(r.kind==='ritual')for(const x of s.agents)if(x.adult&&applies(r,x)&&s.frame-x.lastRitual>.25*Life.DAY)tally(s,x,false,r);
    }
  }
  const tally2=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  function minute(s,m){
    // Quem passa a noite no mesmo abrigo que o par escolhido se encontra ali (o resto da decisão é a de sempre).
    for(const a of s.agents){
      if(a.sleepWith==null||a.task?.kind!=='sleep')continue;
      const y=s.all[a.sleepWith];
      if(y&&!y.dead&&y.task?.kind==='sleep'&&y.task.site===a.task.site){s.acc.coSlept=(s.acc.coSlept||0)+1;mating(s,a,y)}
    }
    for(const a of s.agents){
      for(const k in a.rate)a.rate[k]=.7*a.rate[k]+.3*(a.minuteProd[k]||0);
      for(const k in a.minuteProd)if(!(k in a.rate))a.rate[k]=.3*a.minuteProd[k];
      a.minuteProd={};
      for(const [j,w] of a.ties){const x=w*.88;if(x<.02||s.all[j]?.dead)a.ties.delete(j);else a.ties.set(j,x)}
      for(const [j,w] of a.grudge){const x=w*.93;if(x<.05)a.grudge.delete(j);else a.grudge.set(j,x)}
      a.given*=.9;
    }
    if(s.tick%5===0)for(const a of s.agents)neighbors(s,a);
    // Altruísmo paroquial em crises (SPEC #226 §20.3): em guerra ou seca no grupo, quem tem muito cobre parte do déficit de quem tem pouco; o laço de gratidão sustenta a defesa comum. cfg.parochial=0 desliga.
    if(s.tick%5===0&&(s.cfg.parochial??1)>0){
      for(const g of s.groups||[]){
        if(g.members.length<4)continue;
        const mem=g.members.map(id=>s.all[id]).filter(x=>x&&!x.dead&&x.adult);if(mem.length<4)continue;
        const war=s.pol?.wars?.some(w=>!w.over&&(w.a===g.id||w.b===g.id));
        let gr=0;for(const x of mem)gr+=s.grow?s.grow(x):1;gr/=mem.length;
        if(!war&&gr>=.55)continue;
        const food=x=>s.econ.foodOf(x.stock)+s.econ.foodOf(x.cave.stock),hh=x=>max(1,x.household||1);
        const poor=mem.filter(x=>food(x)<1*hh(x)).sort((p,q)=>food(p)-food(q)).slice(0,3);
        const rich=mem.filter(x=>food(x)>4*hh(x)).sort((p,q)=>food(q)-food(p));
        for(let i=0;i<poor.length&&i<rich.length;i++){
          const v=poor[i],d=rich[i];
          const k=s.econ.FOOD.filter(z=>!s.econ.unit(z)).sort((p,q)=>d.stock[q]-d.stock[p])[0];if(!k)continue;
          const willingness=Comportamento.on(s)? .5+(Comportamento.prefs(d).parochialism??.5):1;
          const x=min(.6,.2*(food(d)-3*hh(d))*willingness,d.stock[k]);if(x<.1)continue;
          if(CavernaUso.on(s)&&dist(d,v)>65)continue;
          const paid=s.econ.use(d,k,x);v.stock[k]+=paid;if(paid<=0)continue;
          tie(v,d,.15);tie(d,v,.05);
          const t=s.tot??={};t.parochial=(t.parochial||0)+paid;t.parochialN=(t.parochialN||0)+1;
        }
      }
    }
    for(const [k,v] of s.feuds){const x=v*.95;if(x<.1)s.feuds.delete(k);else s.feuds.set(k,x)}
    for(const o of s.objects.values()){
      if(o.kind==='agent'||!o.claims||!o.claims.size)continue;
      for(const [k,v] of o.claims){const x=v*.92;if(x<.05||s.all[k]?.dead){o.claims.delete(k);s.all[k]?.claims.delete(o.uid)}else o.claims.set(k,x)}
      if(o.breached)o.breached*=.6;
    }
    // Memória finita (SPEC #223.2): dívida de pacto verbal (sem registro em tabuleta) se apaga 5%/min e some com a morte de qualquer das partes.
    // Pacto registrado (p.reg) guarda a dívida: é o contraste físico com a tabuleta. cfg.memoryDecay=0 desliga; valor escala a taxa.
    if((s.cfg.memoryDecay??1)>0){
      const k=.05*(s.cfg.memoryDecay??1);
      for(const p of s.pacts){
        if(!p.unrepaired?.length||p.reg||!isIndividual(p))continue;
        const gone=s.all[p.a]?.dead||s.all[p.b]?.dead;let lost=0;
        for(let i=p.unrepaired.length-1;i>=0;i--){
          const d=p.unrepaired[i],before=d.amount;
          d.amount=gone?0:d.amount*(1-k*(1-.5*ProvaEscrita.strength(s,p)));
          if(d.amount<.03)d.amount=0;
          lost+=before-d.amount;
          if(d.amount<EPS)p.unrepaired.splice(i,1);
        }
        if(lost>0){p.misses=max(0,p.misses-lost);if(p.misses<EPS)p.misses=0;tally2(s,'memForgot',lost)}
      }
    }
    for(const p of s.pacts)for(const [side,list] of [['a',p.ta],['b',p.tb]])for(const c of list){
      if(!binds(p,side))continue;
      if(c.verb==='abstain'){
        const who=s.all[side==='a'?p.a:p.b],obj=s.objects.get(c.obj);if(!obj||!isIndividual(p))continue;
        if(p.misses===0){record(s,who,'respect');obj.respect??=new Map();obj.respect.set(who.id,s.frame);tally(s,who,true,null)}
      }else if(c.verb==='exclusive'&&p.misses===0){record(s,s.all[side==='a'?p.a:p.b],'exclusive')}
      else if(c.verb==='peace'&&p.misses===0&&s.rng()<.3){
        // Issue #154: só pratica a paz quem teve oportunidade de atacar e se absteve no último minuto; sem oportunidade, desconhecido.
        if((s.cfg.peaceOpportunity??1)>0){
          const C=s.coord??={peaceOpp:0,peaceAbst:0,peaceBroke:0,peaceUnknown:0,peacePractice:0};
          if(!(s.frame-(p.peaceAbst?.[side]??-1e9)<=FPM)){C.peaceUnknown++;continue}
          C.peacePractice++;
        }
        const x=repOf(s,p,side);if(x)record(s,x,'peace')}
    }
    // Propriedade reconhecida.
    const N=s.agents.length;
    s.props.clear();
    let claimed=0;
    for(const o of s.objects.values()){
      if(o.kind==='agent'||!o.claims?.size||o.kind==='cave'||o.kind==='fund'||o.kind==='shore')continue;
      const own=owner(s,o);if(!own)continue;
      claimed++;
      let respect=0;
      if(o.respect)for(const [k,f] of o.respect){if(s.frame-f<20*FPM)respect++;else o.respect.delete(k)}
      const general=hasRule(s,'respect',s.all[own.id]);
      if((own.strength>=1&&respect>=max(2,Math.ceil(N*.05)))||(general&&own.strength>=1.3))s.props.set(o.uid,{owner:own.id,strength:own.strength,respect});
    }
    m.claimed=claimed;m.properties=s.props.size;
    const byOwner=new Map();
    for(const [uid,p] of s.props){if(!byOwner.has(p.owner))byOwner.set(p.owner,[]);byOwner.get(p.owner).push(s.objects.get(uid))}
    const old=new Set(s.rules.filter(r=>r.kind==='property').map(r=>r.owner));
    s.rules=s.rules.filter(r=>r.kind!=='property'||byOwner.has(r.owner));
    for(const [id,list] of byOwner){
      const count=k=>list.filter(o=>o.kind===k).length;
      const parts=[['tree','árvore','árvores'],['plot','terreno','terrenos'],['rock','jazida','jazidas'],['animal','animal','animais']]
        .map(([k,a,b])=>{const n=count(k);return n?n+' '+(n>1?b:a):''}).filter(Boolean).join(', ');
      const label='Reconhecido como de '+s.all[id].name+': '+parts;
      let r=s.rules.find(r=>r.kind==='property'&&r.owner===id);
      if(r)r.label=label;
      else{
        r={kind:'property',action:'property',owner:id,label,emergent:true,since:time(s),support:1,due:0,mass:0,opinion:1,scope:null};
        s.rules.push(r);
        if(!old.has(id))s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:id,text:'Nova norma · '+label});
      }
    }
    const maxGiven=max(.5,...s.agents.map(a=>a.given));
    for(const j of s.agents){
      let sum=0,n=0;
      for(const i of s.agents){if(i===j)continue;const r=i.rep.get(j.id);if(r&&r.g+r.b>.4){sum+=rel(i,j.id);n++}}
      const rep=n?sum/n:.5,known=min(1,n/(N*.25));
      j.status=(.5*(rep*known+.5*(1-known))+.5*(j.given/maxGiven))*(j.adult?1:.4);
      if(typeof Seda!=='undefined'&&s.cfg.seda!==0)j.status=min(1,j.status+Seda.prestige(s,j));
      if(typeof Velhice!=='undefined'&&s.cfg.velhice!==0)j.status=min(1,j.status+Velhice.recognition(s,j));
      j.fame=n;
    }
    funds(s);
    groups(s,m);
    m.groups=s.groups.length;m.grouped=s.groups.reduce((v,g)=>v+g.members.length,0)/max(1,N);
    const st=s.agents.map(a=>a.status).sort((x,y)=>x-y);
    let t=0,w=0;for(let i=0;i<st.length;i++){t+=st[i];w+=(2*i+1-st.length)*st[i]}
    m.statusGini=t>0?w/(st.length*t):0;
  }
  // Afiliação a fundos: quem deposita, ajudou a construir, se obrigou por pacto ou convive com quem usa.
  function funds(s){
    const W=s.world,built=W.funds.filter(f=>f.built);
    for(const f of W.funds){
      f.nearN=s.agents.filter(a=>a.adult&&dist(a.cave,f)<350).length;
      const sleepers=s.agents.filter(a=>a.task?.kind==='sleep'&&a.task.site===f).length;
      f.sleepersPrev=max((f.sleepersPrev||0)*.97,sleepers);
      f.attacks=(f.attacks||0)*.9;
      for(const [k,v] of f.builders){const x=v*.985;if(x<.05)f.builders.delete(k);else f.builders.set(k,x)}
    }
    const dep=new Map();
    for(const p of s.pacts)for(const [side,list] of [['a',p.ta],['b',p.tb]])for(const c of list)if((c.verb==='deposit'||c.verb==='build')&&c.fund!=null&&binds(p,side)){
      const ids=(side==='a'?p.ga:p.gb)!=null?(G(s,side==='a'?p.ga:p.gb)?.members||[]):[side==='a'?p.a:p.b];
      for(const id of ids){const k=id+':'+c.fund;dep.set(k,(dep.get(k)||0)+(c.verb==='deposit'?1.5:1))}
    }
    for(const a of s.agents){
      if(!built.length){a.fund=null;continue}
      let best=null,bv=.3;
      for(const f of built){
        let v=(f.depositors.get(a.id)||0)*.6+(f.builders.get(a.id)||0)*.3+.5/(1+dist(a.cave,f)/220)+(dep.get(a.id+':'+f.id)||0);
        if(a.group>=0&&(f.group===a.group||a.adopt.has(f.group)))v+=.6;
        if(v>bv){bv=v;best=f}
      }
      a.fund=best?best.id:null;
    }
    for(const f of W.funds){
      let best=-1,bv=0;const tl=new Map();
      for(const [id,v] of f.depositors){const g=s.all[id]?.group;if(g>=0)tl.set(g,(tl.get(g)||0)+v)}
      for(const [id,v] of f.builders){const g=s.all[id]?.group;if(g>=0)tl.set(g,(tl.get(g)||0)+.5*v)}
      for(const a of s.agents)if(a.fund===f.id&&a.group>=0)tl.set(a.group,(tl.get(a.group)||0)+.3);
      for(const [g,v] of tl)if(v>bv){bv=v;best=g}
      f.group=best;
      for(const [k,v] of f.depositors){const x=v*.9;if(x<.01)f.depositors.delete(k);else f.depositors.set(k,x)}
    }
  }
  // Grupos: propagação de rótulos sobre laços (enfraquecidos pelo estranhamento), pactos e adesões.
  const TRAIT_NAMES=['Povo das Conchas','Gente do Fogo','Os da Roda','Os Partilhadores','Os Leais','Os Abertos'];
  function nameFor(s,members,leader,taken){
    const L=members.map(id=>s.all[id]);
    const mean=Life.TRAITS.map((_,i)=>L.reduce((v,a)=>v+a.cul[i],0)/L.length);
    const pop=Life.TRAITS.map((_,i)=>s.agents.reduce((v,a)=>v+a.cul[i],0)/max(1,s.agents.length));
    let bi=0,bv=-1;for(let i=0;i<6;i++){const d=mean[i]-pop[i];if(d>bv){bv=d;bi=i}}
    let name=bv>.07?TRAIT_NAMES[bi]:'Bando de '+s.all[leader].name;
    if(taken.has(name)){
      let x=0,y=0;for(const a of L){x+=a.cave.x;y+=a.cave.y}x/=L.length;y/=L.length;
      const dir=abs(x-s.world.w/2)>abs(y-s.world.h/2)?(x<s.world.w/2?'do Oeste':'do Leste'):(y<s.world.h/2?'do Norte':'do Sul');
      name=name+' '+dir;
      if(taken.has(name))name='Bando de '+s.all[leader].name;
    }
    return name;
  }
  function groups(s,m){
    const ag=s.agents;
    const prev=new Map(s.groups.map(g=>[g.id,g]));
    const label=new Map();
    // Quem fez êxodo de um grupo (fissão, regras.js) não volta a ele por alguns minutos.
    const left=(a,gid)=>{const e=a.reg?.exodus;return !!e&&e.gid===gid&&e.until>time(s)};
    for(const a of ag){
      let keep=false;
      if(a.group>=0&&prev.has(a.group)&&!left(a,a.group)){
        let w=0;for(const id of prev.get(a.group).members)if(id!==a.id)w+=a.ties.get(id)||0;
        if(a.civicGroup===a.group)w+=.25*(a.civic||0);
        keep=w>=.45||a.adopt.has(a.group)||(!a.adult&&s.all[a.mother]?.group===a.group);
      }
      label.set(a.id,keep?'g'+a.group:'a'+a.id);
    }
    const order=ag.map(a=>a.id);
    for(let it=0;it<5;it++){
      for(let i=order.length-1;i>0;i--){const j=Math.floor(s.rng()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
      for(const id of order){
        const a=s.all[id],score=new Map();
        const addS=(l,v)=>{if(l!=null)score.set(l,(score.get(l)||0)+v)};
        for(const [j,w] of a.ties){
          const b=s.all[j];if(!b||b.dead||!label.has(j))continue;
          if(w<.2)continue;
          const k=(w+(b.ties.get(id)||0))*clamp(1.3-3*Life.estrangement(a,b),.05,1.3)*exp(-dist(a.cave,b.cave)/450);
          const lj=label.get(j);
          if(typeof lj==='string'&&lj[0]==='g'&&left(a,+lj.slice(1)))continue;
          addS(lj,k);
        }
        for(const p of s.pacts){
          if(!isIndividual(p))continue;
          const o=p.a===id?p.b:p.b===id?p.a:-1;if(o>=0&&label.has(o))addS(label.get(o),.6);
        }
        for(const g of a.adopt)if(!left(a,g))addS('g'+g,1.2);
        if(a.service&&label.has(a.service.patron))addS(label.get(a.service.patron),
          a.service.kind==='cativeiro'?2:a.service.kind==='servidão'?1:.35);
        if(a.group>=0&&a.civicGroup===a.group)addS('g'+a.group,.4*a.civic);
        if(!a.adult&&label.has(a.mother))addS(label.get(a.mother),3);
        addS(label.get(id),.3);
        let best=label.get(id),bv=.4;
        for(const [l,v] of score)if(v>bv){bv=v;best=l}
        label.set(id,best);
      }
    }
    const sets=new Map();
    for(const a of ag){const l=label.get(a.id);if(!sets.has(l))sets.set(l,[]);sets.get(l).push(a.id)}
    let list=[...sets.values()].filter(x=>x.length>=3);
    // Divisões: um rótulo cujos membros formam ilhas sem laços entre si vira mais de um grupo.
    const split=[];
    for(const set of list){
      const inSet=new Set(set),seen=new Set(),comps=[];
      for(const id of set){
        if(seen.has(id))continue;
        const comp=[],stack=[id];seen.add(id);
        while(stack.length){
          const x=stack.pop(),a=s.all[x];comp.push(x);
          const nb=[...a.ties.entries()].filter(([j,w])=>w>=.2&&inSet.has(j)).map(([j])=>j);
          if(a.mother!=null&&inSet.has(a.mother))nb.push(a.mother);
          for(const k of a.kids)if(inSet.has(k))nb.push(k);
          for(const j of nb)if(!seen.has(j)){seen.add(j);stack.push(j)}
        }
        comps.push(comp);
      }
      const big=comps.filter(c=>c.length>=3).sort((x,y)=>y.length-x.length);
      if(big.length<2){split.push(set);continue}
      const rest=comps.filter(c=>c.length<3).flat();
      big[0].push(...rest);
      split.push(...big);
    }
    list=split.sort((x,y)=>y.length-x.length);
    // Identidade: cada grupo novo herda o id do grupo antigo com que mais se sobrepõe.
    const pairs=[];
    list.forEach((set,i)=>{for(const g of prev.values()){const o=set.filter(x=>g.members.includes(x)).length;if(o>=2)pairs.push({i,id:g.id,o})}});
    pairs.sort((x,y)=>y.o-x.o);
    const gotId=new Map(),usedId=new Set();
    for(const p of pairs){if(gotId.has(p.i)||usedId.has(p.id))continue;if(p.o<max(2,.3*prev.get(p.id).members.length))continue;gotId.set(p.i,p.id);usedId.add(p.id)}
    const taken=new Set();
    const next=[];
    list.forEach((members,i)=>{
      const leader=members.reduce((b,id)=>s.all[id].status>s.all[b].status?id:b,members[0]);
      let id=gotId.get(i),g;
      if(id!=null){g={...prev.get(id),members,leader}}
      else{
        id=s.groupSerial++;
        g={id,members,leader,born:time(s),initial:false};
        g.name=nameFor(s,members,leader,new Set([...taken,...[...prev.values()].map(x=>x.name)]));
        s.groupNames[id]=g.name;
        // De onde veio? Divisão de um grupo existente ou união de soltos.
        const origin=new Map();for(const x of members){const og=s.all[x].group;if(og>=0)origin.set(og,(origin.get(og)||0)+1)}
        const [og,on]=[...origin.entries()].sort((p,q)=>q[1]-p[1])[0]||[-1,0];
        if(og>=0&&on>=members.length*.5&&usedId.has(og)){
          m.splits++;(s.groupCauses||(s.groupCauses={merge:0,split:0,morte:0,'dispersão':0,'laços perdidos':0})).split++;
          s.events.push({tick:s.tick,frame:s.frame,type:'group',agent:leader,text:'Parte de '+groupName(s,og)+' ('+members.length+' pessoas) se separou e formou '+g.name+'.'});
          for(const r of s.rules.filter(r=>r.scope===og))s.rules.push({...r,scope:id,since:time(s)});
        }else if(time(s)>1)s.events.push({tick:s.tick,frame:s.frame,type:'group',agent:leader,text:'Surgiu um novo grupo: '+g.name+' ('+members.length+' pessoas, em torno de '+s.all[leader].name+').'});
      }
      if(!g.initial&&!prev.has(g.id)&&typeof Subgrupos!=='undefined')Subgrupos.reborn(s,g);
      taken.add(g.name);next.push(g);
    });
    // Grupos que sumiram: fundidos em outro ou dissolvidos. Suas regras vão junto ou se perdem.
    for(const g of prev.values()){
      if(usedId.has(g.id))continue;
      const dest=new Map();
      for(const x of g.members){const l=next.find(n=>n.members.includes(x));if(l)dest.set(l.id,(dest.get(l.id)||0)+1)}
      const [did,dn]=[...dest.entries()].sort((p,q)=>q[1]-p[1])[0]||[null,0];
      if(did!=null&&dn>=g.members.length*.4){
        if(typeof Subgrupos!=='undefined')Subgrupos.merged(s,g,did);
        m.merges++;(s.groupCauses||(s.groupCauses={merge:0,split:0,morte:0,'dispersão':0,'laços perdidos':0})).merge++;
        const into=next.find(n=>n.id===did);
        s.events.push({tick:s.tick,frame:s.frame,type:'group',agent:into.leader,text:g.name+' se juntou a '+into.name+'.'});
        for(const r of s.rules)if(r.scope===g.id){if(s.rules.some(x=>x.scope===did&&x.kind===r.kind&&(x.res||'all')===(r.res||'all')))r.dead=true;else r.scope=did}
      }else{
        // Causa registrada: quantos já morreram, quantos foram para outro grupo e quantos ficaram sem grupo.
        let dead=0,moved=0,alone=0;for(const x of g.members){const p=s.all[x];if(!p||p.dead)dead++;else if(next.some(n=>n.members.includes(x)))moved++;else alone++}
        const why=dead>=g.members.length*.5?'morte':moved>=g.members.length*.5?'dispersão':'laços perdidos';
        const gc=s.groupCauses||(s.groupCauses={merge:0,split:0,morte:0,'dispersão':0,'laços perdidos':0});gc[why]=(gc[why]||0)+1;
        s.events.push({tick:s.tick,frame:s.frame,type:'group',agent:null,text:g.name+' se dissolveu ('+why+': '+dead+' mortos, '+moved+' em outros grupos, '+alone+' sem grupo).'});
        for(const r of s.rules)if(r.scope===g.id)r.dead=true;
      }
      for(const a of ag)a.adopt.delete(g.id);
    }
    s.rules=s.rules.filter(r=>!r.dead);
    s.groups=next;
    for(const a of ag)a.group=-1;
    for(const g of s.groups){
      for(const id of g.members)s.all[id].group=g.id;
      g.cul=Life.TRAITS.map((_,i)=>g.members.reduce((v,id)=>v+s.all[id].cul[i],0)/g.members.length);
      g.rules=s.rules.filter(r=>r.scope===g.id).length;
      g.fund=fundOfGroup(s,g.id)?.id??null;
      // Prática compartilhada: quem segue as mesmas regras de grupo se encontra e se reforça.
      if(g.rules&&g.members.length>1)for(const id of g.members){
        if(s.rng()<.5){const o=g.members[Math.floor(s.rng()*g.members.length)];if(o!==id)tie(s.all[id],s.all[o],.06*min(3,g.rules))}
      }
    }
    s.groupLog.push({t:s.tick,groups:s.groups.map(g=>({id:g.id,n:g.members.length}))});
    if(s.groupLog.length>240)s.groupLog.shift();
  }
  function measure(s,m){
    m.pactsByKind={};
    for(const p of s.pacts)if(!p.misunderstood)m.pactsByKind[p.kind]=(m.pactsByKind[p.kind]||0)+1;
    for(const [k,list] of Object.entries(s.prices)){
      const recent=list.filter(x=>s.frame-x.frame<10*FPM);
      if(recent.length>=2){
        const mean=recent.reduce((v,x)=>v+x.p,0)/recent.length;
        const sd=Math.sqrt(recent.reduce((v,x)=>v+(x.p-mean)**2,0)/recent.length);
        m.prices[k]={mean,cv:sd/max(1e-6,mean),n:recent.length};
      }
    }
    const cvs=Object.values(m.prices).map(x=>x.cv);
    m.priceCV=cvs.length?cvs.reduce((v,x)=>v+x,0)/cvs.length:null;
    m.statusTop=s.agents.slice().sort((a,b)=>b.status-a.status).slice(0,3).map(a=>a.id);
    // Reprodução: quem promete exclusividade, quem é vigiado, e a assimetria entre mulheres e homens.
    let exF=0,exM=0,gF=0,gM=0,unions=0,gp=0;
    const ctrlF=new Set(),ctrlM=new Set();
    for(const p of s.pacts){
      if(p.misunderstood)continue;
      if(!isIndividual(p)){gp++;continue}
      const A=s.all[p.a],B=s.all[p.b];
      const eA=p.ta.some(c=>c.verb==='exclusive'),eB=p.tb.some(c=>c.verb==='exclusive');
      if(eA||eB)unions++;
      if(eA)(A.sex==='f'?exF++:exM++);if(eB)(B.sex==='f'?exF++:exM++);
      if(eA&&!eB)(A.sex==='f'?ctrlF:ctrlM).add(A.id);
      if(eB&&!eA)(B.sex==='f'?ctrlF:ctrlM).add(B.id);
      for(const c of [...p.ta,...p.tb])if(c.verb==='protect'){const t=s.objects.get(c.obj);if(t?.kind==='agent'){if(t.sex==='f'){gF++;ctrlF.add(t.id)}else{gM++;ctrlM.add(t.id)}}}
    }
    const women=s.agents.filter(a=>a.adult&&a.sex==='f').length,men=s.agents.filter(a=>a.adult&&a.sex==='m').length;
    m.unions=unions;m.exclusiveF=exF;m.exclusiveM=exM;m.guardedF=gF;m.guardedM=gM;m.groupPacts=gp;
    m.patriarchy=(exF-exM+gF-gM)/max(1,exF+exM+gF+gM);
    m.control=ctrlF.size/max(1,women);m.controlM=ctrlM.size/max(1,men);
    const endo=s.rules.filter(r=>r.kind==='endogamy').length,excl=s.rules.filter(r=>r.kind==='exclusive').length;
    m.reproRules=endo+excl;
    m.groupList=s.groups.map(g=>({id:g.id,name:g.name,n:g.members.length,leader:g.leader,rules:g.rules||0,fund:g.fund,initial:g.initial,born:g.born,cul:g.cul}));
  }
  function report(s){s.reportReady=true}
  // Quantos parceiros de brigada de a têm abrigo a menos de 300 px do fogo (economy.js valoriza apagar por eles).
  function brigade(s,a,fire){
    if(s.cfg.firePacts===0||!fire)return 0;let n=0;
    for(const p of s.pacts){
      if(!isIndividual(p)||(p.a!==a.id&&p.b!==a.id))continue;
      if(![...p.ta,...p.tb].some(c=>c.verb==='brigade'))continue;
      const o=s.all[p.a===a.id?p.b:p.a];if(o&&!o.dead&&dist(o.cave,fire)<300)n++;
    }
    return n;
  }
  return {usedFund,use,ask,familiarity,brigade,fundQuota,binds,init,join,update,decide,fulfill,allow,put,take,ratio,solve,access,used,claim,blocked,raidCost,raided,peaceOpportunity,redeem,delivered,role,
    minute,measure,report,rel,cheater,owner,describe,RULES,applies,bound,sideOf,repOf,sideName,groupName,ruleText,settleClause,rite:(s,t,ps)=>{Estratos.rite(s,t,ps);if(typeof Relig!=='undefined')Relig.rite(s,t,ps)},
    attackRate,designs,groupDesigns,endPact,gatherSite,ritualPull,ritual,buildProject,contributed,founded,sleepSite,nightWatch,carer,arsonTarget,arsonCost,arson,extinguished,
    exclusivePartner,mateUtility,mating,needOf,kindName,isIndividual,tie,observe,grudge,record,register,rule,hasRule,G,key2,imposePact,C,leaderOf,witnesses,vote,tally};
})();
