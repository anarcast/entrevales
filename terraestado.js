/* Domínio do Estado sobre terra vaga (Issue #178: posse plural). Terra de dono individual morto some (lands.js). Se o local está dentro da região de um Estado vivo,
   ela passa ao governo dele em vez de sumir (l.state), com os súditos admitidos como de dentro (l.subs) — convive com ocupação, grupo, comum, arrendamento e aluguel,
   sem substituir nenhum. Sem Estado, nada muda. Se o Estado acaba, a terra volta a ser só de quem a titulava. cfg.terraEstado=0 desliga. */
const TerraEstado=(()=>{
  'use strict';
  const {hypot}=Math;
  const on=s=>s.cfg.terraEstado!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const alive=s=>(s.est?.states||[]).filter(t=>!t.dead);
  const subjects=(s,st)=>s.agents.filter(a=>!a.dead&&(st.groups?.has(a.group)||a.group<0&&st.region&&hypot(a.cave.x-st.region.x,a.cave.y-st.region.y)<st.region.r)).map(a=>a.id);
  // Chamado por lands.js antes de apagar a terra de um morto. true = o Estado ficou com ela.
  function escheat(s,l){
    if(!on(s)||l.group!=null||l.commons)return false;
    const st=alive(s).find(t=>t.region&&hypot(l.x-t.region.x,l.y-t.region.y)<t.region.r&&s.all[t.ruler]&&!s.all[t.ruler].dead);
    if(!st)return false;
    const novo=l.state==null;
    l.state=st.id;l.owner=st.ruler;l.subs=new Set(subjects(s,st));
    if(novo){tally(s,'terraEstado');s.emit('rule',st.ruler,'Uma terra sem dono passou ao governo de '+st.name+'.',1,l.x,l.y)}
    return true;
  }
  function minute(s){
    if(!on(s)||s.tick%5)return;
    for(const l of s.lands||[]){
      if(l.dead||l.state==null)continue;
      const st=alive(s).find(t=>t.id===l.state);
      if(!st){delete l.state;l.subs=new Set();continue}
      l.owner=st.ruler;l.subs=new Set(subjects(s,st));
    }
  }
  function summary(s){return {terras:(s.lands||[]).filter(l=>!l.dead&&l.state!=null).length,recebidas:s.tot?.terraEstado||0}}
  return {escheat,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'TerraEstado',ordem:262,mod:TerraEstado});