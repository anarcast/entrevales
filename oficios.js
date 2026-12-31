/* Ofícios: o que vem do chão e das mãos.
   · Fundos comuns fundados do zero: ninguém recebe um lugar pronto. Quem vive perto de vizinhos pode marcar
     um lugar (centro das cavernas próximas) e chamar ajuda; a construção segue o caminho normal (Social.buildProject).
   · Pontes com durabilidade: gastam-se com o tempo e as cheias; alguém precisa repor madeira, senão desabam.
   · Metais, armaduras, grelha e canoa: valor dos minérios, metais e peças (a fundição e a forja estão em technic.js).
   · Roupas: protegem do frio, do sol e da chuva; a moda do grupo pesa na escolha do modelo e da cor.
   · Adaptação ao bioma (a.adapt: frio, calor, umidade, altitude), herdada com mutação; perfis e pontos de partida
     podem dar tendências (cfg.spawns[i].adapt).
   · Noite: quem anda no escuro sem tocha pode se perder; a tocha ajuda só um pouco.
   · Queimadas deixam carvão vegetal no chão.
   Módulo do Economy (MODS): init, minute, values, options, KINDS, label, finish. */
const Oficios = (() => {
  const { max, min, abs, exp, floor, sqrt } = Math;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const FPM = 120;
  const KINDS = new Set(['foundfund', 'mendbridge']);
  const ORES = ['o', 'fe', 'ag', 'au'];
  const ADAPT = ['cold', 'heat', 'wet', 'alt'];

  // ---------- Adaptação ao bioma ----------
  function adaptOf(s, a) {
    if (a.adapt) return a.adapt;
    const rng = s.rng, mo = s.all?.[a.mother], fa = s.all?.[a.father];
    const A = {};
    if (mo?.adapt || fa?.adapt) {
      // Herança: média dos pais com uma pequena mutação.
      for (const k of ADAPT) { const v = ((mo?.adapt?.[k] ?? .5) + (fa?.adapt?.[k] ?? mo?.adapt?.[k] ?? .5)) / 2; A[k] = clamp(v + (rng() - .5) * .16) }
    } else {
      // Fundadores: tendência do ponto de partida (se houver) ou do bioma onde nasceram, com variação individual.
      // Prioridade: ponto de partida > perfil > grupo > bioma de origem. adapt:true no ponto = adaptado ao bioma local.
      const spA = a.cave?.spawn?.adapt, prA = s.cfg.profiles?.[a.profile]?.adapt, grA = s.cfg.groups?.[a.group]?.adapt;
      const bio = s.world.biome?.(a.cave?.x ?? a.x, a.cave?.y ?? a.y);
      const strong = spA === true ? .82 : .62;
      const local = { cold: bio === 'taiga' || bio === 'serra' ? strong : .5, heat: bio === 'deserto' || bio === 'savana' ? strong : .5, wet: bio === 'pantano' || bio === 'selva' || bio === 'varzea' ? strong : .5, alt: bio === 'serra' ? strong : .5 };
      const pickV = k => [spA, prA, grA].map(o => o && typeof o === 'object' ? o[k] : null).find(v => Number.isFinite(v)) ?? local[k];
      for (const k of ADAPT) A[k] = clamp(pickV(k) + (rng() - .5) * .4);
    }
    return a.adapt = A;
  }

  // ---------- Roupas ----------
  // A melhor peça para o clima de agora, entre as que a pessoa tem (na mão ou na caverna).
  function outfit(s, a, c) {
    const G = s.econ.GOODS;
    c = c || a.climate || { temp: .5, rain: .5 };
    const need = needOf(c);
    let best = null, bs = -1;
    for (const k of s.econ.KEYS) {
      const W = G[k].aff?.wear; if (!W) continue;
      if ((a.stock[k] || 0) + (a.cave?.stock[k] || 0) < 1) continue;
      const sc = fit(W, need) + .15 * (W.orn || 0);
      if (sc > bs) { bs = sc; best = { k, ...W } }
    }
    return best;
  }
  function needOf(c) { return { cold: clamp((.5 - c.temp) * 2.2), heat: clamp((c.temp - .62) * 2.6), wet: clamp((c.rain - .45) * 1.8) } }
  // Quanto a peça protege no clima dado (roupa quente no calor atrapalha).
  function fit(W, n) {
    return W.cover * (W.warm * n.cold * 1.2 + W.shade * n.heat * .9 + W.wet * n.wet * .8) - max(0, W.warm * W.cover - .35) * n.heat * .8;
  }
  // Proteção total: roupa + adaptação herdada. Usada por climate.js e health.js (s.protect).
  function protect(s, a, c) {
    const W = a.outfit || null, A = adaptOf(s, a);
    const warm = W ? W.warm * W.cover : 0, shade = W ? W.shade * W.cover : 0, wet = W ? W.wet * W.cover : 0;
    return {
      cold: clamp(.8 * warm + .7 * (A.cold - .5), 0, .95),
      heat: clamp(.6 * shade - .6 * max(0, warm - .3) + .7 * (A.heat - .5), -.6, .9),
      wet: clamp(.7 * wet + .6 * (A.wet - .5), 0, .9)
    };
  }
  // Valor de uma peça de roupa: proteção que falta + enfeite + parecer-se com o próprio grupo.
  function garmentValue(s, a, k, W, own) {
    const c = a.cave ? (typeof Climate !== 'undefined' ? Climate.at(s, a.cave.x, a.cave.y) : a.climate) : a.climate;
    const n = needOf(c || { temp: .5, rain: .5 });
    // Ao longo do ano o frio e a chuva voltam: a peça vale também pelo que protegerá depois.
    const year = { cold: max(n.cold, clamp((.45 - (c?.temp ?? .5)) * 1.4 + .25)), heat: n.heat, wet: max(n.wet, .25) };
    const cur = a.outfit ? fit(a.outfit, year) : 0;
    const gain = max(0, fit(W, year) - cur);
    const fash = s.ofc?.fashion?.[a.group];
    const conform = fash ? ((fash.style === W.style ? .5 : 0) + (fash.color === W.color ? .5 : 0)) * (.3 + .7 * (a.cul?.[2] ?? .5)) : 0;
    const orn = (W.orn || 0) * (.2 + 1.2 * (a.cul?.[0] ?? .4));
    const stress=s.cfg.thermalStress===0?0:clamp((a.thermalStress||0)*3);
    return (.12 + (1.6+1.5*stress) * gain) * exp(-own / 1.2) + (orn + .35 * conform) * exp(-own / 2.2);
  }
  // Na hora de inventar uma peça: o modelo é escolhido pelo clima de casa e pela moda do grupo (com acaso).
  function pickGarment(s, a, GARMENTS) {
    const c = a.climate || { temp: .5, rain: .5 }, n = needOf(c), fash = s.ofc?.fashion?.[a.group];
    let bi = 0, bs = -1e9;
    GARMENTS.forEach((g, i) => {
      const W = { cover: g.cover, warm: g.warm * .5, shade: g.shade, wet: g.wetK * .3 };
      const sc = fit(W, { cold: max(n.cold, .2), heat: max(n.heat, .1), wet: max(n.wet, .2) }) + (fash?.style === g.style ? .35 * (a.cul?.[2] ?? .5) : 0) + g.orn * (a.cul?.[0] ?? .4) + .5 * s.rng();
      if (sc > bs) { bs = sc; bi = i }
    });
    return bi;
  }

  // ---------- Início ----------
  function init(s) {
    s.ofc = { fashion: {}, stats: { fundsFounded: 0, bridgesMended: 0, bridgesFell: 0, lost: 0, charcoal: 0, smelted: 0 } };
    s.protect = (a, c) => protect(s, a, c);
    s.outfitOf = a => a.outfit;
    s.armorOf = a => {
      let v = 0; const G = s.econ.GOODS;
      for (const k of ['ac', 'am']) if ((a.stock?.[k] || 0) + (a.cave?.stock?.[k] || 0) >= 1) v = max(v, G[k].armor || 0);
      return v;
    };
    s.forgeAt = a => (typeof Ferraria !== 'undefined' && Ferraria.forgeAt(s, a)) || !!s.tech?.devices.some(d => !d.dead && (d.type === 'forja' || d.type === 'altoforno') &&
      (d.home === a.cave || (dist(d, a.cave) < 320 && (d.owner === a.id || (a.group >= 0 && s.all[d.owner]?.group === a.group)))));
    for (const p of s.world.bridges) { p.integrity ??= 1 }
    for (const a of s.agents) adaptOf(s, a);
  }

  // ---------- A cada minuto ----------
  function minute(s, m) {
    const W = s.world, S = s.ofc.stats, night = Life.isNight(s);
    // Pontes: desgaste, mais rápido na cheia; desabam ao chegar a zero.
    for (const p of W.bridges.slice()) {
      p.integrity ??= 1; if (p.corda) continue; // ponte de corda tem desgaste próprio (terra-mexida.js)
      p.integrity -= (.0045 + .0002 * (p.traffic || 0)) * (W.isFlooded?.() || s.world.novo && s.climate?.flood ? 3 : 1) * (s.cfg.bridgeWear ?? 1);
      p.traffic = (p.traffic || 0) * .9;
      if (p.integrity <= 0) {
        W.removeBridge(p);
        if (p.work) { const j = s.works?.indexOf(p.work); if (j >= 0) s.works.splice(j, 1); p.work.done = false; p.work.dead = true }
        S.bridgesFell++;
        s.emit('destroy', null, 'A ponte sobre o rio desabou: ninguém a consertou a tempo.', 1, p.x, p.y);
      }
    }
    // Queimadas deixam carvão vegetal onde a árvore ardeu.
    for (const t of W.trees) {
      if (!t.burnt || t.charred) continue;
      t.charred = true;
      if (s.rng() < .55 && W.bank(t.x, t.y) > 10) {
        const max0 = .8 + 1.2 * s.rng();
        const d = { id: W.deposits.length, uid: 'dcv' + W.deposits.length + '_' + s.frame, kind: 'deposit', res: 'cv', x: Math.round(t.x + 6), y: Math.round(t.y + 4), stock: max0, max: max0,
          regen: 0, living: false, variant: floor(s.rng() * 12), biome: W.biome(t.x, t.y), claims: new Map(), guards: new Set(), crew: 0, temp: true };
        W.deposits.push(d); s.register?.(d); S.charcoal++;
      }
    }
    // Carvão esgotado some do chão.
    if (s.frame % (FPM * 5) === 0) for (let i = W.deposits.length - 1; i >= 0; i--) { const d = W.deposits[i]; if (d.temp && d.stock < .05 && !d.crew) W.deposits.splice(i, 1) }
    // Roupa vestida, adaptação, cansaço da altitude e a noite.
    const styles = {};
    for (const a of s.agents) {
      const A = adaptOf(s, a), c = a.climate;
      a.outfit = outfit(s, a, c);
      if (a.outfit && a.group >= 0) { const g = styles[a.group] ??= { st: {}, co: {} }; g.st[a.outfit.style] = (g.st[a.outfit.style] || 0) + 1; g.co[a.outfit.color] = (g.co[a.outfit.color] || 0) + 1 }
      // Serra: quem não é adaptado à altitude cansa mais trabalhando.
      if (c?.biome === 'serra' && A.alt < .5 && a.task && a.task.kind !== 'sleep' && a.task.kind !== 'rest') a.extra = (a.extra || 0) + (.5 - A.alt) * .5;
      // Perder-se no escuro: longe de casa, andando, sem tocha. A tocha ajuda pouco.
      if (night && a.task?.phase === 'walk' && a.cave && dist(a, a.cave) > 160) {
        const torch = s.econ.toolTier(a, 'torch') ? .6 : 1, know = clamp(1 - (a.age > 25 ? .25 : 0) - .3 * (a.traits?.attention ?? .5));
        if (s.rng() < .06 * torch * (.5 + know) * (s.cfg.nightDanger ?? 1)) {
          a.lostUntil = s.frame + FPM * (1 + 2 * s.rng());S.lost++;
          if (s.rng() < .5) s.emit('night', a.id, a.name + ' se perdeu no escuro.', 0);
        }
      }
      if (a.lostUntil > s.frame) { a.pace = (a.pace || 1) * .35; a.energy = max(0, a.energy - .6); a.danger = min(1, (a.danger || 0) + .1) }
    }
    // Moda: o modelo e a cor mais usados em cada grupo.
    const F = {};
    for (const [g, o] of Object.entries(styles)) {
      const top = obj => Object.entries(obj).sort((x, y) => y[1] - x[1])[0];
      const st = top(o.st), co = top(o.co);
      F[g] = { style: st?.[0], color: co?.[0], n: st?.[1] || 0 };
    }
    s.ofc.fashion = F;
    m.funds = W.funds.length; m.fundsBuilt = W.funds.filter(f => f.built).length;
    m.bridges = W.bridges.length; m.lostNight = S.lost;
    m.dressed = s.agents.filter(a => a.outfit).length;
    m.armored = s.agents.filter(a => s.armorOf(a) > 0).length;
    m.forges = s.tech?.devices.filter(d => !d.dead && (d.type === 'forja' || d.type === 'altoforno')).length || 0;
  }

  // ---------- Valores ----------
  function values(s, a, V, stock) {
    const G = s.econ.GOODS, forge = s.forgeAt(a);
    const knowsMelt = [...(a.tech || [])].some(id => s.tech.byId.get(id)?.op === 'fundir');
    const smith = clamp((a.exp?.k || 0) / 12);
    // Minério vale pelo metal que pode virar: mais para quem tem forja ou sabe fundir.
    // Antes de saber fundir, o minério já chama a atenção dos curiosos (pedra pesada e brilhante).
    const oreW = .22 + .4 * clamp((a.curiosity || .6) / 1.5) + (forge ? .3 : 0) + (knowsMelt ? .5 : 0) + .2 * smith;
    // As primeiras pedras valem mais para o curioso (querer experimentar o que são).
    // Valor de experimentar: proporcional à curiosidade e à inovação do cenário.
    const first = 1.1 * clamp((a.curiosity || .6) / 1.5) * (s.cfg.innovation ?? 1);
    for (const k of ORES) { const n = stock(a, k); V[k] = max(V[k] || 0, (oreW + (n < 1.5 && !knowsMelt ? first : 0)) * (k === 'ag' || k === 'au' ? 1.4 : k === 'fe' ? 1.2 : 1) * exp(-n / 3)) }
    // Carvões são substitutos. Quem tem minério procura combustível para o primeiro ensaio.
    const ore = ORES.some(k => stock(a, k) >= .5);
    const fuel = stock(a, 'cm') + stock(a, 'cv');
    const heat = (.12 + .3 * first + (ore ? 1.2 + oreW + first : 0) + (knowsMelt ? .5 : 0)) * exp(-fuel / 2);
    for (const k of ['cm', 'cv']) V[k] = max(V[k] || 0, heat);
    // Metais: pelo que se faz com eles na forja (ferramenta, armadura, grelha).
    const best = max(V.kf || 0, V.pf || 0, V.hf || 0, V.lf || 0, V.am || 0, V.gr || 0);
    V.bf = max(V.bf || 0, (.15 + (forge ? .55 : .2) * best) * exp(-stock(a, 'bf') / 2.5));
    V.bc = max(V.bc || 0, (.1 + .3 * best) * exp(-stock(a, 'bc') / 2.5));
    // Prata e ouro valem pelo que a cultura atribui ao brilho (como os enfeites).
    for (const k of ['bp', 'bo', 'au']) V[k] = max(V[k] || 0, (.08 + (k === 'bo' ? 2 : 1.5) * (a.cul?.[0] ?? .4) * (.55 + .6 * (a.cul?.[2] ?? .4))) * exp(-stock(a, k) / 4));
    // Armadura: pelo perigo vivido (feras, guerra, conflitos).
    const war = s.pol?.wars?.some(w => !w.over && (w.a === a.group || w.b === a.group)) ? .5 : 0;
    const peril = clamp((a.danger || 0) + (a.threat || 0) + war);
    const arm = s.armorOf(a);
    V.ac = max(V.ac || 0, (G.ac.armor > arm ? .15 + 1.1 * peril : .03) * exp(-stock(a, 'ac')));
    V.am = max(V.am || 0, (G.am.armor > arm ? .2 + 1.6 * peril : .03) * exp(-stock(a, 'am')));
    // Grelha: economiza lenha para quem cozinha muito.
    V.gr = max(V.gr || 0, (.12 + .35 * clamp((a.exp?.k || 0) / 8)) * exp(-stock(a, 'gr') * 2));
    // Canoa: abre as ilhas e o outro lado do rio.
    const isl = s.world.islands?.length ? .35 : 0, cross = clamp(a.crossNeed || 0);
    V.cn = max(V.cn || 0, (.08 + isl * (.4 + .6 * (a.curiosity || .6) / 1.5) + .5 * cross + (a.fished ? .2 : 0)) * exp(-stock(a, 'cn') * 2));
    // Pele crua e couro: matéria de roupas e couraças.
    // Barco à vela (#134): só quem já tem canoa o quer, para viagens longas ao mar; vale mais quanto mais ilhas e travessias.
    V.vl = max(V.vl || 0, stock(a, 'cn') + (a.cave?.stock.cn || 0) >= 1 ? (.04 + isl * .6 + .4 * cross) * exp(-stock(a, 'vl') * 2) : 0);
    V.pe = max(V.pe || 0, .08 * exp(-stock(a, 'pe') / 3));
    V.cc = max(V.cc || 0, (.1 + .4 * max(V.ac || 0, .3)) * exp(-stock(a, 'cc') / 3));
    if(s.cfg.thermalStress!==0&&a.thermalStress>0){
      const need=clamp(a.thermalStress*3);
      for(const k of ['pe','cc','al','la'])V[k]=max(V[k]||0,(.1+.9*need)*exp(-stock(a,k)/2));
    }
  }

  // ---------- Opções ----------
  function spotFor(s, near) {
    const W = s.world;
    const cx = near.reduce((v, c) => v + c.x, 0) / near.length, cy = near.reduce((v, c) => v + c.y, 0) / near.length;
    for (let r = 0; r < 200; r += 22) for (let k = 0; k < 10; k++) {
      const g = k / 10 * 6.283 + r * .07, x = cx + Math.cos(g) * r, y = cy + Math.sin(g) * r * .8;
      if (x < 40 || y < 60 || x > W.w - 40 || y > W.h - 30 || W.bank(x, y) < 40) continue;
      if (W.caves.some(c => abs(c.x - x) < 70 && dist(c, { x, y }) < 70)) continue;
      if (W.trees.some(t => !t.removed && abs(t.x - x) < 30 && dist(t, { x, y }) < 30)) continue;
      if (W.funds.some(f => dist(f, { x, y }) < 300)) continue;
      return { x: Math.round(x), y: Math.round(y) };
    }
    return null;
  }
  function options(s, a, ctx) {
    const W = s.world;
    if (!a.adult || a.pregnant || !a.cave || a.cave.abandoned) return;
    // Fundar um fundo comum: só onde não há nenhum por perto e há vizinhos com quem dividir.
    // Com cfg.fenceFund (padrão), um fundo nasce de um cercado com depósito (lands.js), não de uma marcação no chão.
    if (s.cfg.fenceFund === false && s.frame >= (a.foundAt || 0)) {
      a.foundAt = s.frame + FPM * (1 + s.rng());
      const cap = max(2, Math.ceil((s.cfg.cavernasEscassas === 1 ? 1.6 * W.starts.length : W.caves.length) / 2.5));
      if (W.funds.length < cap && !W.funds.some(f => dist(f, a.cave) < 360)) {
        const near = W.caves.filter(c => !c.abandoned && c.owner && !c.owner.dead && dist(c, a.cave) < 300 && W.landOf?.(c.x, c.y) === W.landOf?.(a.cave.x, a.cave.y));
        if (near.length >= 2) {
          let tb = 0; for (const c of near) if (c.owner !== a) tb += min(1, a.ties?.get(c.owner.id) || 0);
          const v = .12 * (a.solidarity ?? .5) * (s.cfg.collective ?? 1) + .25 * (a.cul?.[2] ?? .4) + .15 * (a.cul?.[3] ?? .4) + .05 * min(8, near.length) + .12 * min(3, tb) + .3 * min(1, a.danger || 0) - .22;
          // O que um fundo traria: reserva comum, abrigo para a noite e lugar de encontro. Vale mais quanto mais vizinhos
          // e quanto mais comida se perde apodrecendo em casa.
          const gain = 1.6 * v + .25 * min(1, (a.rotLoss || 0) * 2) + .15 * min(1, near.length / 6);
          if (v > 0) {
            const spot = spotFor(s, near);
            if (spot) ctx.consider({ kind: 'foundfund', site: { x: spot.x, y: spot.y, kind: 'spot', uid: 'spotF' + a.id }, at: spot, t: .3 }, gain - ctx.work(.3) - ctx.travel(spot));
          }
        }
      }
    }
    // Consertar uma ponte gasta: quem precisa atravessar, ou se importa com o que é de todos.
    const wood = (a.stock.w || 0) + (a.cave.stock.w || 0);
    if (wood >= 1.2) for (const p of W.bridges) {
      if ((p.integrity ?? 1) > .6) continue;
      const d = dist(a, p); if (d > 700) continue;
      const v = (.12 + .9 * clamp(a.crossNeed || 0) + .25 * (a.cul?.[2] ?? .4) + .15 * (a.solidarity ?? .5) + (p.integrity < .25 ? .3 : 0)) * (1 - p.integrity) * 1.4;
      ctx.consider({ kind: 'mendbridge', site: { ...W.cabeceira(p), kind: 'spot', uid: 'br' + p.y }, bridge: p, t: .45 }, v - ctx.work(.45) - ctx.travel(p) - 1.2 * (ctx.V.w ?? .3) * .5);
    }
  }
  function label(s, a, t) {
    if (t.kind === 'foundfund') return ['Marcando o lugar de um fundo comum', 'build'];
    if (t.kind === 'mendbridge') return ['Consertando a ponte', 'build'];
    return null;
  }
  function initFund(s, f) {
    const E = s.econ;
    f.stock = E.bag ? E.bag() : Object.fromEntries(E.KEYS.map(k => [k, 0]));
    f.level = 0; f.kind = 'fund'; f.uid = 'F' + f.id;
    f.built = false; f.progress = { w: 0, s: 0, h: 0 }; f.shelter = 0; f.sprog = { w: 0, s: 0, h: 0 }; f.builders = new Map(); f.offerings = 0; f.sleepers = 0; f.group = -1;
    const { cap, min: mn } = Social.fundQuota(s, f.id);
    f.quota = { cap, min: mn }; f.accessRule = null; f.depositors = new Map();
    f.claims ??= new Map(); f.guards ??= new Set(); f.crew ??= 0;
    f.born = s.frame;
    s.register?.(f);
    f.nearN = s.agents.filter(a => a.adult && dist(a.cave, f) < 350).length;
  }
  function finish(s, a, t) {
    const W = s.world;
    if (t.kind === 'foundfund') {
      if (W.funds.some(f => dist(f, t.at) < 280)) { a.detail = 'Alguém já tinha marcado um fundo ali perto.'; return 0 }
      const f = W.addFund(t.at.x, t.at.y);
      initFund(s, f);
      f.founder = a.id; f.builders.set(a.id, .3);
      a.buildAt = 0;
      for (const b of s.agents) if (b !== a && b.cave && dist(b.cave, f) < 320) b.buildAt = 0;
      s.ofc.stats.fundsFounded++;
      s.emit('build', a.id, a.name + ' marcou o lugar de um fundo comum (fundo ' + (f.id + 1) + '). Os vizinhos podem ajudar a erguê-lo.', 1, f.x, f.y);
      a.detail = 'Marcou o lugar de um fundo comum.';
      return 1;
    }
    if (t.kind === 'mendbridge') {
      const p = t.bridge; if (!p || !W.bridges.includes(p)) { a.detail = 'A ponte já não existe.'; return 0 }
      // Testa antes de gastar (#209): quem não tem .6 de madeira não perde o pouco que tinha sem consertar nada. cfg.mendTestFirst=0 volta ao gasto antes do teste.
      if (s.cfg.mendTestFirst !== 0 && (a.stock.w || 0) + (a.cave?.stock?.w || 0) < .6) { a.detail = 'Faltou madeira para consertar a ponte.'; return 0 }
      const x = s.econ.use(a, 'w', 1.2); s.acc.input.w += x;
      if (x < .6) { a.detail = 'Faltou madeira para consertar a ponte.'; return 0 }
      p.integrity = min(1, (p.integrity ?? 0) + .35 * x / 1.2);
      s.ofc.stats.bridgesMended++;
      Social.record?.(s, a, 'build');
      if (s.rng() < .35) s.emit('build', a.id, a.name + ' consertou a ponte.', 0, p.x, p.y);
      a.detail = 'Repôs tábuas na ponte.';
      return x;
    }
    return 0;
  }
  return { initFund, init, minute, values, options, label, finish, KINDS, garmentValue, pickGarment, protect, adaptOf, outfit, ADAPT };
})();
