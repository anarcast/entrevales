/* marca.js — Qualidade oculta na troca e marca de guilda (SPEC §22.2, Issue #90; Akerlof, North, Barzel).
   DEFEITO OCULTO: ferramenta e peça unitária têm desgaste que não se vê. Quem fabrica mal já entrega peça com parte da vida gasta, e quem vende pode
     passar adiante a peça usada. Antes a troca apagava o desgaste (a peça chegava como nova); agora ele vai junto com a peça.
   DESCONFIANÇA (a.limao): quem compra descobre no uso e guarda a média do que recebeu. Dali em diante paga menos por qualquer peça de estranho.
   MARCA (g.marca): grupo que virou guilda (espec.js) responde junto pelo que seus membros vendem. Com 3 peças vendidas, vale a média da guilda no lugar da
     desconfiança geral, para o bem e para o mal, e medir o que se recebe custa menos (Regras.txCost).
   PADRÃO: membro leal não vende peça bem mais gasta que a média da guilda. Quem é pouco leal vende e estraga a marca de todos.
   cfg.marca=0 desliga. Medidas: s.tot.marcaPecas, marcaGasto, marcaGuilda. */
const Marca = (() => {
  'use strict';
  const { min, max } = Math, MINP = 3;
  const on = s => s.cfg.marca !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const piece = (s, k) => s.econ.unit(k) && (s.econ.TOOLS.includes(k) || !!s.econ.GOODS[k]?.aff?.wear);
  const guild = (s, a) => { if (a.group < 0) return null; const g = s.groups.find(g => g.id === a.group); return g?.espec === 'guilda' ? g : null; };
  const known = (s, a) => { const g = guild(s, a); return g?.marca && g.marca.n >= MINP ? g.marca : null; };
  // Parte da vida da peça que o comprador supõe já gasta.
  function expect(s, buyer, seller, k) {
    if (!on(s) || !piece(s, k)) return 0;
    const m = known(s, seller); return min(.8, m ? m.d / m.n : buyer.limao || 0);
  }
  // Desgaste que sai com a última peça de cada estoque de quem vende.
  const worn = (s, a, k) => (a.stock[k] >= 1 ? (a.stock[k] < 2 ? s.econ.wornOf(a.stock, k) : 0) : a.cave.stock[k] >= 1 && a.cave.stock[k] < 2 ? s.econ.wornOf(a.cave.stock, k) : 0);
  function hold(s, a, k) {
    if (!on(s) || !piece(s, k)) return false;
    const m = known(s, a); if (!m || (a.strategy?.loyal ?? .5) < .4) return false;
    return worn(s, a, k) > m.d / m.n + .2;
  }
  // Depois da troca: o desgaste acompanha a peça, e o comprador e a guilda ficam sabendo.
  function sold(s, seller, buyer, k, n) {
    if (!on(s) || !(n >= 1) || !piece(s, k)) return;
    const w = s.econ.passWear(seller, buyer, k), r = min(1, w / n);
    buyer.limao = (buyer.limao || 0) + .25 * (r - (buyer.limao || 0));
    tally(s, 'marcaPecas', n); tally(s, 'marcaGasto', w);
    const g = guild(s, seller);
    if (g) { const m = g.marca ??= { n: 0, d: 0 }; m.n = m.n * .95 + n; m.d = m.d * .95 + w; tally(s, 'marcaGuilda', n); }
  }
  // Fração do custo de medir que a marca poupa num acordo.
  const ease = (s, a, b) => on(s) && (known(s, a) || known(s, b)) ? .4 : 0;
  function summary(s) { const t = s.tot || {}; return { pecas: t.marcaPecas || 0, gasto: +(t.marcaGasto || 0).toFixed(2), guilda: t.marcaGuilda || 0, marcas: s.groups.filter(g => g.marca && g.espec === 'guilda').map(g => [g.name, +(g.marca.d / max(1e-9, g.marca.n)).toFixed(2)]), desconfiam: s.agents.filter(a => !a.dead && a.limao > .05).length }; }
  return { expect, hold, sold, ease, summary, known };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Marca', ordem: 100, mod: Marca });
