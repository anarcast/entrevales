/* Custo de combinar, em tempo (Issue #645, CT-1; SPEC_CUSTOS_TRANSACAO_E_REIFICACAO, seções 3.2 e 3.3). O custo de um pacto deixa de ser
   um número fixo por tipo e passa a ser o tempo de cinco atos, em quadros da própria pessoa, vezes o que ela ganharia nesse tempo
   (a melhor tarefa básica dela, em Oportunidade):
     falar      — rodadas de 6 quadros; cada cláusula ainda não entendida passa numa rodada com chance igual ao entendimento da fala.
                  O que os dois já praticaram não precisa de explicação. Entra uma vez, no lugar da duração fixa de Oportunidade.threshold;
     conferir   — examinar o que chega, uma vez por dia; ou não examinar e arcar com o que vier ruim: vale o mais barato;
     acompanhar — uma vez por dia, ir ver se o outro cumpre o que não chega à minha mão. De graça quando o vejo no dia a dia ou quando
                  conhecidos em comum contam. Quem não vai segue no escuro e continua pagando a sua parte: vale o mais barato. Com registro
                  na casa de tabuletas, ler lá pode ficar mais perto que ir ver;
     cobrar     — chance de falha × a saída mais barata entre ir falar, pedir a conhecidos em comum e desistir.
   (Achar já aconteceu quando os dois se encontram; os atos no mundo são de CT-2 e CT-3. Aqui ficam a estimativa e a lembrança.)
   Cada lado paga os seus atos. Só entram distância, entendimento, convivência, conhecidos em comum e o que há para medir: nada lê
   mesmo grupo, cultura ou tipo de pacto. A confiança já desconta o calote em pactRel; aqui entra só o tempo de lidar com ele.
   Lembrança (a.tratos, até 48, meia-vida de 24 min): falhas e conversas perdidas por pessoa, por povo do outro e por tipo de trato.
   O povo e o tipo só servem de etiqueta: sem experiência não mudam nada. Num encontro, cada um conta ao outro a mais nova das que
   viveu (não o que ouviu), com peso menor. cfg.custosReais=0 volta à conta antiga. Medidas: Custos.summary(s). Não usa sorteio nem move bens. */
const Custos = (() => {
  'use strict';
  const { min, max, hypot } = Math;
  const FPM = 120, PASSO = 2.1, RODADA = 6, PACIENCIA = 12, VISTA = 170, CABE = 48, MEIA = 24 * FPM;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const on = s => s.cfg.custosReais !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const d = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const porDia = () => FPM / Life.DAY;
  // O que um quadro desta pessoa vale: a melhor tarefa básica que ela viu da última vez que decidiu.
  const quadro = a => { const o = a.opportunity; return o ? .75 * o.base / o.dur : .035 / 38 };

  // ---------- Lembrança ----------
  const peso = (s, m) => m.n * Math.pow(.5, (s.frame - m.f) / MEIA);
  const chaves = (b, kind) => ['k|' + kind, b.group >= 0 ? 'g' + b.group + '|' + kind : null, 'p' + b.id + '|' + kind];
  function grava(s, a, key, campo, ruim, w, meu) {
    const M = a.tratos ??= new Map(), m = M.get(key) || { n: 0, falha: 0, conversa: 0, nc: 0, f: s.frame };
    const velho = Math.pow(.5, (s.frame - m.f) / MEIA), n = campo === 'falha' ? 'n' : 'nc';
    m.n *= velho; m.nc *= velho; m[campo] = (m[campo] * m[n] + ruim * w) / (m[n] + w); m[n] += w; m.f = s.frame;
    if (meu) m.meu = s.frame; M.delete(key); M.set(key, m);
    if (M.size > CABE) M.delete(M.keys().next().value);
  }
  const lembra = (s, a, b, kind, campo, ruim, w = 1) => { if (on(s) && a && b && w > 0) for (const k of chaves(b, kind)) if (k) grava(s, a, k, campo, ruim ? 1 : 0, w, true) };
  // b cumpriu ou falhou com a (social.js, reviewPact).
  const viu = (s, a, b, kind, ok, w) => lembra(s, a, b, kind, 'falha', !ok, w);
  const falou = (s, a, b, kind, ok) => { lembra(s, a, b, kind, 'conversa', !ok); lembra(s, b, a, kind, 'conversa', !ok) };
  // Do geral ao particular: cada lembrança puxa a estimativa conforme quanto pesa.
  function recorda(s, a, b, kind, campo, x) {
    if (!a.tratos?.size) return x;
    const n = campo === 'falha' ? 'n' : 'nc';
    for (const k of chaves(b, kind)) { const m = k && a.tratos.get(k); if (!m) continue; const w = m[n] * Math.pow(.5, (s.frame - m.f) / MEIA); x += (m[campo] - x) * w / (w + 2) }
    return x;
  }
  function conta(s, a, b) {
    if (!on(s) || !a.tratos?.size) return;
    let key = null, m = null; for (const [k, v] of a.tratos) if (v.meu && v.n > 0 && k[0] !== 'k' && !k.startsWith('p' + b.id + '|')) { key = k; m = v }
    if (!m) return;
    const w = .3 * Lang.intel(a, b) * min(1, peso(s, m)); if (w < .02) return;
    // Ouvir de novo a mesma coisa da mesma pessoa não soma.
    const ja = b.ouviu ??= new Map(), de = a.id + '|' + key; if (ja.get(de) === m.meu) return;
    ja.set(de, m.meu); if (ja.size > CABE) ja.delete(ja.keys().next().value);
    grava(s, b, key, 'falha', m.falha, w); tally(s, 'tratoContado');
  }

  // ---------- Estimativa ----------
  // O que vale para o par inteiro, qualquer que seja o pacto.
  function par(s, a, b) {
    const fam = (x, y) => Social.familiarity(x, y, s.frame), ha = a.cave || a, hb = b.cave || b, longe = d(ha, hb);
    const vejo = 1 - (1 - fam(a, b)) * (1 - min(1, VISTA / max(VISTA, longe)) ** 2);
    let nao = 1; for (const id of a.contactHistory?.keys() || []) { if (id === b.id) continue; const c = s.all[id]; if (!c || c.dead) continue; const u = fam(a, c); if (u > .15) nao *= 1 - u * fam(c, b) }
    const comuns = 1 - nao;
    let casa = Infinity;
    if (s.arch?.houses.length && typeof Escritura !== 'undefined' && Escritura.cover(s, a, b) > 0) for (const h of s.arch.houses) if (!h.dead) casa = min(casa, d(ha, h));
    const volta = 2 * longe / PASSO;
    const actual=typeof ReifyRegimes!=='undefined'&&ReifyRegimes.on(s);
    return { a, b, intel: max(.05, Lang.intel(a, b)), comuns, livre: 1 - (1 - vejo) * (1 - comuns), volta, ver: min(volta, 2 * casa / PASSO),
      verA:actual?min(volta,ReifyRegimes.route(s,a,b,PASSO)):null,verB:actual?min(volta,ReifyRegimes.route(s,b,a,PASSO)):null,
      exame: Regras.measureOf(s, a, b), marca: typeof Marca !== 'undefined' ? 1 - Marca.ease(s, a, b) : 1 };
  }
  // Quadros de conversa esperados para combinar este número de cláusulas.
  function fala(s, P, kind, n) {
    const sabe = P.a.designResults?.has(kind) && P.b.designResults?.has(kind);
    const r = sabe ? 1 : min(PACIENCIA, max(1, n / P.intel)), mal = (recorda(s, P.a, P.b, kind, 'conversa', 0) + recorda(s, P.b, P.a, kind, 'conversa', 0)) / 2;
    return RODADA * min(PACIENCIA, r * (1 + mal));
  }
  // Conversa de fato entre duas pessoas (#646): os quadros que o acordo pediu, fechado ou não. Antes eram 20 fixos se fechava e 0 se falhava.
  // Quem tem mais a fazer desiste antes sem conta à parte: o seu tempo vale mais (quadro), e o trato que não paga a conversa nem começa.
  // cfg.falaPacto=0 volta aos valores fixos. Medidas em s.tot: quadros por grupo de conversa.
  function conversa(s, P, kind, tx, ok) {
    s.falaPar = null; if (!on(s) || s.cfg.falaPacto === 0 || !(tx?.quadros > 0)) return;
    const n = Math.ceil(tx.quadros), g = P.a.designResults?.has(kind) && P.b.designResults?.has(kind) ? 'praticado' : P.intel < .6 ? 'estranho' : 'novo';
    s.falaPar = { n, g, ok };
  }
  // Só conta quando os dois estão mesmo frente a frente (encontro ou pedido), não quando um pacto antigo apenas imagina uma emenda.
  function gastou(s) {
    const f = s.falaPar; s.falaPar = null; if (!f) return 0;
    const t = s.tot ??= {}; t['falaN_' + f.g] = (t['falaN_' + f.g] || 0) + 1; t['falaQ_' + f.g] = (t['falaQ_' + f.g] || 0) + f.n; if (!f.ok) t.falaPerdida = (t.falaPerdida || 0) + f.n;
    return f.n;
  }
  const CHEGA = new Set(['give', 'lend', 'deposit']); // o que o outro faz e eu recebo ou vejo no lugar: chegar já é a prova
  // Custo por minuto, para um lado: `pago` é o que a minha parte me custa por minuto e `vem` o que espero receber.
  function lado(s, P, me, peer, kind, deles, pago, vem) {
    const v = quadro(me), dia = porDia(), falha = clamp(recorda(s, me, peer, kind, 'falha', 1 - Social.rel(me, peer.id)));
    const ocultas = deles.filter(c => !CHEGA.has(c.verb)).length, chega = deles.some(c => CHEGA.has(c.verb) || c.verb === 'share');
    const conferir = chega ? min(RODADA * (1 + 4 * max(0, P.exame)) * P.marca * v * dia, falha * max(0, P.exame) * P.marca * vem) : 0;
    const escuro = 1 - P.livre, acompanhar = ocultas ? min(ocultas * escuro * ((me===P.a?P.verA:P.verB)??P.ver) * v * dia, falha * escuro * pago) : 0;
    const conversa = RODADA / P.intel, cobrar = falha * min((P.volta + conversa) * v * dia, ((1 - P.comuns) * P.volta + 2 * conversa) * v * dia, pago);
    return { conferir, acompanhar, cobrar, total: conferir + acompanhar + cobrar };
  }
  // Mesmo formato de Regras.txCost, mais o tempo de fala (que entra no limiar, uma vez).
  function trato(s, P, kind, ta, tb, va, vb) {
    const k = s.cfg.tcost ?? 1, A = lado(s, P, P.a, P.b, kind, tb, va.pago, va.vem), B = lado(s, P, P.b, P.a, kind, ta, vb.pago, vb.vem);
    const known=[...ta,...tb].filter(c=>typeof Cartorio!=='undefined'&&Cartorio.on(s)&&Cartorio.sharedProof(s,P.a,P.b,c)||typeof ReifyRegimes!=='undefined'&&ReifyRegimes.knownTerms(s,P.a,P.b,c)).length;
    const quadros = fala(s, P, kind, max(1,ta.length + tb.length-known)), fA = k * quadros * quadro(P.a), fB = k * quadros * quadro(P.b);
    return { a: k * A.total, b: k * B.total, total: k * (A.total + B.total) + fA + fB, falaA: fA, falaB: fB, quadros,
      negotiate: fA + fB, measure: k * (A.conferir + B.conferir), monitor: k * (A.acompanhar + B.acompanhar), enforce: k * (A.cobrar + B.cobrar) };
  }
  function pago(s, tx) { for (const [k, n] of [['falar', tx.negotiate], ['conferir', tx.measure], ['acompanhar', tx.monitor], ['cobrar', tx.enforce]]) tally(s, 'trato_' + k, n); tally(s, 'tratos') }
  function summary(s) { const t = s.tot || {}; return Object.fromEntries(['tratos', 'trato_falar', 'trato_conferir', 'trato_acompanhar', 'trato_cobrar', 'tratoContado'].map(k => [k, t[k] || 0])) }
  return { on, par, fala, conversa, gastou, lado, trato, pago, viu, falou, conta, recorda, quadro, summary };
})();
