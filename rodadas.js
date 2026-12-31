/* rodadas.js — As rodadas da iteração participativa como fala de gente (TC-11, #795; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §54.3 a 54.6).
   Antes runJfi fazia tudo num instante e por todos. Agora: só quem está perto participa; cada rodada gasta tempo de cada um; quem é pouco solidário
   pede acima da sua parte, e da segunda rodada em diante alguém cuidadoso pode cobrar explicação (doença, ferida, fome ou casa grande valem);
   sem explicação corta. Com gente com fome a paciência acaba antes de fechar, e o grupo vive com a diferença.
   CONTAR O PLANO PASSADO: quem esteve na última conversa conta como terminou, e parte-se daqueles valores; se ninguém ali esteve nela, recomeça-se do que
   cada coisa custa hoje. VIZINHANÇA: da terceira rodada em diante fala um por vizinhança, em quem os vizinhos confiam, e os outros voltam ao que faziam.
   LIMITES: um grupo que viu os valores irem e voltarem sem fechar passa a exigir que cada rodada mude menos que a anterior; larga a regra se fechar sem ela.
   VOTO ENTRE PLANOS: se não fechou, quem facilita mostra três jeitos de cortar (todos por igual; primeiro quem precisa; menos de quem trabalhou mais) e
   cada um vota no que lhe serve e, conforme a solidariedade, no que serve a quem precisa. cfg.rodadasPlanos=0 desliga estas quatro partes.
   Sem s.rng. cfg.rodadas=0 desliga. Medidas: s.tot.rodada_*. */
var Rodadas = (() => {
  'use strict';
  const { max, min, hypot } = Math, PERTO = 260, FALA = 10, TETO = 1.1, VIZINHO = 180;
  const on = s => s.cfg.rodadas !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['rodada_' + k] = (t['rodada_' + k] || 0) + n };
  const presentes = (s, f, ms) => { const P = ms.filter(a => hypot(a.x - f.x, a.y - f.y) < PERTO); return P.length >= 2 ? P : null };
  const casa = a => max(1, a.household || 1);
  const explica = (a, ms) => !!(a.wound > .1 || Object.values(a.ills || {}).some(v => v > .2) || a.energy < 45 || casa(a) > 1.3 * ms.reduce((v, b) => v + casa(b), 0) / ms.length);
  const pede = a => 1 + max(0, .6 - (a.solidarity ?? .5));
  // Quanto da sua parte cada um leva nesta rodada (1 = a parte justa).
  function parte(s, a, ms, rodada) {
    const p = pede(a); if (rodada < 1 || p <= TETO || explica(a, ms)) return p;
    const cobra = ms.some(b => b !== a && (b.traits?.discipline ?? .5) > .5);
    if (!cobra) return p;
    if (rodada === 1) tally(s, 'cortado');
    return TETO;
  }
  // ---------- contar o passado, vizinhança, limites e voto ----------
  const mais = s => on(s) && s.cfg.rodadasPlanos !== 0;
  // Devolve true se os valores da última conversa valem; quem os conta gasta o seu tempo.
  function conta(s, C, ms) {
    if (!mais(s) || !C.rodSabem) return true;
    const q = ms.filter(a => C.rodSabem.has(a.id)).sort((a, b) => (b.traits?.discipline ?? .5) - (a.traits?.discipline ?? .5))[0];
    if (!q) { tally(s, 'esquecido'); return false }
    q.busyUntil = max(q.busyUntil || 0, s.frame) + FALA; tally(s, 'contado'); return true;
  }
  function falam(s, ms, rodada) {
    if (!mais(s) || rodada < 2) return ms;
    const L = []; for (const a of ms) { const v = L.find(v => hypot(v[0].cave.x - a.cave.x, v[0].cave.y - a.cave.y) < VIZINHO); if (v) v.push(a); else L.push([a]) }
    if (L.length < 2 || L.length === ms.length) return ms;
    tally(s, 'vizinhanca');
    return L.map(v => v.reduce((x, a) => { const c = v.reduce((n, b) => n + (b === a ? 0 : Social.rel(b, a.id)), 0); return !x || c > x.c ? { a, c } : x }, null).a);
  }
  // Mudança de valor nesta rodada; ant guarda a da rodada anterior, por bem.
  function muda(s, C, ant, k, d, rodada) {
    if (!mais(s)) return d;
    const p = ant[k]; if (p != null && p * d < 0) ant.voltou = true;
    if (C.rodLimite && rodada >= 1 && p != null && Math.abs(d) > .7 * Math.abs(p)) d = Math.sign(d) * .7 * Math.abs(p);
    ant[k] = d; return d;
  }
  function fim(s, C, ms, ant, fechou) {
    if (!mais(s)) return;
    C.rodSabem = new Set(ms.map(a => a.id));
    if (!fechou && ant.voltou && !C.rodLimite) { C.rodLimite = 1; tally(s, 'limite') }
    else if (C.rodLimite && fechou && !ant.voltou && ++C.rodLimite > 4) { C.rodLimite = 0; tally(s, 'limiteLargado') }
  }
  const NOMES = { igual: 'cortar de todos por igual', precisa: 'primeiro quem precisa', esforco: 'cortar menos de quem trabalhou mais' };
  // Reparte S[k] entre os pedidos q[k], por peso, sem dar a ninguém mais do que pediu.
  function reparte(ms, alloc, K, S, D, w) {
    const out = new Map(ms.map(a => [a.id, {}]));
    for (const k of K) {
      let resta = min(S[k], D[k]), L = ms.filter(a => alloc.get(a.id)?.[k] > 0); for (const a of L) out.get(a.id)[k] = 0;
      for (let v = 0; v < 6 && resta > 1e-9 && L.length; v++) {
        const t = L.reduce((n, a) => n + w(a) * alloc.get(a.id)[k], 0); if (t <= 1e-12) break; let deu = 0;
        for (const a of L) { const q = alloc.get(a.id)[k], o = out.get(a.id), x = min(q - o[k], resta * w(a) * q / t); o[k] += x; deu += x }
        resta -= deu; L = L.filter(a => out.get(a.id)[k] < alloc.get(a.id)[k] - 1e-9);
      }
    }
    return out;
  }
  // Devolve a divisão escolhida, ou null quando não há o que votar. Dois que discordam cortam por igual.
  function vota(s, f, C, ms, K, S, D) {
    if (!mais(s) || ms.length < 2 || !K.some(k => D[k] > S[k] + 1e-6)) return null;
    const pobre = new Set(ms.filter(a => explica(a, ms)).map(a => a.id)), nota = a => max(.05, C.rating.get(a.id) || 0);
    const P = { igual: reparte(ms, C.alloc, K, S, D, () => 1), precisa: reparte(ms, C.alloc, K, S, D, a => pobre.has(a.id) ? 4 : 1), esforco: reparte(ms, C.alloc, K, S, D, nota) };
    const vale = (p, id) => { let v = 0; const o = p.get(id); if (o) for (const k in o) v += o[k] * C.price[k]; return v }, votos = { igual: 0, precisa: 0, esforco: 0 };
    for (const a of ms) {
      let best = 'igual', bv = -1;
      for (const n in P) { let v = vale(P[n], a.id), outros = 0; for (const id of pobre) if (id !== a.id) outros += vale(P[n], id); v += (a.solidarity ?? .5) * outros / max(1, pobre.size); if (v > bv + 1e-9) { bv = v; best = n } }
      votos[best]++;
    }
    gasta(s, ms); const g = ms.length === 2 && Object.values(votos).every(v => v < 2) ? 'igual' : Object.keys(votos).reduce((x, n) => votos[n] > votos[x] ? n : x, 'igual');
    tally(s, 'voto'); tally(s, 'plano_' + g);
    if (C.rodPlano !== g) { C.rodPlano = g; s.events.push({ tick: s.tick, frame: s.frame, type: 'vote', agent: ms[0].id, text: 'Fundo ' + (f.id + 1) + ': a conversa não fechou a conta e votou-se ' + NOMES[g] + ' (' + votos[g] + ' de ' + ms.length + ').' }) }
    return P[g];
  }
  const paciencia = (s, ms) => ms.filter(a => a.energy < 45).length * 3 > ms.length ? 3 : 6;
  function gasta(s, ms) { for (const a of ms) a.busyUntil = max(a.busyUntil || 0, s.frame) + FALA; tally(s, 'fala', ms.length * FALA) }
  return { on, mais, presentes, explica, parte, paciencia, gasta, tally, conta, falam, muda, fim, vota, reparte };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'rodadas', ordem: 300, mod: Rodadas });
