/* #439: reduzir a execucao do golpe depois de terminar o deslocamento. */
const AtaqueRapido = (() => {
  'use strict';
  function prepare(s, t) {
    if (s.cfg.fastStrike === 0 || t.strikeOriginalDuration != null) return;
    if (t.kind !== 'hunt' && t.kind !== 'assault' && !(t.kind === 'raid' && t.site?.kind === 'agent')) return;
    t.strikeOriginalDuration = t.dur;
    t.dur = Math.min(t.dur, Math.max(1, Math.ceil(t.dur * .10)));
  }
  function staminaFactor(t) {
    return t.strikeOriginalDuration == null ? 1 : t.strikeOriginalDuration / Math.max(1, t.dur);
  }
  return { prepare, staminaFactor };
})();
