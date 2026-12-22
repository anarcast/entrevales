/* migrante.js — Custos de entrada do migrante e acolhimento (SPEC Demografia §6, D9, #270).
   Estranho = adulto sem grupo ou de grupo diferente do dono da caverna mais próxima (<400 px) cujo estranhamento cultural (Life.estrangement) com esse dono passa de .35.
   O custo de entrada já existe espalhado: confiança rel·(1−.65·estranhamento) (social.js), conhecimento do poço (agua.js) e reconhecimento de terra (lands.js, recog<.5).
   Este módulo MEDE quem é estranho e acolhe: a cada noite que o estranho dorme na caverna de um nativo (Urbano.lodge/lodged), em troca de aluguel ou guarda, registra a
   convivência pacífica em a.hosp[dono] e o estranhamento entre os dois cai: Life.estrangement × 1/(1+.12·noites) (life.js; cfg.acolhimento=0 desliga).
   Naturalização: estranho que passa a ter o mesmo grupo do anfitrião (a.group===dono.group≥0) conta em s.tot.migrNaturalizado (uma vez). Saídas: s.migr {estranhos, hospedados,
   naturalizados}, s.tot.migrNoites. cfg.migrante=0 desliga o módulo. Sem s.rng. */
const Migrante = (() => {
  'use strict';
  const T = s => s.tot ??= {};
  const near = (s, a) => { let best = null, bd = 400; for (const c of [...s.world.caves, ...(s.world.camps || [])]) { if (!c.owner || c.owner.dead || c.owner === a) continue; const d = Math.hypot(a.x - c.x, a.y - c.y); if (d < bd) { bd = d; best = c.owner } } return best };
  function hosted(s, a, host) {
    if (s.cfg.migrante === 0 || !a || !host) return;
    const e = Life.estrangement(a, host); if (e <= .35 && !(a.hosp?.has(host.id))) return;
    (a.hosp ??= new Map()).set(host.id, (a.hosp.get(host.id) || 0) + 1);
    T(s).migrNoites = (T(s).migrNoites || 0) + 1;
  }
  function minute(s) {
    if (s.cfg.migrante === 0 || s.tick % 5) return;
    let est = 0, hosp = 0, nat = 0;
    for (const a of s.agents) {
      if (a.dead || !a.adult) continue;
      const h = near(s, a); if (!h) continue;
      const stranger = (a.group < 0 || a.group !== h.group) && Life.estrangement(a, h) > .35;
      if (stranger) { est++; if (a.hosp?.get(h.id)) hosp++ }
      else if (a.hosp) for (const [id, n] of a.hosp) { const o = s.all[id]; if (o && !o.dead && n >= 2 && a.group >= 0 && a.group === o.group && !a.naturalizado) { a.naturalizado = true; nat++; T(s).migrNaturalizado = (T(s).migrNaturalizado || 0) + 1 } }
    }
    s.migr = { estranhos: est, hospedados: hosp, naturalizados: T(s).migrNaturalizado || 0 };
  }
  // Trégua de chegada (D9, #270): quem dorme sob o teto de um anfitrião é hóspede dele. O anfitrião e os do grupo dele pagam mais caro para atacar o hóspede:
  // +.5 no custo do saque (raidCost, social.js) quando a pessoa passou 1 noite ou mais ali, crescendo até 3 noites (.5·min(1,noites/3)). cfg.migranteTruce=0 desliga.
  function truce(s, a, victim) {
    if (s.cfg.migrante === 0 || s.cfg.migranteTruce === 0 || !victim?.hosp?.size) return 0;
    let best = 0;
    for (const [id, n] of victim.hosp) {
      const h = s.all[id]; if (!h || h.dead) continue;
      if (a === h || (a.group >= 0 && a.group === h.group)) best = Math.max(best, .5 * Math.min(1, n / 3));
    }
    if (best > 0) T(s).migrTreguas = (T(s).migrTreguas || 0) + 1;
    return best;
  }
  const summary = s => ({ ...(s.migr || {}), noites: (s.tot || {}).migrNoites || 0, treguas: (s.tot || {}).migrTreguas || 0 });
  return { minute, hosted, truce, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Migrante', ordem: 100, mod: Migrante });