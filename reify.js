/* reify.js — Reificação institucional (SPEC §1 e §17 do Gemini; #193, #197, #212).
   Cada pessoa guarda, em a.instBelief[chave] = {s, trust, last, old}, o quanto trata uma instituição como coisa real:
   s sobe com a experiência própria (usar um fundo, cumprir um pacto, receber salário, aceitar marcas), espalha-se pelos
   laços (um laço por minuto, em rodízio) e de mãe para filho, cai com calote ou quebra e esmaece sem contato.
   Quase nada aqui muda decisão: o módulo mede. A exceção é a crença na regra (#579, cfg.reifyRuleGate; 0 = como antes): conduct.js pesa a PRESSÃO
   dos outros pelo quanto a pessoa tem a regra por real e confia nela (peso). Vale igual para proibição e obrigação. Não é a culpa: Regras.guilt é a
   norma já feita hábito, que pesa mesmo sem ninguém olhando; aqui é "isso vale mesmo, por aqui?". A crença é por regra E por grupo que a tem
   (chaveRegra): a mesma proibição pode ser real num grupo e letra morta em outro. Cumprir firma a crença; quebrar abala um pouco. Outros módulos podem perguntar
   Reify.has(s, escopo, chave, teta) para liberar mecanismos só onde a instituição já existe para as pessoas (§17).
   Com cfg.reify=0, has() devolve sempre verdadeiro (comportamento antigo) e o registro continua para diagnóstico.
   Não usa s.rng: ligar este módulo não altera a trajetória da simulação. */
const Reify = (() => {
  'use strict';
  const THETA_INFORMAL = .25, THETA_COLETIVO = .40, THETA_PLENO = .55, THETA = THETA_PLENO;
  const DECAY = .008, FLOOR = .02;
  const LABOR = { 'trabalho assalariado': 'labor:wage', 'cativeiro': 'labor:captive', 'guarda paga': 'labor:guard' };
  // Tarefas feitas para o grupo ou diante dele (#572): só estas tornam o grupo real quando cfg.reifyUso está ligado.
  const COLLECTIVE = new Set(['guard', 'fund', 'deposit', 'contribute', 'ritual', 'burnoffer', 'rite', 'feast', 'redistribute', 'deliver',
    'construct', 'monument', 'publicWork', 'muster', 'march', 'defense', 'repair', 'cleanditch', 'digditch', 'tendwell', 'cuidar', 'aid', 'share']);
  // O que um rito mostra a quem assiste (#576): doutrina, divindade e templo; não fundos, pactos ou grupos alheios. cfg.ritoConteudo=0 copia tudo.
  const RITUAL = key => /^(ideol|deity|temple):/.test(key);
  // Atos feitos para os outros ou diante deles, por objetivo (#574). Sustentar a si mesmo não é ato público.
  const PUBLIC = { share: ['gift', 'deliver', 'contribute', 'fund', 'feast', 'redistribute', 'cuidar'], rite: ['plaza'], protectSacra: ['guard', 'contribute'],
    publicWork: ['contribute', 'found', 'cleanditch', 'pave', 'repair'], exchange: ['market'] };
  let S = null;
  // Experiência direta: aproxima s de 1 (saturando) e recupera um pouco da confiança.
  function bump(a, key, e, source = 'uso') {
    if (!a || a.dead) return;
    const B = a.instBelief ??= {};
    const b = B[key] ??= { s: 0, trust: .7, last: 0, old: 0 };
    ReifyPratica.gain(S,b,b.s+e*(1-b.s),source); b.trust = Math.min(1, b.trust + .02); b.last = S.tick;
  }
  // Experiencia publica de alto impacto, com saturacao.
  function bumpCRED(a, key, mult = 1, source = RITUAL(key)?'rito':'uso') {
    if (!a || a.dead || S.cfg.reifyReform === 0) return;
    const B = a.instBelief ??= {};
    const b = B[key] ??= { s: 0, trust: .7, last: 0, old: 0 };
    ReifyPratica.gain(S,b,b.s+Math.min(1, Math.max(0,.35*mult))*(1-b.s),source);
    b.trust = Math.min(1, b.trust + .05);
    b.last = S.tick;
    S.reify.cache.clear();
  }
  // Quebra, calote ou desvio: a instituição parece menos real e menos confiável.
  // Ato público concluído, coerente com o objetivo de quem faz e com testemunha (#574): metade do peso do rito para quem faz e uma
  // experiência fraca para os do mesmo grupo que veem a até 120 px. cfg.ideolAto=0 desliga.
  function act(s, a, t) {
    const goal = a.ideologyGoal?.kind;
    if (s.cfg.ideolAto === 0 || s.cfg.ideology === 0 || a.dead || !a.adult || !(a.group >= 0) || !PUBLIC[goal]?.includes(t.kind)) return;
    const saw = s.agents.filter(b => b !== a && !b.dead && b.adult && b.group === a.group && Math.hypot(b.x - a.x, b.y - a.y) <= 120); if (!saw.length) return;
    S = s; bumpCRED(a, 'ideol:' + goal, .5,'uso'); for (const b of saw) bump(b, 'ideol:' + goal, .1,'vizinhanca');
    (s.tot ??= {}).ideolAtos = (s.tot.ideolAtos || 0) + 1;
  }
  function shock(a, key, severity=1) {
    const b = a?.instBelief?.[key];
    if (b) { b.trust *= severity===1?.65:Math.pow(.65,severity); ReifyPratica.reduce(S,b,b.s*(severity===1?.85:Math.pow(.85,severity))); b.last = S.tick }
  }
  // ---------- crença na regra (#579) ----------
  const regraOn = s => s.cfg.reifyRuleGate !== 0;
  const chaveRegra = (s, r) => 'rule:' + r.kind + (regraOn(s) && r.scope != null ? '@' + r.scope : '');
  // 1 = quem não a tem por real: sente só a pressão dos outros, como antes. Com crença e confiança plenas, essa pressão pesa até 1,7 vez.
  function peso(s, a, r) {
    if (!regraOn(s)) return 1;
    const b = a.instBelief?.[chaveRegra(s, r)] || a.instBelief?.['rule:' + r.kind]; // sem nada próprio daquele grupo, vale a ideia geral
    return 1 + .7 * (b ? b.s * b.trust : 0);
  }
  function viveu(s, a, r, ok) {
    if (!regraOn(s) || !r?.kind) return; S = s; const k = chaveRegra(s, r);
    if (ok) bump(a, k, .06); else shock(a, k, .25);
  }
  function init(s) { S = s; s.reify = { cache: new Map(), resumo: {}, chaves: 0, reificadas: 0, turn: 0 } }
  function membersOf(s, gid) { const g = s.groups.find(x => x.id === gid); return g ? g.members.map(id => s.all[id]).filter(a => a && !a.dead) : [] }
  // §16.2 (só leitura): rotina dentro e fora de povoados grandes. Por pessoa adulta, médias móveis (~10 min)
  // da distância à casa, da variedade de tarefas e da fração de tempo parada/descansando, e a fração em guarda/ofício fixo.
  // Não muda nada da simulação: só s.routine, para comparar sedentarismo urbano com a vida dispersa.
  const IDLE = new Set(['rest', 'sleep', 'pause', 'follow']), POST = new Set(['guard', 'craft', 'court', 'ritual', 'fund']);
  function routine(s) {
    const acc = { dentro: { n: 0, raio: 0, variedade: 0, ocio: 0, posto: 0 }, fora: { n: 0, raio: 0, variedade: 0, ocio: 0, posto: 0 } };
    for (const a of s.agents) {
      if (a.dead || !a.adult || !a.cave) continue;
      const r = a.routine || (a.routine = { raio: 0, ocio: 0, posto: 0, kinds: {} });
      const k = a.task?.kind || 'rest';
      r.raio += .1 * (Math.hypot(a.x - a.cave.x, a.y - a.cave.y) - r.raio);
      r.ocio += .1 * ((IDLE.has(k) ? 1 : 0) - r.ocio);
      r.posto += .1 * ((POST.has(k) ? 1 : 0) - r.posto);
      for (const j in r.kinds) { r.kinds[j] *= .9; if (r.kinds[j] < .02) delete r.kinds[j] }
      r.kinds[k] = (r.kinds[k] || 0) + .1;
      let tot = 0, h = 0; for (const j in r.kinds) tot += r.kinds[j];
      for (const j in r.kinds) { const p = r.kinds[j] / tot; h -= p * Math.log(p) }
      const g = acc[(a.cave.settlement?.n || 0) >= 6 ? 'dentro' : 'fora'];
      g.n++; g.raio += r.raio; g.variedade += Math.exp(h); g.ocio += r.ocio; g.posto += r.posto;
    }
    for (const g of Object.values(acc)) if (g.n) for (const k of ['raio', 'variedade', 'ocio', 'posto']) g[k] = +(g[k] / g.n).toFixed(k === 'raio' ? 0 : 2);
    s.routine = acc;
  }
  function minute(s, m) {
    S = s; const R = s.reify; R.cache.clear(); R.turn++;
    const reform = s.cfg.reifyReform !== 0, uso = s.cfg.reifyUso !== 0;
    const A_OBS = reform ? .16 : .08, A_PEER = reform ? .18 : .12, A_KIN = reform ? .25 : .2;
    const performers = reform ? s.agents.filter(a => !a.dead && a.adult && (a.didRitual?.fire || a.didRitual?.shell)) : [];
    if (s.cfg.routineStats !== 0) routine(s);
    const archives = new Map((s.arch?.houses || []).filter(h => !h.dead).map(h => [h.id, h]));
    // 1. Pactos: cumprir conta como uso; falhar (misses subiu) é quebra para os dois lados.
    for (const p of s.pacts || []) {
      if (!p || p.dead || p.ended) continue;
      const key = 'pact:' + p.kind;
      const sideA = p.ga != null ? membersOf(s, p.ga) : [s.all[p.a]], sideB = p.gb != null ? membersOf(s, p.gb) : [s.all[p.b]];
      const miss = (p.misses || 0) > (p._reifyMiss || 0); p._reifyMiss = p.misses || 0;
      const w = p.ga != null || p.gb != null ? A_OBS * .4 : A_OBS * .6;
      // #571: com cfg.reifyUso ligado, só reforça no minuto em que alguma cláusula foi cumprida (Social.settleClause soma
      // p._reifyKept); um pacto parado não fica mais real por existir. Desligado: reforça todo minuto sem calote (antigo).
      const kept = (p._reifyKept || 0) - (p._reifyKept0 || 0); p._reifyKept0 = p._reifyKept || 0;
      // Abster-se (cláusula 'not') não gera evento de cumprimento: cada minuto de abstenção mantida conta como uso fraco.
      const abst = !ReifyPratica.on(s) && uso && kept <= 0 && [...(p.ta || []), ...(p.tb || [])].some(c => c && c.verb === 'not' && !c.done);
      const wk = uso ? (kept > 0 ? w * Math.min(1, kept) : abst ? w * .3 : 0) : w;
      for (const a of sideA.concat(sideB)) { if (!a || a.dead) continue; if (miss) shock(a,key,ReifyPratica.on(s)&&p._reifySigned?.includes(a.id)?1.25:1); else if (wk > 0) bump(a,key,wk) }
      // O uso continuado de pactos registrados torna a casa conhecida pelas partes e pelo zelador.
      const archive = s.cfg.reifyGate !== 0 && archives.get(p.reg?.by);
      if (archive && (!ReifyPratica.on(s)||!miss&&wk>0)) {
        const users = new Set([...sideA, ...sideB, s.all[archive.keeper]]);
        for (const a of users) bump(a, 'house:' + archive.id, A_OBS * .4);
      }
    }
    // 2. Estados. Antigo (cfg.reifyUso=0): pertencer a um grupo de um Estado vivo já reforça.
    // #572: o Estado fica real por atos que o envolvem: pagar imposto (a.taxPaid subiu), servir como guarda dele, governar.
    for (const st of s.states || []) {
      if (!st || st.dead || st.fallen || !st.groups) continue;
      const key = 'state:' + st.id;
      if (!uso) { for (const gid of st.groups) for (const a of membersOf(s, gid)) bump(a, key, A_OBS * .3); continue }
      for (const gid of st.groups) for (const a of membersOf(s, gid)) {
        const paid = (a.taxPaid || 0) - (a._reifyTax ?? 0); a._reifyTax = a.taxPaid || 0;
        if (paid > 1e-9) bump(a, key, A_OBS * .6);
      }
      for (const id of st.enforcers || []) bump(s.all[id], key, A_OBS * .6);
      bump(s.all[st.ruler], key, A_OBS * .6);
    }
    for (const a of s.agents) {
      if (a.dead) continue;
      // 3. Fundos: depositar ou retirar muda o livro do fundo.
      if (a.ledger) {
        const prev = a._reifyLed ??= {};
        for (const fid in a.ledger) {
          const L = a.ledger[fid]; let t = 0;
          for (const k in L.sum || {}) t += L.sum[k] || 0;
          for (const k in L.drawn || {}) t += L.drawn[k] || 0;
          if (t !== (prev[fid] ?? 0)) bump(a, 'fund:' + fid, A_OBS);
          prev[fid] = t;
        }
      }
      // 4. Crédito: guardar marcas emitidas por outra pessoa é tratar a promessa como valor.
      if (a.tokens?.some(t => t.issuer !== a.id)) bump(a, 'credit:fiat', A_OBS * .4);
      // 5. Relações de trabalho, dos dois lados.
      const v = a.service;
      if (v && !uso) { const key = LABOR[v.kind] || ('labor:' + v.kind); bump(a, key, A_OBS * .5); bump(s.all[v.patron], key, A_OBS * .25) }
      // #573: a relação vivida reforça o dependente; cada pagamento (v.paid subiu) reforça os dois lados por igual;
      // atraso novo (v.arrears subiu) é quebra para os dois.
      if (v && uso) {
        const key = LABOR[v.kind] || ('labor:' + v.kind), b = s.all[v.patron];
        const pay = (v.paid || 0) - (v._reifyPaid ?? 0), late = (v.arrears || 0) > (v._reifyArr || 0);
        v._reifyPaid = v.paid || 0; v._reifyArr = v.arrears || 0;
        bump(a, key, A_OBS * .25);
        if (late) { shock(a, key); shock(b, key) }
        else if (pay > 1e-9) { bump(a, key, A_OBS * .5); bump(b, key, A_OBS * .5) }
      }
      // 6. Grupo. Antigo (cfg.reifyUso=0): fazer parte já é reconhecer o grupo como ente.
      // #572: o grupo fica real por ato coletivo visível (guarda, fundo, rito, banquete, entrega, obra comum, mobilização);
      // a amostra é a tarefa em curso na virada do minuto, então pesa pelo tempo gasto nela.
      if (a.group >= 0) {
        if (!uso) bump(a, 'group:' + a.group, A_OBS * .2);
        else if (COLLECTIVE.has(a.task?.kind)) bump(a, 'group:' + a.group, A_OBS * .5);
      }
      // A repeated public rite makes an emerging ideology observable as a shared belief.
      // Personal goals alone remain private; the agent must perform a symbolic act.
      const goal = a.ideologyGoal?.kind;
      if (a.group >= 0 && goal && (a.didRitual?.fire || a.didRitual?.shell || a.task?.kind === 'rite' || a.task?.kind === 'ritual')) {
        if (!reform) bump(a, 'ideol:' + goal, A_OBS * .55);
        else if (a.didRitual?.fire || a.didRitual?.shell) bumpCRED(a, 'ideol:' + goal);
      }
    }
    updateIdeologies(s);
    // 7. Transmissão: de mãe para filho pequeno e, em rodízio, por um laço por minuto. Só sobe (aprende com quem crê mais).
    for (const a of s.agents) {
      if (a.dead) continue;
      if (!a.adult && a.mother != null) learn(a, s.all[a.mother], A_KIN,null,'familia');
      if (a.ties?.size) {
        const ids = [...a.ties.keys()], id = ids[(R.turn + a.id) % ids.length], y = s.all[id];
        if (y && !y.dead) learn(a, y, A_PEER * Math.min(1, a.ties.get(id) || 0));
      }
    }
    // Presenciou o rito realizado neste minuto: aprende com o participante.
    for (const a of performers) for (const observer of s.agents) {
      if (!observer.dead && observer !== a && Math.hypot(observer.x - a.x, observer.y - a.y) <= 120) learn(observer, a, A_PEER * 1.5, s.cfg.ritoConteudo === 0 ? null : RITUAL,'rito');
    }
    ReifyPratica.minute(s);
    if (reform||ReifyPratica.on(s)) R.cache.clear();
    // 8. Esquecimento: devagar para o que já foi real por muito tempo (histerese), rápido para o recente.
    const resumo = {}; let chaves = 0, reificadas = 0;
    for (const a of s.agents) {
      const B = a.instBelief; if (!B || a.dead) continue;
      for (const key in B) {
        const b = B[key];
        if (b.last < s.tick) ReifyPratica.reduce(s,b,b.s*(1-ReifyPratica.decay(s,a,key,DECAY/(1+b.old/30))));
        if (b.s >= THETA) b.old++;
        if (b.s < FLOOR) { delete B[key]; continue }
        chaves++;
        if (b.s >= THETA) { reificadas++; const k = key.split(':')[0]; resumo[k] = (resumo[k] || 0) + 1 }
      }
    }
    Object.assign(R, { resumo, chaves, reificadas });
    if (m) m.reified = reificadas;
  }
  const IDEOLOGY_GOALS = {
    share: ['share', 'care', 'contribute'], rite: ['rite', 'ritual', 'protectSacra'],
    protectSacra: ['protectSacra', 'guard', 'contribute'], publicWork: ['publicWork', 'civicWorks', 'contribute'],
    exchange: ['exchange', 'market'], survive: ['survive', 'subsistence'], subsistence: ['survive', 'subsistence']
  };
  // Atos que contrariam a doutrina, só com tarefas que existem (#576). Guardar para si só é quebra da partilha se alguém do grupo passa fome por perto.
  const CONTRA = { share: ['raid', 'claimself', 'fenceland'], rite: ['raid', 'profanesacra'], protectSacra: ['burn', 'raid', 'profanesacra'], publicWork: ['raid', 'fenceland'], exchange: ['raid'] };
  function contra(s, g, leader, kind, task) {
    if (CONTRA[kind]?.includes(task)) return true;
    return kind === 'share' && task === 'store' && g.members.some(id => { const b = s.all[id]; return b && !b.dead && b !== leader && b.energy < 35 && Math.hypot(b.x - leader.x, b.y - leader.y) < 300 });
  }
  function updateIdeologies(s) {
    const registry = s.ideologies ??= { entities: {}, heresies: 0 };
    for (const g of s.groups) {
      const kinds = new Set(g.members.map(id => s.all[id]).filter(a => a && !a.dead).flatMap(a => Object.keys(a.instBelief || {}).filter(k => k.startsWith('ideol:')).map(k => k.slice(6))));
      for (const kind of kinds) {
        const key = g.id + ':' + kind, belief = 'ideol:' + kind, L = level(s, g.id, belief);
        const entity = registry.entities[key] ??= { id: key, kind: 'ideology', group: g.id, doctrine: kind, stage: 'idea', side: null, goals: [], lastHeresy: -1e9 };
        entity.supporters = L.n ? g.members.map(id => s.all[id]).filter(a => a && !a.dead && (a.instBelief?.[belief]?.s || 0) >= .4).length : 0;
        entity.conviction = L.s;
        entity.stage = L.s >= THETA && entity.supporters >= 3 ? 'reified' : entity.supporters > 0 ? 'symbolic' : 'idea';
        if (entity.stage === 'reified') {
          entity.side = { kind: 'ideology', id: key, group: g.id, doctrine: kind };
          entity.goals = [...(IDEOLOGY_GOALS[kind] || [kind])].map(goal => ({ kind: goal, share: 1 }));
          const leader = s.all[g.leader], task = leader?.task?.kind;
          // A leader materially acting against a publicly established doctrine is challenged
          // only when their own surplus makes the breach plausibly self-serving.
          const taskByGoal = { share: ['raid', 'hoard', 'refuseAid'], rite: ['raid', 'burnoffer'], protectSacra: ['burn', 'raid'], publicWork: ['raid', 'hoard'], exchange: ['raid'], survive: [], subsistence: [] };
          const real = s.cfg.heresiaReal !== 0, breach = real ? contra(s, g, leader, kind, task) : (taskByGoal[kind] || []).includes(task);
          const surplus = leader && s.econ.foodOf(leader.stock) + s.econ.foodOf(leader.cave?.stock) > 8;
          if (leader && surplus && breach && s.tick - entity.lastHeresy >= 5) {
            entity.lastHeresy = s.tick; entity.heresies = (entity.heresies || 0) + 1; registry.heresies++;
            s.events.push({ tick: s.tick, frame: s.frame, type: 'heresy', agent: leader.id, text: leader.name + ' foi acusado de heresia por agir contra a doutrina de ' + kind + ' em benefício próprio.' });
          }
        } else { entity.side = null; entity.goals = []; }
      }
    }
  }
  function learn(a, y, w, only = null, source = 'laco') {
    const By = y?.instBelief; if (!By || w <= 0) return;
    const B = a.instBelief ??= {};
    for (const key in By) {
      if (only && !only(key)) continue;
      const sy = By[key].s * By[key].trust;
      const b = B[key] ??= { s: 0, trust: .6, last: 0, old: 0 };
      if (sy > b.s) ReifyPratica.gain(S,b,b.s+w*(sy-b.s),source);
    }
  }
  // Crença que vale no portão (#576): a confiança só desconta depois de calote ou quebra (.6 é a de quem só ouviu falar). cfg.reifyConfianca=0 ignora.
  const eff = b => b ? b.s * Math.min(1, b.trust / .6) : 0;
  // Grau médio de realidade da instituição no escopo: uma pessoa, um grupo (número) ou um lugar {x, y, r}.
  function level(s, scope, key) {
    if (scope?.kind === 'agent') { const b = scope.instBelief?.[key]; return { s: b ? b.s : 0, e: eff(b), n: 1 } }
    // Escopo explícito: participantes reais, independentemente de residência ou grupo.
    if (Array.isArray(scope)) {
      const list = [...new Set(scope)].filter(a => a && !a.dead);
      const total = list.reduce((sum, a) => sum + (a.instBelief?.[key]?.s || 0), 0);
      return { s: list.length ? total / list.length : 0, e: list.length ? list.reduce((v, a) => v + eff(a.instBelief?.[key]), 0) / list.length : 0, n: list.length };
    }
    const ck = (typeof scope === 'number' ? 'g' + scope : scope ? scope.x + ',' + scope.y + ',' + scope.r : '*') + '|' + key;
    const R = s.reify; if (R?.cache.has(ck)) return R.cache.get(ck);
    let list;
    if (typeof scope === 'number') list = membersOf(s, scope);
    else if (scope && scope.r) list = s.agents.filter(a => !a.dead && Math.hypot(a.x - scope.x, a.y - scope.y) <= scope.r);
    else list = s.agents.filter(a => !a.dead);
    if (s.cfg.reifyReform !== 0) list = list.filter(a => a.adult);
    let t = 0, e = 0; for (const a of list) { t += a.instBelief?.[key]?.s || 0; e += eff(a.instBelief?.[key]) }
    const out = { s: list.length ? t / list.length : 0, e: list.length ? e / list.length : 0, n: list.length };
    R?.cache.set(ck, out);
    return out;
  }
  // Portão (§17): verdadeiro quando a instituição já é real para o escopo (média ≥ teta, com pelo menos k pessoas).
  function has(s, scope, key, theta = THETA, k = 3) {
    if (s.cfg.reify === 0) return true;
    const L = level(s, scope, key);
    return (s.cfg.reifyConfianca === 0 ? L.s : L.e) >= theta && (L.n === 1 || L.n >= k);
  }
  // SPEC 33.1.1: chave separada para os novos requisitos institucionais.
  function gate(s, scope, key) { return s.cfg.reifyGate === 0 || has(s, scope, key, THETA) }
  // Chaves de uma pessoa ordenadas pela força, para inspeção.
  function of(a) { return Object.entries(a?.instBelief || {}).sort((x, y) => y[1].s - x[1].s).map(([k, b]) => k + ' ' + b.s.toFixed(2)) }
  return { chaveRegra, peso, viveu, init, use: s => { S = s }, act, minute, has, gate, level, of, bump, bumpCRED, shock, THETA, THETA_INFORMAL, THETA_COLETIVO, THETA_PLENO };
})();
