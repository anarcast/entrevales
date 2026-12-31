/* zelo.js — Cuidar do que foi feito e repartir o ganho (OR-21, #759, parte sem a OR-19; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §6.3 a §6.9).
   Medido em 31/12, 26 min, oito mapas sem esta peça: 27 depósitos de fundo caíram de podres, muitos em uso, com 9 consertos ao todo. Consertar
   muitas vezes compensava para alguém, e outra coisa compensava mais: não era tarefa de ninguém.
     1. QUEM CUIDA. Quando dois ou mais dos que usam se encontram junto do que se gasta (depósito do fundo, poço, vala), um propõe quem mantém e por que razão:
          ofereceu  quem pensa nos outros e é constante se oferece · vez  sem voluntário, quem propõe preza a igualdade: revezam os que aceitarem
          parte     sem voluntário nem rodízio: quem mais usa, se aceitar.  Ninguém aceitou: fica sem ninguém, e tenta-se outro dia. A conversa toma tempo.
        AGIR: não cria ato. Quem aceitou pesa o conserto como quem responde por todos (o ganho inteiro, conforme sua disciplina) e não só a sua parte. E conserta
        também de passagem: se já está junto do depósito e compensa, para e faz, com a mesma madeira e o mesmo tempo, mais o de buscar a madeira em casa.
        ESPELHO: os outros contam com ele, conforme a confiança, e consertam menos; quem vê o conserto confia mais em quem fez. Se deixa apodrecer, perde
        confiança e o cuidado volta a ser de ninguém. Quem se ofereceu e cuida sempre sozinho cansa e pede rodízio.
     2. QUEM GANHOU. Oito minutos depois de pronta uma obra coletiva, cada um que trabalhou nela vê se a usou. a.colheu guarda isso, e na próxima obra de outro
        ele acredita no ganho prometido conforme o que já colheu. Quem ficou de fora EXIGE PARTE a quem propõe; aceito, trabalha como antes. Na vala, a parte é um lote
        livre na beira. Quem prometeu e não deu paga uma refeição, se tem de sobra, ou perde a confiança.
   Muro e torre servem a quem é do fundo, mesmo sem ir lá; ponte não entra. Sem s.rng. cfg.zelo=0 desliga. Medidas: s.tot.zelo_*. */
var Zelo = (() => {
  'use strict';
  const { min, max, hypot, round } = Math, FPM = 120, PERTO = 170, JULGA = 8 * FPM, dist = (a, b) => hypot(a.x - b.x, a.y - b.y), clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const on = s => s.cfg.zelo !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['zelo_' + k] = (t['zelo_' + k] || 0) + n };
  const viva = (s, id) => { const a = s.all[id]; return a && !a.dead ? a : null }, disc = a => a.strategy?.discipline ?? .5, soli = a => a.solidarity ?? .5, igual = a => a.moralVec?.equality ?? a.cul?.[3] ?? .5;

  // ---------- O que se gasta ----------
  const estado = o => o.kind === 'fund' ? o.madeira ?? 1 : o.kind === 'well' ? o.q / Math.max(.01, o.q0) : 1 - (o.silt || 0);
  const nome = o => o.kind === 'fund' ? 'o depósito do fundo ' + (o.id + 1) : o.kind === 'well' ? 'o poço' : 'a vala';
  function coisas(s) { const L = s.world.funds.filter(f => f.built && f.madeira != null && f.madeira < .97); for (const w of s.wat?.wells || []) if (!w.dead) L.push(w); for (const d of s.wat?.ditches || []) if (!d.dead && d.built) L.push(d); return L }
  function lotes(s, d) { return d.cells.map(u => s.objects.get(u)).filter(Boolean) }
  const donoDe = (a, c) => a.claims.has(c.uid) || c.crop?.planter === a.id;
  function usam(s, o) {
    const A = s.agents.filter(a => !a.dead && a.adult); if (o.kind === 'fund') return A.filter(a => a.fund === o.id);
    if (o.kind === 'well') return A.filter(a => dist(a.cave, o) < 220 || s.frame - (o.users.get(a.id) ?? -1e9) < 20 * FPM); const C = lotes(s, o); return A.filter(a => C.some(c => donoDe(a, c)));
  }
  const uso = (s, o, a) => o.kind === 'fund' ? (o.depositors?.get(a.id) || 0) + (o.saidas || []).filter(x => x.a === a.id).reduce((v, x) => v + x.q, 0) : o.kind === 'well' ? (o.users.has(a.id) ? 1 : 0) : lotes(s, o).filter(c => donoDe(a, c)).length;

  // ---------- Combinar quem cuida ----------
  const RAZAO = { ofereceu: 'se ofereceu', vez: 'é a vez', parte: 'é quem mais usa' };
  const daVez = o => o.zelo ? o.zelo.quem[o.zelo.i % o.zelo.quem.length] : null;
  function propor(s, o, U) {
    if ((o.zeloTenta || 0) > s.frame || U.length < 2) return; const P = U.filter(a => !a.dentro && a.task?.kind !== 'sleep' && a.energy > 30 && dist(a, o) < PERTO); if (P.length < 2) return;
    const q = P.reduce((x, y) => disc(y) + soli(y) > disc(x) + soli(x) ? y : x); // quem repara primeiro que aquilo se gasta
    for (const a of P) { a.busyUntil = max(a.busyUntil || 0, s.frame + 10); if (typeof LivroTempo !== 'undefined') LivroTempo.fala(s, a, 10, 'reuniao') }
    const v = P.filter(a => soli(a) >= .6 && disc(a) >= .4).sort((x, y) => soli(y) * disc(y) - soli(x) * disc(x))[0]; let razao = null, quem = [];
    if (v) { razao = 'ofereceu'; quem = [v.id] }
    else if (igual(q) >= .5) { const A = P.filter(a => a === q || soli(a) + disc(a) + Social.rel(a, q.id) >= 1.3); if (A.length > 1) { razao = 'vez'; quem = A.map(a => a.id) } }
    if (!razao) { const m = P.reduce((x, y) => uso(s, o, y) > uso(s, o, x) ? y : x); if (uso(s, o, m) > 0 && disc(m) >= .4) { razao = 'parte'; quem = [m.id] } }
    if (!razao) { o.zeloTenta = s.frame + 5 * FPM; tally(s, 'recusado'); return }
    o.zelo = { quem, i: 0, razao, por: q.id, desde: s.frame, feitos: 0, outros: 0 }; o.teveZelo = true; tally(s, 'combinado'); tally(s, razao);
    s.emit('rule', quem[0], quem.length > 1 ? quem.length + ' pessoas combinaram revezar para cuidar d' + nome(o) + '.' : s.all[quem[0]].name + ' ficou de cuidar d' + nome(o) + ': ' + RAZAO[razao] + '.', 0, o.x, o.y);
  }
  // A parte do ganho de todos que a pessoa pesa ao pensar em consertar. Gancho em FundoGrupo.mend e em agua.js.
  function peso(s, a, o, parte) {
    const z = on(s) && o?.zelo; if (!z) return parte; const c = daVez(o); if (c === a.id) return parte + (1 - parte) * (.5 + .5 * disc(a));
    return estado(o) > .3 && viva(s, c) ? parte * (1 - Social.rel(a, c)) : parte;
  }
  const separada = (s, o) => typeof Descontos !== 'undefined' && Descontos.on(s) && Descontos.tem(o, 'conserto', 'w') >= 1;
  const demora = (s, a, o) => .3 + (a.stock.w >= 1 || separada(s, o) ? 0 : 2 * dist(a.cave, o) / 170); // minutos: 170 px por minuto a pé
  // A última conta que o responsável fez do conserto, para quem já está ali: vale por três minutos, para quando ele passar.
  function pesou(s, a, f, l, conta) { if (on(s) && f.zelo && daVez(f) === a.id) { const t = demora(s, a, f); a.zeloVale = { f: f.id, l, v: conta(t), t: s.frame, demora: t } } }
  function passagem(s, o, a) {
    const x = a.zeloVale; if (o.kind !== 'fund' || !x || x.f !== o.id || x.v <= 0 || s.frame - x.t > 3 * FPM || estado(o) > .6 || a.dentro || a.task?.kind === 'sleep' || a.energy < 30 || dist(a, o) > 80) return;
    const t = demora(s, a, o); if (t > x.demora + .05) return; a.zeloVale = null; // a conta era com a madeira na mão
    if (FundoGrupo.repair(s, a, x.l)) { a.busyUntil = max(a.busyUntil || 0, s.frame + round(t * FPM)); tally(s, 'passagem') }
  }
  // Consertou. Quem usa e está por perto vê.
  function fez(s, a, o) {
    if (!on(s) || !o) return; const z = o.zelo; tally(s, z ? daVez(o) === a.id ? 'cuidou' : 'ajudou' : 'semCombinar'); for (const b of usam(s, o)) if (b !== a && dist(a, b) < PERTO) Social.observe(s, b, a.id, true, .3); if (!z) return;
    if (daVez(o) !== a.id) { z.outros++; return } z.feitos++; if (z.razao === 'vez') z.i++;
    else if (z.razao === 'ofereceu' && z.feitos - z.outros >= 3 && soli(a) < .85) { o.zelo = null; o.zeloTenta = 0; tally(s, 'cansou'); s.emit('rule', a.id, a.name + ' cansou de cuidar sozinho d' + nome(o) + '.', 0, o.x, o.y) }
  }
  function caiu(s, o) { if (!on(s)) return; tally(s, o.zelo || o.teveZelo ? 'caiuComDono' : 'caiuSemDono'); o.zelo = null; o.zeloTenta = 0; o.teveZelo = false }
  function cuida(s) {
    for (const o of coisas(s)) {
      const U = usam(s, o), z = o.zelo; if (!z) { propor(s, o, U); continue }
      z.quem = z.quem.filter(id => { const a = viva(s, id); return a && U.includes(a) }); if (!z.quem.length) { o.zelo = null; tally(s, 'partiu'); continue }
      // Na vez de quem está doente ou longe, passa ao seguinte.
      const c = s.all[daVez(o)]; if (z.quem.length > 1 && estado(o) <= .6 && (c.energy < 30 || c.hp < 40 || dist(c, o) > 520)) { z.i++; continue }
      if (estado(o) < .15) { let n = 0; for (const b of U) if (b !== c && dist(b, o) < PERTO) { Social.observe(s, b, c.id, false, .3); n++ } if (n) { o.zelo = null; o.zeloTenta = s.frame; tally(s, 'falhou') } }
    }
  }

  function every10(s) { if (on(s)) for (const o of s.world.funds) if (o.built && o.zelo && estado(o) <= .6) { const c = viva(s, daVez(o)); if (c) passagem(s, o, c) } }

  // ---------- Quem ganhou ----------
  const NAOUSO = /^(contribute|found|build|placebox|construct|deliver|upgrade|clear|fence)/;
  function usou(s, a, t) {
    if (!on(s) || !t?.site || NAOUSO.test(t.kind)) return; const c = t.site; if (c.ditch && t.kind === 'harvest') { const d = s.objects.get(c.ditch); if (d) (d.usou ??= new Map()).set(a.id, (d.usou.get(a.id) || 0) + 1) }
    if (c.x != null && ['market', 'roam', 'follow', 'gather', 'court', 'hunt'].includes(t.kind)) return; for (const w of s.works || []) if (w.done && !w.dead && c.x != null && w.builders?.size && Works.DESIGNS[w.type]?.collective && dist(w, c) < 30) (w.usou ??= new Map()).set(a.id, (w.usou.get(a.id) || 0) + 1);
  }
  function ganhou(s, w, a) {
    if (w.kind === 'ditch') return !!w.usou?.has(a.id) || lotes(s, w).some(c => donoDe(a, c)); if (w.type === 'muro' || w.type === 'torre') return w.fund != null && a.fund === w.fund; return !!w.usou?.has(a.id);
  }
  function julga(s, w, por, B) {
    w.prontaEm ??= s.frame; if (w.julgada || s.frame - w.prontaEm < JULGA) return; w.julgada = true;
    for (const id of B) {
      const a = viva(s, id); if (!a) continue; const g = ganhou(s, w, a), C = a.colheu ??= { n: 0, s: 0 }; C.n++; if (g) C.s++; tally(s, g ? 'ganhou' : 'naoGanhou'); if (g || !w.parte?.has(id)) continue;
      // Exigiu parte, foi aceito e nada veio: quem prometeu paga ou perde a confiança.
      const p = viva(s, por); if (!p || p === a) continue; let q = 1; if (s.econ.foodOf(p.stock) > 3 && dist(p, a) < 200) { for (const k of s.econ.FOOD) { if (q <= 1e-9) break; q -= s.econ.give(p, a, k, q) } } if (q <= 1e-9) tally(s, 'pagou'); else { Social.observe(s, a, p.id, false, .8); tally(s, 'faltouPalavra') }
    }
  }
  // Quanto 'a' acredita no ganho da obra de outro, pelo que já colheu das que ajudou a erguer. Começa em 1.
  function fe(s, a, w, por = w?.starter ?? w?.owner) { const C = on(s) && a.colheu; return !C || por === a.id || w?.parte?.has(a.id) ? 1 : (2 + C.s) / (2 + C.n) }
  const abertas = s => [...(s.works || []).filter(w => !w.done && !w.dead && Works.DESIGNS[w.type]?.collective), ...(s.wat?.ditches || []).filter(d => !d.dead && !d.built)];
  function conversa(s, a, b) {
    if (!on(s) || !a.colheu && !b.colheu) return; for (const [x, y] of [[a, b], [b, a]]) {
      if (!x.colheu || fe(s, x, null, -1) > .7) continue; for (const w of abertas(s)) {
        if ((w.starter ?? w.owner) !== y.id || w.parte?.has(x.id) || w.negou?.has(x.id) || dist(x.cave, w) > 700) continue; tally(s, 'exigiu');
        if (Social.rel(y, x.id) >= .25 && (soli(y) + igual(y) >= .8 || (w.builders?.size || 0) < 3)) { (w.parte ??= new Map()).set(x.id, s.frame); tally(s, 'prometeu') } else (w.negou ??= new Set()).add(x.id);
      }
    }
  }
  function lote(s, d) { for (const id of d.parte?.keys() || []) { const a = viva(s, id); if (!a || lotes(s, d).some(c => donoDe(a, c))) continue; const c = lotes(s, d).find(c => !c.crop && !c.claims?.size && c.arable); if (c) { Social.claim(s, a, c, 1); tally(s, 'lote') } } }
  function minute(s) {
    if (!on(s)) return; cuida(s); for (const w of s.works || []) if (w.done && !w.dead && w.builders?.size && w.type !== 'ponte' && Works.DESIGNS[w.type]?.collective) julga(s, w, w.starter, w.builders.keys());
    for (const d of s.wat?.ditches || []) if (d.built && !d.dead) { if (!d.loteDado) { d.loteDado = true; lote(s, d) } julga(s, d, d.owner, d.builders) }
  }

  // ---------- Mostrar ----------
  function texto(s, o) {
    if (!on(s) || !o.built || o.madeira == null) return []; const z = o.zelo, L = ['Quem cuida do depósito'], e = 'madeira ' + round(100 * clamp(o.madeira)) + '% boa'; if (!z) return [[L[0], 'ninguém · ' + e]];
    const c = s.all[daVez(o)]?.name || 'alguém'; return [[L[0], (z.razao === 'vez' ? z.quem.length + ' revezam, agora ' + c : c + ', ' + RAZAO[z.razao]) + ' · ' + (z.feitos ? z.feitos + (z.feitos > 1 ? ' consertos · ' : ' conserto · ') : '') + e]];
  }
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('zelo_')).map(([k, v]) => [k.slice(5), v]));
  return { on, peso, pesou, fez, caiu, usou, fe, conversa, minute, every10, texto, summary, estado, propor, julga, daVez };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Zelo', ordem: 232, mod: Zelo });
