/* R1-2: investimentos na mesma unidade de valor de um turno. */
const Valor=(()=>{
  'use strict';
  const on=s=>s.cfg.valorProjeto!==0;
  const FPM=120,clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
  const segurancaOn=s=>on(s)&&s.cfg.horizonteSeguranca!==0;
  const horizons=new WeakMap();
  function horizonte(s,a,vida=Infinity){
    if(!segurancaOn(s)||!a)return Math.max(0,Math.min(12,vida));
    const h=a.cave, cached=horizons.get(a);
    if(cached?.s===s&&cached.frame===s.frame&&cached.home===h)return Math.max(0,Math.min(vida,cached.value));
    if(!a.valorResidencia||a.valorResidencia.uid!==h?.uid)a.valorResidencia={uid:h?.uid,desde:s.frame};
    const reserve=(s.econ?.FOOD||[]).reduce((v,k)=>v+(a.stock?.[k]||0)+(h?.stock?.[k]||0),0);
    const food=clamp(reserve/(3*Math.max(1,a.household||1)));
    const energy=clamp(((a.energy??100)-30)/65);
    const threat=clamp(Math.max(a.danger||0,a.threat||0));
    const security=Math.sqrt(food*energy)*(1-threat);
    const residence=clamp((s.frame-(a.valorResidencia?.desde??s.frame))/(20*FPM));
    let children=0,ties=0,land=0;
    for(const id of a.kids||[]){const b=s.all?.[id];if(b&&!b.dead&&!b.adult)children++}
    for(const [id,w] of a.ties||[]){const b=s.all?.[id];if(b&&!b.dead&&b.cave&&h&&Math.hypot(b.cave.x-h.x,b.cave.y-h.y)<450)ties+=Math.max(0,w)}
    for(const l of s.lands||[])if(!l.dead&&(l.owner===a.id||a.group>=0&&l.group===a.group)&&h&&Math.hypot(h.x-l.x,h.y-l.y)<l.r+150)
      land=Math.max(land,clamp(l.recog||0));
    const roots=.35*residence+.25*clamp(children/2)+.25*clamp(ties/3)+.15*land;
    const patience=typeof Comportamento!=='undefined'&&Comportamento.on(s)?1.4-.8*(Comportamento.prefs(a).discountRate??.5):1;
    const value=(4+36*security*(.2+.8*roots))*patience;
    horizons.set(a,{s,frame:s.frame,home:h,value});
    return Math.max(0,Math.min(vida,value));
  }
  // Relative to the R1 scale (12 minutes), a later harvest is discounted by
  // the agent's own horizon. Immediate costs are paid at today's value.
  const desconto=(s,a,espera)=>segurancaOn(s)?Math.exp(5.5/12-Math.max(0,espera)/horizonte(s,a)):1;
  const projetosOn=s=>on(s)&&s.cfg.projetoAberto!==0;
  function alvo(o){
    if(o.kind==='found'||o.kind==='contribute'){
      const w=o.work||o.at||o.site;
      return {tipo:'obra',id:o.work?.uid||null,design:o.design||o.work?.type,x:w.x,y:w.y};
    }
    if(o.kind==='digditch'){
      const d=o.ditch,p=d?.b||o.plan?.cen;
      return p?{tipo:'vala',id:d?.uid||null,x:p.x,y:p.y}:null;
    }
    if(o.kind==='fenceland'||o.kind==='placebox'&&!o.reparo){
      return {tipo:'terra',id:o.site?.uid,x:o.site?.x,y:o.site?.y};
    }
    if(o.caveProject&&(o.kind==='prepareCave'||o.kind==='settle'))return {tipo:'abrigo',id:o.site?.uid,x:o.site?.x,y:o.site?.y};
    if(o.kind==='build'){
      return {tipo:'fundo',id:o.site?.uid,design:o.proj,x:o.site?.x,y:o.site?.y};
    }
    return null;
  }
  function same(a,b){
    return !!a&&!!b&&a.tipo===b.tipo&&a.design===b.design&&
      (a.id&&b.id?a.id===b.id:Math.hypot(a.x-b.x,a.y-b.y)<150);
  }
  function iniciarEscolha(s,a){
    if(!projetosOn(s)||!a.adult)return;
    if(a.projeto?.vence<=s.frame)a.projeto=null;
    a._valorChoice={mean:a.vAvg??.5,candidate:null};
  }
  function observar(s,a,o,value){
    if(!projetosOn(s)||!a.projeto||!a._valorChoice||!same(a.projeto.alvo,alvo(o)))return;
    const C=a._valorChoice;
    if(!C.candidate||value>C.candidate.value)C.candidate={...o,value};
  }
  function escolher(s,a,best,requested){
    const C=a._valorChoice;delete a._valorChoice;
    if(!projetosOn(s)||!a.adult||!C||requested)return requested||best;
    const pending=C.candidate;
    if(pending&&pending.value<C.mean)a.projeto=null;
    // Urgent bodily needs and immediate danger can interrupt an investment.
    if(a.projeto&&pending&&pending.value>=C.mean&&(a.energy??100)>=45&&(a.threat||0)<.5){
      best=pending;
      (s.tot??={}).projetosRetomados=(s.tot.projetosRetomados||0)+1;
    }
    const target=alvo(best);
    if(target&&best.value>=C.mean){
      if(!same(a.projeto?.alvo,target)){
        a.projeto={alvo:target,passo:0,valor:best.value,vence:s.frame+4*FPM};
        (s.tot??={}).projetosIniciados=(s.tot.projetosIniciados||0)+1;
      }else{
        if(target.id)a.projeto.alvo=target;
        a.projeto.valor=best.value;
      }
    }
    return best;
  }
  function avancar(s,a,t,got){
    if(!projetosOn(s)||!a.projeto||!same(a.projeto.alvo,alvo(t))||!(got>0))return;
    const p=a.projeto;p.passo++;p.vence=s.frame+4*FPM;
    if(t.work?.done||t.ditch?.built||t.kind==='build'&&t.proj==='fund'&&t.site.built||t.kind==='settle'&&t.caveProject)a.projeto=null;
  }
  function projeto(s,a,{fluxoPorMin,vida=Infinity,turnosFaltam=1,custoMaterial=0,partilha=1,chanceTerminar=1,custoTurno=0}){
    const turnos=Math.max(1,turnosFaltam);
    const chance=Math.max(0,Math.min(1,chanceTerminar));
    const beneficio=fluxoPorMin*horizonte(s,a,vida)*chance*partilha;
    return (beneficio-custoMaterial)/turnos-custoTurno;
  }
  return {on,segurancaOn,horizonte,desconto,projeto,iniciarEscolha,observar,escolher,avancar};
})();
