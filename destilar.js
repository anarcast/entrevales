/* Destilar (SPEC Sobrevivência S11, Issue #322). A operação 'destilar' mora na técnica (technic.js): bebida fermentada + vaso aguentando o fogo -> aguardente
   (achada por experimento, como as demais; rende pouco, quase não estraga, e por ser bebida forte vale mais). Aqui fica o banquete: o anfitrião que tem aguardente
   abre até .6 dela; quem come ali bebe uma dose (ânimo, laço e dívida maiores). Nada é norma: oferecer e ir seguem sendo decisões por valor. cfg.destilar=0 desliga. */
const Destilar=(()=>{
  'use strict';
  const {min,max}=Math,DOSE=.12;
  const on=s=>s.cfg.destilar!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const keys=s=>s.econ.KEYS.filter(k=>s.econ.GOODS[k].props?.spirit);
  const has=(s,a)=>{if(!on(s))return 0;let v=0;for(const k of keys(s))v+=(a.stock[k]||0)+(a.cave.stock[k]||0);return min(1,v/.4)};
  function open(s,a,fe){
    if(!on(s))return;
    let left=.6;
    for(const k of keys(s)){
      if(left<=.01)break;
      const x=s.econ.use(a,k,left);if(x<=0)continue;
      s.acc.input[k]=(s.acc.input[k]||0)+x;left-=x;fe.spirit=(fe.spirit||0)+x;
    }
    if(fe.spirit>0){tally(s,'destiladoServido',fe.spirit);tally(s,'banqueteComAguardente')}
  }
  function guest(s,h,a,fe){
    if(!on(s)||!(fe.spirit>0))return;
    const d=min(DOSE,fe.spirit),k=d/DOSE;fe.spirit-=d;
    a.sat=max(0,min(100,a.sat+7*k*(.3+a.cul[2])));
    Social.tie(a,h,.15*k);
    a.debtTo.set(h.id,(a.debtTo.get(h.id)||0)+.3*k);
    tally(s,'doses');
  }
  function summary(s){const t=s.tot||{};return {banquetes:t.banqueteComAguardente||0,servido:+(t.destiladoServido||0).toFixed(2),doses:t.doses||0,tipos:keys(s).map(k=>s.econ.GOODS[k].name)}}
  return {has,open,guest,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Destilar',ordem:281,mod:Destilar});