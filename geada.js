/* Geada severa (SPEC Sobrevivência S14, Issue #325). Em inverno rigoroso (evento de geada na região, ou inverno com temperatura abaixo de .3),
     quem não tem proteção contra o frio perde vida aos poucos. A proteção é a de s.protect(a,c).cold, que já soma roupa (oficios.js: warm·cover),
     adaptação herdada e a casa (works.js): o limiar equivale a roupa quente com warm ≥ .6 (.8·.6 = .48). Déficit = (.48 − proteção)/.48. Gravidade
     = 1 na geada, ou (.3 − temp)/.3 no inverno frio. Dano por minuto = .4 · déficit · gravidade de vida (a.hp tem 100), pela causa 'frio' (Life.hurt).
     Quem está em caverna com fogueira acesa a <60 px conta metade do déficit (a fogueira esquenta). Sem valor fixado de peles nem de mutirão: o que
     já existe (oficios.js: needOf muda a escolha da roupa pela temperatura) passa a pesar porque a geada machuca. Medidas: Geada.summary(s)
     {minutos, dano, mortes}. cfg.geada=0 desliga. */
const Geada = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const LIM=.48;
  function severity(c){
    if(!c)return 0;
    if(c.event==='geada')return 1;
    return c.season==='inverno'&&c.temp<.3?(.3-c.temp)/.3:0;
  }
  function init(s){}
  function minute(s){
    if(s.cfg.geada===0||s.tick%1||!s.protect)return;
    let fires=null;
    for(const a of s.agents){
      if(a.dead)continue;
      const c=a.climate,g=severity(c);if(g<=0)continue;
      const P=s.protect(a,c).cold;if(P>=LIM)continue;
      let def=(LIM-P)/LIM;
      if(typeof Fogueiras!=='undefined'&&Fogueiras.lit){
        fires??=Fogueiras.lit(s);
        if(fires.some(f=>hypot(f.x-a.x,f.y-a.y)<60))def*=.5;
      }
      const dmg=.4*def*g;
      const hp0=a.hp;Life.hurt(s,a,dmg,'frio');
      tally(s,'geadaMin');tally(s,'geadaDano',dmg);
      if(a.dead&&hp0>0)tally(s,'geadaMortes');
    }
  }
  function summary(s){const t=s.tot||{};return {minutos:t.geadaMin||0,dano:+(t.geadaDano||0).toFixed(1),mortes:t.geadaMortes||0}}
  return {init,minute,summary,severity};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Geada',ordem:250,mod:Geada});