/* #439: reduzir a execucao do golpe depois de terminar o deslocamento. */
const AtaqueRapido = (() => {
  'use strict';
  function mobile(s,t) {
    return (s.cfg.fastStrike !== 0 || typeof ArmasDistancia!=='undefined'&&ArmasDistancia.closeOn(s)) && !!t.site && (t.kind === 'hunt' || t.kind === 'assault' || t.kind === 'raid' && t.site.kind === 'agent');
  }
  function inRange(a,t,s) {
    const base=t.kind==='hunt'?60:t.kind==='raid'?85:80;
    const range=s&&typeof ArmasDistancia!=='undefined'?ArmasDistancia.range(s,a,t,base):base;
    return Math.hypot(a.x-t.site.x,a.y-t.site.y)<=range;
  }
  function prepare(s, t) {
    if (s.cfg.fastStrike===0||!mobile(s,t)) return;
    t.strikeOriginalDuration ??= t.dur;
    t.dur = Math.min(t.dur,2);
  }
  function staminaFactor(t) {
    return t.strikeOriginalDuration == null ? 1 : t.strikeOriginalDuration / Math.max(1, t.dur);
  }
  // Na caca, o golpe dura 2 quadros em vez de dezenas, mas cada um cobrava o esforco da cacada inteira. O primeiro golpe
  // em um bicho paga inteiro; os seguintes pagam pelo tempo que passou desde o anterior, ate completar a duracao original.
  // Golpe em pessoa segue pagando inteiro, para nao baratear a agressao. cfg.golpeEsforco=0 volta ao antigo.
  function effortShare(s,a,t) {
    const full=t.strikeOriginalDuration;
    if(!full||t.kind!=='hunt'||s.cfg.golpeEsforco===0)return 1;
    const last=a.lastStrike,gap=last&&last.site===t.site?s.frame-last.frame:Infinity;
    a.lastStrike={site:t.site,frame:s.frame};
    return gap>=full?1:Math.max(.05,gap/full);
  }
  return { prepare, staminaFactor, mobile, inRange, effortShare };
})();
