/* dissuasao.js — Agressão endógena: medo da reação no começo, lei depois (RE-11, Issue #385;
   docs/planos/SPEC_AGRESSAO_ENOGENA_HOBBESIANA.md). Duas linhas em Social.raidCost (social.js) chamam este módulo; raidCost vale para
   o saque (economy.js), a agressão e o furto (conduct.js).
   1) Freio moral abstrato (.31·pressão·(.2+confiança) + .32·altruísmo·solidariedade) pesa conforme o Estado é real para quem age:
      clamp((crença no próprio Estado − .20)/.35). Sem Estado, ou com Estado em que ninguém crê, esse termo some. Parentesco, amizade,
      pactos, rancor, grupo e estranhamento seguem no raidCost como estavam: não são lei. A amizade ganha um termo próprio (.25·laço/2, a.ties),
      para que a falta de lei não apague o laço pessoal (no raidCost o laço só multiplicava o freio moral).
   2) Dissuasão física: o que a resistência do alvo (economy.js resistance, já na chance de sucesso) não cobre. Aliados e parentes do
      alvo a até 70 px contra a força de quem ataca e cúmplices perto, e o risco de se ferir diante de um alvo mais forte. Alvo dormindo:
      risco ÷2,4; fraco ou ferido (energia<25 ou hp<40): a parte do próprio alvo ÷1,5. Alvo isolado já não tem aliados (e raidOpp, #111,
      premia o isolamento), então não há ×1,6 à parte. Uma varredura por chamada.
   As 4 fases da spec são o resultado a medir, não um estado gravado. cfg.dissuasao=0 volta exatamente ao antigo (sem sorteio aqui).
   Medidas por minuto: s.acc.dissMoral (soma do freio moral retirado), s.acc.dissFis (soma da dissuasão física). */
const Dissuasao = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const power=(s,x)=>(x.strength||1)*(1+.3*(s.econ.toolTier(x,'spear')||0));
  // Crença de quem age no próprio Estado (reify.js, chave 'state:<id>'); 0 sem Estado.
  function stateBelief(s,a){
    if(typeof Estado==='undefined'||!Estado.stateOf)return 0;
    const st=Estado.stateOf(s,a);if(!st)return 0;
    return a.instBelief?.['state:'+st.id]?.s||0;
  }
  function moralWeight(s,a){return clamp((stateBelief(s,a)-.20)/.35)}
  // Base do raidCost: o freio moral abstrato vezes o peso do Estado, mais a amizade.
  function base(s,a,victim,moral){
    if(s.cfg.dissuasao===0)return moral;
    const w=moralWeight(s,a);
    s.acc.dissMoral=(s.acc.dissMoral||0)+moral*(1-w);
    const tie=victim?clamp((a.ties?.get(victim.id)||0)/2):0;
    return moral*w+.25*tie;
  }
  // Dissuasão física somada ao custo, só contra uma pessoa.
  function physical(s,a,victim,site){
    if(s.cfg.dissuasao===0||!victim||victim.dead)return 0;
    const at=site&&site.x!=null?site:victim,home=hypot(victim.x-at.x,victim.y-at.y)<=70;
    let allies=0,crew=0;
    for(const b of s.agents){
      if(b===a||b===victim||b.dead||!b.adult||Math.abs(b.x-at.x)>70||Math.abs(b.y-at.y)>70||hypot(b.x-at.x,b.y-at.y)>70)continue;
      if(Life.canFight&&!Life.canFight(b))continue;
      if(victim.group>=0&&b.group===victim.group||Life.kin(b,victim))allies+=power(s,b);
      else if(a.group>=0&&b.group===a.group)crew+=power(s,b);
    }
    const att=max(.5,power(s,a)),weak=victim.energy<25||(victim.hp??100)<40;
    let risk=.45*allies/max(.5,att+crew)+(home?.2*clamp(power(s,victim)/att,0,3)/(weak?1.5:1):0);
    if(home&&victim.task?.kind==="sleep")risk/=2.4;
    s.acc.dissFis=(s.acc.dissFis||0)+risk;
    return risk;
  }
  return {stateBelief,moralWeight,base,physical};
})();
