/* diplomacia.js — O que vem depois do tributo e da aliança entre Estados (SPEC Pactos inter-Estados, #182).
   Quem decide tributo e aliança é só tributo.js (s.est.tributos, s.est.aliancas). Este módulo lê esses registros e acrescenta:
   ajuda       a cada 10 min, se um dos aliados está em guerra e o outro não, o governante do que está em paz envia .4 de comida ao outro
               (de agente para agente), e os dois Estados ganham legitimidade +.005.
   anexação    a cada 60 min de tributo pago, o Estado que paga perde .01 de legitimidade. Com 3 desses ciclos e legitimidade <.2 ele se dissolve
               no que recebe: os grupos passam para ele, a sede some e os policiais ficam livres. Não há voto: é a queda de quem não se sustenta.
   Contadores s.tot.dipAjuda, dipAnexacao. cfg.diplomacia=0 desliga; sem tributo.js (cfg.tributo=0) não há o que ler. Sem s.rng.
   união       (#182) aliança com 40 min ou mais e nenhum dos dois em guerra: a cada 10 min os adultos dos dois Estados votam. O voto de cada um pesa a confiança média nos 5 adultos do outro Estado mais próximos,
               multiplicada por .6+.8·abertura a estranhos (cul[5]), mais .15 se a aliança já trouxe ajuda; passa de .5 = sim. Só há união se a MAIORIA dos adultos de AMBOS diz sim; o menor passa a ser parte do maior
               (mesma regra do annex). Voto que falha: a mesma aliança só vota de novo depois de 30 min. cfg.diplomaciaUniao=0 desliga. s.tot.dipUniaoVotos, dipUniao.
   Limiares são palpites meus (nada foi medido em partida). */
const Diplomacia = (() => {
  'use strict';
  const { min, max } = Math;
  const T = s => s.tot ??= {};
  function move(s, from, to, amt) {
    let got = 0; for (const k of s.econ.FOOD) { if (amt - got <= 1e-9) break; got += s.econ.give(from, to, k, amt - got); } return got;
  }
  // Os dois Estados têm grupos em guerra aberta um com o outro?
  const foes = (s, A, B) => !!s.pol?.wars?.some(w => !w.over && (A.groups.has(w.a) && B.groups.has(w.b) || A.groups.has(w.b) && B.groups.has(w.a)));
  // O Estado tem algum grupo em guerra com gente de fora?
  const warring = (s, st) => !!s.pol?.wars?.some(w => !w.over && st.groups.has(w.a) !== st.groups.has(w.b));
  function annex(s, weak, strong, how) {
    for (const g of weak.groups) strong.groups.add(g);
    weak.groups = new Set(); weak.dead = true; if (weak.seat) s.objects.delete(weak.seat.uid);
    for (const id of weak.enforcers || []) if (s.all[id]?.enforcer === weak.id) s.all[id].enforcer = null;
    for (const t of s.est.tributos) if (t.from === weak.id || t.to === weak.id) t.done = true;
    if (!how) T(s).dipAnexacao = (T(s).dipAnexacao || 0) + 1;
    s.emit('rule', strong.ruler, 'O Estado de ' + s.all[weak.ruler].name + (how ? ' e o de ' + s.all[strong.ruler].name + ' ' + how + '.' : ' foi anexado ao de ' + s.all[strong.ruler].name + ' depois de pagar tributo.'), 1, strong.seat.x, strong.seat.y);
  }
  const adults = (s, st) => s.agents.filter(a => !a.dead && a.adult && st.groups.has(a.group));
  const nearest = (a, L, n) => L.slice().sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y)).slice(0, n);
  // Voto de cada adulto de me sobre unir-se a other.
  function votoUniao(s, a, other, ajudou) {
    const vizinhos = nearest(a, other, 5); if (!vizinhos.length) return false;
    const conf = vizinhos.reduce((v, b) => v + Social.rel(a, b.id), 0) / vizinhos.length;
    return conf * (.6 + .8 * (a.cul?.[5] ?? .5)) + (ajudou ? .15 : 0) > .5;
  }
  function uniao(s, al, A, B) {
    const T0 = T(s); if (s.frame - al.since < 40 * 120 || (al.votoAt || 0) > s.frame) return;
    const L = adults(s, A), M = adults(s, B); if (L.length < 2 || M.length < 2) return;
    const ajudou = (T0.dipAjuda || 0) > 0;
    const sim = (me, other) => me.filter(a => votoUniao(s, a, other, ajudou)).length > me.length / 2;
    T0.dipUniaoVotos = (T0.dipUniaoVotos || 0) + 1;
    if (sim(L, M) && sim(M, L)) {
      const [weak, strong] = L.length <= M.length ? [A, B] : [B, A];
      al.done = true; annex(s, weak, strong, 'uniram-se por voto'); T0.dipUniao = (T0.dipUniao || 0) + 1;
    } else al.votoAt = s.frame + 30 * 120;
  }
  function minute(s) {
    if (s.cfg.diplomacia === 0 || s.tick % 10 || typeof Estado === 'undefined') return;
    const by = new Map(Estado.alive(s).filter(st => s.all[st.ruler] && !s.all[st.ruler].dead).map(st => [st.id, st]));
    for (const al of s.est?.aliancas || []) {
      const A = by.get(al.a), B = by.get(al.b); if (al.done || !A || !B) continue;
      const wA = warring(s, A), wB = warring(s, B);
      if (!wA && !wB && s.cfg.diplomaciaUniao !== 0) { uniao(s, al, A, B); if (al.done) continue; }
      if (wA === wB) continue;
      const src = wA ? B : A, dst = wA ? A : B, x = move(s, s.all[src.ruler], s.all[dst.ruler], .4);
      if (x > 0) { T(s).dipAjuda = (T(s).dipAjuda || 0) + x; src.legit = min(1, src.legit + .005); dst.legit = min(1, dst.legit + .005); }
    }
    for (const tribute of s.est?.tributos || []) {
      const weak = by.get(tribute.from), strong = by.get(tribute.to);
      if (tribute.done || !weak || !strong || weak.dead || strong.dead || !(tribute.paid > (tribute.pagoCiclo || 0)) || s.frame - (tribute.ciclo ?? tribute.since) < 60 * 120) continue;
      tribute.ciclo = s.frame; tribute.pagoCiclo = tribute.paid; tribute.ciclos = (tribute.ciclos || 0) + 1; T(s).dipCiclos = (T(s).dipCiclos || 0) + 1; weak.legit = max(0, weak.legit - .01);
      if (tribute.ciclos >= 3 && weak.legit < .2) annex(s, weak, strong);
    }
  }
  const summary = s => { const t = s.tot || {}; return { ajuda: +(t.dipAjuda || 0).toFixed(2), ciclosTributo: t.dipCiclos || 0, anexacoes: t.dipAnexacao || 0, unioes: t.dipUniao || 0 }; };
  return { minute, summary, foes };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Diplomacia', ordem: 100, mod: Diplomacia });
