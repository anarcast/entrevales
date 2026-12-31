/* CT-4: atos de negociação, conferência, relato de grupo e valor da reserva. */
var CustosTroca=(()=>{
  const on=s=>s.cfg.custosTroca!==0&&Custos.on(s);
  const KINDS=new Set(['reportGroupTreaty','checkGroupTreaty']);
  const FPM=120,STEP=2.1,EPS=1e-8;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const value=(s,a,n)=>Math.max(0,s.cfg.tcost??1)*Math.max(0,s.cfg.busyBargain??1)*n*Custos.quadro(a);
  function reserve(s,a){
    const food=s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock);
    const base=Math.max(0,...s.econ.FOOD.map(k=>Regras.reserve(s,a,k)));
    const family=Math.max(1,a.household||1);
    const daily=Math.max(Social.needOf(s,a),Math.max(0,a.demand||0)*Life.DAY/Math.max(30,a.opportunity?.dur||60))*family;
    const next=Math.max(.1,a.demand||.25),risk=clamp(1-(a.outE??next)/next);
    const promises=s.econ.FOOD.reduce((v,k)=>v+(a.seedKeep?.[k]||0)+(a.production[k]||0)*(a.promised?.[k]||0),0);
    return {food,target:Math.max(base,daily*(1+risk))+promises,daily,risk};
  }
  function scarcity(s,a,out,incoming,res,unitValue){
    if(!on(s)||out<=EPS)return 0;
    const next=res.food-out+incoming;
    const before=Math.max(0,res.target-res.food),after=Math.max(0,res.target-next);
    const loss=Math.max(0,after-before);
    // Com fome, a urgência pode justificar dispor até das últimas porções.
    const urgency=clamp(((a.energy??100)-15)/75);
    return loss*unitValue*(1+res.risk)*(1+after/Math.max(res.daily,res.target))*urgency;
  }
  const foodQty=(s,k,n)=>s.econ.FOOD.includes(k)?n:0;
  function giftCost(s,a,goods,V,partner){
    if(!on(s))return 0;
    const out=s.econ.FOOD.reduce((v,k)=>v+(goods[k]||0),0);
    const talk=partner?.kind==='agent'&&dist(a,partner)<=65?value(s,a,Custos.fala(s,Custos.par(s,a,partner),'dadiva',1)):0;
    return scarcity(s,a,out,0,reserve(s,a),V.f||.6)+talk;
  }
  function pair(s,a,b){
    if(!on(s))return null;
    const P=Custos.par(s,a,b);let shared=typeof UnidadeConta!=='undefined'&&UnidadeConta.common(s,a,b);
    // Tabela da casa como ponto de partida comum (TC-8): os dois perto da mesma casa que grava preços começam o regateio mais perto. cfg.tabelaTroca=0 desliga.
    if(!shared&&s.cfg.tabelaTroca!==0&&typeof Registro!=='undefined'&&Registro.casaComTabela){const h=Registro.casaComTabela(s,a);if(h&&h===Registro.casaComTabela(s,b)){shared=true;tally(s,'tabelaTrocaUsos')}}
    const frames=Math.min(72,Math.max(6,Math.ceil(Custos.fala(s,P,'troca',2)+(shared?0:12))));
    return {P,frames,ra:reserve(s,a),rb:reserve(s,b)};
  }
  function inspect(s,buyer,seller,k,n,gross,seen){
    if(!k||!(n>EPS))return {frames:0,recover:0,cost:0};
    const loss=gross*(1-seen),risk=Custos.recorda(s,buyer,seller,'troca',0);
    const frames=Math.ceil(2+2*n),cost=value(s,buyer,frames);
    if(Math.max(loss,gross*risk)>cost)return {frames,recover:loss,cost,k,n,gross};
    return {frames:0,recover:0,cost:0};
  }
  function trade(s,a,b,p,k,q,pay,n,grossA,grossB,seenA,seenB,Va,Vb){
    const cA=pay.kind==='good'?inspect(s,a,b,pay.r,n,grossA,seenA):inspect(s,a,b,null,0,0,1);
    const cB=inspect(s,b,a,k,q,grossB,seenB);
    const out=foodQty(s,k,q),back=pay.kind==='good'?foodQty(s,pay.r,n):0;
    return {a:a.id,b:b.id,fa:p.frames+cA.frames,fb:p.frames+cB.frames,cA,cB,ra:p.ra,rb:p.rb,
      da:value(s,a,p.frames)+cA.cost-cA.recover+scarcity(s,a,out,back,p.ra,Va.f||.6),
      db:value(s,b,p.frames)+cB.cost-cB.recover+scarcity(s,b,back,out,p.rb,Vb.f||.6)};
  }
  function actualLoss(s,seller,c){
    if(!c.frames)return 0;
    if(!s.econ.unit(c.k))return c.gross*clamp(1-CavernaUso.available(seller,c.k)/Math.max(EPS,c.n));
    let remaining=c.n,worn=0;
    for(const bag of [seller.stock,CavernaUso.localBag(seller)]){
      if(!bag||remaining<=EPS)continue;
      const take=Math.min(remaining,bag[c.k]||0);
      if(take>EPS&&take>=bag[c.k]-EPS)worn+=s.econ.wornOf(bag,c.k);
      remaining-=take;
    }
    return c.gross*clamp((worn+remaining)/Math.max(1,c.n));
  }
  function confirm(s,a,b,plan,ua,ub){
    if(!plan)return true;
    const da=actualLoss(s,b,plan.cA),db=actualLoss(s,a,plan.cB);
    if(plan.cA.frames){tally(s,'ct4Conferencias');tally(s,'ct4QuadrosConferir',plan.cA.frames);Custos.viu(s,a,b,'troca',da<=plan.cA.recover+EPS)}
    if(plan.cB.frames){tally(s,'ct4Conferencias');tally(s,'ct4QuadrosConferir',plan.cB.frames);Custos.viu(s,b,a,'troca',db<=plan.cB.recover+EPS)}
    // O exame acontece dentro da conversa da troca: sai do tempo de combinar e vai para o de conferir.
    if(typeof TempoRegime!=='undefined')for(const [x,n] of [[a,plan.cA.frames],[b,plan.cB.frames]])if(n){TempoRegime.ato(s,x,'medir',n);TempoRegime.ato(s,x,'preco',-n)}
    const ok=ua-da>0&&ub-db>0;
    Custos.falou(s,a,b,'troca',ok);
    if(!ok)tally(s,'ct4TrocasRecusadasConferencia');
    return ok;
  }
  function made(s,a,b,p){
    if(!p)return;
    tally(s,'ct4Trocas');
    for(const [x,r] of [[a,p.ra],[b,p.rb]]){
      const now=s.econ.foodOf(x.stock)+s.econ.foodOf(x.cave.stock);
      if(now<r.target-EPS&&now<r.food-EPS){tally(s,'ct4ReservaVendida');tally(s,x.energy<35?'ct4ReservaFome':'ct4ReservaSemFome')}
    }
  }
  function hold(s,a,b,fa,fb=fa,kind='troca'){
    const k=Math.max(0,s.cfg.busyBargain??1);if(!k)return;
    const x=Math.round(fa*k),y=Math.round(fb*k),wa=a.wait||0,wb=b.wait||0;
    a.wait=Math.max(wa,x);b.wait=Math.max(wb,y);
    if(typeof CustosPainel!=='undefined')CustosPainel.time(s,a,b,a.wait-wa,b.wait-wb,kind);
    if(typeof LivroTempo!=='undefined'){LivroTempo.fala(s,a,a.wait-wa,kind);LivroTempo.fala(s,b,b.wait-wb,kind)}
    tally(s,'busyFrames',x+y);tally(s,'busyEvents');
  }
  function gift(s,a,p,n){
    if(s.visualOn&&p.flow==='gift'&&p.to.kind==='agent'&&dist(a,p.to)<=65&&n>EPS)s.visual('ato',{tipo:'dadiva',de:a.id,em:p.to.id,x0:a.x,y0:a.y,x1:p.to.x,y1:p.to.y});
    if(!on(s)||p.flow!=='gift'||p.to.kind!=='agent'||dist(a,p.to)>65||!(n>EPS))return;
    const b=p.to,P=Custos.par(s,a,b),f=Math.ceil(Custos.fala(s,P,'dadiva',1));
    hold(s,a,b,f,f,typeof CustosPainel!=='undefined'?CustosPainel.giftKind(p):'ajuda');Custos.falou(s,a,b,'dadiva',true);tally(s,'ct4Dadivas');tally(s,'ct4QuadrosDadiva',2*f);
  }
  function reportTarget(s,a,g){
    if(!g)return null;
    return g.members.map(id=>s.all[id]).filter(x=>x&&x!==a&&!x.dead&&x.adult)
      .sort((x,y)=>dist(a,x)-dist(a,y))[0]||null;
  }
  function groupContext(s,a,b,A,B){
    if(!on(s))return null;
    const x=reportTarget(s,a,A),y=reportTarget(s,b,B);
    return {P:Custos.par(s,a,b),reportA:x?value(s,a,dist(a,x)/STEP+6):0,reportB:y?value(s,b,dist(b,y)/STEP+6):0};
  }
  function groupCost(s,C,kind,ta,tb,va,vb){
    return C?Custos.trato(s,C.P,kind,ta,tb,va,vb):null;
  }
  function signed(s,p,a,b,tx){
    if(!on(s)||!tx)return;
    p.ct4Treaty={talk:Math.ceil(tx.quadros),lastA:s.frame,lastB:s.frame};
    for(const [x,side,gid] of [[a,'a',p.ga],[b,'b',p.gb]]){
      if(gid==null)continue;
      const jobs=x.ct4Reports??=[];
      if(!jobs.some(j=>j.p===p))jobs.push({p,side,gid,retry:0});
    }
    Custos.falou(s,a,b,p.kind,true);Custos.pago(s,tx);tally(s,'ct4PactosGrupo');
  }
  function failedGroup(s,a,b,tx,kind){
    if(!on(s)||!tx)return;
    hold(s,a,b,Math.ceil(tx.quadros),Math.ceil(tx.quadros),'pactos');Custos.falou(s,a,b,kind,false);a.ct4FailedAt=s.frame;b.ct4FailedAt=s.frame;tally(s,'ct4PactosGrupoFalhos');
  }
  function next(s,a){
    if(!on(s)||!a.ct4Reports?.length||typeof Combate!=='undefined'&&Combate.busy(s,a))return null;
    const jobs=a.ct4Reports;
    for(let i=0;i<jobs.length;i++){
      const j=jobs[i],g=s.groups.find(x=>x.id===j.gid);
      if(!g||a.group!==j.gid||!s.pacts.includes(j.p)||j.retry>3){jobs.splice(i--,1);continue}
      if(j.after>s.frame)continue;
      const b=reportTarget(s,a,g);
      if(!b){jobs.splice(i--,1);continue}
      if((a.unreach?.get(b.uid)??-Infinity)>s.frame-120){j.after=s.frame+FPM;continue}
      j.retry++;j.after=s.frame+FPM;
      const f=Math.max(6,Math.ceil(Custos.fala(s,Custos.par(s,a,b),j.p.kind,j.p.ta.length+j.p.tb.length)));
      return s.econ.mkTask(a,{kind:'reportGroupTreaty',site:b,job:j,t:f/36,dur:f,main:true,dest:{x:b.x,y:b.y}});
    }
    return null;
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult)return;
    for(const p of s.pacts){
      if(!p.ct4Treaty||p.dead||p.ended)continue;
      const side=Social.repOf(s,p,'a')===a?'a':Social.repOf(s,p,'b')===a?'b':null;if(!side)continue;
      const field=side==='a'?'lastA':'lastB';
      if(s.frame-p.ct4Treaty[field]<Life.DAY)continue;
      const peer=Social.repOf(s,p,side==='a'?'b':'a');if(!peer||peer.dead)continue;
      const P=Custos.par(s,a,peer),other=side==='a'?p.tb:p.ta;
      if(!other.some(c=>!['give','deposit','lend'].includes(c.verb)))continue;
      const risk=Custos.recorda(s,a,peer,p.kind,1-Social.rel(a,peer.id));
      const v=(1-P.livre)*risk*other.length*(ctx.V.f||.6);
      ctx.consider({kind:'checkGroupTreaty',site:peer,pact:p,field,t:.18},v-ctx.work(.18)-ctx.travel(peer));
    }
  }
  function finish(s,a,t){
    if(!on(s)||!t.site||t.site.dead||dist(a,t.site)>65)return 0;
    if(t.kind==='reportGroupTreaty'){
      const j=t.job;if(!j||!a.ct4Reports?.includes(j)||t.site.group!==j.gid)return 0;
      a.ct4Reports=a.ct4Reports.filter(x=>x!==j);
      const listeners=s.agents.filter(x=>x!==a&&!x.dead&&x.group===j.gid&&dist(x,t.site)<=120);
      for(const b of listeners){const known=b.knownTreaties??=new Set();known.add(j.p.id);if(known.size>64)known.delete(known.values().next().value);Custos.conta(s,a,b)}
      tally(s,'ct4RelatosGrupo');tally(s,'ct4OuvintesGrupo',listeners.length);
      tally(s,'ct4QuadrosRelato',(t.dur||0)+(t.travelled||0)/STEP);
      a.detail='Contou ao grupo o que foi pactuado.';
      return 1;
    }
    const p=t.pact;if(!p?.ct4Treaty||!s.pacts.includes(p))return 0;
    p.ct4Treaty[t.field]=s.frame;
    const failed=(p.unrepaired||[]).some(d=>d.agentId===t.site.id);
    Custos.viu(s,a,t.site,p.kind,!failed);tally(s,'ct4AcompanhamentosGrupo');
    a.detail='Foi conferir o cumprimento do pacto.';
    return 1;
  }
  const label=(s,a,t)=>[t.kind==='reportGroupTreaty'?'Contando o pacto ao grupo':'Conferindo pacto entre grupos','build'];
  return {on,pair,trade,confirm,made,hold,gift,giftCost,groupContext,groupCost,signed,failedGroup,next,options,finish,label,KINDS};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'CustosTroca',ordem:100,mod:CustosTroca});
