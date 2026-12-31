/* quadro-fundo.js — O quadro do fundo (OR-15, #753; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §21).
   Abre a janela do fundo com quatro respostas: quem decide, quem come primeiro, o que se está construindo e quem trabalha nisso, o que mudou por último e
   por quê. Depois, o que a regra diz ao lado do que se fez, e o quadro de objetivos: o que se quer, quem defende, quanto falta, quem está nisso agora e a
   quem foi pedido o quê. A frase da regra e as razões vêm de potes.js e fundo-mostra.js. A semelhança com regimes conhecidos fica só na análise.
   SÓ LÊ. Guarda f.saidas, as retiradas dos últimos minutos (anota, chamada por Social.take), que nenhuma decisão consulta.
   cfg.quadroFundo=0 volta à janela de antes. Com 0 ou 1 a partida é idêntica. */
var QuadroFundo = (() => {
  'use strict';
  const { min, max, round, hypot, ceil } = Math, FPM = 120, GUARDA = 5 * FPM, on = s => s.cfg.quadroFundo !== 0;
  const nome = (s, id) => s.all[id]?.name || 'alguém', faz = (s, t) => { const m = max(0, (s.frame - t) / FPM); return m < 1 ? 'agora há pouco' : 'há ' + round(m) + ' min' };
  const lista = (L, n = 4) => L.length <= 1 ? L[0] || '' : L.length <= n ? L.slice(0, -1).join(', ') + ' e ' + L.at(-1) : L.slice(0, n).join(', ') + ' e mais ' + (L.length - n), num = x => (round(x * 10) / 10).toString().replace('.', ','), pct = x => round(100 * x) + '%';
  const usam = (s, f) => s.agents.filter(a => !a.dead && a.adult && (a.fund === f.id || f.group >= 0 && a.group === f.group));
  function anota(s, a, f, k, q, certo) {
    if (!on(s)) return; const L = f.saidas ??= []; L.push({ a: a.id, k, q, t: s.frame, certo, saque: a.task?.kind === 'raid', fome: a.energy < 45 }); while (L.length && (s.frame - L[0].t > GUARDA || L.length > 200)) L.shift();
  }
  const recentes = (s, f) => (f.saidas || []).filter(x => s.frame - x.t <= GUARDA);
  // Quem come primeiro: o que se viu nos últimos cinco minutos, e quem ficou com fome sem tirar nada.
  function come(s, f) {
    const L = recentes(s, f).filter(x => s.econ.FOOD.includes(x.k)), Q = new Map(), tudo = L.reduce((v, x) => v + x.q, 0); for (const x of L) Q.set(x.a, (Q.get(x.a) || 0) + x.q);
    const sem = usam(s, f).filter(a => a.energy < 45 && !Q.has(a.id)).map(a => a.name), falta = sem.length ? '. Com fome e sem tirar nada: ' + lista(sem) : '';
    if (!(tudo > 0)) return 'ninguém tirou comida nos últimos 5 minutos' + falta; const C = s.cons?.F?.[f.id];
    const papel = id => { const a = s.all[id]; return C?.planner === id ? ' (planeja)' : f.guards?.has(a) ? ' (vigia)' : a && !usam(s, f).includes(a) ? ' (de fora)' : '' }, ordem = []; for (const x of L) if (!ordem.includes(x.a)) ordem.push(x.a);
    const topo = [...Q].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([id, q]) => nome(s, id) + papel(id) + ' ' + pct(q / tudo)); const fome = [...new Set(L.filter(x => x.fome).map(x => x.a))].length;
    return Q.size === 1 ? 'nos últimos 5 minutos só ' + nome(s, ordem[0]) + papel(ordem[0]) + ' tirou comida, e ' + (fome ? 'estava' : 'não estava') + ' com fome' + falta : 'nos últimos 5 minutos ' + nome(s, ordem[0]) + ' foi quem tirou primeiro. Levaram mais: ' + lista(topo) + '. ' + (fome + ' de ' + Q.size + ' que tiraram estavam com fome') + falta;
  }
  // Obras: do fundo, ou em que trabalha quem o usa, a até 400 passos.
  function obras(s, f) {
    const U = new Set(usam(s, f).map(a => a.id)), R = []; for (const w of s.works || []) { if (w.dead || w.done || w.fund !== f.id && !(hypot(w.x - f.x, w.y - f.y) < 400 && [...w.builders?.keys?.() || []].some(id => U.has(id)))) continue;
      const agora = s.agents.filter(a => !a.dead && a.task?.site === w).map(a => a.name), ja = [...w.builders?.keys?.() || []].map(id => nome(s, id)); R.push({ nome: Works.DESIGNS[w.type]?.name || w.type, p: Works.progress(w), agora, ja }) }
    if (f.sprog && (f.sprog.w > 0 || f.sprog.s > 0 || f.sprog.h > 0)) R.push({ nome: 'abrigo do fundo', p: null, agora: s.agents.filter(a => !a.dead && a.task?.site === f && ['build', 'upgrade'].includes(a.task.kind)).map(a => a.name), ja: [] });
    return R.sort((x, y) => y.agora.length - x.agora.length || (y.p || 0) - (x.p || 0));
  }
  const dizObras = R => !R.length ? 'nada em construção por perto' : R.slice(0, 3).map(o => o.nome.toLowerCase() + (o.p != null ? ' (' + pct(min(1, o.p)) + ' pronto)' : '') + ', ' + (o.agora.length ? 'agora com ' + lista(o.agora) : 'sem ninguém agora' + (o.ja.length ? '; já ajudaram ' + lista(o.ja) : ''))).join('. Também: ') + (R.length > 3 ? '. E mais ' + (R.length - 3) : '');
  // A última mudança de regra, seja qual for o módulo que a votou.
  function mudou(s, f) {
    const L = [], C = s.cons?.F?.[f.id]; for (const d of C?.decisoes || []) if (d.adotado) L.push({ t: d.frame, por: d.por, o: (d.bem ? 'a regra de ' + (s.econ.GOODS[d.bem]?.name || d.bem) : 'a regra do fundo') + ' passou a ser ' + (Conselhos.NOME[d.regime] || d.regime), p: d.vivido ? d.vivido.sim + ' de ' + d.vivido.de + ' acharam a vida melhor na prova' : d.ganho > 0 ? 'a prova rendeu mais que a regra antiga' : 'a maioria esperava viver melhor' });
    if (f.meta) L.push({ t: f.meta.quando, por: f.meta.por, o: 'combinaram guardar ' + num(f.meta.porPessoa) + ' de comida por pessoa', p: f.meta.sim + ' de ' + f.meta.votos + ' votos' });
    for (const t in f.desconto || {}) L.push({ t: f.desconto[t].desde, por: f.desconto[t].por, o: 'combinaram separar ' + pct(f.desconto[t].parte) + ' do que entra: ' + (Descontos.FIM[t]?.nome || t), p: 'quem propôs sentiu essa falta' });
    if (f.entrar?.passou) L.push({ t: f.entrar.rever - 12 * FPM, o: 'combinaram partes iguais quando faltar comida', p: 'o aviso de falta chegou a todos' });
    for (const o of f.objetivos || []) L.push({ t: o.desde, por: o.por, o: 'tomaram por objetivo: ' + Objetivos.ASSUNTO[o.assunto].nome, p: nome(s, o.por) + ' ' + o.porque });
    const x = L.filter(x => Number.isFinite(x.t)).sort((a, b) => b.t - a.t)[0]; return x ? faz(s, x.t) + ', ' + x.o + '. Porque ' + x.p + (x.por != null && !x.p.startsWith(nome(s, x.por)) ? '. Quem propôs: ' + nome(s, x.por) : '') : 'nada mudou desde que o fundo existe';
  }
  // Dito × feito: quanto do que saiu seguiu a regra.
  function feito(s, f) {
    const L = recentes(s, f), q = L.reduce((v, x) => v + x.q, 0); if (!(q > 0)) return null; const fora = L.filter(x => !x.certo && !x.saque).reduce((v, x) => v + x.q, 0), saque = L.filter(x => x.saque).reduce((v, x) => v + x.q, 0), C = s.cons?.F?.[f.id];
    return pct((q - fora - saque) / q) + ' do que saiu seguiu a regra' + (fora > 0 ? '; ' + pct(fora / q) + ' passou do que ela permite' : '') + (saque > 0 ? '; ' + pct(saque / q) + ' foi saque' : '') + (C?.skimmed > .05 ? '. Quem planeja desviou ' + num(C.skimmed) : '');
  }
  function objetivos(s, f) {
    if (typeof Objetivos === 'undefined' || !Objetivos.on(s) || !f.objetivos?.length) return []; const U = usam(s, f), v = Objetivos.vez(s, f);
    return f.objetivos.map(o => { const D = Objetivos.ASSUNTO[o.assunto], m = Objetivos.media(U, o.assunto), anda = o.inicio > o.alvo ? max(0, min(1, (o.inicio - m) / (o.inicio - o.alvo))) : 1, defende = U.filter(a => o.sabem.has(a.id) && (a.viveu?.[o.assunto] || 0) >= .15).map(a => a.name), nisso = U.filter(a => o.sabem.has(a.id) && a.task && D.atos.has(a.task.kind)).map(a => a.name);
      return { caminho: typeof Passos !== 'undefined' ? Passos.texto(s, o) : '', quer: D.nome, agora: o === v, defende, falta: 1 - anda, nisso, prazo: max(0, (o.ate - s.frame) / FPM) } });
  }
  function pedidos(s, f) { const M = {}; for (const a of s.agents) { const p = a.planOrder; if (!a.dead && p?.fund === f.id && p.until > s.frame) (M[p.good] ??= []).push(a.name + (typeof Encargo !== 'undefined' && Encargo.responde(s) && p.modo ? (e => e && e !== 'aceito' ? ' (' + ({ negociado: 'depois', recusado: 'recusou', esquecido: 'esqueceu' })[e] + ')' : '')(a.encargos?.get(p.fund + '|' + p.good + '|' + p.modo)?.estado) : '')) } return Object.entries(M).map(([k, L]) => (s.econ.GOODS[k]?.name || k) + ' a ' + lista(L)) }
  function ler(s, f) {
    const x = typeof FundoMostra !== 'undefined' && FundoMostra.on(s) ? FundoMostra.ler(s, f) : null, P = pedidos(s, f), F = feito(s, f);
    return { linhas: [['Quem decide', x ? x.linhas[0][1] : 'os membros, por voto'], ['Quem come primeiro', come(s, f)], ['O que se constrói', dizObras(obras(s, f))], ...(typeof Mira !== 'undefined' && Mira.texto(s, f) ? [['Tempo guardado', Mira.texto(s, f)]] : []), ['O que mudou', mudou(s, f)]],
      dito: x ? x.bens.map(b => (x.bens.length > 1 ? b.bem.toLowerCase() + ': ' : '') + b.direito).join('; ') : null, feito: F, objetivos: objetivos(s, f), pedidos: P };
  }
  const seguro = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), Maiu = t => t ? t[0].toUpperCase() + t.slice(1) : t;
  function painel(s, f) {
    if (!on(s)) return ''; const x = ler(s, f), p = (k, t) => `<p class="subtle"><b>${seguro(k)}:</b> ${seguro(Maiu(t))}.</p>`;
    return x.linhas.map(l => p(...l)).join('') + (x.dito ? p('Pela regra, quem pode tirar', x.dito) : '') + (x.feito ? p('O que se fez', x.feito) : '') +
      (x.objetivos.length ? '<div class="infoLine"><span>Quadro de objetivos</span></div>' + x.objetivos.map(o => p(Maiu(o.quer) + (o.agora ? ' (agora)' : ''), 'falta ' + pct(o.falta) + ', até daqui a ' + ceil(o.prazo) + ' min. ' + (o.defende.length ? (o.defende.length > 1 ? 'Defendem: ' : 'Defende: ') + lista(o.defende) : 'Ninguém o sente agora') + (o.nisso.length ? '. Fazendo agora: ' + lista(o.nisso) : '. Ninguém nisso agora')) + (o.caminho ? p(o.caminho.slice(0, o.caminho.indexOf(':')), o.caminho.slice(o.caminho.indexOf(':') + 2)) : '')).join('') : '') + (x.pedidos.length ? p('Pedido neste minuto', x.pedidos.join('; ')) : '') + '<hr>';
  }
  return { on, anota, come, obras, mudou, feito, objetivos, pedidos, ler, painel };
})();
