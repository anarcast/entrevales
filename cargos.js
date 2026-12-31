/* cargos.js — Regras sobre quem manda no grupo (R2-3, #528: "posição" e "agregação").
   Em polity.js a autoridade de cada assunto nasce da deferência e só acaba quando ela muda. Aqui o grupo pode pôr regra no cargo:
     prazo      quem tem autoridade no assunto a deixa depois de um tempo, e fica o mesmo tempo sem poder voltar (revezamento);
     destituir  a maioria que perdeu a confiança tira quem está no cargo antes da hora.
     vetar      o que o chefe decide contra a maioria não vale. Pede-se depois de ver isso acontecer; larga-se se travar três decisões seguidas.
     sortear    vencido o prazo, o próximo sai por sorteio entre os que podem. Pede-se quando o cargo só gira entre os mesmos dois.
   NASCE de queixa: só se propõe onde há um chefe reconhecido e parte do grupo confia pouco nele ou o acha há tempo demais no cargo.
   Regra que muda a regra pede maioria maior que a comum, e quem está no cargo vota como um só, sem o peso de chefe.
   ESPELHO: o cargo não fica vazio. Vencido o prazo, assume quem vem a seguir na deferência; sem ninguém, quem tem a confiança de mais gente.
   A regra é revista e cai quando a maioria deixa de querer. A votação toma tempo de quem vota. Só usa s.rng onde o grupo votou sortear. cfg.cargosRegra=0 desliga.
   Medidas: s.tot.cargo_*. */
var Cargos = (() => {
  'use strict';
  const { min, max } = Math, FPM = 120, CADA = 4, REVE = 5; // propõe a cada 4 min; revê a cada 5 dessas voltas
  const on = s => s.cfg.cargosRegra !== 0, tally = (s, k) => { const t = s.tot ??= {}; t['cargo_' + k] = (t['cargo_' + k] || 0) + 1 };
  const TIPOS = ['prazo', 'destituir', 'vetar', 'sortear'];
  // O cargo só gira entre os mesmos: nas três últimas trocas, no máximo duas pessoas, num grupo de cinco ou mais.
  const giram = K => (K?.quem?.length || 0) >= 3 && new Set(K.quem.slice(-3)).size <= 2;
  const conf = (a, b) => a === b ? 1 : Social.rel(a, b.id), assunto = d => Polity.DOMAIN_TEXT?.[d] || d;
  const gente = (s, g) => g.members.map(id => typeof id === 'object' ? id : s.all[id]).filter(a => a && !a.dead && a.adult);
  const diz = (s, g, texto, quem) => s.events.push({ tick: s.tick, frame: s.frame, type: 'vote', agent: quem?.id ?? null, text: Social.groupName(s, g.id) + ': ' + texto });
  const minutos = f => Math.round(f / FPM);
  // O que cada um pensa de limitar o cargo de h: desconfiança, tempo que h já leva nele e quanto a pessoa aceita hierarquia.
  function quer(s, g, d, a, h, kind) {
    if (a === h) return -.5;
    if (kind === 'vetar') return .2 * min(4, g.contra?.[d] || 0) + .4 * (.5 - conf(a, h)) - .5 * (a.cul?.[4] ?? .5);
    if (kind === 'sortear') return giram(g.cargos?.[d]) && g.members.length > 4 ? .45 + .3 * (.5 - conf(a, h)) - .6 * (a.cul?.[4] ?? .5) : -1;
    const M = g.mandatos?.[d], tempo = M ? minutos(s.frame - M.desde) : 0, hier = a.cul?.[4] ?? .5;
    return (.5 - conf(a, h)) * (kind === 'destituir' ? 1.4 : .8) + (kind === 'prazo' ? .02 * min(15, tempo) : 0) - .5 * (hier - .4) - (Life.kin?.(a, h) ? .2 : 0);
  }
  const maioria = (s, g) => min(.8, (typeof Regras !== 'undefined' ? Regras.quorum(s, g) : .5) + .1);
  function vota(s, g, d, h, kind) {
    const V = gente(s, g); let sim = 0;
    for (const a of V) { if (quer(s, g, d, a, h, kind) > 0) sim++; a.busyUntil = max(a.busyUntil || 0, s.frame + 15) }
    tally(s, 'votacao'); return { sim, n: V.length, ok: V.length > 0 && sim >= V.length * maioria(s, g) };
  }
  function substituto(s, g, fora, ranked, sorteia) {
    const pode = a => a && !a.dead && a.adult && a.group === g.id && !((fora[a.id] || 0) > s.frame);
    if (sorteia) { const L = gente(s, g).filter(pode); if (L.length) { tally(s, 'sorteado'); return L[Math.floor(s.rng() * L.length)] } }
    for (const [id] of ranked) if (pode(s.all[id])) return s.all[id];
    const V = gente(s, g); let best = null, bv = -1;
    for (const a of V) if (pode(a)) { const v = V.reduce((x, b) => x + (b === a ? 0 : conf(b, a)), 0); if (v > bv) { bv = v; best = a } }
    return best;
  }
  // Chamado por polity.js (govern) depois de achar o modo do assunto: aplica prazo e destituição já decididos.
  function aplica(s, g, d, gov, ranked) {
    if (!on(s)) return;
    const Ms = g.mandatos ??= {};
    if (gov.mode !== 'chefe') { delete Ms[d]; return }
    const K = g.cargos?.[d], fora = K?.fora || {};
    // Quem está de fora continua com a deferência, mas não com o cargo.
    if (K && (fora[gov.holders[0]] || 0) > s.frame) {
      const atual = Ms[d] && s.all[Ms[d].id], x = atual && !atual.dead && atual.group === g.id && !((fora[atual.id] || 0) > s.frame) ? atual : substituto(s, g, fora, ranked);
      if (x) gov.holders = [x.id];
    }
    let h = s.all[gov.holders[0]];
    if (Ms[d]?.id !== h.id) Ms[d] = { id: h.id, desde: s.frame };
    if (!K) return;
    const tempo = s.frame - Ms[d].desde, V = gente(s, g);
    const venceu = K.prazo && tempo >= K.prazo;
    const caiu = !venceu && K.destituir && tempo >= 2 * FPM && V.filter(a => a !== h && conf(a, h) < .35).length * 2 > V.length;
    if (!venceu && !caiu) return;
    const descanso = K.prazo || 12 * FPM; (K.fora ??= {})[h.id] = s.frame + descanso;
    const n = substituto(s, g, K.fora, ranked, venceu && K.sortear);
    if (!n) { delete K.fora[h.id]; Ms[d].desde = s.frame; return } // não há mais ninguém: o cargo não fica vazio
    K.quem = [...(K.quem || [h.id]), n.id].slice(-6);
    gov.holders = [n.id]; Ms[d] = { id: n.id, desde: s.frame }; tally(s, venceu ? 'venceu' : 'destituido');
    diz(s, g, venceu ? 'acabou o prazo de ' + h.name + ' (' + assunto(d) + '); ' + n.name + ' assume.' : h.name + ' perdeu a confiança da maioria e deixou o cargo (' + assunto(d) + '); ' + n.name + ' assume.', n);
  }
  // Chamado por polity.js (tally): decisão do chefe que passou com menos da metade a favor. Conta a queixa; onde há veto, não vale.
  function veta(s, g, d, yes, n, ok, mode) {
    if (!on(s) || mode !== 'chefe' || n < 4) return ok;
    const K = g.cargos?.[d];
    if (!ok || yes * 2 >= n) { if (K?.vetos) K.vetos = 0; return ok }
    const C = g.contra ??= {}; C[d] = min(6, (C[d] || 0) + 1);
    if (!K?.vetar) return ok;
    tally(s, 'vetou'); K.vetos = (K.vetos || 0) + 1;
    if (K.vetos >= 3) { K.vetos = 0; delete K.vetar; C[d] = 0; tally(s, 'largada'); diz(s, g, 'deixou de lado o veto (' + assunto(d) + '), que travou três decisões seguidas.', null) }
    return false;
  }
  function minute(s) {
    if (!on(s)) return;
    for (const g of s.groups || []) {
      if ((s.tick + g.id) % CADA || g.members.length < 4) continue;
      const volta = (s.tick + g.id) / CADA;
      for (const d of Object.keys(g.gov || {})) {
        const gov = g.gov[d], h = gov.mode === 'chefe' ? s.all[gov.holders[0]] : null; if (!h || h.dead) continue;
        const K = g.cargos?.[d], tem = TIPOS.filter(k => K?.[k]);
        if (tem.length && volta % REVE === 0) {
          const k = tem[volta / REVE % tem.length], v = vota(s, g, d, h, k);
          if (v.sim * 2 < v.n) { delete K[k]; tally(s, 'largada'); diz(s, g, 'deixou de lado a regra de ' + NOME[k] + ' (' + assunto(d) + ').', null) }
          break;
        }
        // Uma queixa por vez, no assunto em que alguém se incomoda; cada um defende a regra que mais quer.
        const V = gente(s, g), falta = TIPOS.filter(k => !K?.[k] && (k !== 'sortear' || K?.prazo)); let quem = null, kind = null, bv = .1;
        for (const a of V) for (const k of falta) { const v = quer(s, g, d, a, h, k); if (v > bv) { bv = v; quem = a; kind = k } }
        if (!quem || (g.cargoNao?.[d + kind] || 0) > s.frame) continue;
        const v = vota(s, g, d, h, kind); tally(s, 'proposta');
        if (!v.ok) { (g.cargoNao ??= {})[d + kind] = s.frame + 12 * FPM; break }
        const C = (g.cargos ??= {})[d] ??= { fora: {} };
        // Quanto mais o grupo aceita hierarquia, mais longo o prazo.
        C[kind] = kind === 'prazo' ? Math.round((6 + 12 * (g.hier ?? .5)) * FPM) : true;
        tally(s, 'regra_' + kind); diz(s, g, 'decidiu, por ' + v.sim + ' de ' + v.n + ', que ' + (kind === 'prazo' ? 'quem manda em ' + assunto(d) + ' fica ' + minutos(C.prazo) + ' minutos e depois reveza.' : kind === 'vetar' ? 'o que o chefe de ' + assunto(d) + ' decidir contra a maioria não vale.' : kind === 'sortear' ? 'o próximo a mandar em ' + assunto(d) + ' sai por sorteio.' : 'quem manda em ' + assunto(d) + ' pode ser tirado pela maioria.'), quem);
        break;
      }
    }
  }
  const NOME = { prazo: 'prazo no cargo', destituir: 'tirar quem manda', vetar: 'veto da maioria', sortear: 'sorteio do cargo' };
  // Para a tela: o que vale hoje no grupo.
  function texto(s, g) {
    return Object.entries(g.cargos || {}).flatMap(([d, K]) => [K.prazo && assunto(d) + ': quem manda fica ' + minutos(K.prazo) + ' minutos e depois reveza', K.destituir && assunto(d) + ': a maioria pode tirar quem manda', K.vetar && assunto(d) + ': decisão do chefe contra a maioria não vale', K.sortear && assunto(d) + ': o próximo a mandar sai por sorteio'].filter(Boolean));
  }
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('cargo_')));
  return { on, quer, aplica, veta, minute, texto, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'cargos', ordem: 301, mod: Cargos });
