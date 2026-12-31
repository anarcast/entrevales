/* Registro: casas de tabuletas de argila e quem cuida delas (administradores de obrigações).
   Nada é papel dado: uma casa de tabuletas é uma obra (argila e madeira) que alguém ergue onde há muitos pactos por perto.
   Quem se ocupa dela vira o administrador (a.admin) e faz três coisas, cada uma uma tarefa comum de decisão:
     1. registrar pactos dos vizinhos em tabuletas (as partes pagam uma taxa pequena em comida ao administrador);
        pacto registrado tem as cláusulas mais pesadas para quem as descumpre (a falta fica anotada e todos a consultam);
     2. auditar: para os pactos registrados com faltas sem reparo, anunciar quem deve a quem (reputação cai junto a quem ouve
        e o parceiro é avisado);
     3. compensar contas: se X deve a Y num pacto registrado e Y deve a X em outro, o administrador cancela o menor dos dois.
   O valor para cada um sai de decisões: construir vale mais onde há mais pactos sem registro; cuidar vale mais com mais
   pactos a registrar, faltas a auditar e contas a compensar. Se o administrador morre, outro disciplinado pode assumir.
   cfg.registro=0 desliga. Contadores em s.tot.reg*; Registro.summary(s) compara a taxa de faltas de pactos
   registrados e não registrados. */
const Registro = (() => {
  'use strict';
  const {min,max,hypot,floor,abs}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120,EPS=1e-8;
  const KINDS=new Set(['buildarchive','archive','writeManual','studyManual','writeHomeTablet']);
  const T=s=>s.tot??={};
  const tally=(s,k,n=1)=>{const t=T(s);t[k]=(t[k]||0)+n};
  const H=s=>s.arch??={houses:[],serial:0};
  function init(s){H(s);s.houses=H(s).houses}
  const standalone=s=>Valor.on(s)&&s.cfg.tabuletaAvulsa!==0;
  const homeTablets=s=>H(s).homeTablets??=[];
  const clauseN=p=>(p.ta||[]).filter(c=>c.verb==='do'||c.verb==='not').length+(p.tb||[]).filter(c=>c.verb==='do'||c.verb==='not').length;
  function where(s,p){
    const a=Social.repOf(s,p,'a'),b=Social.repOf(s,p,'b');
    return a&&b&&!a.dead&&!b.dead?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null;
  }
  const near=(s,h,R)=>s.pacts.filter(p=>{if(p.ended)return false;const w=where(s,p);return w&&hypot(w.x-h.x,w.y-h.y)<R&&clauseN(p)>0});
  // Tabuleta física: cada uma é moldada com argila (TAB_CLAY), pesa TAB_W e o molde custa mais trabalho longe da água.
  const TAB_CLAY=.1,TAB_W=.15;
  const claySt=a=>CavernaUso.available(a,'a');
  // Manuais em argila cozida: custo fisico, registro separado das dividas e validade de 10 mil quadros.
  const MANUAL_WOOD=.05,MANUAL_LIFE=10000;
  const manualsOn=s=>s.cfg.techManuals!==0&&s.cfg.registro!==0;
  // Escrita (RE-13B, Issue #394). Medido: a casa quase não surgia porque ninguém tinha argila (a viagem ao barreiro pesava mais que o ganho), o custo da argila
  // na decisão usava o valor inflado pelo próprio desejo de tabuletas, e os manuais exigiam nível de língua 4 quando todos têm 3. cfg.escritaFacil=0 devolve o anterior.
  const facil=s=>s.cfg.escritaFacil!==0;
  const formal=(s,a)=>s.cfg.langAdicoGate===0||typeof Lang==='undefined'||!Lang.level||Lang.level(s,a)>=(facil(s)?3:4);
  // Receitas que a pessoa sabe e que quase ninguém mais sabe (podem se perder com ela).
  const rare=(s,a)=>{let n=0;for(const id of a.tech||[]){const r=s.tech?.byId.get(id);if(r&&(r.known||0)<=2)n++}return n};
  // Motivo para buscar barro: há pactos por perto e nenhuma casa, ou há casa e uma receita rara por gravar.
  function clayWant(s,a){
    if(!facil(s)||s.cfg.registro===0||!a.adult)return 0;
    const titleNeed=typeof Cartorio!=='undefined'?Cartorio.clayWant(s,a):0;if(titleNeed>0)return titleNeed;
    const have=claySt(a),house=H(s).houses.find(h=>!h.dead&&dist(h,a.cave)<650);
    if(!house&&standalone(s)&&a.regPersonal>0&&have<TAB_CLAY)return 1.2*(1-have/TAB_CLAY);
    if(!house)return (a.regDensity||0)>=2&&have<1.5?(1.2+.5*(a.strategy?.discipline??.5))*(1-have/1.5):0;
    if(house.keeper===a.id&&have<TAB_CLAY*3&&near(s,house,650).some(p=>!p.reg))return 3;
    return have<TAB_CLAY&&manualsOn(s)&&formal(s,a)&&rare(s,a)>0?.8:0;
  }
  const validManual=(s,h,m)=>!h.dead&&!m.destroyed&&s.frame<m.until;
  function hasManual(s,id){
    return (typeof Knowledge!=='undefined'&&Knowledge.hasManual(s,id))||(manualsOn(s)&&H(s).houses.some(h=>(h.manuals||[]).some(m=>m.recipe===id&&validManual(s,h,m))));
  }
  function manualOptions(s,a,h,ctx){
    if(!manualsOn(s)||!formal(s,a))return;
    const wood=CavernaUso.available(a,'w');
    const available=(h.manuals||[]).filter(m=>validManual(s,h,m));
    if(claySt(a)>=TAB_CLAY&&wood>=MANUAL_WOOD){
      for(const id of a.tech||[]){
        const r=s.tech.byId.get(id);if(!r||available.some(m=>m.recipe===id))continue;
        const value=.45+1.4/(1+r.known)+.4*(a.curiosity||.5)-ctx.work(.5)-.4*ctx.travel(h)-TAB_CLAY*(ctx.V.a||.3)-MANUAL_WOOD*(ctx.V.w||.2);
        ctx.consider({kind:'writeManual',site:h,recipe:id,t:.5},value);
      }
    }
    for(const m of available){
      const r=s.tech.byId.get(m.recipe);if(!r||a.tech?.has(r.id))continue;
      const value=.6+.6*(a.curiosity||.5)+.3*(s.tech.worth[r.out]||0)-ctx.work(.4)-.4*ctx.travel(h);
      ctx.consider({kind:'studyManual',site:h,recipe:r.id,t:.4},value);
    }
  }
  function damageManuals(s,fire){
    if(!manualsOn(s))return;
    for(const h of H(s).houses)if(dist(h,fire)<24)for(const m of h.manuals||[])if(validManual(s,h,m)){m.destroyed=true;tally(s,'manualDestroyed')}
  }
  // O que uma casa de tabuletas poupa, medido no vale: dívidas sem reparo hoje (perda já ocorrida) mais a perda esperada dos pactos
  // por vir (taxa de faltas observada × perda média por falta), vezes o quanto o registro reduz as faltas (comparação medida entre
  // registrados e não registrados; antes de haver amostra, só o que as cláusulas mais pesadas indicam: metade).
  function lossAvoided(s,ps,ctx){
    const t=T(s),Vf=ctx.V.f||.5;
    let held=0,faulted=0,n=0;
    for(const p of ps){n++;if(p.misses>0)faulted++;for(const d of p.unrepaired||[])if(d.amount>EPS)held+=d.amount}
    const r0=(t.regN0||0)>=10?(t.regM0||0)/t.regN0:faulted/max(1,n);
    const r1=(t.regN1||0)>=10?(t.regM1||0)/t.regN1:null;
    const e=r1!=null&&r0>EPS?clamp(1-r1/r0):.5;
    const meanLoss=faulted?held/faulted:.3;
    return e*(held+r0*(n-faulted)*meanLoss)*Vf;
  }
  // A pact can be written by one of its actual representatives at home.
  function personalPacts(s,a){
    return near(s,a.cave,600).filter(p=>!p.reg&&!p.misunderstood&&
      ['a','b'].some(side=>Social.repOf(s,p,side)===a));
  }
  // Expected loss per minute: measured unpaid obligations and the observed
  // default rate; without a sample, use the counterpart's reputation.
  function lossFlow(s,a,ps,ctx){
    const t=T(s),Vf=ctx.V.f??.5;
    const r0=(t.regN0||0)>=10?(t.regM0||0)/t.regN0:null;
    const r1=(t.regN1||0)>=10?(t.regM1||0)/t.regN1:null;
    const effect=r0!=null&&r0>EPS&&r1!=null?clamp(1-r1/r0):.5;
    let sum=0;
    const worth=c=>Number.isFinite(c?.promisedValue)?Math.max(0,c.promisedValue):.3*Vf;
    for(const p of ps){
      const side=Social.sideOf(p,a),other=side?Social.repOf(s,p,side==='a'?'b':'a'):null;
      const prior=other?1-Social.rel(a,other.id):.3;
      const risk=r0==null?prior:(r0*(t.regN0||0)+prior*10)/((t.regN0||0)+10);
      const held=(p.unrepaired||[]).filter(d=>!side||d.side!==side).reduce((v,d)=>v+max(0,d.amount)*worth(d.clause),0);
      const age=max(1,s.frame/FPM-(p.since||0));
      const obligations=side?(side==='a'?p.tb:p.ta):[...(p.ta||[]),...(p.tb||[])];
      const stakes=(obligations||[]).filter(c=>c.verb==='do'||c.verb==='not').reduce((v,c)=>v+worth(c),0);
      sum+=effect*max(held/age,risk*stakes);
    }
    return sum;
  }
  // Preço médio recente (em comida por unidade) de cada bem trocado no vale; só bens com 3 ou mais trocas nos últimos 30 min.
  function marketPrices(s){
    const out={};
    for(const k in s.prices||{}){
      const rec=s.prices[k].filter(x=>s.frame-x.frame<30*FPM);
      if(rec.length>=3)out[k]=rec.reduce((v,x)=>v+x.p,0)/rec.length;
    }
    return out;
  }
  // Quanto a tabela gravada se afastou do mercado de hoje (média de |preço atual / gravado − 1|); 0 sem tabela.
  function divergence(s,h){
    if(!h.mandate)return 0;
    const now=marketPrices(s);let n=0,sum=0;
    for(const k in h.mandate.p)if(now[k]!=null){n++;sum+=abs(now[k]/h.mandate.p[k]-1)}
    return n?sum/n:0;
  }
  // Gravar (ou regravar) a tabela custa uma tabuleta e só compensa se há trocas para ela orientar e o mercado oscila: o ganho
  // por troca é a variação de preços observada (coeficiente de variação) vezes o preço, e a tabela vale enquanto não diverge.
  function engrave(s,h,a){
    const now=marketPrices(s),ks=Object.keys(now);
    if(ks.length<2||claySt(a)<TAB_CLAY)return false;
    const div=divergence(s,h);
    if(h.mandate&&div<.25)return false;
    // Linha da tabela (SPEC 52.2, TC-8): valor, medida, origem, data, lugar, amostras, quem escreveu e de quem copiou (null: veio das trocas vistas).
    const am={};for(const k of ks)am[k]=(s.prices[k]||[]).filter(x=>s.frame-x.frame<30*FPM).length;
    h.mandate={frame:s.frame,p:now,o:{origem:'trocas vistas no vale',medida:'comida',lugar:h.id,quem:a.id,amostras:am,copiadoDe:(h.mandate&&h.mandate.o?{casa:h.id,data:h.mandate.frame}:null)}};h.mandates=(h.mandates||0)+1;
    if(facil(s)&&typeof Reify!=='undefined')Reify.bump(a,'house:'+h.id,.2);
    s.acc.input.a+=s.econ.use(a,'a',TAB_CLAY);h.tb=(h.tb||0)+1;h.tbWeight=(h.tbWeight||0)+TAB_W;
    if(standalone(s))a.writing_system=true;
    tally(s,'regMandates');tally(s,'regTabletClay',TAB_CLAY);
    s.emit('rule',a.id,a.name+' gravou na tabuleta quanto vale cada bem em comida ('+ks.length+' bens).',1,h.x,h.y);
    return true;
  }
  // Consulta para outros módulos: o preço gravado (comida por unidade) de um bem na casa mais próxima, ou null.
  function mandateRef(s,pos,k){
    let best=null,bd=1e9;
    for(const h of H(s).houses){if(h.dead||!h.mandate||h.mandate.p[k]==null)continue;const d=dist(h,pos);if(d<650&&d<bd){bd=d;best=h}}
    return best?best.mandate.p[k]:null;
  }
  // A linha completa de um bem (valor e origem) na casa mais próxima com tabela, ou null.
  function linha(s,pos,k){
    let best=null,bd=1e9;
    for(const h of H(s).houses){if(h.dead||!h.mandate||h.mandate.p[k]==null)continue;const d=dist(h,pos);if(d<650&&d<bd){bd=d;best=h}}
    if(!best)return null;const o=best.mandate.o||{};
    return {bem:k,valor:best.mandate.p[k],medida:o.medida||'comida',origem:o.origem||'trocas vistas',data:best.mandate.frame,lugar:best.id,amostras:o.amostras?.[k]??null,quem:o.quem??null,copiadoDe:o.copiadoDe??null};
  }
  // A casa com tabela mais próxima de um ponto (dentro de 650 px), ou null.
  function casaComTabela(s,pos){
    let best=null,bd=1e9;for(const h of H(s).houses){if(h.dead||!h.mandate)continue;const d=dist(h,pos);if(d<650&&d<bd){bd=d;best=h}}return best;
  }
  // Jubileu endógeno (sem acaso): o custo esperado da revolta e do êxodo, medido nos devedores do entorno, comparado ao que as
  // tabuletas ainda cobram. Mesma forma de regras.js (jubileeWorth: custo de risco > 8% da dívida), com o sinal local das tabuletas.
  function jubilee(s,h,ps){
    if(s.frame-(h.lastJubilee||-1e9)<25*FPM)return false;
    const debtors=new Set();let total=0;
    for(const p of ps)if(p.reg&&p.reg.by!=null)for(const d of p.unrepaired||[])if(d.amount>EPS){debtors.add(d.agentId);total+=d.amount}
    let adults=0;for(const b of s.agents)if(b.adult&&dist(b,h)<650)adults++;
    if(!total||debtors.size<3)return false;
    const frac=debtors.size/max(1,adults),flights=s.reg?.flights||0;
    const risk=max(0,frac-.2)*1.2+flights*.45;
    if(!(risk>total*.08))return false;
    let burned=0,cancelled=0;
    for(const p of ps){
      if(!p.reg||p.reg.by==null||!(p.unrepaired||[]).some(d=>d.amount>EPS))continue;
      for(const d of p.unrepaired){cancelled+=max(0,d.amount)}
      p.unrepaired=[];p.misses=0;p.reg=null;burned++;
      if(h.tb>0){h.tb--;h.tbWeight=max(0,(h.tbWeight||0)-TAB_W)}
    }
    if(!burned)return false;
    h.lastJubilee=s.frame;h.jubilees=(h.jubilees||0)+1;tally(s,'regJubilees');tally(s,'regJubileeUnits',cancelled);
    if(s.reg)s.reg.flights=0;
    s.emit('rule',null,'Jubileu: queimaram '+burned+' tabuletas de dívida ('+cancelled.toFixed(1).replace('.',',')+' perdoados) na casa de tabuletas.',1,h.x,h.y);
    return true;
  }
  function findCycle(owed,start,maxLen){
    const path=[start],seen=new Set([start.who]);
    const go=cur=>{
      if(path.length>maxLen)return false;
      for(const o of owed){
        if(o.d.amount<=EPS||path.includes(o))continue;
        if(o.who!==cur.to)continue;
        if(o.to===start.who){if(path.length+1>maxLen)continue;path.push(o);return true}
        if(seen.has(o.who)||path.length>=maxLen)continue;
        path.push(o);seen.add(o.who);
        if(go(o))return true;
        path.pop();seen.delete(o.who);
      }
      return false;
    };
    return go(start)?path:null;
  }
  // ---------- Opções ----------
  function auditReady(s,h,ps,a){
    if(typeof Reify==='undefined'||s.cfg.reifyGate===0)return true;
    const participants=new Set([a]);
    for(const p of ps)if(p.reg?.by===h.id)for(const side of ['a','b'])participants.add(Social.repOf(s,p,side));
    return Reify.gate(s,[...participants],'house:'+h.id);
  }
  function options(s,a,ctx){
    if(s.cfg.registro===0||!a.adult||a.pregnant)return;
    const book=H(s);
    if(s.frame<(a.regAt||0))return;
    a.regAt=s.frame+floor(FPM*(1+2*s.rng()));
    const disc=a.strategy?.discipline??.5;
    if(standalone(s)&&formal(s,a)&&claySt(a)>=TAB_CLAY){
      for(const p of personalPacts(s,a)){
        const value=Valor.projeto(s,a,{fluxoPorMin:lossFlow(s,a,[p],ctx),
          custoMaterial:TAB_CLAY*(ctx.V.a??.3),custoTurno:ctx.work(.25)+ctx.travel(a.cave)});
        ctx.consider({kind:'writeHomeTablet',site:a.cave,pact:p,t:.25},value);
      }
    }
    // 1. Erguer uma casa de tabuletas onde há muitos pactos e nenhuma casa por perto.
    const have=CavernaUso.available(a,'a'),wood=CavernaUso.available(a,'w');
    if(have>0)    if(have>=1.5&&wood>=1&&!CapitalColetivo.openNear(s,'arquivoColetivo',a.cave,650)&&!book.houses.some(h=>!h.dead&&dist(h,a.cave)<650)){
      const here=near(s,a.cave,600),n=here.length;
      if(n>=(standalone(s)?1:2)){
        const site={x:a.cave.x+(s.rng()-.5)*60,y:a.cave.y+(s.rng()-.5)*50,kind:'spot',uid:'spotT'};
        const v=lossAvoided(s,here,ctx)+.4*a.cul[2]+.35*(a.strategy?.trade??.5)+.3*disc-ctx.work(.5)-.4*ctx.travel(site)-1.5*(facil(s)?min(ctx.V.a||.3,.3):(ctx.V.a||.3))-(ctx.V.w||.2)+(facil(s)?min(.6,.15*rare(s,a))+.5*min(n,10):0);
        const project=standalone(s)?Valor.projeto(s,a,{
          fluxoPorMin:lossFlow(s,a,here.filter(p=>!p.reg),ctx)+.25*lossFlow(s,a,here.filter(p=>p.reg),ctx),
          custoMaterial:1.5*(ctx.V.a??.3)+(ctx.V.w??.2),
          custoTurno:ctx.work(.5)+ctx.travel(site)}):v;
        ctx.consider({kind:'buildarchive',site,t:.5},project);
      }
    }
    // 2. Cuidar da casa: registrar, auditar, compensar. O administrador atual, ou quem se disponha quando o posto está vago.
    for(const h of book.houses){
      if(h.dead||dist(a,h)>700)continue;
      manualOptions(s,a,h,ctx);
      const keeper=h.keeper!=null?s.all[h.keeper]:null;
      const vacant=!keeper||keeper.dead;
      if(!vacant&&h.keeper!==a.id)continue;
      if(vacant&&disc<.45)continue;
      const ps=near(s,h,650),unreg=claySt(a)>=TAB_CLAY?ps.filter(p=>!p.reg).length:0,debt=ps.filter(p=>p.reg&&p.reg.by!=null&&(p.unrepaired?.some(d=>d.amount>.3))).length;
      if(!unreg&&!debt)continue;
      const v=.25+.55*min(1,unreg/4)+.6*min(1,debt/2)+.2*(h.keeper===a.id?1:0)+.3*disc+.15*a.cul[2]-ctx.work(.4)-.4*ctx.travel(h)+(facil(s)?.5*min(10,unreg):0);
      ctx.consider({kind:'archive',site:h,t:.4},v);
    }
  }
  // ---------- Execução ----------
  function finish(s,a,t){
    const E=s.econ,book=H(s);
    if(t.kind==='writeHomeTablet'){
      const p=t.pact;
      if(!standalone(s)||!formal(s,a)||t.site!==a.cave||claySt(a)<TAB_CLAY||
         !personalPacts(s,a).includes(p))return 0;
      s.acc.input.a+=E.use(a,'a',TAB_CLAY);
      const tablet={pact:p.id,home:a.cave.uid,author:a.id,frame:s.frame,weight:TAB_W};
      homeTablets(s).push(tablet);
      p.reg={by:null,home:a.cave.uid,author:a.id,frame:s.frame,tb:true};if(typeof ReifyRegimes!=='undefined')ReifyRegimes.record(s,p);
      a.writing_system=true;
      tally(s,'regRegistered');tally(s,'regHomeTablets');tally(s,'regTabletClay',TAB_CLAY);
      s.emit('rule',a.id,a.name+' registrou um pacto em uma tabuleta guardada em casa.',1,a.cave.x,a.cave.y);
      a.detail='Gravou uma tabuleta de pacto.';
      return 1;
    }
    if(t.kind==='writeManual'||t.kind==='studyManual'){
      const h=t.site,r=s.tech.byId.get(t.recipe);
      if(!manualsOn(s)||!formal(s,a)||!r||!h||h.dead||!book.houses.includes(h))return 0;
      const exists=(h.manuals||[]).some(m=>m.recipe===r.id&&validManual(s,h,m));
      if(t.kind==='writeManual'){
        if(exists||!a.tech?.has(r.id)||claySt(a)<TAB_CLAY||CavernaUso.available(a,'w')<MANUAL_WOOD)return 0;
        s.acc.input.a+=E.use(a,'a',TAB_CLAY);s.acc.input.w+=E.use(a,'w',MANUAL_WOOD);
        (h.manuals??=[]).push({recipe:r.id,author:a.id,born:s.frame,until:s.frame+MANUAL_LIFE});
        a.writing_system=true;tally(s,'manualWritten');
        s.emit('rule',a.id,a.name+' gravou uma receita de '+E.GOODS[r.out].name+' em argila.',1,h.x,h.y);
        return 1;
      }
      if(!exists||a.tech?.has(r.id)||!Technic.learn(s,a,r,null,false,'manual'))return 0;
      a.writing_system=true;s.tech.stats.diffused++;s.acc.diffused=(s.acc.diffused||0)+1;tally(s,'manualRead');
      s.emit('trade',a.id,a.name+' aprendeu a fazer '+E.GOODS[r.out].name+' estudando a tabuleta.',1,h.x,h.y);
      return 1;
    }
    if(t.kind==='buildarchive'){
      if(book.houses.some(h=>!h.dead&&dist(h,t.site)<650))return 0;
      if(s.world.bank(t.site.x,t.site.y)<30)return 0; // não se ergue sobre lago, rio ou mar (#209)
      const shared=t.capital;
      if(shared&&(!CapitalColetivo.on(s)||shared.type!=='arquivoColetivo'||!shared.done||!s.works.includes(shared)||shared.capital.installed))return 0;
      if(!shared){
        if(CavernaUso.available(a,'a')<1.5||CavernaUso.available(a,'w')<1||CapitalColetivo.openNear(s,'arquivoColetivo',t.site,650))return 0;
        s.acc.input.a+=E.use(a,'a',1.5);s.acc.input.w+=E.use(a,'w',1);
      }
      const h={id:book.serial++,uid:'T'+book.serial,kind:'tablets',x:Math.round(t.site.x),y:Math.round(t.site.y),keeper:a.id,group:a.group>=0?a.group:null,
        tablets:0,regs:0,audits:0,nets:0,born:s.frame};
      if(shared)h.contributors=new Set(shared.builders.keys());
      s.register(h);book.houses.push(h);a.admin=h.id;tally(s,'regBuilt');
      s.emit('build',a.id,a.name+' ergueu uma casa de tabuletas de argila e passou a cuidar dos registros.',1,h.x,h.y);
      a.detail='Ergueu uma casa de tabuletas.';
      // Carry the founder's private tablets into the public collection, preserving the record.
      if(standalone(s)){
        for(const tablet of homeTablets(s).filter(r=>r.author===a.id&&r.home===a.cave.uid)){
          const p=s.pacts.find(p=>p.id===tablet.pact&&p.reg?.author===a.id&&p.reg.by==null);
          if(!p)continue;
          const proof=p.reg.ct10;p.reg={by:h.id,frame:tablet.frame,tb:true};if(proof&&typeof ReifyRegimes!=='undefined')ReifyRegimes.record(s,p,proof);
          h.tablets++;h.regs++;h.tb=(h.tb||0)+1;h.tbWeight=(h.tbWeight||0)+tablet.weight;
          if(typeof SacraCirculacao!=='undefined')SacraCirculacao.register(s,h,p);
          book.homeTablets=book.homeTablets.filter(r=>r!==tablet);
        }
      }
      // Fundar a casa dá a ela crença entre quem fundou e quem está perto.
      if(facil(s)&&typeof Reify!=='undefined')for(const w of s.agents)if(!w.dead&&w.adult&&dist(w,h)<150)Reify.bump(w,'house:'+h.id,w===a?.35:.2);
      return 1;
    }
    if(t.kind==='archive'){
      const h=t.site;if(!h||h.dead)return 0;
      const keeper=h.keeper!=null?s.all[h.keeper]:null;
      if(!keeper||keeper.dead){h.keeper=a.id;a.admin=h.id;tally(s,'regTakeover');s.emit('rule',a.id,a.name+' assumiu a casa de tabuletas como administrador.',1,h.x,h.y)}
      if(h.keeper!==a.id)return 0;
      let work=0;
      const ps=near(s,h,650);
      // 1. Registrar até 3 pactos novos; as partes pagam uma taxa pequena.
      for(const p of ps){
        if(p.reg||work>=3)continue;
        // Moldar a tabuleta: gasta argila de quem cuida; longe da água o barro seca e o molde custa mais trabalho.
        if(claySt(a)<TAB_CLAY)break;
        s.acc.input.a+=E.use(a,'a',TAB_CLAY);
        h.tb=(h.tb||0)+1;h.tbWeight=(h.tbWeight||0)+TAB_W;tally(s,'regTabletClay',TAB_CLAY);
        work+=1+max(0,min(1,(s.world.bank(h.x,h.y)-100)/400));
        if(typeof Reify!=='undefined'){
          const witnesses=['a','b'].map(sd=>Social.repOf(s,p,sd));
          if(s.cfg.reifyGate!==0&&!witnesses.includes(a))witnesses.push(a);
          for(const q of witnesses)if(q&&!q.dead)Reify.bump(q,'house:'+h.id,.08);
        }
        p.reg={by:h.id,frame:s.frame,tb:true};if(typeof ReifyRegimes!=='undefined')ReifyRegimes.record(s,p);h.tablets++;h.regs++;tally(s,'regRegistered');
        if(standalone(s))a.writing_system=true;
        if(typeof SacraCirculacao!=='undefined')SacraCirculacao.register(s,h,p);
        for(const side of ['a','b']){
          const rep=Social.repOf(s,p,side);
          if(rep&&rep!==a&&!rep.dead&&!h.contributors?.has(rep.id)&&(rep.stock.f||0)>.1){const x=min(.06,rep.stock.f);rep.stock.f-=x;a.stock.f=(a.stock.f||0)+x;tally(s,'regFees',x);if(typeof Regras!=='undefined')Regras.flow?.(rep,a,'f',x)}
        }
      }
      // 2. Auditar: faltas sem reparo viram notícia (uma vez a cada 5 minutos por dívida).
      if(auditReady(s,h,ps,a))for(const p of ps){
        if(!p.reg||p.reg.by==null||(s.cfg.reifyGate!==0&&s.cfg.reify!==0&&p.reg.by!==h.id))continue;
        for(const d of p.unrepaired||[]){
          if(d.amount<=.3||s.frame-(d.audited||-1e9)<5*FPM)continue;
          const bad=s.all[d.agentId];if(!bad||bad.dead)continue;
          d.audited=s.frame;if(typeof ReifyRegimes!=='undefined')ReifyRegimes.audit(s,p);h.audits++;work++;tally(s,'regAudits');
          const partner=Social.repOf(s,p,Social.sideOf(p,bad)==='a'?'b':'a');
          if(partner&&!partner.dead){Social.observe(s,partner,bad.id,false,1.2);Social.grudge(partner,bad.id,.4)}
          let n=0;for(const b of s.agents){if(b===bad||b.dead||dist(b,h)>280||n>=6)continue;Social.observe(s,b,bad.id,false,.5);n++}
        }
      }
      // 3. Compensar contas cruzadas entre registrados.
      const owed=[];
      for(const p of ps){if(!p.reg||p.reg.by==null)continue;for(const d of p.unrepaired||[])if(d.amount>EPS){const k=typeof Entes!=='undefined'?Entes.owedKeys(s,p,d):null;owed.push(k?{p,d,...k}:{p,d,who:d.agentId,to:Social.repOf(s,p,Social.sideOf(p,s.all[d.agentId])==='a'?'b':'a')?.id})}} // nó do ente (#147)
      for(const x of owed){
        if(x.d.amount<=EPS)continue;
        // Ciclo de dívidas X→Y→Z→…→X (até 5 saltos, o bilateral é o ciclo de 2): quem deve a quem forma um grafo e o menor
        // elo do ciclo se cancela em todos os elos, de modo que ninguém precisa pagar de fato.
        const cyc=findCycle(owed,x,5);
        if(!cyc)continue;
        const net=min(1.5,...cyc.map(o=>o.d.amount));
        for(const z of cyc){z.d.amount-=net;if(z.ent)Entes.netted(s,z,net);z.p.misses=max(0,z.p.misses-net);if(z.d.amount<EPS)z.p.unrepaired=z.p.unrepaired.filter(q=>q!==z.d)}
        h.nets++;work++;tally(s,'regNets');if(cyc.some(o=>o.ent))tally(s,'regNetEntesN');tally(s,'regNetUnits',net);if(cyc.length>2)tally(s,'regNetMulti');
      }
      // 4. Tabela de equivalências (mandateRef): grava, numa tabuleta, o preço médio dos bens trocados no vale.
      if(engrave(s,h,a))work++;
      // 5. Jubileu: quando as dívidas das tabuletas custam mais em revolta e êxodo do que valem, queimam-se as tabuletas devidas.
      if(jubilee(s,h,ps))work+=2;
      a.detail='Cuidou dos registros: '+h.tablets+' pactos nas tabuletas.';
      return work>0?.3*work:0;
    }
    return 0;
  }
  // Quem vive onde há muitos pactos sem casa de registro passa a dar valor à argila (para as tabuletas).
  function values(s,a,V){
    if(s.cfg.registro===0||!(a.regDensity>=5)||CavernaUso.available(a,'a')>=2)return;
    const w=.35+.5*min(1,(a.regDensity-4)/8)+.3*(a.strategy?.discipline??.5);
    V.a=max(V.a||0,w);
  }
  function label(s,a,t){if(t.kind==='writeHomeTablet')return ['Gravando uma tabuleta de pacto','build'];if(t.kind==='writeManual')return ['Gravando uma receita','build'];if(t.kind==='studyManual')return ['Estudando uma tabuleta','build'];return t.kind==='buildarchive'?['Erguendo uma casa de tabuletas','build']:['Cuidando das tabuletas','build']}
  // ---------- Por minuto ----------
  // Wergeld garantido em tabuleta (SPEC §19.2): a dívida de sangue que vence sem ser quitada, de quem não tem liquidez imediata (comida e conchas
  // abaixo do que falta), e que mora a menos de 650 px de uma casa de tabuletas com guardião vivo, não vira calote (rancor .8 e feud). Vira parcelamento
  // registrado: o prazo se renova (12 min) até 3 vezes, e cada renovação exige que o devedor tenha pago algo desde a anterior. A família aceita a
  // garantia (confia no devedor que está pagando); quando a renovação falha, o calote é registrado como falta da casa. Devolve true quando a dívida foi
  // renovada (polity.js então não a marca como inadimplente). cfg.regWergeld=0 desliga.
  function guaranteeBlood(s,b,k){
    if(s.cfg.regWergeld===0||s.cfg.registro===0||!k||k.dead)return false;
    const h=H(s).houses.find(x=>!x.dead&&x.keeper!=null&&!s.all[x.keeper]?.dead&&hypot(x.x-k.x,x.y-k.y)<650);
    if(!h)return false;
    const have=s.econ.foodOf(k.stock)+s.econ.foodOf(k.cave.stock)+(k.stock.c||0)+(k.cave.stock.c||0);
    if(have>=b.due-b.paid)return false;
    const n=b.plan||0;
    if(n>=3||(n>0&&b.paid<=(b.lastPaid||0)+1e-9)){h.wFaults=(h.wFaults||0)+1;tally(s,'regWergeldFalta');return false}
    b.plan=n+1;b.lastPaid=b.paid;b.reg=h.id;b.until=s.frame+12*FPM;
    h.wPlans=(h.wPlans||0)+1;tally(s,'regWergeldPlano');
    for(const id of b.kin){const x=s.all[id];if(x&&!x.dead)Social.observe(s,x,k.id,true,.3)}
    if(n===0)s.emit('rule',k.id,k.name+' não tinha com que pagar o sangue de '+(s.all[b.victim]?.name||'um parente')+' e parcelou a dívida na casa de tabuletas.',1,h.x,h.y);
    return true;
  }
  function minute(s,acc){
    const m=floor(s.frame/FPM);
    if(s.cfg.registro===0)return;
    const book=H(s);s.houses=book.houses;
    for(const h of book.houses){
      if(manualsOn(s)&&h.manuals){
        for(const manual of h.manuals)if(!manual.destroyed&&!validManual(s,h,manual))tally(s,'manualExpired');
        h.manuals=h.manuals.filter(manual=>validManual(s,h,manual));
      }
      const k=h.keeper!=null?s.all[h.keeper]:null;
      if(k&&k.dead){h.keeper=null}
      if(h.keeper!=null&&s.all[h.keeper])s.all[h.keeper].admin=h.id;
    }
    // Densidade de pactos ao redor de cada abrigo, onde ainda não há casa por perto.
    if(m%2===0)for(const a of s.agents){
      if(standalone(s))a.regPersonal=a.adult?personalPacts(s,a).length:0;
      if(!a.adult||book.houses.some(h=>!h.dead&&dist(h,a.cave)<650)){a.regDensity=0;continue}
      a.regDensity=near(s,a.cave,600).length;
    }
    // Amostra para comparar faltas: pactos com e sem registro.
    for(const p of s.pacts){
      if(p.ended||clauseN(p)===0)continue;
      const k=p.reg?1:0;tally(s,'regN'+k);if(p.misses>0)tally(s,'regM'+k);
    }
  }
  function summary(s){
    const t=T(s),b=H(s),r=x=>+(x).toFixed(3);
    return {manuais:b.houses.reduce((n,h)=>n+(h.manuals||[]).filter(m=>validManual(s,h,m)).length,0),manuaisGravados:t.manualWritten||0,manuaisEstudados:t.manualRead||0,manuaisPerdidos:(t.manualExpired||0)+(t.manualDestroyed||0),casas:b.houses.filter(h=>!h.dead).length,tabuletas:b.houses.reduce((v,h)=>v+h.tablets,0)+(b.homeTablets||[]).length,tabuletasAvulsas:(b.homeTablets||[]).length,argilaTabuletas:r(t.regTabletClay||0),pesoTabuletas:r(b.houses.reduce((v,h)=>v+(h.tbWeight||0),0)+(b.homeTablets||[]).reduce((v,t)=>v+t.weight,0)),auditorias:t.regAudits||0,compensacoes:t.regNets||0,multilaterais:t.regNetMulti||0,tabelas:t.regMandates||0,jubileus:t.regJubilees||0,perdoado:r(t.regJubileeUnits||0),divergencia:r(b.houses.filter(h=>h.mandate).reduce((v,h)=>v+divergence(s,h),0)/max(1,b.houses.filter(h=>h.mandate).length)),
      assumiram:t.regTakeover||0,wergeldParcelado:t.regWergeldPlano||0,wergeldFalhou:t.regWergeldFalta||0,taxas:r(t.regFees||0),faltaRegistrados:r((t.regM1||0)/max(1,t.regN1||0)),faltaOutros:r((t.regM0||0)/max(1,t.regN0||0)),
      amostra:(t.regN1||0)+'/'+(t.regN0||0)};
  }
  return {clayWant,KINDS,init,options,finish,label,values,minute,summary,mandateRef,linha,casaComTabela,hasManual,damageManuals,guaranteeBlood};
})();
