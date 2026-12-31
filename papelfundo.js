/* papelfundo.js — Quinhão por papel (RF-10, #727; completa descontos.js).
   descontos.js já deixa o grupo votar uma parte do que entra para quem vigia e para quem cuida das contas. Faltavam:
   PAPÉIS     também para quem trabalha na oficina do ferreiro, quem conduz o rito e quem está na tropa. Só se propõe se alguém faz o papel.
   DIREITO    quem fez o papel há menos de 4 min pode tirar a sua parte, dividida com os outros do mesmo papel, mesmo quando a cota ou o plano não dariam.
              Antes a parte só deixava de aparecer para os outros. ESPELHO: deixou o papel, perde o direito, e a parte serve a quem o assumir.
   MOTIVO     o quinhão guardado pesa em quem decide vigiar o fundo; parte vazia não pesa nada.
   CONTESTAR  se os papéis somam um quarto ou mais do que entra, o que sobra para os outros é quase nada e a maioria dos que não têm papel passa falta, a votação de revisão
              é antecipada. Nada cria comida. Sem s.rng. cfg.quinhaoPapel=0 desliga. Medidas: s.tot.papel_*. */
var PapelFundo = (() => {
  'use strict';
  const { min, max } = Math, FPM = 120, LEMBRA = 4 * FPM, FINS = ['forja', 'rito', 'luta'], PAPEIS = ['guarda', 'contas', ...FINS], FERRO = new Set(['forge', 'smelt', 'tendsmithy']);
  const on = s => s.cfg.quinhaoPapel !== 0 && s.cfg.descontos !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['papel_' + k] = (t['papel_' + k] || 0) + n };
  const dele = (a, f) => a.fund === f.id || f.group >= 0 && a.group === f.group;
  const tem = (s, a, f, fim) => on(s) && a.papel?.f === f.id && s.frame - (a.papel[fim] ?? -1e9) < LEMBRA;
  const dono = (s, a, f, fim) => Descontos.FIM[fim].dono(s, a, f), quem = (s, f, fim) => s.agents.filter(b => !b.dead && b.adult && dele(b, f) && dono(s, b, f, fim));
  const comida = (s, m) => s.econ.foodOf({ ...s.econ.bag(), ...m }); // a marca só lista o que tem
  const livre = (s, f) => s.econ.foodOf(f.stock) - PAPEIS.reduce((v, p) => v + comida(s, f.separado?.[p]), 0); // o que sobra para quem não tem papel
  const fins = s => on(s) ? FINS : [];
  function faz(s, a, f) {
    const t = a.task, L = []; if (f.guards?.has(a) || t?.site === f && (t.kind === 'guard' || t.kind === 'duty')) L.push('guarda'); if (t && FERRO.has(t.kind)) L.push('forja');
    if ((s.temples || []).some(x => !x.dead && x.officiant === a.id)) L.push('rito'); if (a.army != null) L.push('luta'); return L;
  }
  // Quanto a pessoa pode tirar pelos papéis que tem (social.js, allow).
  function direito(s, a, f, r) {
    if (!on(s) || !f.separado || !dele(a, f)) return 0; let q = 0;
    for (const p of PAPEIS) { const m = f.separado[p]?.[r] || 0; if (m > .02 && dono(s, a, f, p)) q += m / max(1, quem(s, f, p).length) } return min(q, f.stock[r] || 0);
  }
  // O que o quinhão acrescenta a quem pensa em vigiar: a parte que caberia, até o que a mão carrega, na mesma conta de quem busca comida (ctx.gain).
  function motivo(s, a, f, ctx) {
    if (!on(s) || !f?.separado?.guarda || !dele(a, f)) return 0; const n = quem(s, f, 'guarda'), q = comida(s, f.separado.guarda) / (n.length + (n.includes(a) ? 0 : 1)); const x = min(q, s.econ.hand(a)); return x > .05 ? max(0, ctx.gain('f', x)) : 0;
  }
  function minute(s) {
    if (!on(s)) return;
    for (const f of s.world.funds) {
      if (!f.built) continue; const U = s.agents.filter(a => !a.dead && a.adult && dele(a, f)); if (!U.length) continue; let vigia = false;
      for (const a of U) for (const p of faz(s, a, f)) { if (a.papel?.f !== f.id) a.papel = { f: f.id }; a.papel[p] = s.frame; if (p === 'guarda') vigia = true }
      // Medida do aceite: quanto se vigia com e sem quinhão guardado.
      const com = comida(s, f.separado?.guarda) > .3; tally(s, com ? 'minCom' : 'minSem'); if (vigia) tally(s, com ? 'vigiaCom' : 'vigiaSem');
      const D = f.desconto; if (!D) continue; const soma = PAPEIS.reduce((v, p) => v + (D[p]?.parte || 0), 0); if (soma < .25 || livre(s, f) / U.length > .4) continue;
      const fora = U.filter(a => !PAPEIS.some(p => D[p] && dono(s, a, f, p))), falta = fora.filter(a => s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock) < .7 * max(1, a.household || 1) || a.energy < 45).length;
      if (fora.length < 2 || falta * 2 <= fora.length) continue; const p = PAPEIS.filter(p => D[p]).sort((x, y) => D[y].parte - D[x].parte)[0];
      if (D[p].rever > s.frame && s.frame - (f.papelContesta || -1e9) > 6 * FPM) { f.papelContesta = s.frame; D[p].rever = s.frame; tally(s, 'contesta'); s.emit('rule', fora[0].id, 'Quem não tem papel no fundo ' + (f.id + 1) + ' passa falta e pede para rever: ' + Descontos.FIM[p].nome + '.', 1, f.x, f.y) }
    }
  }
  // O que se tirou pelo papel sai da marca daquele papel; senão daria para tirar a mesma parte de novo.
  // Vale também quando a cota já deixaria tirar: a paga de quem guarda é gasta primeiro, e parte gasta não chama mais ninguém.
  function tirou(s, a, f, r, q) { if (!on(s) || !dele(a, f)) return; let n = q; for (const p of PAPEIS) if (n > 1e-9 && dono(s, a, f, p)) n -= Descontos.gasta(s, f, p, r, n); if (q > n) tally(s, 'tirou', q - n) }
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('papel_')).map(([k, v]) => [k.slice(6), +v.toFixed(2)]));
  return { on, fins, tem, direito, motivo, minute, faz, tirou, livre, summary, PAPEIS };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'papelfundo', ordem: 309, mod: PapelFundo });
