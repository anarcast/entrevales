/* mediacao.js — Mediação de disputas entre terceiros (SPEC Arbitragem e defesa privada/mútua, #179, parcial).
   A cada 4 min, para cada par de adultos a <350 px um do outro com rancor mútuo (cada um guarda ≥1,2 contra o outro), procura-se um MEDIADOR: adulto a <350 px de ambos,
   com laço ≥.25 com cada um, que não é parente de nenhum deles e não está em disputa com eles. Entre os candidatos vale o de maior prestígio (Life.prestige ≈ status+energia).
   Ele só intervém se vale a pena: ganho esperado = prestígio·laços − .1. A mediação tem chance (.25 + .5·laço médio com os dois) de dar certo (s.rng): os dois rancores caem
   a 40% e se observam como bons um do outro (peso .6) e com o mediador (peso .8); o mediador ganha laço +.06 com cada um. Cada parte paga ao mediador 0,3 de um alimento que tenha
   em mãos (≥1), de agente para agente (conservação não muda). Se falha, o rancor mantém e a tentativa não se repete por 12 min para o par. Sem custo para quem não tem comida:
   o mediador faz de graça só se o laço com a parte for ≥.5 (amizade). Contadores s.tot.mediacaoTent/Ok/Taxa. cfg.mediacao=0 desliga.
   NÃO feito: seguro de disputa pago antecipado, defesa paga/rotativa (exercito.js), o contraste anarcocapitalista × federativo, mediador institucional. Limiares são palpites meus. */
const Mediacao = (() => {
  'use strict';
  const { hypot, min, max } = Math;
  const T = s => s.tot ??= {};
  const recent = new WeakMap();
  const FOODS = ['f', 'g', 'm', 'r', 'y', 't', 'n', 'e'];
  function pay(from, to, k, amt) { if ((from.stock[k] || 0) >= amt) { from.stock[k] -= amt; to.stock[k] = (to.stock[k] || 0) + amt; return true } return false }
  function fee(s, party, med) {
    for (const k of FOODS) if ((party.stock[k] || 0) >= 1 && pay(party, med, k, .3)) { T(s).mediacaoTaxa = (T(s).mediacaoTaxa || 0) + .3; return true }
    return false;
  }
  function minute(s) {
    if (s.cfg.mediacao === 0 || s.tick % 4) return;
    const A = s.agents.filter(a => a.adult && !a.dead && a.grudge?.size);
    const done = new Set();
    for (const a of A) {
      for (const [jid, w] of a.grudge) {
        if (w < 1.2) continue;
        const b = s.all[jid]; if (!b || b.dead || !b.adult || (b.grudge?.get(a.id) || 0) < 1.2) continue;
        const key = a.id < b.id ? a.id + ':' + b.id : b.id + ':' + a.id;
        if (done.has(key)) continue; done.add(key);
        if (hypot(a.x - b.x, a.y - b.y) > 350) continue;
        const last = recent.get(s) ?? new Map(); recent.set(s, last);
        if (s.frame - (last.get(key) ?? -1e9) < 12 * 120) continue;
        let med = null, bp = 0;
        for (const m of A.length ? s.agents : []) {
          if (m === a || m === b || m.dead || !m.adult) continue;
          if (hypot(m.x - a.x, m.y - a.y) > 350 || hypot(m.x - b.x, m.y - b.y) > 350) continue;
          const ta = m.ties?.get(a.id) || 0, tb = m.ties?.get(b.id) || 0;
          if (ta < .25 || tb < .25 || Life.kin(m, a) || Life.kin(m, b)) continue;
          if ((m.grudge?.get(a.id) || 0) > .5 || (m.grudge?.get(b.id) || 0) > .5) continue;
          const p = Life.prestige(m) * min(1, (ta + tb) / 1.2);
          if (p > bp) { bp = p; med = m }
        }
        if (!med || bp < .1) continue;
        last.set(key, s.frame);
        const t = T(s); t.mediacaoTent = (t.mediacaoTent || 0) + 1;
        const lk = ((med.ties.get(a.id) || 0) + (med.ties.get(b.id) || 0)) / 2;
        if (s.rng() > .25 + .5 * min(1, lk)) continue;
        a.grudge.set(b.id, a.grudge.get(b.id) * .4); b.grudge.set(a.id, b.grudge.get(a.id) * .4);
        Social.observe(s, a, b.id, true, .6); Social.observe(s, b, a.id, true, .6);
        Social.observe(s, a, med.id, true, .8); Social.observe(s, b, med.id, true, .8);
        Social.tie(med, a, .06); Social.tie(med, b, .06);
        for (const p of [a, b]) if ((med.ties.get(p.id) || 0) < .5) fee(s, p, med);
        t.mediacaoOk = (t.mediacaoOk || 0) + 1;
        s.emit('rule', med.id, med.name + ' mediou a disputa entre ' + a.name + ' e ' + b.name + '.', 1, med.x, med.y);
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { tentativas: t.mediacaoTent || 0, acordos: t.mediacaoOk || 0, taxa: +(t.mediacaoTaxa || 0).toFixed(2) } };
  return { minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Mediacao', ordem: 100, mod: Mediacao });