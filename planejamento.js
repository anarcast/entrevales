/* Planejamento: zonas indicativas, planejadores, estradas planejadas e monumentos.
   Nada aqui é posse nem obrigação: uma zona é só uma indicação ("aqui moradia, ali comércio") desenhada por alguém,
   em nome próprio ou de um grupo. O que a faz valer é a adesão de quem decide:
     1. onde há muito movimento de um tipo (dormir, comerciar, ritual, ofício, lavoura) fora de qualquer zona desse
        tipo, quem tem disciplina (traço genético `discipline`) pode desenhar uma zona; quem já planejou aprende
        (habilidade sobe com a prática e com a adesão que as zonas ganham);
     2. cada planejador usa uma «semente» (escala do raio e inclinação); as sementes cujas zonas deram certo
        (adesão alta) são copiadas, as ruins somem;
     3. quem decide dá um empurrão às opções feitas dentro da zona do tipo certo e um desconto às feitas fora dela,
        proporcional à disciplina, ao grupo e ao desejo de seguir; quem tem pouca disciplina ou reivindica muito recusa;
     4. o líder de um grupo pode nomear um planejador regional (zonas maiores, mais confiança);
     5. planejadores traçam estradas entre zonas; calçar na linha da estrada vale mais;
     6. grupos erguem monumentos (estátua para alguém notável, ou pirâmide de tamanho variável) com pedra e trabalho;
        eles reforçam a identificação com o grupo e o prestígio de quem é homenageado.
   cfg.planning=0 desliga. Contadores em s.tot.plan*. */
const Planning = (() => {
  'use strict';
  const {min,max,abs,floor,hypot,exp,sqrt}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  const KINDS=new Set(['plan','monument']);
  const USES={moradia:140,comércio:90,ritual:100,oficina:100,lavoura:170};
  const COLOR={moradia:'#f0a23b',comércio:'#3b7dd8',ritual:'#c4508f',oficina:'#8a8f9c',lavoura:'#6ab04c'};
  // Atividade (tipo de tarefa) -> tipo de zona.
  const USEOF={market:'comércio',redeem:'comércio',ritual:'ritual',flagrite:'ritual',feast:'ritual',attend:'ritual',burnoffer:'ritual',
    craft:'oficina',process:'oficina',tinker:'oficina',install:'oficina',plant:'lavoura',harvest:'lavoura',fertilize:'lavoura',
    sleep:'moradia',upgrade:'moradia',settle:'moradia',migrate:'moradia'};
  const G=(s,id)=>id==null||id<0?null:s.groups.find(g=>g.id===id)||null;
  const T=s=>s.tot??={};
  const tally=(s,k,n=1)=>{const t=T(s);t[k]=(t[k]||0)+n};
  function P(s){
    return s.pl??={heat:Object.fromEntries(Object.keys(USES).map(u=>[u,new Map()])),hot:[],zones:[],roads:[],monuments:[],serial:0,
      seeds:[{rs:.7,score:.5,n:0},{rs:1,score:.5,n:0},{rs:1.4,score:.5,n:0}],stats:{in:0,out:0}};
  }
  const live=s=>P(s).zones.filter(z=>!z.dead);
  function init(s){P(s);s.zones=P(s).zones;s.monuments=P(s).monuments}
  const skillOf=a=>1-exp(-((a.plan?.n)||0)/5);
  const disc=a=>a.strategy?.discipline??.5;
  // Quanto esta pessoa segue uma indicação dessa zona (0 a 1). Abaixo de .35 ela recusa.
  function follow(a,z){
    const mine=z.group!=null&&z.group===a.group;
    return clamp(.15+.75*(disc(a)-.15)+(mine?.25:0)+.1*(a.strategy?.loyal??.5)-(z.group!=null&&!mine?.3*(a.strategy?.claim??.5):0));
  }
  const covers=(z,o)=>hypot(o.x-z.x,o.y-z.y)<z.r;
  // ---------- Opções ----------
  function options(s,a,ctx){
    if(s.cfg.planning===0||!a.adult||a.pregnant)return;
    const p=P(s);
    if(s.frame<(a.planAt||0))return;
    a.planAt=s.frame+floor(FPM*(1+2*s.rng()));
    const g=a.group>=0?G(s,a.group):null,isPlanner=(!!g&&g.planner===a.id)||a.mayorOf!=null||a.deputyOf!=null;
    const d=disc(a),sk=skillOf(a);
    // 1. Desenhar uma zona onde há movimento sem zona. Planejadores nomeados planejam mais; quem tem disciplina também.
    if(live(s).length<4+floor(s.agents.length/7)){
      const cnt=u=>live(s).filter(z=>z.use===u).length,capU=2+floor(s.agents.length/14);
      let best=null,bv=-9;
      for(const h of p.hot){
        const dd=dist(a,h);if(dd>(isPlanner?1200:700)||cnt(h.use)>=capU)continue;
        const v=.55+1.6*(d-.4)+.7*(isPlanner?1:0)+.5*min(1,h.w/10)+.4*sk+.1*(a.status||0)-ctx.work(.25)-.55*ctx.travel(h);
        if(v>bv){bv=v;best=h}
      }
      if(best)ctx.consider({kind:'plan',site:{x:best.x,y:best.y,kind:'spot',uid:'spotP'},use:best.use,planner:isPlanner,t:.25},bv);
    }
    // 2. Monumento: grupos com identidade forte e pedra; ou quem tem prestígio para homenagear alguém.
    const stone=(a.stock.s||0)+(a.cave.stock.s||0);
    if(stone>=1&&(g||(a.status||0)>.6)&&dist(a,a.cave)<900){
      const ms=p.monuments.filter(m=>!m.built&&(g?m.group===g.id:m.by===a.id));
      let site=ms.length?ms[0]:null,kind='monument';
      if(!site&&p.monuments.filter(m=>g?m.group===g.id:m.by===a.id).length<(g?2:1)+floor((g?.members.length||0)/12)){
        // O lugar: o centro de uma zona ritual do grupo, a bandeira, ou perto do próprio abrigo.
        const z=live(s).find(z=>z.use==='ritual'&&(g?z.group===g.id:z.by===a.id));
        const f=g&&s.flags?.find(f=>!f.dead&&f.group===g.id);
        const at=z||f||a.cave;site={x:at.x+(s.rng()-.5)*50,y:at.y+(s.rng()-.5)*40,kind:'spot',uid:'spotM',fresh:true};
      }
      if(site){
        const v=.6+.9*(g?(a.ident||0):0)+.5*a.cul[2]+.6*(a.status||0)+.12*min(1,stone/4)-ctx.work(.4)-.5*ctx.travel(site)-.2*(ctx.V.s||.3)-.05*P(s).monuments.length;
        ctx.consider({kind:'monument',site,t:.4},v);
      }
    }
  }
  // ---------- Execução ----------
  function pickSeed(s){
    const sd=P(s).seeds;let tot=0;const w=sd.map(x=>{const v=exp(3*x.score);tot+=v;return v});
    let q=s.rng()*tot,i=0;for(;i<sd.length-1;i++){q-=w[i];if(q<=0)break}
    return sd[i];
  }
  function finish(s,a,t){
    const p=P(s),E=s.econ,g=a.group>=0?G(s,a.group):null;
    if(t.kind==='plan'){
      const use=t.use;
      if(p.zones.some(z=>!z.dead&&z.use===use&&hypot(z.x-t.site.x,z.y-t.site.y)<z.r*.9))return 0;
      let seed=pickSeed(s);
      // Mutação: às vezes o planejador experimenta uma variação da melhor semente.
      if(s.rng()<.3&&p.seeds.length<14){seed={rs:clamp(seed.rs*(.8+.4*s.rng()),.45,2),score:.5,n:0};p.seeds.push(seed)}
      const sk=skillOf(a),bonus=t.planner?1.35:1;
      const z={id:p.serial++,uid:'Z'+p.serial,kind:'zone',x:Math.round(t.site.x),y:Math.round(t.site.y),use,r:Math.round(USES[use]*seed.rs*bonus),
        by:a.id,group:g&&(a.ident||0)>.3?g.id:null,planner:!!t.planner,q:clamp(.3+.5*sk+.2*s.rng()),born:s.frame,seed,inN:0,outN:0,adh:.5};
      s.register(z);p.zones.push(z);
      a.plan??={n:0,sc:0};a.plan.n++;
      tally(s,'planZones');tally(s,'planZone_'+use);if(z.group!=null)tally(s,'planGroupZones');
      s.emit('build',a.id,a.name+' indicou uma zona de '+use+(z.group!=null?' em nome de '+g.name:' (por conta própria)')+'.',1,z.x,z.y);
      a.detail='Desenhou uma zona de '+use+'.';
      return 1;
    }
    if(t.kind==='monument'){
      let m=t.site.kind==='monument'?t.site:null;
      if((a.stock.s||0)+(a.cave.stock.s||0)<1)return 0;
      if(!m&&s.world.bank(t.site.x,t.site.y)<30)return 0; // monumento novo não vai sobre a água (#209)
      if(!m){
        const size=1+floor(s.rng()*(g?3:2))+(g&&g.members.length>12?1:0);
        // Quem é homenageado: o líder ou o mais prestigiado do grupo; sozinho, a própria pessoa não se homenageia: escolhe alguém de prestígio.
        const pool=(g?g.members.map(i=>s.all[i]):s.agents).filter(x=>x&&!x.dead&&x.adult);
        const hon=pool.reduce((b,x)=>(x.status||0)>(b?.status||0)?x:b,null)||a;
        m={id:p.serial++,uid:'M'+p.serial,kind:'monument',x:Math.round(t.site.x),y:Math.round(t.site.y),size,type:size>=3?'pirâmide':'estátua',
          prog:0,need:3*size*size,built:false,group:g?.id??null,by:a.id,honoree:hon.id,honName:hon.name,born:s.frame,builders:new Map()};
        s.register(m);p.monuments.push(m);
      }
      const x=E.use(a,'s',1);s.acc.input.s+=x;
      m.prog+=x;m.builders.set(a.id,(m.builders.get(a.id)||0)+x);
      if(g)a.ident=min(1,(a.ident||0)+.01);
      a.detail='Trabalhou num monumento ('+Math.round(100*m.prog/m.need)+'%).';
      if(m.prog>=m.need&&!m.built){
        m.built=true;m.done=s.frame;tally(s,'planMonuments');tally(s,'planMonumentSize',m.size);
        s.emit('build',a.id,'Ficou pronto '+(m.type==='pirâmide'?'uma pirâmide':'uma estátua')+' de tamanho '+m.size+', em honra de '+m.honName+'.',1,m.x,m.y);
      }
      return x;
    }
    return 0;
  }
  function label(s,a,t){
    return t.kind==='plan'?['Indicando uma zona de '+t.use,'build']:['Erguendo um monumento','build'];
  }
  // ---------- Ajuste das opções: seguir ou recusar as indicações ----------
  function adjust(s,a,o){
    const p=s.pl;if(!p||!p.zones.length||s.cfg.planning===0)return 0;
    const site=o.site;if(!site||site.x==null)return 0;
    if(o.kind==='pave'){
      let best=0;
      for(const r of p.roads){if(r.dead)continue;const f=follow(a,r);if(f<.35)continue;
        const A=r.a,B=r.b,dx=B.x-A.x,dy=B.y-A.y,L2=dx*dx+dy*dy||1,t=clamp(((site.x-A.x)*dx+(site.y-A.y)*dy)/L2);
        if(hypot(A.x+dx*t-site.x,A.y+dy*t-site.y)<34)best=max(best,.4*r.q*f)}
      return best;
    }
    const use=USEOF[o.kind];if(!use)return 0;
    let inside=0,near=false;
    for(const z of p.zones){
      if(z.dead||z.use!==use)continue;
      const f=follow(a,z);if(f<.35)continue;
      if(covers(z,site))inside=max(inside,.45*z.q*f);
      else if(hypot(site.x-z.x,site.y-z.y)<z.r+500)near=max(near,.2*z.q*f);
    }
    return inside>0?inside:-near;
  }
  // ---------- Por minuto ----------
  function minute(s,acc){const m=Math.floor(s.frame/FPM);
    if(s.cfg.planning===0)return;
    const p=P(s);
    s.zones=p.zones;s.monuments=p.monuments;
    for(const u in p.heat)for(const [k,c] of p.heat[u]){c.w*=.93;if(c.w<.15)p.heat[u].delete(k)}
    // Movimento: onde cada coisa acontece e se acontece dentro de uma zona do seu tipo.
    for(const a of s.agents){
      if(!a.adult||!a.task)continue;
      const use=USEOF[a.task.kind];if(!use)continue;
      const k=floor(a.x/100)+','+floor(a.y/100),h=p.heat[use];
      let c=h.get(k);if(!c){c={x:a.x,y:a.y,w:0};h.set(k,c)}
      c.x=(c.x*c.w+a.x)/(c.w+1);c.y=(c.y*c.w+a.y)/(c.w+1);c.w+=use==='moradia'?.35:1;
      let inz=null,any=false;
      for(const z of p.zones){if(z.dead||z.use!==use)continue;any=true;if(covers(z,a)){inz=z;break}}
      if(inz){inz.inN++;p.stats.in++}else if(any){p.stats.out++;for(const z of p.zones)if(!z.dead&&z.use===use&&hypot(a.x-z.x,a.y-z.y)<z.r+500)z.outN++}
    }
    // Pontos quentes sem zona do seu tipo.
    p.hot=[];
    for(const u in p.heat)for(const c of p.heat[u].values()){
      if(c.w<2.5)continue;
      if(p.zones.some(z=>!z.dead&&z.use===u&&hypot(z.x-c.x,z.y-c.y)<z.r*1.1))continue;
      p.hot.push({use:u,x:c.x,y:c.y,w:c.w});
    }
    p.hot.sort((x,y)=>y.w-x.w);p.hot.length=min(p.hot.length,12);
    // Avaliação das zonas e das sementes; zonas que ninguém segue caem.
    if(m%4===0){
      for(const z of p.zones){
        if(z.dead)continue;
        const tot=z.inN+z.outN;
        if(tot>=3)z.adh=.6*z.adh+.4*(z.inN/tot);
        z.inN*=.5;z.outN*=.5;
        const age=(s.frame-z.born)/FPM;
        const sc=z.adh*z.q;
        z.seed.score=.85*z.seed.score+.15*sc;z.seed.n++;
        const pl=s.all[z.by];
        if(pl&&!pl.dead){pl.plan??={n:0,sc:0};pl.plan.sc=.8*pl.plan.sc+.2*z.adh;if(z.adh>.55&&tot>=3)pl.plan.n+=.25}
        if(age>14&&z.adh<.12){z.dead=true;tally(s,'planZonesDropped');s.objects.delete(z.uid)}
      }
      const sd=p.seeds;if(sd.length>10){sd.sort((x,y)=>y.score-x.score);while(sd.length>8)sd.pop()}
    }
    // Planejador regional: o líder escolhe quem tem mais disciplina e prática (ou ele mesmo).
    if(m%3===0)for(const g of s.groups){
      const lead=s.all[g.leader];
      const cur=g.planner!=null?s.all[g.planner]:null;
      if(cur&&(cur.dead||cur.group!==g.id))g.planner=null;
      if(g.planner==null&&lead&&!lead.dead&&g.members.length>=5&&(g.members.length>=8||live(s).some(z=>z.group===g.id))){
        let best=null,bv=-1;
        for(const id of g.members){const x=s.all[id];if(!x||x.dead||!x.adult)continue;const v=disc(x)*(.6+skillOf(x))+.1*(id===g.leader?1:0);if(v>bv){bv=v;best=x}}
        if(best&&bv>.55){g.planner=best.id;tally(s,'planAppointed');s.emit('rule',best.id,g.name+' nomeou '+best.name+' planejador regional.',1,best.x,best.y)}
      }
    }
    // Estradas: planejadores ligam zonas de tipos diferentes.
    if(m%3===1&&p.roads.length<p.zones.length){
      const zs=live(s).filter(z=>z.planner||z.group!=null);
      if(zs.length>=2){
        const z1=zs[floor(s.rng()*zs.length)];
        let z2=null,bd=1e9;for(const z of zs)if(z!==z1&&z.use!==z1.use&&!p.roads.some(r=>!r.dead&&((r.a===z1&&r.b===z)||(r.a===z&&r.b===z1)))){const d=dist(z,z1);if(d<bd&&d<900){bd=d;z2=z}}
        if(z2){p.roads.push({a:z1,b:z2,q:(z1.q+z2.q)/2,group:z1.group??z2.group,by:z1.by});tally(s,'planRoads')}
      }
    }
    // Monumentos concluídos reforçam o grupo e o homenageado.
    for(const mo of p.monuments){
      if(!mo.built)continue;
      const hon=s.all[mo.honoree];if(hon&&!hon.dead)hon.status=min(1,(hon.status||0)+.0015*mo.size);
      for(const a of s.agents){
        if(a.group<0||a.group!==mo.group||dist(a,mo)>420)continue;
        a.ident=min(1,(a.ident||0)+.0025*mo.size);
      }
    }
  }
  function summary(s){
    const p=P(s),z=live(s),t=T(s);
    return {zonas:z.length,porTipo:Object.keys(USES).map(u=>u+':'+z.filter(x=>x.use===u).length).join(' '),
      adesao:+(p.stats.in/max(1,p.stats.in+p.stats.out)).toFixed(2),planejadores:s.groups.filter(g=>g.planner!=null).length,
      estradas:p.roads.length,sementes:p.seeds.map(x=>x.rs.toFixed(2)+'/'+x.score.toFixed(2)).join(' '),
      monumentos:p.monuments.filter(m=>m.built).length+'/'+p.monuments.length,caidas:t.planZonesDropped||0};
  }
  return {KINDS,USES,COLOR,init,options,finish,label,adjust,minute,summary,live,P};
})();
