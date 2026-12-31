/* encargo.js — Encargo: um formato só para pedir trabalho (OR-16, #754; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §6.5 e §6.9).
   Ordem do plano, proposta aceita na assembleia, pedido dos pares, do encarregado e do patrão eram objetos soltos com campos próprios. Agora todos são um
   ENCARGO: uma cláusula de conduct.js (c = {verb, act, tgt, cond, window}) com as quatro partes novas:
     falta  quanto falta do bem, pelo que quem pediu sabe · para  a que objetivo serve · depois  de qual passo (passos.js) · vive  de quê se vive enquanto isso.
   a.planOrder e a.productionRequest SÃO encargos: mantêm os campos que o motor lê (good, support, fund, until…) e ganham as partes novas. Regras e pactos que
   mandam fazer algo aparecem na mesma lista (de), lidos de Conduct, sem mudar como pesam.
   ACEITAR É DECISÃO (cfg.encargoResposta): a pessoa compara o que o pedido vale para ela (o bem, a confiança em quem pede, o objetivo que sente) com o que ela
   mais precisa agora. Aceita; negocia ("faço, depois de garantir a minha comida"); recusa; e esquece, se fica tempo demais sem ver o fundo nem quem pediu.
   Quem negociou só trabalha para o pedido com a casa abastecida; quem recusou ou esqueceu, não. Encontrar quem pediu, ou passar no fundo, lembra e reabre a conversa.
   Não cria ação: só liga ou desliga o peso que o pedido já tinha em estratos.js. Sem s.rng.
   cfg.encargo=0 volta aos objetos antigos; cfg.encargoResposta=0 mantém o formato e a obediência de antes (partida idêntica). Medidas: s.tot.enc_*. */
var Encargo = (() => {
  'use strict';
  const { min, max, exp, hypot, round } = Math, FPM = 120, FUNDO = valor(0); // quanto vale a primeira unidade de comida para quem não tem nenhuma
  function valor(h) { return .16 + 2.3 * exp(-h / 2.8) } // a curva de Economy.values
  const on = s => s.cfg.encargo !== 0, responde = s => on(s) && s.cfg.encargoResposta !== 0, dist = (a, b) => hypot(a.x - b.x, a.y - b.y), clamp = (x, l = 0, h = 1) => min(h, max(l, x));
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['enc_' + k] = (t['enc_' + k] || 0) + n };
  const comida = (s, a) => (s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock)) / max(1, a.household || 1);
  const MODO = { plano: 'quem planeja o fundo', jfi: 'a assembleia do fundo', par: 'os vizinhos', delegado: 'o encarregado', patrao: 'o patrão' };
  const ATO = (s, k) => s.econ.FOOD.includes(k) ? 'gather' : k === 'w' ? 'clear' : k === 's' ? 'mine' : (s.econ.TOOLS || []).includes(k) ? 'craft' : 'gather';
  // Escreve o pedido como encargo, no próprio objeto que o motor já lia.
  function escreve(s, a, o, { modo, quem = null, falta = null }) {
    if (!on(s) || !o) return o; const f = o.fund != null ? s.world.funds[o.fund] : null;
    o.c = { verb: 'do', act: ATO(s, o.good), tgt: f ? { type: 'fund', id: f.id } : { type: 'any' }, cond: 'always', window: 1 }; o.modo = modo; o.quem = quem; o.falta = falta; o.para = paraQue(s, f, o.good); o.depois = o.para.depois || null; if (o.para.falta > 0) o.falta = o.para.falta; o.vive = 'da própria casa';
    return o;
  }
  function paraQue(s, f, k) {
    const passo = typeof Passos !== 'undefined' ? Passos.encargo(s, f, k) : null; if (passo) return passo;
    if (f && typeof Objetivos !== 'undefined' && Objetivos.on(s)) for (const x of f.objetivos || []) { const D = Objetivos.ASSUNTO[x.assunto], B = D.bens || (x.assunto === 'comida' ? s.econ.FOOD : []); if (B.includes(k)) return { objetivo: x.assunto, texto: D.nome } }
    return { objetivo: null, texto: s.econ.FOOD.includes(k) ? 'ter o que comer' : (s.econ.TOOLS || []).includes(k) ? 'ter com que trabalhar' : k === 'z' ? 'tratar os doentes' : f ? 'o que falta no fundo' : 'o que falta por aqui' };
  }
  // Quanto falta, pelo que quem planeja acredita: a mesma conta do plano, três minutos de retirada mais meia unidade.
  function faltaDe(s, f, C, k, P) { const sabe = typeof Relatos !== 'undefined' && Relatos.on(s) ? P ? Relatos.qty(s, P, f, k) : null : f.stock[k] || 0; return sabe == null ? null : +max(0, 3 * (C.draw?.[k] || 0) + .5 - sabe - (C.inflow?.[k] || 0)).toFixed(2) }
  // ---------- responder ----------
  const chave = o => (o.fund ?? '-') + '|' + o.good + '|' + (o.modo || '?');
  function confia(s, a, o) {
    if (o.quem != null && o.quem !== a.id) return max(0, Social.rel(a, o.quem)); if (o.quem === a.id) return 1; let v = 0, n = 0;
    for (const [id, x] of a.contactHistory || []) { const b = s.all[id]; if (b && !b.dead && s.frame - x.last < 6 * FPM && (o.fund == null || b.fund === o.fund)) { v += max(0, Social.rel(a, id)); n++ } } return n ? v / n : .4;
  }
  function pensa(s, a, o) {
    const V = a.lastV || {}, w = clamp((s.cfg.altruism ?? 1) * (a.solidarity ?? .5)), leal = a.strategy?.loyal ?? w; let topo = 0, semCasa = 0;
    for (const k in V) { if (k === o.good || !(V[k] > 0) || (s.econ.TOOLS || []).includes(k)) continue; topo = max(topo, V[k]); if (!s.econ.FOOD.includes(k)) semCasa = max(semCasa, V[k]) }
    const obj = o.para?.objetivo ? (a.viveu?.[o.para.objetivo] || 0) * FUNDO : 0, vale = (V[o.good] || 0) + o.support * leal * confia(s, a, o) * FUNDO + obj, custa = x => x * (1 - .5 * w); // metade do peso próprio cede a quem é todo solidário
    return vale >= custa(topo) ? 'aceito' : vale >= custa(semCasa) ? 'negociado' : 'recusado';
  }
  function lembra(s, a, o, r) {
    const f = o.fund != null ? s.world.funds[o.fund] : null; let t = r.viu; if (f && dist(a, f) <= 65) t = s.frame; const x = o.quem != null ? a.contactHistory?.get(o.quem) : null; if (x) t = max(t, x.last); if (o.quem === a.id || o.modo === 'patrao') t = s.frame; r.viu = t;
    return s.frame - t <= FPM * (2 + 6 * (a.traits?.discipline ?? .5)); // de dois a oito minutos, conforme a disciplina
  }
  // O estado do encargo para esta pessoa. A resposta vale enquanto o mesmo pedido se repete e é repensada a cada três minutos ou quando algo a lembra.
  function estado(s, a, o) {
    if (!responde(s) || !o?.modo) return 'aceito'; const M = a.encargos ??= new Map(), k = chave(o); let r = M.get(k);
    if (!r || s.frame - r.ultimo > 3 * FPM) { M.set(k, r = { estado: pensa(s, a, o), desde: s.frame, pensou: s.frame, viu: s.frame, ultimo: s.frame, feito: 0 }); tally(s, r.estado); if (M.size > 10) M.delete(M.keys().next().value) }
    r.ultimo = s.frame; const sabe = lembra(s, a, o, r);
    if (!sabe) { if (r.estado !== 'esquecido') { r.estado = 'esquecido'; tally(s, 'esquecido') } }
    else if (r.estado === 'esquecido' || s.frame - r.pensou >= 3 * FPM) { const e = pensa(s, a, o); if (e !== r.estado) { tally(s, r.estado === 'esquecido' ? 'lembrou' : 'mudou'); r.estado = e } r.pensou = s.frame }
    return r.estado;
  }
  // O pedido que pesa agora na decisão, ou nada. É daqui que estratos.js lê.
  function vale(s, a, o) { if (!o || !responde(s)) return o; const e = estado(s, a, o); return e === 'aceito' || e === 'negociado' && comida(s, a) >= 1.5 ? o : null }
  function fez(s, a, o, q) { if (!on(s) || !o?.modo || !(q > 0)) return; const r = a.encargos?.get(chave(o)); if (r) r.feito += q; tally(s, 'feito', q) }
  // ---------- dizer ----------
  const nomeBem = (s, k) => (s.econ.GOODS[k]?.name || k), num = x => (round(x * 10) / 10).toString().replace('.', ',');
  const DIZ = { aceito: 'aceitou', negociado: 'faz, mas depois de garantir a comida de casa', recusado: 'recusou', esquecido: 'esqueceu' };
  function frase(s, a, o) { const e = responde(s) ? a.encargos?.get(chave(o))?.estado : 'aceito', q = o.quem != null ? s.all[o.quem]?.name : null; return (q || MODO[o.modo] || 'alguém') + (!q && o.modo === 'par' ? ' pediram ' : ' pediu ') + nomeBem(s, o.good) + (o.fund != null ? ' para o fundo ' + (o.fund + 1) : '') + (o.falta > 0 ? ' (faltam uns ' + num(o.falta) + ')' : '') + ', para ' + o.para.texto + (o.depois ? ', depois de ' + o.depois : '') + (e ? ' · ' + DIZ[e] : '') }
  // Tudo o que se espera que a pessoa faça, no mesmo formato: o pedido de trabalho e o que regras e pactos mandam fazer.
  function de(s, a) {
    if (!on(s)) return []; const L = [], o = a.productionRequest; if (o?.modo) L.push({ c: o.c, falta: o.falta, para: o.para, depois: o.depois, vive: o.vive, modo: o.modo, texto: frase(s, a, o) });
    for (const it of a.adult && !a.dead ? a.conduct || [] : []) if (it.c.verb === 'do') L.push({ c: it.c, falta: null, para: { objetivo: null, texto: it.ctx?.rule ? 'cumprir a regra' : 'cumprir o combinado' }, depois: null, vive: 'da própria casa', modo: it.ctx?.rule ? 'regra' : 'pacto', texto: (it.ctx?.rule ? 'a regra' : 'um pacto') + ' pede: ' + Conduct.describe(s, it.c, a) });
    return L;
  }
  function summary(s) { const o = {}; for (const k in s.tot || {}) if (k.startsWith('enc_')) o[k.slice(4)] = +s.tot[k].toFixed(2); return o }
  return { on, responde, escreve, faltaDe, paraQue, pensa, estado, vale, fez, frase, de, MODO, DIZ, summary };
})();
