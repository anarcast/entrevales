/* diplomacia.js — Escada entre Estados: tratado → aliança → tributo → anexação (SPEC Pactos inter-Estados, #182). O tratado aduaneiro e a trégua já existem (estado.js treatyToll);
   aqui entram os degraus acima. Tudo parte do que aconteceu, nada é declarado:
   aliança     dois Estados vivos com tratado ativo há >=30 min, sedes a <900 px, e um inimigo comum (algum grupo de A e algum de B em guerra aberta, Polity, contra o mesmo terceiro grupo;
               nunca entre Estados em guerra um com o outro): a cada 10 min o governante do mais folgado envia .4 de comida ao do que está em guerra (agente→agente) e os dois ganham legitimidade +.005.
               A aliança se desfaz se o tratado rompe, se a guerra acaba ou se os dois passam a guerrear entre si.
   tributo     entre Estados com tratado: se A tem >=2× os súditos de B e B está fraco (legitimidade <.4), o governante de B paga a cada 60 min 8% do que tem de comida ao de A
               (agente→agente, só o que passa de 3). B ganha o registro de tributário de A (st.tributo={de:A.id,ciclos}); pagar ciclos reduz a legitimidade de B em .01.
   anexação    tributário há >=3 ciclos com legitimidade <.2: o Estado B se dissolve em A (os grupos de B passam a ser de A; B.dead=true, sede removida). Não há voto: é a queda de quem não se sustenta.
   Contadores s.tot.dipAlianca, dipAjuda, dipTributo, dipAnexacao. cfg.diplomacia=0 desliga. Sem s.rng.
   NÃO feito: a rota anarquista (federação agroindustrial com secessão livre) e a união voluntária por voto. Limiares são palpites meus. */
const Diplomacia = (() => {
  'use strict';
  const { min, max, hypot } = Math;
  const FPM = 120, FOODS = ['f', 'g', 'm', 'r', 'y', 't', 'n', 'e'];
  const T = s => s.tot ??= {};
  const foodOf = a => { let n = 0; for (const k of FOODS) n += (a.stock[k] || 0) + (a.cave?.stock[k] || 0); return n };
  function move(from, to, amt) {
    let got = 0;
    for (const k of FOODS) for (const st of [from.stock, from.cave?.stock]) {
      if (!st || amt - got <= 1e-9) continue;
      const x = min(amt - got, st[k] || 0); if (x <= 1e-9) continue; st[k] -= x; to.stock[k] = (to.stock[k] || 0) + x; got += x;
    }
    return got;
  }
  const alive = s => (s.est?.states || []).filter(st => !st.dead && !st.fallen);
  const treaty = (s, A, B) => (s.est?.tratados || []).find(t => !t.dead && t.states && t.states.includes(A.id) && t.states.includes(B.id));
  const subs = (s, st) => { let n = 0; for (const a of s.agents) if (!a.dead && st.groups.has(a.group)) n++; return n };
  const atWar = (s, g1, g2) => s.pol?.wars?.some(w => !w.over && ((w.a === g1 && w.b === g2) || (w.a === g2 && w.b === g1)));
  const warring = (s, st) => { for (const g of st.groups) for (const w of s.pol?.wars || []) if (!w.over && (w.a === g || w.b === g)) { const o = w.a === g ? w.b : w.a; if (!st.groups.has(o)) return o } return null };
  function minute(s) {
    if (s.cfg.diplomacia === 0 || s.tick % 10) return;
    const list = alive(s); if (list.length < 2) return;
    const D = s.est.dip ??= { aliancas: [] };
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const A = list[i], B = list[j];
      if (hypot(A.seat.x - B.seat.x, A.seat.y - B.seat.y) > 900) continue;
      const t = treaty(s, A, B); if (!t || s.frame - t.since < 30 * FPM) continue;
      const key = A.id + '|' + B.id;
      // aliança por inimigo comum
      const eA = warring(s, A), eB = warring(s, B);
      let al = D.aliancas.find(x => x.key === key && !x.dead);
      const foes = [...A.groups].some(g => [...B.groups].some(h => atWar(s, g, h)));
      const common = !foes && (eA != null && eB != null && eA === eB || (eA != null && [...B.groups].some(g => atWar(s, g, eA))));
      if (!al && common) { al = { key, a: A.id, b: B.id, since: s.frame, dead: false }; D.aliancas.push(al); T(s).dipAlianca = (T(s).dipAlianca || 0) + 1; s.emit('rule', A.ruler, 'Os Estados de ' + s.all[A.ruler].name + ' e ' + s.all[B.ruler].name + ' firmaram aliança contra um inimigo comum.', 1, A.seat.x, A.seat.y) }
      if (al) {
        if (t.dead || foes || (eA == null && eB == null)) { al.dead = true; continue }
        const src = eA == null ? A : eB == null ? B : null, dst = src === A ? B : src === B ? A : null;
        if (src && dst) { const x = move(s.all[src.ruler], s.all[dst.ruler], .4); if (x > 0) { T(s).dipAjuda = (T(s).dipAjuda || 0) + x; src.legit = min(1, src.legit + .005); dst.legit = min(1, dst.legit + .005) } }
      }
      // tributo: o mais forte cobra do fraco, 1 vez por hora
      if (s.tick % 60) continue;
      const nA = subs(s, A), nB = subs(s, B), strong = nA >= 2 * nB && B.legit < .4 ? A : nB >= 2 * nA && A.legit < .4 ? B : null;
      if (!strong) continue;
      const weak = strong === A ? B : A, rw = s.all[weak.ruler], rs = s.all[strong.ruler];
      if (!rw || rw.dead || !rs || rs.dead) continue;
      const pay = move(rw, rs, max(0, foodOf(rw) - 3) * .08);
      const tr = weak.tributo ??= { de: strong.id, ciclos: 0 };
      if (pay > 0) { tr.ciclos++; T(s).dipTributo = (T(s).dipTributo || 0) + pay; weak.legit = max(0, weak.legit - .01) }
      // anexação
      if (tr.ciclos >= 3 && weak.legit < .2) {
        for (const g of weak.groups) strong.groups.add(g);
        weak.groups = new Set(); weak.dead = true; if (weak.seat) s.objects.delete(weak.seat.uid);
        T(s).dipAnexacao = (T(s).dipAnexacao || 0) + 1;
        s.emit('rule', rs.id, 'O Estado de ' + rw.name + ' foi anexado ao de ' + rs.name + ' depois de pagar tributo.', 1, strong.seat.x, strong.seat.y);
      }
    }
  }
  const summary = s => { const t = s.tot || {}; return { aliancas: t.dipAlianca || 0, ajuda: +(t.dipAjuda || 0).toFixed(2), tributo: +(t.dipTributo || 0).toFixed(2), anexacoes: t.dipAnexacao || 0 } };
  return { minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Diplomacia', ordem: 100, mod: Diplomacia });