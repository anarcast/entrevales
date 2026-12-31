/* monitor.js — SPEC §30.1 e §30.3 (Issue #52): aba "Monitor do Estado e fundos" da análise.
   Só leitura: não usa s.rng nem muda nada da simulação. Junta, num lugar, o que estado.js, reify.js,
   conselhos.js, registro.js e a contabilidade já medem:
   - por Estado vivo: origem, reificação (parte dos súditos que trata o Estado como coisa real, a.instBelief['state:id'] ≥ θ),
     legitimidade com alerta abaixo de 30%, carga, γ_eff (policiais por súdito), violência sofrida por súditos × livres;
   - por fundo comum: regime, membros, carga, perecibilidade (índice fresh do vale), desfalque C.skim e o checklist IAD de Ostrom,
     cada item marcado só quando há sinal observável no mundo (nunca suposto). */
const Monitor = (() => {
  'use strict';
  const THETA = () => (typeof Reify !== 'undefined' ? Reify.THETA : .55);
  const pc = x => (100 * (x || 0)).toFixed(0) + '%';
  function states(s) {
    if (typeof Estado === 'undefined' || !s.est) return [];
    const th = THETA();
    return Estado.alive(s).map(st => {
      const subs = s.agents.filter(a => !a.dead && a.id !== st.ruler && a.group >= 0 && st.groups.has(a.group));
      const reif = subs.length ? subs.filter(a => (a.instBelief?.['state:' + st.id]?.s || 0) >= th).length / subs.length : 0;
      const pol = st.enforcers.filter(id => s.all[id] && !s.all[id].dead).length;
      return { id: st.id, nome: st.name, origem: Estado.ORIGIN[st.origin] || st.origin, grupos: st.groups.size, suditos: subs.length,
        reif, legit: st.legit, tax: st.tax, pol, gamma: subs.length ? pol / subs.length : 0, alerta: st.legit < .3 };
    });
  }
  // Índice fresh do vale: comida comida a tempo sobre comida comida mais estragada/perdida (0 a 1).
  function fresh(s) {
    const m = s.stats; if (!m) return null;
    const eaten = m.consumed || 0, lost = m.spoiled || 0;
    return eaten + lost > 0 ? eaten / (eaten + lost) : null;
  }
  // Checklist IAD: cada princípio só conta com sinal observável.
  const porBem = s => typeof FundoMostra !== 'undefined' && FundoMostra.on(s);
  const regimes = (s, C) => porBem(s) ? [...new Set(Object.values(FundoMostra.adotados(s, C)))] : [C.regime];
  function iad(s, C) {
    const comRegra = regimes(s, C).some(r => r !== 'livre'); // ao menos um bem com acesso regulado
    const f = s.objects?.get?.(C.id), houses = s.arch?.houses || [];
    const info = !!f && houses.some(h => h && !h.dead && Math.hypot(h.x - f.x, h.y - f.y) < 300);
    return {
      boundary: C.mem.size > 0 && comRegra,                       // quem é membro está definido e o acesso não é livre
      position: C.planner != null || C.delegate != null,                       // há um posto com função (planejador/guardião/delegado)
      choice: !C.forced && comRegra,                               // o regime atual saiu de assembleia (não foi imposto)
      info,                                                                    // há casa de tabuletas ao alcance (registro escrito possível)
      payoff: (C.skimmed || 0) > 0 ? (s.cons.stats.detected || 0) > 0 : (C.mem.size > 0 && comRegra) // desvio detectado ou regra sem desvio
    };
  }
  function funds(s) {
    if (!s.cons) return [];
    return Object.values(s.cons.F).filter(C => C.mem.size).map(C => ({ id: C.id, regime: C.regime, regimes: regimes(s, C), rotulo: porBem(s) ? FundoMostra.rotulo(s, C) : null, n: C.mem.size, load: C.load, skim: C.skim || 0,
      skimmed: C.skimmed || 0, planner: C.planner, entrenched: C.entrenched, iad: iad(s, C) }));
  }
  function panel(s, h) {
    const { help, safe } = h, st = states(s), fs = funds(s), fr = fresh(s), E = typeof Estado !== 'undefined' && s.est ? Estado.summary(s) : null;
    const RN = { livre: 'acesso livre', fichas: 'fichas de trabalho', plano: 'planejador', jfi: 'iteração participativa' };
    const ok = b => b ? '<b style="color:#9be0a8">sim</b>' : '<span style="color:#c5c2c1">—</span>';
    const stRows = st.map(x => `<tr${x.alerta ? ' style="background:#4a2020"' : ''}><td>${safe(x.nome)}</td><td>${safe(x.origem)}</td><td>${x.grupos}</td><td>${x.suditos}</td>
      <td>${pc(x.reif)}</td><td>${pc(x.legit)}${x.alerta ? ' ⚠' : ''}</td><td>${pc(x.tax)}</td><td>${x.pol}</td><td>${(100 * x.gamma).toFixed(1)}</td></tr>`).join('');
    const fRows = fs.map(x => `<tr><td>${safe(String(x.id))}</td><td>${safe(x.rotulo || RN[x.regime] || x.regime)}${x.entrenched ? ' (entrincheirado)' : ''}</td><td>${x.n}</td><td>${x.load.toFixed(2)}</td>
      <td>${x.skim.toFixed(2)}</td><td>${x.skimmed.toFixed(1)}</td>${['boundary', 'position', 'choice', 'info', 'payoff'].map(k => `<td>${ok(x.iad[k])}</td>`).join('')}</tr>`).join('');
    const reg = {}; for (const x of fs) for (const r of x.regimes) reg[r] = (reg[r] || 0) + 1;
    return `<section class="an-block"><h3>Monitor do Estado</h3>
      ${help('Origem de cada Estado vivo; reificação = parte dos súditos para quem o Estado é uma coisa real, separada de quem governa; legitimidade = serviço percebido menos carga (linha vermelha abaixo de 30%: risco de motim, cisão ou revolta); γ_eff = policiais por 100 súditos.')}
      ${st.length ? `<table><tr><th>Estado</th><th>Origem</th><th>Grupos</th><th>Súditos</th><th>Reificação</th><th>Legitimidade</th><th>Carga</th><th>Policiais</th><th>γ_eff</th></tr>${stRows}</table>` : help('Nenhum Estado vivo.')}
      ${E ? `<div class="an-description">Formados: <b>${E.formados}</b> · por origem: ${safe(E.origens)} · violência por 1000 min-pessoa: súditos <b>${E.violenciaPor1000minPessoa.subditos}</b>, livres <b>${E.violenciaPor1000minPessoa.livres}</b></div>` : ''}
      </section><section class="an-block"><h3>Gestão de fundos comuns</h3>
      ${help('Regime de cada fundo, carga, desfalque (C.skim: taxa atual do planejador; desviado: total levado) e checklist IAD de Ostrom. Cada item só conta com sinal observável: fronteira (membros definidos, acesso não livre), posição (planejador, guardião ou delegado), escolha (regra votada), informação (casa de tabuletas a até 300 px), retribuição (desvio detectado, ou regra sem desvio).')}
      <div class="an-description">Índice fresh do vale (comido a tempo ÷ comido + estragado): <b>${fr == null ? '—' : pc(fr)}</b> · desviado no total: <b>${(s.cons?.stats?.skim || 0).toFixed(1)}</b> · desvios detectados: <b>${s.cons?.stats?.detected || 0}</b> · ${Object.entries(reg).map(([k, v]) => safe(RN[k] || k) + ': <b>' + v + '</b>').join(' · ') || 'nenhum fundo'}</div>
      ${fs.length ? `<table><tr><th>Fundo</th><th>Regime</th><th>Membros</th><th>Carga</th><th>C.skim</th><th>Desviado</th><th>Fronteira</th><th>Posição</th><th>Escolha</th><th>Informação</th><th>Retribuição</th></tr>${fRows}</table>` : help('Nenhum fundo com membros.')}
      </section>`;
  }
  return { states, funds, fresh, iad, panel };
})();
