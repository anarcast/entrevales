/* lugar-fim.js — Dizer para que serve (CO-4, #769; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §27 e §40.1).
   Um lugar (qualquer um de Lugares) ganha um FIM quando alguém passa a dizer "aqui se cuida de doente". Nada disso está marcado no código: conta-se quem faz o quê
   onde, e o fim tem quatro origens, guardadas porque dizem quem pode desfazer:
     uso     três pessoas de duas casas ou mais fizeram ali o mesmo em doze minutos: pegou. Sem uso por vinte minutos, fica vago.
     dono    o dono que já atendeu ali gente de fora e quer continuar (solidariedade, ou a ajuda que recebe de volta) diz que a casa serve para isso.
     acordo  obra de uso comum: os presentes que usam o lugar votam, cada um pelo que viveu ali e pela confiança em quem propõe.
     ordem   lugar do fundo com quem planeja: a pessoa manda pelo que ela mesma viveu.
   Outro ato que passe a ter o dobro de gente toma o lugar do primeiro (mudar); com três pessoas, vira segundo fim tolerado, se quem manda não se incomoda.
   FAMA: cada pessoa guarda o que viu ou ouviu (a.lugares): onde, para quê, quantas vezes foi e quantas deu certo. Passa na conversa. Quem não ouviu, não sabe.
   O DOENTE que sabe de um lugar de cura pode ir até lá esperar (única tarefa nova, `procuracura`): vale o que tratar-se vale, vezes a chance que ela dá ao lugar, menos
   o caminho. Voltou sem ser tratada, a chance cai. O nome e o fim não curam nem apressam nada; quem cura é quem estiver lá.
   NOME: a primeira pessoa de cada grupo a falar do lugar o batiza pelo que conheceu dele; quem ouve de alguém do grupo repete. Nomes não entram em conta.
   Por ora só o fim de tratar move gente; os outros têm fama e nome. Sem s.rng. cfg.lugarFim=0 desliga. Medidas: s.tot.fim_*. */
var LugarFim = (() => {
  'use strict';
  const { min, max, hypot, round } = Math, FPM = 120, RAIO = 90, JANELA = 12 * FPM, VAGO = 20 * FPM, KINDS = new Set(['procuracura']);
  const on = s => s.cfg.lugarFim !== 0 && typeof Lugares !== 'undefined' && Lugares.on(s), dist = (a, b) => hypot(a.x - b.x, a.y - b.y), clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['fim_' + k] = (t['fim_' + k] || 0) + n };
  const ATO = { tratar: { diz: 'cuidar de doente', casa: 'casa de cura' }, cozinhar: { diz: 'cozinhar para outros', casa: 'cozinha' }, fabricar: { diz: 'fabricar peças', casa: 'oficina' }, trocar: { diz: 'trocar', casa: 'lugar de troca' }, celebrar: { diz: 'festejar e celebrar', casa: 'casa de festa' }, ensinar: { diz: 'ensinar', casa: 'casa de ensino' }, guardar: { diz: 'guardar e pegar comida', casa: 'casa de guardar' }, amparar: { diz: 'amparar quem não dá conta sozinho', casa: 'casa de amparo' } };
  const DE = { cook: 'cozinhar', setpot: 'cozinhar', craft: 'fabricar', process: 'fabricar', forge: 'fabricar', smelt: 'fabricar', market: 'trocar', feast: 'celebrar', rite: 'celebrar', ritual: 'celebrar', attend: 'celebrar', apprentice: 'ensinar', fund: 'guardar', cuidar: 'amparar' };
  const chave = o => o.kind + ':' + (o.uid ?? o.id), livro = s => s.lugarFins ??= new Map(), pos = o => ({ x: o.x ?? o.a?.x, y: o.y ?? o.a?.y });
  const acha = (s, k) => { const L = livro(s).get(k); return L && !L.o.dead ? L : null };
  function perto(s, p) { let b = null, bd = RAIO; for (const o of Lugares.objects(s)) { if (o.kind === 'work' && !o.done || ['fund', 'ditch', 'smithy'].includes(o.kind) && !o.built) continue; const q = pos(o), d = hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = o } } return b }
  // ---------- contar o uso ----------
  // Alguém fez um ato num ponto, com ou para outras pessoas. Devolve o lugar.
  function fez(s, a, ato, p, com = []) {
    if (!on(s)) return null; let o = perto(s, p); if (!o) return null; if (typeof Predio !== 'undefined') o = Predio.sala(s, o, ato); const k = chave(o); let L = livro(s).get(k); if (!L) livro(s).set(k, L = { k, o, usos: {}, fim: null, segundo: null, nomes: {} });
    const U = L.usos[ato] ??= new Map(); for (const b of [a, ...com]) if (b && !b.dead) U.set(b.id, { t: s.frame, faz: b === a || !!U.get(b.id)?.faz && s.frame - U.get(b.id).t < JANELA }); if (ato === 'tratar') { L.curou = { t: s.frame, por: a.id }; for (const b of com) { b.curadoEm = { t: s.frame, k }; const x = b.lugares?.get(k + '|tratar'); if (x && b.task?.kind !== 'procuracura') { x.foi++; x.deu++ } else if (!x) (L.tratados ??= new Map()).set(b.id, (L.tratados.get(b.id) || 0) + 1) } }
    return L;
  }
  function gente(s, L, ato, j = JANELA) { const U = L.usos[ato]; if (!U) return []; for (const [id, u] of U) if (s.frame - u.t > VAGO || s.all[id]?.dead) U.delete(id); return [...U].filter(([, u]) => s.frame - u.t <= j).map(([id]) => s.all[id]) }
  const casas = P => new Set(P.map(a => a.cave)).size, pegou = P => P.length >= 3 && casas(P) >= 2;
  // Vai aos olhos de quem usa e de quem está por perto.
  function sabe(s, a, L, ato, de = null) {
    const M = a.lugares ??= new Map(), k = L.k + '|' + ato; let x = M.get(k); if (!x) { const p = pos(L.o); M.set(k, x = { k: L.k, ato, x: p.x, y: p.y, desde: s.frame, foi: 0, deu: 0, fama: 0,  de: de?.id ?? null, nome: null }); if (M.size > 12) M.delete(M.keys().next().value) }
    const n = ato === 'tratar' && L.tratados?.get(a.id); if (n) { x.foi += n; x.deu += n; L.tratados.delete(a.id) } // já foi tratada ali antes de o lugar ter fama
    x.nome = nomeia(s, a, L, ato, de); x.t = s.frame; return x;
  }
  // ---------- nome ----------
  function nomeia(s, a, L, ato, de) {
    const g = a.group >= 0 ? 'g' + a.group : 'a' + a.id; if (L.nomes[g]) return L.nomes[g]; const dito = de?.lugares?.get(L.k + '|' + ato)?.nome; if (dito && (a.group < 0 || de.group === a.group)) return L.nomes[g] = dito;
    // Batiza pelo que conhece: quem trabalha ali, se tem laço com essa pessoa; a água ou o fogo, se já os usa; senão, o ato.
    const quem = L.curou && ato === 'tratar' ? s.all[L.curou.por] : [...(L.usos[ato] || [])].filter(([, u]) => u.faz).map(([id]) => s.all[id])[0], tipo = L.o.kind === 'well' || L.o.type === 'poco' ? 'poço' : L.o.kind === 'hearth' ? 'fogueira' : L.o.kind === 'temple' ? 'templo' : L.o.kind === 'fund' ? 'depósito' : null;
    const n = quem && quem !== a && (a.ties?.get(quem.id) || 0) > .25 ? 'a casa de ' + quem.name : tipo && dist(a.cave, pos(L.o)) < 300 ? (tipo === 'fogueira' ? 'a ' : 'o ') + tipo + (ato === 'tratar' ? ' dos doentes' : ' de ' + ATO[ato].diz.split(' ')[0]) : (ato === 'trocar' ? 'o ' : 'a ') + ATO[ato].casa;
    tally(s, 'nome'); return L.nomes[g] = n;
  }
  // ---------- dar, mudar e perder o fim ----------
  function poe(s, L, ato, origem, por) {
    const velho = L.fim; L.fim = { ato, origem, por: por?.id ?? null, desde: s.frame }; if (L.segundo?.ato === ato) L.segundo = null; tally(s, velho ? 'mudou' : 'nasceu'); tally(s, origem); tally(s, 'de_' + ato);
    const P = gente(s, L, ato); for (const a of P) sabe(s, a, L, ato); for (const a of s.agents) if (a.adult && !a.dead && dist(a, pos(L.o)) < 140) sabe(s, a, L, ato); if (por) sabe(s, por, L, ato); const p = pos(L.o), quem = por || P[0];
    s.emit('rule', quem?.id ?? null, ({ uso: 'De tanto uso, um lugar passou a ser conhecido por ' + ATO[ato].diz, dono: quem?.name + ' disse que sua casa serve para ' + ATO[ato].diz, acordo: 'Combinaram que um lugar serve para ' + ATO[ato].diz, ordem: quem?.name + ' mandou que um lugar servisse para ' + ATO[ato].diz })[origem] + (quem?.lugares?.get(L.k + '|' + ato)?.nome ? ': ' + quem.lugares.get(L.k + '|' + ato).nome : '') + '.', 1, p.x, p.y);
  }
  const dono = (s, o) => { const d = Lugares.dono(s, o); return d?.tipo === 'pessoa' && s.all[d.id] && !s.all[d.id].dead ? s.all[d.id] : null }, chefe = (s, o) => { if (o.kind !== 'fund') return null; const C = s.cons?.F?.[o.id]; return C && Object.values(C.goodRegimes || {}).concat(C.regime).includes('plano') ? s.agents.find(a => a.id === C.planner && !a.dead) || null : null };
  const comum = o => ['work', 'temple', 'hearth', 'well', 'fund'].includes(o.kind);
  // Quanto a pessoa quer que ali se faça isso: o que ela mesma usou, mais o que usam as pessoas de quem gosta, menos o incômodo.
  function quer(s, a, L, ato) { const P = gente(s, L, ato); if (!P.length) return 0; const w = clamp((s.cfg.altruism ?? 1) * (a.solidarity ?? .5)); return (P.includes(a) ? 1 : 0) + w * P.filter(b => b !== a).reduce((v, b) => v + Social.rel(a, b.id), 0) / max(1, P.length) - incomoda(s, a, ato) }
  const incomoda = (s, a, ato) => ato === 'tratar' ? .3 * (typeof Health !== 'undefined' && Health.sick(a) < .1 ? 1 : 0) * (1 - (a.solidarity ?? .5)) : .1;
  function revisa(s, L) {
    const N = {}; for (const ato in L.usos) { const P = gente(s, L, ato); if (P.length) N[ato] = P } const atos = Object.keys(N).sort((x, y) => N[y].length - N[x].length); const D = dono(s, L.o), C = chefe(s, L.o);
    if (L.fim) {
      const f = L.fim, vivo = gente(s, L, f.ato, VAGO).length, manda = f.por != null && f.origem !== 'uso' ? s.all[f.por] : null; if (!vivo && s.frame - f.desde > VAGO && (f.origem !== 'dono' || !D || D.dead || D.id !== f.por || quer(s, D, L, f.ato) <= 0)) { L.fim = L.segundo; L.segundo = null; tally(s, 'vago'); s.emit('rule', null, 'Um lugar deixou de servir para ' + ATO[f.ato].diz + ': ninguém mais vai.', 1, pos(L.o).x, pos(L.o).y); return }
      const o = atos.find(x => x !== f.ato); if (!o || !pegou(N[o])) { if (L.segundo && !gente(s, L, L.segundo.ato, VAGO).length) L.segundo = null; return } const Q = manda && !manda.dead ? manda : D || C;
      if (N[o].length >= 2 * (N[f.ato]?.length || 0) && (f.origem === 'uso' || !Q || quer(s, Q, L, o) > quer(s, Q, L, f.ato))) { poe(s, L, o, f.origem === 'uso' || !Q ? 'uso' : f.origem, Q); if (N[f.ato]) L.segundo = { ...f }; return }
      if (!L.segundo) { if (!Q || quer(s, Q, L, o) > 0) { L.segundo = { ato: o, origem: 'uso', por: null, desde: s.frame }; tally(s, 'tolerou'); for (const a of N[o]) sabe(s, a, L, o) } else if (!(L.naoQuis > s.frame)) { L.naoQuis = s.frame + VAGO; tally(s, 'nao_tolerou') } } return;
    }
    for (const ato of atos) {
      const P = N[ato];
      if (D && L.usos[ato].get(D.id)?.faz && P.some(b => b.cave !== D.cave) && P.length >= 2) { const volta = P.filter(b => b !== D).reduce((v, b) => v + max(0, Social.rel(D, b.id)), 0) / (P.length - 1); if ((D.solidarity ?? .5) * .5 + volta * .5 - incomoda(s, D, ato) > .3) { poe(s, L, ato, 'dono', D); return } }
      if (C && (P.includes(C) || quer(s, C, L, ato) > .3) && P.length >= 2) { poe(s, L, ato, 'ordem', C); return }
      if (!D && comum(L.o) && P.length >= 2 && !(L.votou > s.frame)) { const R = s.agents.filter(a => a.adult && !a.dead && !a.dentro && dist(a, pos(L.o)) < 140); if (R.length >= 3 && R.some(a => P.includes(a))) { const Q = R.filter(a => P.includes(a))[0]; L.votou = s.frame + 6 * FPM; for (const a of R) a.busyUntil = max(a.busyUntil || 0, s.frame + 10); const sim = R.filter(a => a === Q || quer(s, a, L, ato) + .5 * Social.rel(a, Q.id) > .15).length; if (2 * sim > R.length) { poe(s, L, ato, 'acordo', Q); return } tally(s, 'recusou') } }
      if (pegou(P)) { poe(s, L, ato, 'uso', null); return }
    }
  }
  function every10(s) { if (!on(s)) return; for (const a of s.agents) { const t = a.task, ato = t && !a.dead && DE[t.kind]; if (ato && (!t.site || t.site.x == null || dist(a, t.site) < RAIO) && !(a.fimVisto?.ato === ato && s.frame - a.fimVisto.t < FPM)) { a.fimVisto = { ato, t: s.frame }; fez(s, a, ato, a) } } }
  function minute(s) {
    if (!on(s)) return; for (const [k, L] of livro(s)) { if (L.o.dead) { livro(s).delete(k); continue } revisa(s, L); if (!L.fim && !Object.keys(L.usos).some(x => L.usos[x].size)) livro(s).delete(k) }
    // Quem passa por um lugar com fim em uso vê o que se faz ali.
    for (const L of livro(s).values()) for (const f of [L.fim, L.segundo]) if (f && gente(s, L, f.ato, 2 * FPM).length) { const p = pos(L.o); for (const a of s.agents) if (a.adult && !a.dead && !a.lugares?.has(L.k + '|' + f.ato) && dist(a, p) < RAIO) { sabe(s, a, L, f.ato); tally(s, 'viu') } }
  }
  // ---------- a notícia ----------
  function meet(s, a, b) {
    if (!on(s) || !a.lugares?.size && !b.lugares?.size || Lang.intel(a, b) < .35) return;
    for (const [q, w] of [[a, b], [b, a]]) { let n = null; for (const x of q.lugares?.values() || []) { if (w.lugares?.has(x.k + '|' + x.ato) || !acha(s, x.k) || chance(x) < .15) continue; if (!n || x.ato === 'tratar' && n.ato !== 'tratar') n = x } if (!n) continue; const y = sabe(s, w, acha(s, n.k), n.ato, q); y.fama = chance(n) * (.5 + .5 * max(0, Social.rel(w, q.id))); tally(s, 'contou') }
  }
  // A chance que a pessoa dá de dar certo ir lá: começa no que viu ou ouviu e se corrige com as próprias idas.
  const chance = x => ((x.fama || .5) + x.deu) / (1 + x.foi);
  // ---------- ir se tratar ----------
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || !a.lugares?.size || a.dentro || typeof Health === 'undefined') return; const g = Health.sick(a); if (g < (a.enfOff ? .15 : .1) || a.energy < 15 || s.frame - (a.curadoEm?.t ?? -1e9) < 2 * FPM || a.naoCura > s.frame) return;
    let cre = .05; for (const [k, b] of a.cures || []) if ((a.ills?.[k.split('|')[0]] || 0) > 0) cre = max(cre, b.m); // o melhor remédio em que acredita para o que tem; é a conta de quem trata, em health.js
    for (const x of a.lugares.values()) { if (x.ato !== 'tratar') continue; const site = { x: x.x, y: x.y + 14, kind: 'spot', uid: 'cura' + x.k }; if (dist(a, x) > 900) continue; ctx.consider({ kind: 'procuracura', site, lugar: x.k, t: .5 }, chance(x) * (.8 + 4 * g) * (.45 + cre + (.25 + .35 * (a.curiosity || .6)) * g / Math.sqrt(1 + x.foi)) - ctx.work(.1) - ctx.travel(site)) }
  }
  function finish(s, a, t) {
    const x = a.lugares?.get(t.lugar + '|tratar'); if (!x) return 0; x.foi++; const ok = a.curadoEm?.k === t.lugar && s.frame - a.curadoEm.t < 1.2 * FPM; tally(s, 'procurou'); if (ok) { x.deu++; tally(s, 'achou_cura') } else { a.naoCura = s.frame + 3 * FPM; tally(s, 'voltou_sem') }
    a.detail = ok ? 'Foi tratar-se em ' + x.nome + '.' : 'Esperou em ' + x.nome + ' e ninguém tratou.'; return .1;
  }
  const label = (s, a, t) => ['Procurando cura em ' + (a.lugares?.get(t.lugar + '|tratar')?.nome || 'um lugar'), 'rest'];
  // ---------- mostrar ----------
  const ORIGEM = { uso: 'pegou pelo uso', dono: 'quem disse foi o dono', acordo: 'foi combinado', ordem: 'foi ordem' };
  function ler(s, o) { if (!on(s)) return null; const S = typeof Predio !== 'undefined' ? Predio.salas(s, o) : null; if (S) return S.map(r => ler(s, r)).find(x => x) || null; const L = livro(s).get(chave(o)); if (!L?.fim) return null; const sabem = s.agents.filter(a => !a.dead && a.lugares?.has(L.k + '|' + L.fim.ato)); return { fim: L.fim, segundo: L.segundo, usam: gente(s, L, L.fim.ato).length, sabem: sabem.length, nomes: [...new Set(sabem.map(a => a.lugares.get(L.k + '|' + L.fim.ato).nome))] } }
  function texto(s, o) { const S = typeof Predio !== 'undefined' ? Predio.salas(s, o) : null; if (S && S.some(r => ler(s, r))) return S.map((r, i) => ler(s, r) ? Predio.nomeSala(o, i) + ': ' + texto(s, r) : '').filter(Boolean).join(' '); const x = ler(s, o); if (!x) return on(s) ? 'Ninguém disse para que serve.' : ''; const q = x.fim.por != null ? s.all[x.fim.por]?.name : null; return 'Serve para ' + ATO[x.fim.ato].diz + ' (' + ORIGEM[x.fim.origem] + (q ? ', ' + q : '') + ')' + (x.segundo ? '; também se tolera ' + ATO[x.segundo.ato].diz : '') + '. ' + (x.sabem === 1 ? '1 pessoa sabe' : x.sabem + ' pessoas sabem') + (x.nomes.length ? '; chamam de ' + x.nomes.slice(0, 4).map(n => '"' + n + '"').join(', ') : '') + '.' }
  function summary(s) { const o = {}; for (const k in s.tot || {}) if (k.startsWith('fim_')) o[k.slice(4)] = +s.tot[k].toFixed(2); o.agora = [...livro(s).values()].filter(L => L.fim).length; return o }
  return { on, KINDS, ATO, fez, revisa, minute, every10, meet, options, finish, label, chance, sabe, ler, texto, chave, quer, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'LugarFim', ordem: 277, mod: LugarFim });
