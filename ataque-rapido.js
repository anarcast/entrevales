/* #439: reduzir a execucao do golpe depois de terminar o deslocamento. */
const AtaqueRapido = (() => {
  'use strict';
  function mobile(s,t) {
    return s.cfg.fastStrike !== 0 && !!t.site && (t.kind === 'hunt' || t.kind === 'assault' || t.kind === 'raid' && t.site.kind === 'agent');
  }
  function inRange(a,t) {
    const range=t.kind==='hunt'?60:t.kind==='raid'?85:80;
    return Math.hypot(a.x-t.site.x,a.y-t.site.y)<=range;
  }
  function prepare(s, t) {
    if (!mobile(s,t)) return;
    t.strikeOriginalDuration ??= t.dur;
    t.dur = Math.min(t.dur,2);
  }
  function staminaFactor(t) {
    return t.strikeOriginalDuration == null ? 1 : t.strikeOriginalDuration / Math.max(1, t.dur);
  }
  return { prepare, staminaFactor, mobile, inRange };
})();
