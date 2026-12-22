/* Custo de escala (Carson; Issue #177). Quanto maior o número de súditos, mais informação o centro perde: o que o Estado consegue de fato cobrar encolhe.
   Capacidade = 15 + 3 por agente de coerção + 1 por tabuleta guardada a menos de 650 px da sede; acima dela, fração = raiz(capacidade/súditos). Até ela, nada muda.
   Os fundos já têm custo de sobrecarga próprio (conselhos.js, C.load) e a coerção já se dilui com o tamanho (estado.js, enforcement); aqui é só a arrecadação.
   O que não é cobrado fica com o súdito (nada é criado nem destruído). cfg.escala=0 desliga. */
const Escala=(()=>{
  'use strict';
  const {sqrt,hypot}=Math;
  function info(s,st,n){
    if(s.cfg.escala===0||!st)return 1;
    let tb=0;for(const h of s.arch?.houses||[])if(!h.dead&&st.seat&&hypot(h.x-st.seat.x,h.y-st.seat.y)<650)tb+=h.tablets||0;
    const cap=15+3*(st.enforcers?.length||0)+tb;
    const f=n>cap?sqrt(cap/n):1;
    if(f<1){const t=s.tot??={};t.escalaPerda=(t.escalaPerda||0)+1-f}
    return f;
  }
  function summary(s){return {perdaAcumulada:+(s.tot?.escalaPerda||0).toFixed(2)}}
  return {info,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Escala',ordem:265,mod:Escala});