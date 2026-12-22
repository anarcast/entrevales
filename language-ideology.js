/* Aplica a escada semântica da linguagem às metas ideológicas individuais. */
const LanguageIdeology = (() => {
  'use strict';
  const DOCTRINE={survive:'totemism',subsistence:'totemism',share:'share',exchange:'exchange',rite:'rite',protectSacra:'protectSacra',publicWork:'publicWork'};
  function minute(s){
    if(s.cfg.ideology===0||s.cfg.ideologyLanguageGate===0)return;
    for(const a of s.agents){
      if(a.dead)continue;
      const allowed=Lang.allowedIdeologies(s,a),goal=a.ideologyGoal?.kind,doctrine=DOCTRINE[goal];
      a.ideologyAllowed=allowed;
      if(goal&&!Lang.ideologyAllowed(s,a,doctrine)){
        const kind=(s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave?.stock)<2||a.energy<24)?'survive':'subsistence';
        a.ideologyBlocked={kind:goal,required:doctrine,level:Lang.level(s,a),frame:s.frame};
        a.ideologyGoal={kind,until:s.frame+120};a.ideologyId='ideol:'+kind;
      }
    }
  }
  return {minute};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'LanguageIdeology',ordem:140,mod:LanguageIdeology});
