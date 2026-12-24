/* Sacra inalienáveis (SPEC §20.3, Issue #106; Gudeman). Poços, obras coletivas prontas (celeiro, praça, monumento) e casas de tabuletas são chaves de
     a.instBelief (Conduct.sacraKey): quem os trata como reais reage a qualquer ofensa. Aqui duas ofensas, ambas sem regra prévia: (1) APROPRIAÇÃO:
     ninguém cerca para si a terra que engloba (a menos de r do centro) um desses bens; claimland é barrado (Sacra.blocked, 1 linha em lands.js,
     s.tot.sacraCercoBarrado) e um cercado que já os engloba (porque o bem veio depois) vira l.commons, o bem passa a ser de todos, em vez de gerar
     invasão; (2) DANO: fogo ateado por alguém (t.firedBy) a menos de 50 px de um bem inalienável dispara sanção imediata (Conduct.sacraViolation:
     abalo da crença, rancor e reprovação de quem o tem por real) uma vez por foco e bem; o autor também perde a confiança de quem acreditava no
     bem (efeito próprio da sacraViolation). Medidas: Sacra.summary(s). cfg.sacra=0 desliga. */
const Sacra = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  function objects(s){
    const out=[];
    for(const w of s.wat?.wells||[])if(!w.dead&&w.uid)out.push(w);
    for(const w of s.works||[])if(w.done&&w.collective!==false&&(w.type==='praca'||w.type==='monumento'||w.type==='celeiro'||w.collective))out.push(w);
    for(const h of s.arch?.houses||[])if(!h.dead)out.push({...h,kind:'tablets'});
    if(s.cfg.sacraCirculacao!==0&&typeof SacraCirculacao!=='undefined')out.push(...SacraCirculacao.objects(s));
    if(typeof SacraHist!=='undefined')out.push(...SacraHist.objects(s));
    return out;
  }
  function blocked(s,x,y,r){
    if(s.cfg.sacra===0)return false;
    return objects(s).some(o=>o.x!=null&&hypot(o.x-x,o.y-y)<(r||70)*.9);
  }
  function init(s){s.sacraSeen=new Set()}
  function minute(s){
    if(s.cfg.sacra===0||typeof Conduct==='undefined')return;
    if(s.tick%3)return;
    const list=objects(s);if(!list.length)return;
    // Dano por fogo.
    if(s.fires?.length){
      const seen=s.sacraSeen??=new Set();
      for(const t of s.fires){
        if(t.firedBy==null)continue;const a=s.all[t.firedBy];if(!a||a.dead)continue;
        for(const o of list){
          if(o.kind==='sacra')continue; // SacraCirculacao contabiliza a perda física uma vez.
          if(o.x==null||hypot(o.x-t.x,o.y-t.y)>50)continue;
          const key=(o.uid||o.id)+'|'+(t.id??Math.round(t.x)+','+Math.round(t.y));
          if(seen.has(key))continue;seen.add(key);
          const n=Conduct.sacraViolation(s,a,o);tally(s,'sacraFogo');tally(s,'sacraFogoReacao',n||0);
        }
      }
    }
    // Cercado que já engloba um bem inalienável: vira comum.
    if(s.tick%30===0)for(const l of s.lands||[]){
      if(l.dead||l.commons||l.parentLandUid)continue;
      if(list.some(o=>o.x!=null&&hypot(o.x-l.x,o.y-l.y)<l.r*.5)){l.commons=true;l.recog=0;l.seen=false;l.rules={};l.det?.clear?.();tally(s,'sacraCercoComum')}
    }
  }
  function summary(s){const t=s.tot||{};return {cercosBarrados:t.sacraCercoBarrado||0,cercosComuns:t.sacraCercoComum||0,fogos:t.sacraFogo||0,reacao:+(t.sacraFogoReacao||0).toFixed(2)}}
  return {init,minute,blocked,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Sacra',ordem:220,mod:Sacra});
