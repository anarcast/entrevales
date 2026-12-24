/* Sub-lotes (SPEC §25.2, Issue #78): o dono de uma terra grande (média ou maior) que não a usa toda cede um pedaço dela a quem não tem terra. O
     sub-lote é uma terra de verdade (s.lands, com parentLandUid = uid da matriz e tenure), dentro da matriz, e o titular passa a ser "de
     dentro" da matriz (l.subs), para não contar como invasor. Três formas, escolhidas pelo que as partes têm, sem pressupor regime:
     freehold (o titular compra: preço = 8 foros, paga de uma vez, a terra é dele), leasehold (não pode comprar: paga foro por período de 30 min
     em comida, .12 + .3·valor, vezes (1,2 − .5·laço); 4 períodos, 8 se há casa de tabuletas viva a <650 px, com foro 10% menor; 2 faltas = reintegração,
     rancor .3, falta na casa, Reify.shock) e commons_sub (o dono tem solidariedade >.6 e o titular é do mesmo grupo: o pedaço vira horta
     ou poço comunitário, l.commons). Só vale para quem tem pelo menos .3 de relação mútua, não é trapaceiro, está a menos de r+200 da matriz.
     Medidas: Sublotes.summary(s). cfg.sublotes=0 desliga. */
const Sublotes = (() => {
  'use strict';
  const {min,max,hypot,cos,sin,atan2,PI}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const PERIOD=30;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const B=s=>s.sub??={leases:[],serial:0};
  const foodOf=(s,a)=>s.econ.foodOf(a.stock);
  const keeperHouse=(s,x)=>(s.arch?.houses||[]).find(h=>!h.dead&&h.keeper!=null&&!s.all[h.keeper]?.dead&&hypot(h.x-x.x,h.y-x.y)<650);
  function pay(s,a,to,amt){let p=0;for(const k of s.econ.FOOD){if(p>=amt-1e-9)break;p+=s.econ.give(a,to,k,min(amt-p,a.stock[k]||0))}return p}
  const landless=(s,a)=>!s.lands.some(l=>!l.dead&&(l.owner===a.id||(l.group!=null&&l.group===a.group)));
  function site(s,l,r){
    for(let i=0;i<4;i++){
      const g=s.rng()*2*PI,d=.45*l.r,x=Math.round(l.x+d*cos(g)),y=Math.round(l.y+d*sin(g));
      if(s.world.bank(x,y)>=4&&!s.lands.some(o=>!o.dead&&o!==l&&o.parentLandUid===l.uid&&hypot(o.x-x,o.y-y)<o.r+r))return {x,y};
    }
    return null;
  }
  function make(s,parent,owner,tenure,r,idx,sp){
    const {x,y}=sp,N=Lands.nseg(r),id=s.landSerial++;
    const l={id,uid:'L'+id,kind:'land',x,y,r,size:Lands.SIZES[idx].k,idx,owner:owner.id,group:null,born:s.frame,parentLandUid:parent.uid,tenure,
      rules:{},fence:{h:new Array(N).fill(0),next:2,ang:atan2(parent.y-y,parent.x-x)},intr:0,breaches:0,recog:0,det:new Map(),
      worth01:parent.worth01,contested:0,paid:0,seen:false};
    s.register(l);s.lands.push(l);
    (parent.subs??=new Set()).add(owner.id);
    if(typeof Direito!=='undefined'&&tenure==='freehold')Direito.testemunha(s,l);
    return l;
  }
  function init(s){B(s)}
  function end(s,ls,why){
    if(ls.done)return;ls.done=true;
    const l=s.lands.find(x=>x.uid===ls.sub),p=s.lands.find(x=>x.uid===ls.parent);
    if(l)l.dead=true;
    if(p?.subs){const still=s.lands.some(x=>!x.dead&&x.parentLandUid===p.uid&&x.owner===ls.T);if(!still)p.subs.delete(ls.T)}
    tally(s,'subFim_'+why);
  }
  function minute(s){
    if(s.cfg.sublotes===0||typeof Lands==='undefined'||!s.lands)return;
    const b=B(s);
    for(const ls of b.leases){
      if(ls.done)continue;
      const a=s.all[ls.T],o=s.all[ls.O];
      if(!a||a.dead||!o||o.dead){end(s,ls,'morte');continue}
      if(s.tick<ls.next)continue;
      ls.next+=PERIOD;ls.n++;
      const paid=pay(s,a,o,ls.foro);tally(s,'subForo',paid);
      if(paid>=ls.foro-.05){ls.miss=0;Social.observe(s,o,a.id,true,.15)}
      else{
        ls.miss++;tally(s,'subFalta');
        if(ls.miss>=2){
          Social.observe(s,o,a.id,false,.5);Social.grudge(o,a.id,.3);
          const h=ls.reg!=null?(s.arch?.houses||[]).find(y=>y.id===ls.reg):null;
          if(h){h.faults=(h.faults||0)+1;if(typeof Reify!=='undefined')Reify.shock(a,'house:'+h.id)}
          end(s,ls,'reintegracao');continue;
        }
      }
      if(ls.n>=ls.term)end(s,ls,'prazo');
    }
    b.leases=b.leases.filter(l=>!l.done||s.tick-l.next<120);
    if(s.tick%20)return;
    // Novas cessões: uma por passada, da terra com mais sobra.
    const taken=new Set(b.leases.filter(l=>!l.done).map(l=>l.T));
    for(const p of s.lands){
      if(p.dead||p.commons||p.parentLandUid||p.idx<2||p.owner==null)continue;
      const o=s.all[p.owner];if(!o||o.dead||!o.adult)continue;
      const live=s.lands.filter(x=>!x.dead&&x.parentLandUid===p.uid).length;if(live>=(p.idx>=3?3:1))continue;
      let best=null,br=.3;
      for(const a of s.agents){
        if(a.dead||!a.adult||a===o||taken.has(a.id)||hypot(a.x-p.x,a.y-p.y)>p.r+200||!landless(s,a))continue;
        if(Social.cheater?.(o,a.id))continue;
        const r=min(Social.rel(o,a.id),Social.rel(a,o.id))+(typeof Direito!=='undefined'&&s.cfg.direito!==0?.3*Direito.de(s,a,p):0);if(r>br){br=r;best=a}
      }
      if(!best)continue;
      const r=p.idx>=3?Lands.SIZES[1].r:Lands.SIZES[0].r,idx=p.idx>=3?1:0,sp=site(s,p,r);if(!sp)continue;
      const h=keeperHouse(s,p),foro=(.12+.3*p.worth01)*(1.2-.5*min(1,br))*(h?.9:1),price=8*foro;
      const together=p.group!=null&&best.group===p.group;
      const tenure=together&&(o.solidarity||0)>.6?'commons_sub':foodOf(s,best)>=price+3?'freehold':foodOf(s,best)>=foro?'leasehold':null;
      if(!tenure)continue;
      const l=make(s,p,tenure==='commons_sub'?o:best,tenure,r,idx,sp);
      if(tenure==='commons_sub'){l.commons=true;l.group=p.group;tally(s,'subComum')}
      else if(tenure==='freehold'){tally(s,'subVenda');tally(s,'subPreco',pay(s,best,o,price))}
      else{
        b.leases.push({id:b.serial++,O:o.id,T:best.id,parent:p.uid,sub:l.uid,foro,next:s.tick+PERIOD,n:0,miss:0,term:h?8:4,reg:h?h.id:null,done:false});
        tally(s,'subArrendo');if(h){tally(s,'subRegistrado');h.leases=(h.leases||0)+1}
      }
      taken.add(best.id);
      s.emit('fence',best.id,best.name+' recebeu um pedaço da terra de '+o.name+' ('+tenure+(h&&tenure==='leasehold'?', registrado em tabuleta':'')+').',1,l.x,l.y);
      break;
    }
  }
  function summary(s){
    const t=s.tot||{},r=x=>+(x||0).toFixed(2);
    return {vendas:t.subVenda||0,preco:r(t.subPreco),arrendos:t.subArrendo||0,registrados:t.subRegistrado||0,foro:r(t.subForo),faltas:t.subFalta||0,reintegracoes:t.subFim_reintegracao||0,comuns:t.subComum||0,abertos:B(s).leases.filter(l=>!l.done).length};
  }
  return {init,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Sublotes',ordem:210,mod:Sublotes});