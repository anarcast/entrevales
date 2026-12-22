/* Fala como custo, não como muro (SPEC Reforma 1, R1-6; Issue #511). Antes, faltar um degrau de fala (conduct.js pactLanguageLevel) impedia o pacto. Agora:
   dois degraus ou mais ainda impedem; um degrau permite, mas cada lado pode lembrar a cláusula de um jeito (soma .3 à chance de mal-entendido que social.js já
   tem; quem acredita no pacto se sente traído, e a disputa pode chamar mediador). Um INTÉRPRETE perto (adulto a 160 px que fala no nível pedido com os dois e é
   conhecido de ambos) anula esse risco extra. Negociar pactos ensina a falar (+.03 na aptidão de cada lado). cfg.falaCusto=0 volta à trava antiga. */
const Fala=(()=>{
  'use strict';
  const {min,hypot}=Math;
  const on=s=>s.cfg.falaCusto!==0&&s.cfg.langAdicoGate!==0&&typeof Lang!=='undefined';
  const tally=(s,k)=>{const t=s.tot??={};t[k]=(t[k]||0)+1};
  // quantos degraus faltam para este par dizer estes termos (0 = dá)
  const gap=(s,a,b,terms)=>Math.max(0,Conduct.pactLanguageLevel(terms)-Lang.effective(s,a,b));
  const allows=(s,a,b,terms)=>on(s)&&gap(s,a,b,terms)===1;
  function interpreter(s,a,b,need){
    for(const c of s.agents){
      if(c===a||c===b||c.dead||!c.adult||hypot(c.x-a.x,c.y-a.y)>160)continue;
      if((c.ties.get(a.id)||0)<.1||(c.ties.get(b.id)||0)<.1)continue;
      if(Lang.effective(s,c,a)>=need&&Lang.effective(s,c,b)>=need)return c;
    }
    return null;
  }
  function learn(s,x){
    if(x.langLevel!=null)return;
    const skill=x.langSkill??s.cfg.langStartLevel??3;
    x.langSkill=min(x.writing_system?5:4,skill+.03);
  }
  function confusion(s,a,b,terms){
    if(!on(s))return 0;
    learn(s,a);learn(s,b);
    if(gap(s,a,b,terms)!==1)return 0;
    if(interpreter(s,a,b,Conduct.pactLanguageLevel(terms))){tally(s,'falaInterprete');return 0}
    tally(s,'falaRisco');return .3;
  }
  return {gap,allows,interpreter,confusion};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Fala',ordem:269,mod:Fala});