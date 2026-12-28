/* urso.js — Hibernação do urso e caverna bloqueada (SPEC §24.6, #81).
   No inverno (s.climate.season===3) cada urso vivo, selvagem e solto (sem pen), a <650 px de uma caverna desabitada (sem dono vivo ou abandonada) e
   sem status, entra nela: n.hibernating=true, n.hcave=c, c.status='hibernating', e destrói 50% da comida solta (f, g, m, p) que ela guardava.
   Hibernando, o urso não anda nem caça (economy.js animals pula quem tem n.hibernating) e a caverna não pode ser ocupada (settle, aluguel de pouso).
   Na primavera (season===0) sai e libera a caverna. Despertar provocado: alguém a <40 px da entrada no inverno acorda o urso furioso (n.enraged até
   +10 min: persegue como predador comum); a caverna fica liberada e a ocupação humana é com a briga. Retomada coletiva e defumação com fogo:
   fogo aceso a <60 px da entrada (um fogo em s.fires) também o acorda (a retomada com fumaça); sem arma ou grupo, quem entra paga o risco.
   Contadores: s.tot.ursoHiberna, ursoComidaDestruida, ursoDespertoProvocado, ursoDespertoPrimavera, ursoDespertoFogo. cfg.hibernation=0 desliga. Sem s.rng. */
const Urso = (() => {
  'use strict';
  const FPM = 120, hyp = Math.hypot;
  const T = s => s.tot ??= {};
  const tally = (s, k, n = 1) => { const t = T(s); t[k] = (t[k] || 0) + n };
  const free = c => !c.status && !c.closed && (c.abandoned || !c.owner || c.owner.dead) && !c.camp;
  function wake(s, n, why, enrage) {
    const c = n.hcave; n.hibernating = false; n.hcave = null;
    if (c && c.status === 'hibernating') c.status = null;
    if (enrage) n.enraged = s.frame + 10 * FPM;
    tally(s, why);
  }
  function enter(s,n,c){
    n.hibernating = true; n.hcave = c; n.x = c.x; n.y = c.y; c.status = 'hibernating';
    let lost = 0;
    for (const k of ['f', 'g', 'm', 'p']) { const x = (c.stock?.[k] || 0) * .5; if (x > 0) { c.stock[k] -= x; lost += x; if (s.acc?.lost) s.acc.lost[k] = (s.acc.lost[k] || 0) + x } }
    tally(s, 'ursoHiberna'); tally(s, 'ursoComidaDestruida', lost);
    if (s.acc) s.acc.burned = (s.acc.burned || 0) + 0;
    s.emit('predator', null, 'Um urso se instalou numa caverna para hibernar.', 1, c.x, c.y);
  }
  function minute(s) {
    if (s.cfg.hibernation === 0 || s.tick % 5) return;
    const W = s.world, season = s.climate?.season;
    for (const n of W.animals) {
      if (n.dead || n.species !== 'urso' || n.pen) continue;
      if (n.hibernating) {
        if (n.hcave?.closed) continue; // trancado (tampa.js): só acorda quando reabrirem
        if (season === 0) { wake(s, n, 'ursoDespertoPrimavera', false); continue }
        const c = n.hcave; if (!c) { n.hibernating = false; continue }
        if (s.agents.some(a => !a.dead && a.task?.kind !== 'tampar' && hyp(a.x - c.x, a.y - c.y) < 40)) { wake(s, n, 'ursoDespertoProvocado', true); continue }
        if ((s.fires || []).some(f => hyp(f.x - c.x, f.y - c.y) < 60)) { wake(s, n, 'ursoDespertoFogo', false) }
        continue;
      }
      if (season !== 3 || UrsoInvasao.on(s)) continue;
      let best = null, bd = 650;
      for (const c of W.caves) {
        if (!free(c)) continue; const d = hyp(n.x - c.x, n.y - c.y); if (d >= bd) continue;
        // Portão reforçado e armadilhas na entrada (works.js, SPEC §24.6): o urso desiste da caverna com chance igual a 1,5 vezes a defesa de entrada; cada recusa gasta meia carga das armadilhas.
        const ed = s.cfg.portao === 0 || !s.entryDef ? 0 : s.entryDef(c);
        if (ed > 0 && s.rng() < Math.min(.9, 1.5 * ed)) { tally(s, 'ursoBarrado'); for (const w of s.works) if (w.done && w.charges !== 0 && w.type === 'armadilha' && hyp(w.x - c.x, w.y - c.y) < 45) w.charges = Math.max(0, (w.charges ?? 4) - .5); continue }
        bd = d; best = c;
      }
      if (!best) continue;
      enter(s,n,best);
    }
  }
  const summary = s => { const t = s.tot || {}; return { hibernando: (s.world?.animals || []).filter(n => n.hibernating).length, entraram: t.ursoHiberna || 0, comidaDestruida: +(t.ursoComidaDestruida || 0).toFixed(2), provocados: t.ursoDespertoProvocado || 0 } };
  return { minute, summary, free, enter };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Urso', ordem: 100, mod: Urso });