/* Contas de transferência por idade e custo dos filhos (SPEC_DEMOGRAFIA_CUSTOS_TRANSACAO, D1; #262).
   Só mede: não sorteia nada e não muda decisão alguma. Comida em unidades de alimento (quantidade × valor alimentar do bem).
   Cada pessoa junta em `ct` o que produziu, comeu, deu e recebeu; no fim do minuto isso vai para a faixa de idade dela.
   Dentro da casa o estoque é comum e ninguém "entrega" nada: a cada 5 min, quem comeu mais do que trouxe recebeu dos que
   trouxeram mais do que comeram, na mesma casa. cfg.contasIdade=0 desliga. */
const ContasIdade = (() => {
  'use strict';
  const FAIXAS = [['0 a 5', 6], ['6 a 14', 15], ['15 a 39', 40], ['40 a 59', 60], ['60 ou mais', Infinity]], JANELA = 5;
  const ligado = s => s.cfg.contasIdade !== 0, valor = k => Economy.GOODS[k]?.food || 0;
  const faixa = a => FAIXAS.findIndex(f => a.age < f[1]);
  const novo = () => ({ prod: 0, comeu: 0, deu: 0, rec: 0 });
  const linha = () => ({ min: 0, prod: 0, comeu: 0, deu: 0, rec: 0, casaDeu: 0, casaRec: 0, cuidou: 0, buscou: 0 });
  const BUSCA = new Set(['gather', 'hunt', 'fish', 'harvest', 'plant', 'dig']);
  function init(s) { s.contas = !ligado(s) ? null : { faixas: FAIXAS.map(linha), filhos: { min: 0, prod: 0, comeu: 0, cuidado: 0, criados: 0, mortos: 0, custoCriado: 0 }, casa: new Map(), ate: 0 } }
  // ---- chamadas do motor ----
  function ate(s, a, k, x) { const v = x * valor(k); if (v > 0 && s.contas) (a.ct ??= novo()).comeu += v }
  function turno(s, a) { if (!s.contas) return; let v = 0; for (const k of Economy.FOOD) v += Math.max(0, a.production[k] || 0) * valor(k); if (v > 0) (a.ct ??= novo()).prod += v }
  function fluxo(de, para, k, x) { const v = x * valor(k); if (!(v > 0) || de === para || de?.age == null || para?.age == null) return; (de.ct ??= novo()).deu += v; (para.ct ??= novo()).rec += v }
  function minute(s) {
    const C = s.contas; if (!C || !ligado(s)) return;
    const F = C.filhos;
    for (const a of s.all) {
      const c = a.ct; if (a.dead && !c && !a.ctFilho) continue;
      const l = C.faixas[faixa(a)];
      if (!a.dead) {
        const k = a.task?.kind; l.min++; if (BUSCA.has(k)) l.buscou++;
        if (k === 'cuidar') l.cuidou++;
        if (!a.adult) { a.ctFilho ??= { comeu: 0, prod: 0 }; F.min++; const g = k === 'follow' ? a.task.site : null; if (g?.age != null) { C.faixas[faixa(g)].cuidou++; F.cuidado++ } }
      }
      if (c) {
        for (const q in c) l[q] += c[q];
        if (c.prod || c.comeu) { const h = C.casa.get(a) || { d: 0, casa: a.cave }; h.d += c.prod - c.comeu; h.casa = a.cave; C.casa.set(a, h) }
        if (a.ctFilho) { a.ctFilho.comeu += c.comeu; a.ctFilho.prod += c.prod; F.comeu += c.comeu; F.prod += c.prod }
        a.ct = null;
      }
      // A infância acaba na maioridade ou na morte; a conta da pessoa fecha aí.
      if (a.ctFilho && (a.dead || a.adult)) { if (a.dead) F.mortos++; else { F.criados++; F.custoCriado += a.ctFilho.comeu - a.ctFilho.prod } a.ctFilho = null }
    }
    if (s.tick - C.ate < JANELA) return;
    C.ate = s.tick; const casas = new Map();
    for (const [a, h] of C.casa) { const L = casas.get(h.casa) || []; L.push([a, h.d]); casas.set(h.casa, L) }
    for (const L of casas.values()) {
      let mais = 0, menos = 0; for (const [, d] of L) if (d > 0) mais += d; else menos -= d;
      const x = Math.min(mais, menos); if (!(x > 1e-9)) continue;
      for (const [a, d] of L) if (d > 0) C.faixas[faixa(a)].casaDeu += x * d / mais; else if (d < 0) C.faixas[faixa(a)].casaRec -= x * d / menos;
    }
    C.casa.clear();
  }
  // ---- leitura ----
  function resumo(s) {
    const C = s.contas; if (!C) return null;
    const L = C.faixas.map((f, i) => ({ nome: FAIXAS[i][0], ...f, saldo: f.min ? (f.prod - f.comeu) / f.min : 0 }));
    const vivos = s.agents, menores = vivos.filter(a => a.age < 15).length, velhos = vivos.filter(a => a.age >= 60).length, meio = vivos.length - menores - velhos, F = C.filhos;
    return { faixas: L, dependencia: meio ? (menores + velhos) / meio : null, menores, velhos, meio,
      filho: { min: F.min, comeu: F.comeu, prod: F.prod, cuidado: F.cuidado, criados: F.criados, mortos: F.mortos, custoMin: F.min ? (F.comeu - F.prod) / F.min : null, custoCriado: F.criados ? F.custoCriado / F.criados : null, cuidadoMin: F.min ? F.cuidado / F.min : null } };
  }
  function panel(s, { help, n, pct, row }) {
    if (!ligado(s)) return help('As contas por idade estão desligadas nesta simulação (contasIdade = 0).');
    const R = resumo(s); if (!R || !R.faixas.some(f => f.min)) return help('A primeira medição sai ao fim do primeiro minuto.');
    const L = R.faixas.filter(f => f.min), teto = Math.max(1e-9, ...L.flatMap(f => [f.prod / f.min, f.comeu / f.min])), por = (f, k) => n(f[k] / f.min, 2);
    const barra = (v, cor) => `<i aria-hidden="true" style="display:block;height:8px;border-radius:4px;background:${cor};width:${Math.max(1, 100 * v / teto).toFixed(1)}%"></i>`;
    const dao = L.filter(f => f.saldo > .02).map(f => f.nome), tomam = L.filter(f => f.saldo < -.02).map(f => f.nome), f = R.filho;
    const frase = (dao.length ? 'Trazem mais comida do que comem: ' + dao.join(', ') + ' anos. ' : '') + (tomam.length ? 'Comem mais do que trazem: ' + tomam.join(', ') + ' anos.' : '');
    return `<section class="an-block an-gap"><h3>Quem sustenta quem</h3>${frase ? `<p>${frase}</p>` : ''}
      <table><thead><tr><th style="text-align:left">Idade</th><th style="width:34%">Traz (verde) e come (coral)</th><th>Traz</th><th>Come</th><th title="Dado e recebido de pessoas de outras casas">Dá / recebe fora</th><th title="Estimativa: na mesma casa, quem comeu mais do que trouxe recebeu dos demais">Dá / recebe em casa</th><th title="Parte do tempo buscando comida">Busca comida</th></tr></thead><tbody>
      ${L.map(f => `<tr><td style="text-align:left">${f.nome}</td><td>${barra(f.prod / f.min, '#8edca5')}<span style="display:block;height:3px"></span>${barra(f.comeu / f.min, '#ff937a')}</td><td>${por(f, 'prod')}</td><td>${por(f, 'comeu')}</td><td>${por(f, 'deu')} / ${por(f, 'rec')}</td><td>${por(f, 'casaDeu')} / ${por(f, 'casaRec')}</td><td>${pct(f.buscou / f.min)}</td></tr>`).join('')}</tbody></table>
      ${help('Comida por pessoa, por minuto, desde o começo da partida. Só conta comida: quem faz ferramenta, constrói ou vigia aparece trazendo pouco.')}</section>
      <section class="an-block an-gap"><h3>Peso de crianças e idosos</h3>
      ${row('Dependentes para cada 100 pessoas de 15 a 59 anos', R.dependencia == null ? '–' : n(100 * R.dependencia, 0))}${row('Crianças · idosos · demais', R.menores + ' · ' + R.velhos + ' · ' + R.meio)}</section>
      <section class="an-block an-gap"><h3>Quanto custa um filho</h3>
      ${row('Comida que falta por minuto (come menos o que traz)', f.custoMin == null ? '–' : n(f.custoMin, 2))}
      ${row('Comida até a maioridade', f.custoCriado == null ? 'ninguém cresceu ainda' : n(f.custoCriado, 1))}
      ${row('Tempo acompanhado por alguém', f.cuidadoMin == null ? '–' : pct(f.cuidadoMin))}
      ${row('Chegaram à maioridade · morreram antes', f.criados + ' · ' + f.mortos)}
      ${help('Valor negativo quer dizer que as crianças trazem mais comida do que comem. O tempo acompanhado é o custo indireto: enquanto cuida, o adulto rende menos em outra coisa.')}</section>`;
  }
  return { init, ate, turno, fluxo, minute, resumo, panel };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'ContasIdade', ordem: 900, mod: ContasIdade });
