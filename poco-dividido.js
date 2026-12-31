/* poco-dividido.js — Um poço dividido por dois grupos conforme o uso (TC-12, #796; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO §54.7, "Coisas de todos").
   Quando gente de dois grupos bebe do mesmo poço e ele vai mal (menos de .7), quem usa e vê o poço piorar pode ir falar com alguém do outro grupo.
   ACORDO: cada grupo limpa o poço na proporção do que usa (pessoas que beberam nos últimos 30 min). O outro lado aceita se o que o poço ainda
   vale para ele passa do trabalho que lhe cabe; quem quase não limpava perde sossego e só aceita quando o poço está pior. Dura 30 min; o uso é medido de novo ao renovar.
   DIREITO E DEVER (espelho): enquanto o acordo vale, o zelador não fecha o poço a ninguém dos dois grupos. O grupo atrasado em duas limpezas é avisado;
   se em 10 min não limpar nem uma vez, perde a vez por 10 min (volta a contar na limpeza seguinte). Quem está atrasado sente mais o dever de limpar.
   Não há acordo entre grupos em guerra. cfg.pocoDividido=0 desliga. Sem s.rng. Medidas: s.tot.pocod_*. */
var PocoDividido = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.pocoDividido !== 0 && s.cfg.agua !== 0;
  const tally = (s, k) => { const t = s.tot ??= {}; t['pocod_' + k] = (t['pocod_' + k] || 0) + 1 };
  const pocos = s => (s.wat?.wells || []).filter(w => !w.dead);
  // Pessoas de cada grupo que beberam nos últimos 30 min.
  function usos(s, w) {
    const m = new Map(); for (const [id, f] of w.users || []) { const a = s.all[id]; if (a && !a.dead && a.adult && a.group >= 0 && s.frame - f < 30 * FPM) m.set(a.group, (m.get(a.group) || 0) + 1) }
    return m;
  }
  const vale = (s, w) => on(s) && w.divide && w.divide.ate > s.frame ? w.divide : null;
  const parteDe = (s, a, w) => vale(s, w)?.lados[a.group] || null;
  // Limpezas que o grupo deve: a sua parte de tudo o que já se limpou, menos o que ele limpou.
  function atraso(D, g) { const L = Object.values(D.lados), total = L.reduce((v, l) => v + l.fez, 0); return D.lados[g].parte * (total + 1) - D.lados[g].fez }
  // Quanto vale para um grupo manter o poço: sobe conforme ele piora; menos o trabalho da parte que lhe caberia.
  const aceita = (b, w, parte) => 1.2 * (.85 - w.q) + .4 * ((b.solidarity ?? .5) - .5) - .45 * parte > 0;
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || !(a.group >= 0) || s.frame < (a.pocoAt || 0)) return; a.pocoAt = s.frame + 2 * FPM;
    for (const w of pocos(s)) {
      if (w.q > .7 || vale(s, w) || s.frame - (w.users.get(a.id) ?? -1e9) > 30 * FPM || s.frame < (w.semAcordo || 0)) continue;
      const U = usos(s, w), outros = [...U].filter(([g, n]) => g !== a.group && n >= 2 && !guerra(s, a.group, g)).sort((x, y) => y[1] - x[1])[0]; if ((U.get(a.group) || 0) < 2 || !outros) continue;
      let b = null, bd = 420; for (const x of s.agents) if (!x.dead && x.adult && x.group === outros[0] && w.users.has(x.id)) { const d = dist(a, x) - 60 * Social.rel(a, x.id); if (d < bd) { bd = d; b = x } }
      if (!b) continue;
      const parte = U.get(a.group) / (U.get(a.group) + outros[1]), v = 1.2 * (.85 - w.q) - .45 * parte * .5 - ctx.work(.2) - ctx.travel(b); if (v > 0) ctx.consider({ kind: 'dividirPoco', site: b, poco: w.uid, t: .2 }, v);
    }
  }
  const guerra = (s, g, h) => !!s.pol?.wars?.some(w => !w.over && (w.a === g && w.b === h || w.a === h && w.b === g));
  function finish(s, a, t) {
    const b = t.site, w = pocos(s).find(w => w.uid === t.poco); if (!on(s) || !w || !b || b.dead || b.group === a.group || b.group < 0 || dist(a, b) > 80 || vale(s, w) || guerra(s, a.group, b.group)) return 0;
    const U = usos(s, w), x = U.get(a.group) || 0, y = U.get(b.group) || 0; if (x < 1 || y < 1) return 0; tally(s, 'conversa');
    const pa = x / (x + y); if (!aceita(b, w, 1 - pa)) { w.semAcordo = s.frame + 8 * FPM; tally(s, 'recusa'); a.detail = b.name + ' não quis dividir o cuidado do poço.'; return 1 }
    w.divide = { ate: s.frame + 30 * FPM, desde: s.frame, lados: { [a.group]: { parte: pa, fez: 0 }, [b.group]: { parte: 1 - pa, fez: 0 } } };
    for (const [id] of w.excl || []) if (parteDe(s, s.all[id], w)) w.excl.delete(id);
    Social.tie(a, b, .1); Social.tie(b, a, .1); tally(s, 'acordo'); const pc = v => Math.round(100 * v) + '%';
    s.emit('rule', a.id, a.name + ' e ' + b.name + ' dividiram o poço entre os dois grupos: ' + pc(pa) + ' e ' + pc(1 - pa) + ' da limpeza, conforme o uso.', 1, w.x, w.y); a.detail = 'Combinou dividir o cuidado do poço.'; return 1;
  }
  // agua.js: quem limpou; quanto o dever pesa para quem está atrasado; e se o zelador pode fechar o poço a esta pessoa.
  function limpou(s, a, w) { const l = parteDe(s, a, w); if (l) { l.fez++; delete l.aviso; delete l.fora; tally(s, 'limpeza') } }
  function dever(s, a, w) { const l = parteDe(s, a, w); return l ? .35 * max(0, min(2, atraso(w.divide, a.group))) * (.6 + .4 * (a.cul?.[4] ?? .5)) : 0 }
  const protege = (s, a, w) => { const l = parteDe(s, a, w); return !!l && !(l.fora > s.frame) };
  const fora = (s, a, w) => { const l = parteDe(s, a, w); return !!l && l.fora > s.frame };
  function minute(s) {
    if (!on(s)) return;
    for (const w of pocos(s)) {
      const D = w.divide; if (!D) continue; if (D.ate <= s.frame) { w.divide = null; tally(s, 'venceu'); continue }
      const U = usos(s, w); for (const g in D.lados) {
        const l = D.lados[g]; if (!U.get(+g) || l.fora > s.frame || atraso(D, g) < 2) continue;
        if (l.aviso == null) { l.aviso = s.frame; tally(s, 'aviso') } else if (s.frame - l.aviso >= 10 * FPM) { l.aviso = s.frame; l.fora = s.frame + 10 * FPM; tally(s, 'suspenso'); s.emit('punish', null, 'Um grupo perdeu a vez no poço por não limpar a sua parte.', 0, w.x, w.y) }
      }
    }
  }
  const label = (s, a, t) => ['Combinando o cuidado do poço com ' + (t.site?.name || 'outro grupo'), 'talk'];
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('pocod_')));
  return { KINDS: new Set(['dividirPoco']), on, minute, options, finish, label, limpou, dever, protege, fora, usos, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'pocoDividido', ordem: 306, mod: PocoDividido });
